import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { ensureUserProfile, fetchUserPrivateInfo } from '../services/firestoreService';
import { UserPrivateInfo, UserProfile, UserRole } from '../types';

interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
  requestedRole: UserRole;
  department: string;
  phone: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (payload: RegisterPayload) => Promise<void>;
  loginWithGoogle: (requestedRole?: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  sendResetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshPrivateInfo: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
    case 'auth/email-already-in-use':
      return 'อีเมลนี้ถูกใช้งานลงทะเบียนในระบบแล้ว กรุณาเข้าสู่ระบบ';
    case 'auth/weak-password':
      return 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
    case 'auth/invalid-email':
      return 'รูปแบบอีเมลไม่ถูกต้อง';
    case 'auth/operation-not-allowed':
      return 'ยังไม่ได้เปิดใช้งานระบบ Email/Password ใน Firebase Console (Authentication > Sign-in method > Email/Password) กรุณาเปิดใช้งานใน Firebase Console หรือเข้าสู่ระบบด้วย Google ชั่วคราว';
    case 'auth/popup-closed-by-user':
      return 'ยกเลิกการเข้าสู่ระบบด้วย Google';
    case 'auth/too-many-requests':
      return 'มีการทำรายการถี่เกินไป กรุณารอสักครู่แล้วลองใหม่';
    default:
      return err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการยืนยันตัวตน';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setPrivateInfo(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        await ensureUserProfile({
          uid: user.uid,
          email: user.email || '',
          emailVerified: user.emailVerified,
          displayName: user.displayName || user.email?.split('@')[0] || 'ผู้ใช้งาน',
        });

        const priv = await fetchUserPrivateInfo(user.uid);
        setPrivateInfo(priv);

        const profilePath = `users/${user.uid}`;
        unsubProfile = onSnapshot(
          doc(db, 'users', user.uid),
          (snap) => {
            if (snap.exists()) {
              setProfile(snap.data() as UserProfile);
            }
            setLoading(false);
          },
          (error) => {
            handleFirestoreError(error, OperationType.GET, profilePath);
          }
        );
      } catch (error) {
        setAuthError(mapFirebaseAuthError(error));
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const clearAuthError = () => setAuthError(null);

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const registerWithEmail = async (payload: RegisterPayload) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        payload.email.trim(),
        payload.password
      );
      await updateProfile(cred.user, {
        displayName: payload.displayName.trim(),
      });
      await ensureUserProfile({
        uid: cred.user.uid,
        email: payload.email.trim(),
        emailVerified: cred.user.emailVerified,
        displayName: payload.displayName.trim(),
        requestedRole: payload.requestedRole,
        department: payload.department,
        phone: payload.phone,
      });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-blocking email verification dispatch
      }
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const loginWithGoogle = async (requestedRole?: UserRole) => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureUserProfile({
        uid: cred.user.uid,
        email: cred.user.email || '',
        emailVerified: cred.user.emailVerified,
        displayName: cred.user.displayName || 'ผู้ใช้งาน Google',
        requestedRole: requestedRole ?? 'Vendor',
      });
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setPrivateInfo(null);
  };

  const sendResetPassword = async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      const msg = mapFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const resendVerification = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const refreshPrivateInfo = async () => {
    if (auth.currentUser) {
      const priv = await fetchUserPrivateInfo(auth.currentUser.uid);
      setPrivateInfo(priv);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        privateInfo,
        loading,
        authError,
        clearAuthError,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        sendResetPassword,
        resendVerification,
        refreshPrivateInfo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
