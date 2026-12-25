import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  CLEANLINESS_CATEGORIES,
  COLLEGE_NAME_TH,
  SYSTEM_NAME_TH,
  USER_ROLE_LABELS,
} from '../constants/standards';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

type AuthMode = 'login' | 'register' | 'reset';

export function AuthPage() {
  const {
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    sendResetPassword,
    authError,
    clearAuthError,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [requestedRole, setRequestedRole] = useState<UserRole>('Vendor');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setLocalError(null);
    setNotice(null);
    clearAuthError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);
    clearAuthError();

    if (!email.trim()) {
      setLocalError('กรุณากรอกอีเมล');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await sendResetPassword(email);
        setNotice('ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปยังอีเมลของคุณแล้ว');
      } catch {
        // Error surfaced in authError
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setLocalError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    if (mode === 'register') {
      if (!displayName.trim()) {
        setLocalError('กรุณากรอกชื่อ-นามสกุล หรือชื่อร้านค้า');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
        return;
      }
      setSubmitting(true);
      try {
        await registerWithEmail({
          email,
          password,
          displayName,
          requestedRole,
          department,
          phone,
        });
      } catch {
        // Error surfaced in authError
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch {
      // Error surfaced in authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setNotice(null);
    clearAuthError();
    setSubmitting(true);
    try {
      await loginWithGoogle(requestedRole);
    } catch {
      // Error surfaced in authError
    } finally {
      setSubmitting(false);
    }
  };

  const errorMessage = localError || authError;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 grid lg:grid-cols-12">
      {/* Left Institutional Showcase Column */}
      <div className="lg:col-span-7 relative flex flex-col justify-between bg-slate-900 text-white overflow-hidden min-h-[320px] lg:min-h-screen">
        {!heroImgFailed ? (
          <img
            src="/src/assets/images/college_canteen_hero_1795764108316.jpg"
            alt="โรงอาหารวิทยาลัยเทคนิคสว่างแดนดิน"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-45"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-900/50" />

        <div className="relative z-10 p-6 sm:p-10 flex items-center gap-4">
          {!logoImgFailed ? (
            <img
              src="/src/assets/images/canteen_hygiene_emblem_1795764107727.jpg"
              alt="ตรามาตรฐานความสะอาด"
              referrerPolicy="no-referrer"
              onError={() => setLogoImgFailed(true)}
              className="w-12 h-12 rounded-lg object-cover bg-white p-0.5 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
          )}
          <div>
            <p className="text-xs font-medium text-emerald-300 tracking-wide">
              {COLLEGE_NAME_TH}
            </p>
            <h1 className="text-lg sm:text-xl font-bold text-white leading-snug">
              {SYSTEM_NAME_TH}
            </h1>
          </div>
        </div>

        <div className="relative z-10 p-6 sm:p-10 space-y-6 max-w-2xl">
          <div className="space-y-3">
            <p className="text-xs font-medium text-emerald-300">
              มาตรฐานสุขาภิบาลอาหาร 5 หมวดหมู่ · 4 บทบาทผู้ใช้งาน
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight text-white">
              ยกระดับสุขอนามัยโรงอาหารด้วยข้อมูลประเมินจริงแบบโปร่งใส
            </h2>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              บันทึกผลการตรวจความสะอาดรายร้านค้า ติดตามแผนปรับปรุงแก้ไข
              สรุปกราฟวิเคราะห์ 5 ด้าน และส่งออกรายงาน Excel / PDF สำหรับผู้บริหารและคณะกรรมการ
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-white/15">
            {CLEANLINESS_CATEGORIES.map((cat, idx) => (
              <div key={cat.key} className="text-xs text-slate-200 leading-relaxed">
                <span className="font-mono text-emerald-300 mr-1.5">0{idx + 1}.</span>
                <span className="font-medium text-white">{cat.shortLabel}</span>
                <span className="text-slate-300"> — {cat.subtitle.split(' ')[0]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Authentication Form Column */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10 bg-white dark:bg-slate-900">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {mode === 'login' && 'เข้าสู่ระบบ'}
              {mode === 'register' && 'สมัครสมาชิกใหม่'}
              {mode === 'reset' && 'กู้คืนรหัสผ่าน'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {mode === 'login' &&
                'เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน หรือบัญชี Google เพื่อใช้งานตามสิทธิ์'}
              {mode === 'register' &&
                'ลงทะเบียนเข้าใช้งานระบบและระบุประเภทผู้ใช้งานที่ต้องการขอรับสิทธิ์'}
              {mode === 'reset' &&
                'ระบุอีเมลที่ใช้ลงทะเบียนเพื่อรับลิงก์ตั้งรหัสผ่านใหม่'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              สมัครสมาชิก
            </button>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs leading-relaxed flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {notice && (
            <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs leading-relaxed flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    ชื่อ-นามสกุล / ชื่อผู้ประกอบการ
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="เช่น นายสมชาย ใจดี"
                      maxLength={100}
                      required
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      ประเภทผู้ใช้งานที่ขอรับสิทธิ์
                    </label>
                    <select
                      value={requestedRole}
                      onChange={(e) => setRequestedRole(e.target.value as UserRole)}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((role) => (
                        <option key={role} value={role}>
                          {USER_ROLE_LABELS[role]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      เบอร์โทรศัพท์ติดต่อ
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="08X-XXX-XXXX"
                        maxLength={30}
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    สังกัด / แผนกวิชา / ชื่อร้านค้า
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="เช่น งานสวัสดิการนักเรียนนักศึกษา หรือ ล็อก 01 ร้านป้าศรี"
                    maxLength={120}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                อีเมล
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@swdtcmail.com"
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    รหัสผ่าน
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      ลืมรหัสผ่าน?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="อย่างน้อย 6 ตัวอักษร"
                    required
                    className="w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  ยืนยันรหัสผ่าน
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="กรอกรหัสผ่านอีกครั้ง"
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                  บัญชีใหม่จะเริ่มต้นในสิทธิ์ Vendor เพื่อความปลอดภัย และผู้ดูแลระบบ (Admin)
                  สามารถอนุมัติเปลี่ยนเป็น Evaluator / Committee / Admin ได้ทันที
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span>
                {submitting
                  ? 'กำลังดำเนินการ...'
                  : mode === 'login'
                  ? 'เข้าสู่ระบบ'
                  : mode === 'register'
                  ? 'สมัครสมาชิก'
                  : 'ส่งลิงก์กู้คืนรหัสผ่าน'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {mode === 'reset' ? (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full py-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 text-center"
            >
              กลับไปหน้าเข้าสู่ระบบ
            </button>
          ) : (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                <span className="shrink-0 mx-3 text-xs text-slate-400">หรือ</span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleLogin}
                className="w-full py-2.5 px-4 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2.5 whitespace-nowrap"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>เข้าสู่ระบบด้วย Google</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
