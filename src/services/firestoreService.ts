import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  CLEANLINESS_CATEGORIES,
  COLLEGE_CODE,
  DEFAULT_CRITERIA_SEED,
  DEFAULT_VENDORS_SEED,
  FIELD_LIMITS,
  ID_PATTERN,
  calculateGrade,
} from '../constants/standards';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AccountStatus,
  CategoryKey,
  CategoryScoresMap,
  CleanlinessEvaluation,
  CommentType,
  EvaluationCriterion,
  FeedbackComment,
  ImprovementPriority,
  ImprovementStatus,
  ImprovementTask,
  UserPrivateInfo,
  UserProfile,
  UserRole,
  VendorStall,
} from '../types';

function clampString(val: string | undefined | null, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '_');
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  const id = `${cleanPrefix}_${ts}_${rand}`.slice(0, FIELD_LIMITS.idMax);
  return ID_PATTERN.test(id) ? id : `${cleanPrefix}_${ts}`;
}

// --- User & Auth Profile Services ---

export async function ensureUserProfile(params: {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  requestedRole?: UserRole;
  department?: string;
  phone?: string;
}): Promise<UserProfile> {
  const userRef = doc(db, 'users', params.uid);
  const privateRef = doc(db, 'users', params.uid, 'private', 'info');
  const isBootstrap =
    params.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
    params.emailVerified;

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${params.uid}`);
  }

  if (existingSnap.exists()) {
    const profile = existingSnap.data() as UserProfile;
    // Ensure private info exists if missing
    try {
      const privSnap = await getDoc(privateRef);
      if (!privSnap.exists()) {
        await setDoc(privateRef, {
          uid: params.uid,
          email: clampString(params.email, FIELD_LIMITS.emailMax) || 'unknown@swdtc.ac.th',
          phone: clampString(params.phone, FIELD_LIMITS.phoneMax),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}/private/info`);
    }

    if (isBootstrap && profile.role === 'Admin') {
      try {
        const adminRef = doc(db, 'admins', params.uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid: params.uid,
            grantedBy: 'bootstrap',
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `admins/${params.uid}`);
      }
    }
    return profile;
  }

  const assignedRole: UserRole = isBootstrap ? 'Admin' : 'Vendor';
  const requestedRole: UserRole = params.requestedRole ?? assignedRole;
  const newProfile: UserProfile = {
    uid: params.uid,
    displayName:
      clampString(params.displayName, FIELD_LIMITS.displayNameMax) ||
      params.email.split('@')[0] ||
      'ผู้ใช้งานระบบ',
    role: assignedRole,
    requestedRole,
    department: clampString(params.department, FIELD_LIMITS.departmentMax),
    assignedVendorId: '',
    status: 'active',
    collegeCode: COLLEGE_CODE,
  };

  try {
    await setDoc(userRef, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${params.uid}`);
  }

  try {
    await setDoc(privateRef, {
      uid: params.uid,
      email: clampString(params.email, FIELD_LIMITS.emailMax) || 'unknown@swdtc.ac.th',
      phone: clampString(params.phone, FIELD_LIMITS.phoneMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${params.uid}/private/info`);
  }

  if (isBootstrap) {
    try {
      await setDoc(doc(db, 'admins', params.uid), {
        uid: params.uid,
        grantedBy: 'bootstrap',
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `admins/${params.uid}`);
    }
  }

  return newProfile;
}

