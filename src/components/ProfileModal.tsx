import React, { useState } from 'react';
import { CheckCircle2, MailCheck, X } from 'lucide-react';
import { USER_ROLE_LABELS } from '../constants/standards';
import { useAuth } from '../context/AuthContext';
import { updateOwnProfile } from '../services/firestoreService';
import { UserRole } from '../types';

export function ProfileModal({ onClose }: { onClose: () => void }) {
  const {
    firebaseUser,
    profile,
    privateInfo,
    resendVerification,
    refreshPrivateInfo,
  } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [requestedRole, setRequestedRole] = useState<UserRole>(
    profile?.requestedRole ?? 'Vendor'
  );
  const [department, setDepartment] = useState(profile?.department ?? '');
  const [phone, setPhone] = useState(privateInfo?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!profile || !firebaseUser) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateOwnProfile(profile.uid, {
        displayName,
        requestedRole,
        department,
        phone,
        email: firebaseUser.email || privateInfo?.email || '',
      });
      await refreshPrivateInfo();
      setNotice('บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
    } finally {
      setSaving(false);
    }
  };

  const handleSendVerify = async () => {
    await resendVerification();
    setNotice('ส่งอีเมลยืนยันตัวตนไปยังกล่องข้อความของคุณแล้ว');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            ข้อมูลบัญชีผู้ใช้งาน
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {notice && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
          <div>
            อีเมล: <span className="font-mono">{firebaseUser.email}</span>{' '}
            {firebaseUser.emailVerified ? (
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                (ยืนยันแล้ว)
              </span>
            ) : (
              <button
                type="button"
                onClick={handleSendVerify}
                className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 underline ml-1"
              >
                <MailCheck className="w-3.5 h-3.5" />
                ส่งอีเมลยืนยัน
              </button>
            )}
          </div>
          <div>
            สิทธิ์ปัจจุบัน: <strong>{USER_ROLE_LABELS[profile.role]}</strong>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div className="space-y-1">
            <label className="block text-xs font-medium">ชื่อ-นามสกุล</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              maxLength={100}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium">สังกัด / แผนก / ร้านค้า</label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              maxLength={120}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium">เบอร์โทรศัพท์</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={30}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium">
              สิทธิ์ที่ต้องการขอปรับเปลี่ยน (ให้ Admin อนุมัติ)
            </label>
            <select
              value={requestedRole}
              onChange={(e) => setRequestedRole(e.target.value as UserRole)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((r) => (
                <option key={r} value={r}>
                  {USER_ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 rounded-lg"
            >
              ปิด
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
            >
              {saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
