import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Edit3,
  Plus,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  CANTEEN_ZONES,
  CLEANLINESS_CATEGORIES,
  USER_ROLE_LABELS,
  VENDOR_CATEGORIES,
} from '../constants/standards';
import {
  adminUpdateUser,
  deleteCriterion,
  deleteVendor,
  saveCriterion,
  saveVendor,
  seedDefaultCriteria,
  seedDefaultVendors,
} from '../services/firestoreService';
import {
  AccountStatus,
  CanteenZone,
  CategoryKey,
  EvaluationCriterion,
  UserProfile,
  UserRole,
  VendorCategory,
  VendorStall,
} from '../types';

interface AdminManagementViewProps {
  profile: UserProfile;
  users: UserProfile[];
  vendors: VendorStall[];
  criteria: EvaluationCriterion[];
}

export function AdminManagementView({
  profile,
  users,
  vendors,
  criteria,
}: AdminManagementViewProps) {
  const [section, setSection] = useState<'vendors' | 'criteria' | 'users'>('vendors');
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Vendor Modal State
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<VendorStall | null>(null);
  const [vStallNumber, setVStallNumber] = useState('');
  const [vName, setVName] = useState('');
  const [vCategory, setVCategory] = useState<VendorCategory>('อาหารตามสั่ง');
  const [vZone, setVZone] = useState<CanteenZone>('โซน A');
  const [vOwnerName, setVOwnerName] = useState('');
  const [vOwnerUid, setVOwnerUid] = useState('');
  const [vActive, setVActive] = useState(true);

  // Criterion Modal State
  const [critModalOpen, setCritModalOpen] = useState(false);
  const [editingCrit, setEditingCrit] = useState<EvaluationCriterion | null>(null);
  const [cCategoryKey, setCCategoryKey] = useState<CategoryKey>('cat1');
  const [cCode, setCCode] = useState('');
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cMaxScore, setCMaxScore] = useState(5);
  const [cOrder, setCOrder] = useState(1);
  const [cActive, setCActive] = useState(true);

  // User Edit Modal State
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [uRole, setURole] = useState<UserRole>('Vendor');
  const [uStatus, setUStatus] = useState<AccountStatus>('active');
  const [uDepartment, setUDepartment] = useState('');
  const [uAssignedVendorId, setUAssignedVendorId] = useState('');

  const openVendorModal = (v?: VendorStall) => {
    if (v) {
      setEditingVendor(v);
      setVStallNumber(v.stallNumber);
      setVName(v.name);
      setVCategory(v.category);
      setVZone(v.zone);
      setVOwnerName(v.ownerName);
      setVOwnerUid(v.ownerUid || '');
      setVActive(v.isActive);
    } else {
      setEditingVendor(null);
      setVStallNumber(`ล็อก 0${vendors.length + 1}`);
      setVName('');
      setVCategory('อาหารตามสั่ง');
      setVZone('โซน A');
      setVOwnerName('');
      setVOwnerUid('');
      setVActive(true);
    }
    setVendorModalOpen(true);
  };

  const handleSaveVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveVendor(
        {
          id: editingVendor?.id || '',
          stallNumber: vStallNumber,
          name: vName,
          category: vCategory,
          zone: vZone,
          ownerName: vOwnerName,
          ownerUid: vOwnerUid,
          isActive: vActive,
          latestScore: editingVendor?.latestScore ?? 0,
          latestGrade: editingVendor?.latestGrade ?? 'ยังไม่ประเมิน',
        },
        !editingVendor
      );
      setVendorModalOpen(false);
      setNotice('บันทึกข้อมูลร้านค้าเรียบร้อยแล้ว');
    } finally {
      setBusy(false);
    }
  };

  const openCritModal = (c?: EvaluationCriterion) => {
    if (c) {
      setEditingCrit(c);
      setCCategoryKey(c.categoryKey);
      setCCode(c.code);
      setCTitle(c.title);
      setCDesc(c.description);
      setCMaxScore(c.maxScore);
      setCOrder(c.order);
      setCActive(c.isActive);
    } else {
      setEditingCrit(null);
      setCCategoryKey('cat1');
      setCCode('');
      setCTitle('');
      setCDesc('');
      setCMaxScore(5);
      setCOrder(criteria.length + 1);
      setCActive(true);
    }
    setCritModalOpen(true);
  };

  const handleSaveCriterion = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const catMeta =
        CLEANLINESS_CATEGORIES.find((x) => x.key === cCategoryKey) ??
        CLEANLINESS_CATEGORIES[0];
      await saveCriterion(
        {
          id: editingCrit?.id || '',
          categoryKey: cCategoryKey,
          categoryTitle: catMeta.title,
          code: cCode,
          title: cTitle,
          description: cDesc,
          maxScore: cMaxScore,
          order: cOrder,
          isActive: cActive,
        },
        !editingCrit
      );
      setCritModalOpen(false);
      setNotice('บันทึกเกณฑ์การประเมินเรียบร้อยแล้ว');
    } finally {
      setBusy(false);
    }
  };

  const openUserModal = (u: UserProfile) => {
    setEditingUser(u);
    setURole(u.role);
    setUStatus(u.status);
    setUDepartment(u.department || '');
    setUAssignedVendorId(u.assignedVendorId || '');
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setBusy(true);
    try {
      await adminUpdateUser(profile.uid, editingUser.uid, {
        role: uRole,
        status: uStatus,
        department: uDepartment,
        assignedVendorId: uAssignedVendorId,
        previousAssignedVendorId: editingUser.assignedVendorId,
      });
      setEditingUser(null);
      setNotice(`อัปเดตสิทธิ์ผู้ใช้งาน "${editingUser.displayName}" เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleSeedAll = async () => {
    setBusy(true);
    try {
      const [vCount, cCount] = await Promise.all([
        seedDefaultVendors(),
        seedDefaultCriteria(),
      ]);
      setNotice(
        `นำเข้าข้อมูลมาตรฐานสำเร็จ: ร้านค้าใหม่ ${vCount} ร้าน · เกณฑ์ประเมินใหม่ ${cCount} ข้อ`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            จัดการระบบ ร้านค้า เกณฑ์ประเมิน และสมาชิก
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            กำหนดสิทธิ์ผู้ใช้งาน 4 ประเภท ปรับแต่งเกณฑ์ 5 หมวดหมู่ และข้อมูลร้านค้าโรงอาหาร
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleSeedAll}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0 self-start"
        >
          <Database className="w-4 h-4 text-emerald-600" />
          เติมข้อมูลร้านค้าและเกณฑ์มาตรฐานเริ่มต้น
        </button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="text-xs underline">
            ปิด
          </button>
        </div>
      )}

      {/* Sub-Section Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSection('vendors')}
          className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
            section === 'vendors'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          ร้านค้าในโรงอาหาร ({vendors.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('criteria')}
          className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
            section === 'criteria'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          เกณฑ์การประเมิน 5 หมวด ({criteria.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('users')}
          className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
            section === 'users'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          สมาชิกและสิทธิ์ ({users.length})
        </button>
      </div>

      {/* Vendors Section */}
      {section === 'vendors' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
              <Store className="w-4 h-4 text-emerald-600" />
              <span>รายชื่อร้านค้าทั้งหมด</span>
            </div>
            <button
              type="button"
              onClick={() => openVendorModal()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มร้านค้าใหม่
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="text-left font-medium px-4 py-2.5">ล็อก</th>
                  <th className="text-left font-medium px-4 py-2.5">ชื่อร้านค้า</th>
                  <th className="text-left font-medium px-4 py-2.5">ประเภท / โซน</th>
                  <th className="text-left font-medium px-4 py-2.5">ผู้ประกอบการ</th>
                  <th className="text-right font-medium px-4 py-2.5">คะแนนล่าสุด</th>
                  <th className="text-left font-medium px-4 py-2.5">สถานะ</th>
                  <th className="text-right font-medium px-4 py-2.5">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {vendors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                      {v.stallNumber}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {v.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {v.category} · {v.zone}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                      {v.ownerName}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                      {v.latestGrade === 'ยังไม่ประเมิน'
                        ? 'ยังไม่ประเมิน'
                        : `${v.latestScore}% · ${v.latestGrade}`}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          v.isActive
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : 'text-slate-400'
                        }
                      >
                        {v.isActive ? 'เปิดจำหน่าย' : 'ปิดชั่วคราว'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openVendorModal(v)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 rounded-md"
                          aria-label="แก้ไขร้านค้า"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteVendor(v.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md"
                          aria-label="ลบร้านค้า"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Criteria Section */}
      {section === 'criteria' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              เกณฑ์การประเมินมาตรฐาน 5 หมวดหมู่
            </span>
            <button
              type="button"
              onClick={() => openCritModal()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มข้อเกณฑ์ใหม่
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {criteria.map((c) => (
              <div
                key={c.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {c.categoryTitle} · ข้อ {c.code} · คะแนนเต็ม{' '}
                    <span className="font-mono">{c.maxScore}</span> ·{' '}
                    {c.isActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {c.title}
                  </div>
                  {c.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {c.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openCritModal(c)}
                    className="p-1.5 text-slate-500 hover:text-emerald-700 rounded-md"
                    aria-label="แก้ไขเกณฑ์"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteCriterion(c.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md"
                    aria-label="ลบเกณฑ์"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users & Roles Section */}
      {section === 'users' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            <Users className="w-4 h-4 text-emerald-600" />
            <span>จัดการสมาชิกและอนุมัติสิทธิ์ 4 ประเภท</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="text-left font-medium px-4 py-2.5">ชื่อผู้ใช้งาน</th>
                  <th className="text-left font-medium px-4 py-2.5">สิทธิ์ปัจจุบัน</th>
                  <th className="text-left font-medium px-4 py-2.5">สิทธิ์ที่ขอรับ</th>
                  <th className="text-left font-medium px-4 py-2.5">สังกัด / ร้านที่ผูก</th>
                  <th className="text-left font-medium px-4 py-2.5">สถานะ</th>
                  <th className="text-right font-medium px-4 py-2.5">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => {
                  const linkedVendor = vendors.find((v) => v.id === u.assignedVendorId);
                  const hasPendingUpgrade = u.requestedRole !== u.role;

                  return (
                    <tr key={u.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {u.displayName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {u.department || 'ไม่ระบุสังกัด'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {USER_ROLE_LABELS[u.role]}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            hasPendingUpgrade
                              ? 'text-amber-700 dark:text-amber-400 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {USER_ROLE_LABELS[u.requestedRole]}
                          {hasPendingUpgrade ? ' (รอพิจารณา)' : ''}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {linkedVendor
                          ? `${linkedVendor.stallNumber} — ${linkedVendor.name}`
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            u.status === 'active'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600'
                          }
                        >
                          {u.status === 'active' ? 'ใช้งานปกติ' : 'ระงับสิทธิ์'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openUserModal(u)}
                          className="px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg"
                        >
                          กำหนดสิทธิ์
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Vendor Modal */}
      {vendorModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingVendor ? 'แก้ไขข้อมูลร้านค้า' : 'เพิ่มร้านค้าใหม่'}
              </h3>
              <button
                type="button"
                onClick={() => setVendorModalOpen(false)}
                className="p-1 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVendor} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium">หมายเลขล็อก</label>
                  <input
                    type="text"
                    value={vStallNumber}
                    onChange={(e) => setVStallNumber(e.target.value)}
                    required
                    maxLength={30}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium">โซน</label>
                  <select
                    value={vZone}
                    onChange={(e) => setVZone(e.target.value as CanteenZone)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {CANTEEN_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium">ชื่อร้านค้า</label>
                <input
                  type="text"
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  required
                  maxLength={120}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium">ประเภทร้าน</label>
                  <select
                    value={vCategory}
                    onChange={(e) => setVCategory(e.target.value as VendorCategory)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {VENDOR_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium">ชื่อผู้ประกอบการ</label>
                  <input
                    type="text"
                    value={vOwnerName}
                    onChange={(e) => setVOwnerName(e.target.value)}
                    required
                    maxLength={100}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={vActive}
                  onChange={(e) => setVActive(e.target.checked)}
                  className="accent-emerald-700"
                />
                <span>เปิดจำหน่ายอาหารตามปกติ</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVendorModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 rounded-lg"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Criterion Modal */}
      {critModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingCrit ? 'แก้ไขเกณฑ์การประเมิน' : 'เพิ่มเกณฑ์การประเมิน'}
              </h3>
              <button
                type="button"
                onClick={() => setCritModalOpen(false)}
                className="p-1 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCriterion} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1 col-span-2">
                  <label className="block text-xs font-medium">หมวดหมู่ (1-5)</label>
                  <select
                    value={cCategoryKey}
                    onChange={(e) => setCCategoryKey(e.target.value as CategoryKey)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {CLEANLINESS_CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium">รหัสข้อ</label>
                  <input
                    type="text"
                    value={cCode}
                    onChange={(e) => setCCode(e.target.value)}
                    placeholder="เช่น 1.5"
                    required
                    maxLength={20}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium">หัวข้อเกณฑ์การประเมิน</label>
                <input
                  type="text"
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  required
                  maxLength={200}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium">คำอธิบายแนวทางตรวจ</label>
                <textarea
                  rows={2}
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  maxLength={500}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium">คะแนนเต็ม</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={cMaxScore}
                    onChange={(e) => setCMaxScore(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium">ลำดับแสดงผล</label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={cOrder}
                    onChange={(e) => setCOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={cActive}
                  onChange={(e) => setCActive(e.target.checked)}
                  className="accent-emerald-700"
                />
                <span>เปิดใช้งานเกณฑ์ข้อนี้</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCritModalOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 rounded-lg"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Role Assignment Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">กำหนดสิทธิ์ผู้ใช้งาน</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
              <div className="font-semibold text-sm">{editingUser.displayName}</div>
              <div className="text-slate-500 dark:text-slate-400">
                สิทธิ์ที่ผู้ใช้ขอรับ: {USER_ROLE_LABELS[editingUser.requestedRole]}
              </div>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium">สิทธิ์การใช้งาน (Role)</label>
                <select
                  value={uRole}
                  onChange={(e) => setURole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((r) => (
                    <option key={r} value={r}>
                      {USER_ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>

              {uRole === 'Vendor' && (
                <div className="space-y-1">
                  <label className="block text-xs font-medium">
                    ผูกร้านค้าประจำผู้ประกอบการ
                  </label>
                  <select
                    value={uAssignedVendorId}
                    onChange={(e) => setUAssignedVendorId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">-- ยังไม่ผูกร้านค้า --</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.stallNumber} — {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-medium">สังกัด / หน่วยงาน</label>
                <input
                  type="text"
                  value={uDepartment}
                  onChange={(e) => setUDepartment(e.target.value)}
                  maxLength={120}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium">สถานะบัญชี</label>
                <select
                  value={uStatus}
                  onChange={(e) => setUStatus(e.target.value as AccountStatus)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="active">เปิดใช้งานปกติ (Active)</option>
                  <option value="suspended">ระงับการใช้งาน (Suspended)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-sm text-slate-600 rounded-lg"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                >
                  บันทึกสิทธิ์
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