export async function fetchUserPrivateInfo(uid: string): Promise<UserPrivateInfo | null> {
  const path = `users/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    return snap.exists() ? (snap.data() as UserPrivateInfo) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateOwnProfile(
  uid: string,
  updates: {
    displayName: string;
    requestedRole: UserRole;
    department: string;
    phone: string;
    email: string;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampString(updates.displayName, FIELD_LIMITS.displayNameMax) || 'ผู้ใช้งาน',
      requestedRole: updates.requestedRole,
      department: clampString(updates.department, FIELD_LIMITS.departmentMax),
      updatedAt: serverTimestamp(),
    });
    await setDoc(
      doc(db, 'users', uid, 'private', 'info'),
      {
        uid,
        email: clampString(updates.email, FIELD_LIMITS.emailMax),
        phone: clampString(updates.phone, FIELD_LIMITS.phoneMax),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function adminUpdateUser(
  adminUid: string,
  targetUid: string,
  updates: {
    role: UserRole;
    status: AccountStatus;
    department: string;
    assignedVendorId: string;
    previousAssignedVendorId?: string;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      role: updates.role,
      status: updates.status,
      department: clampString(updates.department, FIELD_LIMITS.departmentMax),
      assignedVendorId: clampString(updates.assignedVendorId, FIELD_LIMITS.idMax),
      updatedAt: serverTimestamp(),
    });

    const adminRef = doc(db, 'admins', targetUid);
    const adminSnap = await getDoc(adminRef);
    if (updates.role === 'Admin' && !adminSnap.exists()) {
      await setDoc(adminRef, {
        uid: targetUid,
        grantedBy: adminUid,
        createdAt: serverTimestamp(),
      });
    } else if (updates.role !== 'Admin' && adminSnap.exists() && targetUid !== adminUid) {
      await deleteDoc(adminRef);
    }

    // Keep vendor ownerUid synchronized
    if (
      updates.previousAssignedVendorId &&
      updates.previousAssignedVendorId !== updates.assignedVendorId
    ) {
      const prevVendorRef = doc(db, 'vendors', updates.previousAssignedVendorId);
      const prevSnap = await getDoc(prevVendorRef);
      if (prevSnap.exists() && prevSnap.data().ownerUid === targetUid) {
        await updateDoc(prevVendorRef, {
          ownerUid: '',
          updatedAt: serverTimestamp(),
        });
      }
    }
    if (updates.assignedVendorId) {
      await updateDoc(doc(db, 'vendors', updates.assignedVendorId), {
        ownerUid: targetUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export function subscribeAllUsers(
  onData: (users: UserProfile[]) => void
): Unsubscribe {
  const path = 'users';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const items = snap.docs.map((d) => d.data() as UserProfile);
      items.sort((a, b) => a.displayName.localeCompare(b.displayName, 'th'));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

// --- Vendors ---

export function subscribeVendors(onData: (vendors: VendorStall[]) => void): Unsubscribe {
  const path = 'vendors';
  const q = query(collection(db, path), where('collegeCode', '==', COLLEGE_CODE));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as VendorStall);
      items.sort((a, b) => a.stallNumber.localeCompare(b.stallNumber, 'th'));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function saveVendor(
  vendor: Omit<VendorStall, 'collegeCode' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = vendor.id || generateSafeId('vendor');
  const path = `vendors/${id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'vendors', id), {
        id,
        collegeCode: COLLEGE_CODE,
        stallNumber: clampString(vendor.stallNumber, FIELD_LIMITS.stallNumberMax),
        name: clampString(vendor.name, FIELD_LIMITS.vendorNameMax),
        category: vendor.category,
        zone: vendor.zone,
        ownerName: clampString(vendor.ownerName, FIELD_LIMITS.ownerNameMax),
        ownerUid: clampString(vendor.ownerUid, FIELD_LIMITS.idMax),
        isActive: Boolean(vendor.isActive),
        latestScore: Number(vendor.latestScore) || 0,
        latestGrade: vendor.latestGrade || 'ยังไม่ประเมิน',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'vendors', id), {
        stallNumber: clampString(vendor.stallNumber, FIELD_LIMITS.stallNumberMax),
        name: clampString(vendor.name, FIELD_LIMITS.vendorNameMax),
        category: vendor.category,
        zone: vendor.zone,
        ownerName: clampString(vendor.ownerName, FIELD_LIMITS.ownerNameMax),
        ownerUid: clampString(vendor.ownerUid, FIELD_LIMITS.idMax),
        isActive: Boolean(vendor.isActive),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteVendor(vendorId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'vendors', vendorId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `vendors/${vendorId}`);
  }
}

export async function seedDefaultVendors(): Promise<number> {
  const batch = writeBatch(db);
  let count = 0;
  for (const item of DEFAULT_VENDORS_SEED) {
    const ref = doc(db, 'vendors', item.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      batch.set(ref, {
        id: item.id,
        collegeCode: COLLEGE_CODE,
        stallNumber: item.stallNumber,
        name: item.name,
        category: item.category,
        zone: item.zone,
        ownerName: item.ownerName,
        ownerUid: '',
        isActive: true,
        latestScore: 0,
        latestGrade: 'ยังไม่ประเมิน',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count++;
    }
  }
  if (count > 0) {
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'vendors/seed');
    }
  }
  return count;
}

// --- Criteria (5 Categories) ---

