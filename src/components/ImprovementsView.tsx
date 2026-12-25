import React, { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  CLEANLINESS_CATEGORIES,
  IMPROVEMENT_STATUS_LABELS,
  PRIORITY_OPTIONS,
} from '../constants/standards';
import {
  createImprovementTask,
  deleteImprovement,
  updateImprovementByReviewer,
  updateImprovementByVendor,
} from '../services/firestoreService';
import {
  CategoryKey,
  ImprovementPriority,
  ImprovementStatus,
  ImprovementTask,
  UserProfile,
  VendorStall,
} from '../types';
import { formatThaiDate } from '../utils/exportReports';

interface ImprovementsViewProps {
  profile: UserProfile;
  vendors: VendorStall[];
  improvements: ImprovementTask[];
}

export function ImprovementsView({
  profile,
  vendors,
  improvements,
}: ImprovementsViewProps) {
  const canCreate =
    profile.role === 'Admin' ||
    profile.role === 'Evaluator' ||
    profile.role === 'Committee';
  const isVendorUser = profile.role === 'Vendor';
  const isVendorScoped = isVendorUser && Boolean(profile.assignedVendorId);

  const [statusFilter, setStatusFilter] = useState<'all' | ImprovementStatus>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create form
  const [vendorId, setVendorId] = useState(vendors[0]?.id ?? '');
  const [categoryKey, setCategoryKey] = useState<CategoryKey>('cat1');
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [priority, setPriority] = useState<ImprovementPriority>('ปานกลาง');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [submitting, setSubmitting] = useState(false);

  // Active task drawer/modal for Vendor response or Reviewer verification
  const [activeTask, setActiveTask] = useState<ImprovementTask | null>(null);
  const [vendorResponseInput, setVendorResponseInput] = useState('');
  const [vendorStatusChoice, setVendorStatusChoice] = useState<'in_progress' | 'submitted'>(
    'submitted'
  );
  const [reviewerNoteInput, setReviewerNoteInput] = useState('');
  const [reviewerStatusChoice, setReviewerStatusChoice] =
    useState<ImprovementStatus>('verified');

  const scopedItems = improvements.filter((item) => {
    if (isVendorScoped && item.vendorId !== profile.assignedVendorId) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    return true;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetVendor = vendors.find((v) => v.id === (vendorId || vendors[0]?.id));
    if (!targetVendor || !issueTitle.trim() || !issueDescription.trim()) return;

    setSubmitting(true);
    try {
      await createImprovementTask({
        evaluationId: '',
        vendor: targetVendor,
        categoryKey,
        issueTitle,
        issueDescription,
        priority,
        dueDate,
        createdByUid: profile.uid,
        createdByName: profile.displayName,
      });
      setShowCreateModal(false);
      setIssueTitle('');
      setIssueDescription('');
    } finally {
      setSubmitting(false);
    }
  };

  const openTaskAction = (task: ImprovementTask) => {
    setActiveTask(task);
    setVendorResponseInput(task.vendorResponse || '');
    setVendorStatusChoice(task.status === 'in_progress' ? 'in_progress' : 'submitted');
    setReviewerNoteInput(task.verificationNote || '');
    setReviewerStatusChoice('verified');
  };

  const handleVendorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask) return;
    setSubmitting(true);
    try {
      await updateImprovementByVendor({
        improvementId: activeTask.id,
        status: vendorStatusChoice,
        vendorResponse: vendorResponseInput,
      });
      setActiveTask(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask) return;
    setSubmitting(true);
    try {
      await updateImprovementByReviewer({
        improvementId: activeTask.id,
        status: reviewerStatusChoice,
        verifiedByUid: profile.uid,
        verifiedByName: profile.displayName,
        verificationNote:
          reviewerNoteInput || 'ตรวจสอบผลการปรับปรุงเรียบร้อย ผ่านมาตรฐานความสะอาด',
        priority: activeTask.priority,
        dueDate: activeTask.dueDate,
      });
      setActiveTask(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            ติดตามการปรับปรุงมาตรฐานความสะอาด
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            แจ้งจุดบกพร่อง ให้ร้านค้ารายงานผลการแก้ไข และตรวจรับรองผลจนปิดงาน
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <Plus className="w-4 h-4" />
            เพิ่มรายการติดตามปรับปรุง
          </button>
        )}
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto w-fit max-w-full">
        {(['all', 'pending', 'in_progress', 'submitted', 'verified'] as const).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {st === 'all' ? 'ทั้งหมด' : IMPROVEMENT_STATUS_LABELS[st]}
            </button>
          )
        )}
      </div>

      {/* Tasks List */}
      <div className="grid grid-cols-1 gap-4">
        {scopedItems.map((task) => {
          const vendorObj = vendors.find((v) => v.id === task.vendorId);
          const canThisVendorReply =
            isVendorUser &&
            task.status !== 'verified' &&
            (profile.assignedVendorId === task.vendorId ||
              vendorObj?.ownerUid === profile.uid);

          const canThisReviewerVerify =
            canCreate && (task.status !== 'verified' || profile.role === 'Admin');

          const statusColor =
            task.status === 'verified'
              ? 'text-emerald-700 dark:text-emerald-400'
              : task.status === 'submitted'
              ? 'text-sky-700 dark:text-sky-400'
              : task.status === 'in_progress'
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-rose-700 dark:text-rose-400';

          return (
            <div
              key={task.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {task.stallNumber} · {task.vendorName} ·{' '}
                    {CLEANLINESS_CATEGORIES.find((c) => c.key === task.categoryKey)
                      ?.shortLabel || task.categoryTitle}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {task.issueTitle}
                  </h3>
                </div>

                <div className="flex items-center gap-3 text-xs whitespace-nowrap shrink-0">
                  <span className="text-slate-600 dark:text-slate-300">
                    เร่งด่วน: <strong>{task.priority}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${statusColor}`}>
                    {IMPROVEMENT_STATUS_LABELS[task.status]}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {task.issueDescription}
              </p>

              {task.vendorResponse && (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                  <span className="font-semibold">คำชี้แจง/การแก้ไขจากร้านค้า: </span>
                  {task.vendorResponse}
                </div>
              )}

              {task.verificationNote && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
                  <span className="font-semibold">
                    ผลการตรวจรับรอง ({task.verifiedByName}):{' '}
                  </span>
                  {task.verificationNote}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  แจ้งโดย {task.createdByName} · กำหนดส่ง {formatThaiDate(task.dueDate)}
                </div>

                <div className="flex items-center gap-2">
                  {canThisVendorReply && (
                    <button
                      type="button"
                      onClick={() => openTaskAction(task)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                    >
                      <Send className="w-3.5 h-3.5" />
                      ส่งผลการปรับปรุง
                    </button>
                  )}

                  {canThisReviewerVerify && (
                    <button
                      type="button"
                      onClick={() => openTaskAction(task)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      อัปเดต / ตรวจรับรองผล
                    </button>
                  )}

                  {profile.role === 'Admin' && (
                    <button
                      type="button"
                      onClick={() => void deleteImprovement(task.id)}
                      aria-label="ลบรายการติดตาม"
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {scopedItems.length === 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
            <Wrench className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              ไม่มีรายการติดตามการปรับปรุงในสถานะนี้
            </p>
          </div>
        )}
      </div>

      {/* Create Improvement Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                สร้างรายการติดตามการปรับปรุง
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  ร้านค้า
                </label>
                <select
                  value={vendorId || vendors[0]?.id || ''}
                  onChange={(e) => setVendorId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.stallNumber} — {v.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    หมวดหมู่
                  </label>
                  <select
                    value={categoryKey}
                    onChange={(e) => setCategoryKey(e.target.value as CategoryKey)}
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
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    ความเร่งด่วน
                  </label>
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as ImprovementPriority)
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  กำหนดแล้วเสร็จ
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  หัวข้อประเด็นที่ต้องแก้ไข
                </label>
                <input
                  type="text"
                  value={issueTitle}
                  onChange={(e) => setIssueTitle(e.target.value)}
                  maxLength={200}
                  required
                  placeholder="เช่น ติดตั้งฝาปิดถังขยะแบบเท้าเหยียบ"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  รายละเอียดคำแนะนำ
                </label>
                <textarea
                  rows={3}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  maxLength={1000}
                  required
                  placeholder="ระบุขั้นตอนหรือมาตรฐานที่ต้องแก้ไข..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                >
                  {submitting ? 'กำลังบันทึก...' : 'บันทึกรายการ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Action Modal (Vendor Response or Reviewer Verification) */}
      {activeTask && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isVendorUser ? 'รายงานผลการปรับปรุงร้านค้า' : 'ตรวจรับรองผลการปรับปรุง'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveTask(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
              <div className="font-semibold text-slate-900 dark:text-white">
                {activeTask.issueTitle}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                {activeTask.stallNumber} · {activeTask.vendorName}
              </div>
            </div>

            {isVendorUser ? (
              <form onSubmit={handleVendorSubmit} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    สถานะการดำเนินการ
                  </label>
                  <select
                    value={vendorStatusChoice}
                    onChange={(e) =>
                      setVendorStatusChoice(
                        e.target.value as 'in_progress' | 'submitted'
                      )
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="in_progress">กำลังดำเนินการแก้ไข</option>
                    <option value="submitted">แก้ไขเสร็จสิ้น (ส่งให้ผู้ประเมินตรวจ)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    รายละเอียดสิ่งที่ร้านค้าได้ปรับปรุงแก้ไข
                  </label>
                  <textarea
                    rows={3}
                    value={vendorResponseInput}
                    onChange={(e) => setVendorResponseInput(e.target.value)}
                    required
                    maxLength={1000}
                    placeholder="เช่น เปลี่ยนถังขยะแบบมีฝาปิดเรียบร้อยแล้ว พร้อมทำความสะอาดบ่อดักไขมัน..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTask(null)}
                    className="px-4 py-2 text-sm text-slate-600 rounded-lg"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    ส่งผลแก้ไข
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleReviewerSubmit} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    สถานะผลการตรวจสอบ
                  </label>
                  <select
                    value={reviewerStatusChoice}
                    onChange={(e) =>
                      setReviewerStatusChoice(e.target.value as ImprovementStatus)
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="verified">ตรวจรับรองผ่านแล้ว (ปิดงาน)</option>
                    <option value="in_progress">ส่งกลับให้แก้ไขเพิ่มเติม</option>
                    <option value="pending">รอดำเนินการ</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    บันทึกผลการตรวจรับรอง
                  </label>
                  <textarea
                    rows={3}
                    value={reviewerNoteInput}
                    onChange={(e) => setReviewerNoteInput(e.target.value)}
                    maxLength={1000}
                    placeholder="ระบุผลการตรวจหน้างาน..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTask(null)}
                    className="px-4 py-2 text-sm text-slate-600 rounded-lg"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    บันทึกผลการตรวจสอบ
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