export function subscribeCriteria(
  onData: (criteria: EvaluationCriterion[]) => void
): Unsubscribe {
  const path = 'criteria';
  const q = query(collection(db, path), where('collegeCode', '==', COLLEGE_CODE));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as EvaluationCriterion);
      items.sort((a, b) => a.order - b.order || a.code.localeCompare(b.code));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function saveCriterion(
  criterion: Omit<EvaluationCriterion, 'collegeCode' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = criterion.id || generateSafeId('crit');
  const categoryMeta =
    CLEANLINESS_CATEGORIES.find((c) => c.key === criterion.categoryKey) ??
    CLEANLINESS_CATEGORIES[0];
  const path = `criteria/${id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'criteria', id), {
        id,
        collegeCode: COLLEGE_CODE,
        categoryKey: criterion.categoryKey,
        categoryTitle: clampString(categoryMeta.title, FIELD_LIMITS.categoryTitleMax),
        code: clampString(criterion.code, FIELD_LIMITS.codeMax),
        title: clampString(criterion.title, FIELD_LIMITS.criterionTitleMax),
        description: clampString(criterion.description, FIELD_LIMITS.descriptionMax),
        maxScore: Math.min(100, Math.max(1, Number(criterion.maxScore) || 5)),
        order: Math.min(999, Math.max(0, Number(criterion.order) || 1)),
        isActive: Boolean(criterion.isActive),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'criteria', id), {
        categoryKey: criterion.categoryKey,
        categoryTitle: clampString(categoryMeta.title, FIELD_LIMITS.categoryTitleMax),
        code: clampString(criterion.code, FIELD_LIMITS.codeMax),
        title: clampString(criterion.title, FIELD_LIMITS.criterionTitleMax),
        description: clampString(criterion.description, FIELD_LIMITS.descriptionMax),
        maxScore: Math.min(100, Math.max(1, Number(criterion.maxScore) || 5)),
        order: Math.min(999, Math.max(0, Number(criterion.order) || 1)),
        isActive: Boolean(criterion.isActive),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCriterion(criterionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'criteria', criterionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `criteria/${criterionId}`);
  }
}

export async function seedDefaultCriteria(): Promise<number> {
  const batch = writeBatch(db);
  let count = 0;
  for (const item of DEFAULT_CRITERIA_SEED) {
    const ref = doc(db, 'criteria', item.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      batch.set(ref, {
        ...item,
        collegeCode: COLLEGE_CODE,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count++;
    }
  }
  if (count > 0) {
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'criteria/seed');
    }
  }
  return count;
}

// --- Evaluations ---

export function subscribeEvaluations(
  onData: (evaluations: CleanlinessEvaluation[]) => void
): Unsubscribe {
  const path = 'evaluations';
  const q = query(collection(db, path), where('collegeCode', '==', COLLEGE_CODE));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as CleanlinessEvaluation);
      items.sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createEvaluation(params: {
  vendor: VendorStall;
  evaluatorUid: string;
  evaluatorName: string;
  evaluatorRole: 'Admin' | 'Evaluator' | 'Committee';
  evaluationDate: string;
  roundLabel: string;
  categoryScores: CategoryScoresMap;
  itemScores: Record<string, number>;
  totalScore: number;
  maxPossibleScore: number;
  percentage: number;
  summaryNote: string;
}): Promise<string> {
  const id = generateSafeId('eval');
  const grade = calculateGrade(params.percentage);
  const passed = params.percentage >= 80;
  const path = `evaluations/${id}`;

  try {
    await setDoc(doc(db, 'evaluations', id), {
      id,
      collegeCode: COLLEGE_CODE,
      vendorId: params.vendor.id,
      vendorName: clampString(params.vendor.name, FIELD_LIMITS.vendorNameMax),
      stallNumber: clampString(params.vendor.stallNumber, FIELD_LIMITS.stallNumberMax),
      evaluatorUid: params.evaluatorUid,
      evaluatorName: clampString(params.evaluatorName, FIELD_LIMITS.displayNameMax),
      evaluatorRole: params.evaluatorRole,
      evaluationDate: params.evaluationDate,
      roundLabel: clampString(params.roundLabel, FIELD_LIMITS.roundLabelMax) || 'รอบตรวจมาตรฐานประจำเดือน',
      categoryScores: params.categoryScores,
      itemScores: params.itemScores,
      totalScore: params.totalScore,
      maxPossibleScore: params.maxPossibleScore,
      percentage: Math.round(params.percentage * 10) / 10,
      grade,
      passed,
      summaryNote: clampString(params.summaryNote, FIELD_LIMITS.noteMax),
      committeeApproved: false,
      committeeApproverUid: '',
      committeeApproverName: '',
      committeeComment: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'vendors', params.vendor.id), {
      latestScore: Math.round(params.percentage * 10) / 10,
      latestGrade: grade,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  return id;
}

export async function approveEvaluationByCommittee(params: {
  evaluationId: string;
  approverUid: string;
  approverName: string;
  committeeComment: string;
}): Promise<void> {
  const path = `evaluations/${params.evaluationId}`;
  try {
    await updateDoc(doc(db, 'evaluations', params.evaluationId), {
      committeeApproved: true,
      committeeApproverUid: params.approverUid,
      committeeApproverName: clampString(params.approverName, FIELD_LIMITS.displayNameMax),
      committeeComment: clampString(params.committeeComment, FIELD_LIMITS.noteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEvaluation(evaluationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'evaluations', evaluationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `evaluations/${evaluationId}`);
  }
}

// --- Improvements ---

export function subscribeImprovements(
  onData: (items: ImprovementTask[]) => void
): Unsubscribe {
  const path = 'improvements';
  const q = query(collection(db, path), where('collegeCode', '==', COLLEGE_CODE));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as ImprovementTask);
      items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createImprovementTask(params: {
  evaluationId: string;
  vendor: VendorStall;
  categoryKey: CategoryKey;
  issueTitle: string;
  issueDescription: string;
  priority: ImprovementPriority;
  dueDate: string;
  createdByUid: string;
  createdByName: string;
}): Promise<string> {
  const id = generateSafeId('imp');
  const categoryMeta =
    CLEANLINESS_CATEGORIES.find((c) => c.key === params.categoryKey) ??
    CLEANLINESS_CATEGORIES[0];
  const path = `improvements/${id}`;

  try {
    await setDoc(doc(db, 'improvements', id), {
      id,
      collegeCode: COLLEGE_CODE,
      evaluationId: clampString(params.evaluationId, FIELD_LIMITS.idMax),
      vendorId: params.vendor.id,
      vendorName: clampString(params.vendor.name, FIELD_LIMITS.vendorNameMax),
      stallNumber: clampString(params.vendor.stallNumber, FIELD_LIMITS.stallNumberMax),
      categoryKey: params.categoryKey,
      categoryTitle: clampString(categoryMeta.title, FIELD_LIMITS.categoryTitleMax),
      issueTitle: clampString(params.issueTitle, FIELD_LIMITS.issueTitleMax),
      issueDescription: clampString(params.issueDescription, FIELD_LIMITS.noteMax),
      priority: params.priority,
      dueDate: params.dueDate,
      status: 'pending',
      createdByUid: params.createdByUid,
      createdByName: clampString(params.createdByName, FIELD_LIMITS.displayNameMax),
      vendorResponse: '',
      verifiedByUid: '',
      verifiedByName: '',
      verificationNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  return id;
}

export async function updateImprovementByVendor(params: {
  improvementId: string;
  status: 'in_progress' | 'submitted';
  vendorResponse: string;
}): Promise<void> {
  const path = `improvements/${params.improvementId}`;
  try {
    await updateDoc(doc(db, 'improvements', params.improvementId), {
      status: params.status,
      vendorResponse: clampString(params.vendorResponse, FIELD_LIMITS.noteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateImprovementByReviewer(params: {
  improvementId: string;
  status: ImprovementStatus;
  verifiedByUid: string;
  verifiedByName: string;
  verificationNote: string;
  priority: ImprovementPriority;
  dueDate: string;
}): Promise<void> {
  const path = `improvements/${params.improvementId}`;
  try {
    await updateDoc(doc(db, 'improvements', params.improvementId), {
      status: params.status,
      verifiedByUid: params.verifiedByUid,
      verifiedByName: clampString(params.verifiedByName, FIELD_LIMITS.displayNameMax),
      verificationNote: clampString(params.verificationNote, FIELD_LIMITS.noteMax),
      priority: params.priority,
      dueDate: params.dueDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteImprovement(improvementId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'improvements', improvementId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `improvements/${improvementId}`);
  }
}

// --- Feedback Comments ---

export function subscribeComments(
  onData: (items: FeedbackComment[]) => void
): Unsubscribe {
  const path = 'comments';
  const q = query(collection(db, path), where('collegeCode', '==', COLLEGE_CODE));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as FeedbackComment);
      items.sort((a, b) => b.id.localeCompare(a.id));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createComment(params: {
  vendor: VendorStall;
  evaluationId: string;
  authorUid: string;
  authorName: string;
  authorRole: UserRole;
  commentType: CommentType;
  content: string;
}): Promise<string> {
  const id = generateSafeId('cmt');
  const path = `comments/${id}`;
  try {
    await setDoc(doc(db, 'comments', id), {
      id,
      collegeCode: COLLEGE_CODE,
      vendorId: params.vendor.id,
      vendorName: clampString(params.vendor.name, FIELD_LIMITS.vendorNameMax),
      evaluationId: clampString(params.evaluationId, FIELD_LIMITS.idMax),
      authorUid: params.authorUid,
      authorName: clampString(params.authorName, FIELD_LIMITS.displayNameMax),
      authorRole: params.authorRole,
      commentType: params.commentType,
      content: clampString(params.content, FIELD_LIMITS.noteMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  return id;
}

export async function updateComment(params: {
  commentId: string;
  commentType: CommentType;
  content: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'comments', params.commentId), {
      commentType: params.commentType,
      content: clampString(params.content, FIELD_LIMITS.noteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `comments/${params.commentId}`);
  }
}

export async function deleteComment(commentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `comments/${commentId}`);
  }
}
