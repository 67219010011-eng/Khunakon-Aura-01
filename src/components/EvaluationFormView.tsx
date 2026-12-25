import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  CLEANLINESS_CATEGORIES,
  PRIORITY_OPTIONS,
  calculateGrade,
} from '../constants/standards';
import {
  approveEvaluationByCommittee,
  createEvaluation,
  createImprovementTask,
  deleteEvaluation,
} from '../services/firestoreService';
import {
  CategoryKey,
  CategoryScoresMap,
  CleanlinessEvaluation,
  EvaluationCriterion,
  ImprovementPriority,
  UserProfile,
  VendorStall,
} from '../types';
import { formatThaiDate, triggerPrintPdfReport } from '../utils/exportReports';

interface EvaluationFormViewProps {
  profile: UserProfile;
  vendors: VendorStall[];
  criteria: EvaluationCriterion[];
  evaluations: CleanlinessEvaluation[];
}

export function EvaluationFormView({
  profile,
  vendors,
  criteria,
  evaluations,
}: EvaluationFormViewProps) {
  const canCreateEvaluation = profile.role === 'Admin' || profile.role === 'Evaluator';
  const canCommitteeApprove = profile.role === 'Committee' || profile.role === 'Admin';
  const isVendorOnly = profile.role === 'Vendor' && profile.assignedVendorId;

  const activeVendors = vendors.filter((v) => v.isActive);
  const activeCriteria = criteria.filter((c) => c.isActive);

  const [subTab, setSubTab] = useState<'form' | 'history'>(
    canCreateEvaluation ? 'form' : 'history'
  );

  // Form state
  const [selectedVendorId, setSelectedVendorId] = useState<string>(
    activeVendors[0]?.id ?? ''
  );
  const [evaluationDate, setEvaluationDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [roundLabel, setRoundLabel] = useState<string>('ตรวจประเมินประจำเดือน');
  const [itemScores, setItemScores] = useState<Record<string, number>>({});
  const [summaryNote, setSummaryNote] = useState<string>('');
  const [createFollowUp, setCreateFollowUp] = useState<boolean>(false);
  const [followUpCategory, setFollowUpCategory] = useState<CategoryKey>('cat1');
  const [followUpTitle, setFollowUpTitle] = useState<string>('');
  const [followUpDesc, setFollowUpDesc] = useState<string>('');
  const [followUpPriority, setFollowUpPriority] =
    useState<ImprovementPriority>('ปานกลาง');
  const [followUpDueDate, setFollowUpDueDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });

  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // History filters & inspection detail modal
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [detailEval, setDetailEval] = useState<CleanlinessEvaluation | null>(null);
  const [committeeCommentInput, setCommitteeCommentInput] = useState('');
  const [approving, setApproving] = useState(false);

  const currentVendorId = selectedVendorId || activeVendors[0]?.id || '';
  const selectedVendor = vendors.find((v) => v.id === currentVendorId);

  const getItemScore = (c: EvaluationCriterion) =>
    itemScores[c.id] !== undefined ? itemScores[c.id] : c.maxScore;

  const computedScores = useMemo(() => {
    const catScores: CategoryScoresMap = {
      cat1: 0,
      cat2: 0,
      cat3: 0,
      cat4: 0,
      cat5: 0,
    };
    let total = 0;
    let maxTotal = 0;
    const finalItems: Record<string, number> = {};

    for (const cat of CLEANLINESS_CATEGORIES) {
      const catItems = activeCriteria.filter((c) => c.categoryKey === cat.key);
      let catEarned = 0;
      let catMax = 0;
      for (const item of catItems) {
        const val =
          itemScores[item.id] !== undefined ? itemScores[item.id] : item.maxScore;
        finalItems[item.id] = val;
        catEarned += val;
        catMax += item.maxScore;
      }
      catScores[cat.key] = catMax > 0 ? Math.round((catEarned / catMax) * 1000) / 10 : 0;
      total += catEarned;
      maxTotal += catMax;
    }

    const percentage = maxTotal > 0 ? Math.round((total / maxTotal) * 1000) / 10 : 0;
    return {
      catScores,
      total,
      maxTotal,
      percentage,
      grade: calculateGrade(percentage),
      finalItems,
    };
  }, [activeCriteria, itemScores]);

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedbackMsg(null);

    if (!selectedVendor) {
      setErrorMsg('กรุณาเลือกร้านค้าที่ต้องการประเมิน');
      return;
    }
    if (activeCriteria.length === 0) {
      setErrorMsg('ยังไม่มีเกณฑ์การประเมิน กรุณาให้ผู้ดูแลระบบเพิ่มเกณฑ์ก่อน');
      return;
    }

    setSaving(true);
    try {
      const evalId = await createEvaluation({
        vendor: selectedVendor,
        evaluatorUid: profile.uid,
        evaluatorName: profile.displayName,
        evaluatorRole:
          profile.role === 'Admin' || profile.role === 'Committee'
            ? profile.role
            : 'Evaluator',
        evaluationDate,
        roundLabel,
        categoryScores: computedScores.catScores,
        itemScores: computedScores.finalItems,
        totalScore: computedScores.total,
        maxPossibleScore: computedScores.maxTotal,
        percentage: computedScores.percentage,
        summaryNote,
      });

      if (createFollowUp && followUpTitle.trim() && followUpDesc.trim()) {
        await createImprovementTask({
          evaluationId: evalId,
          vendor: selectedVendor,
          categoryKey: followUpCategory,
          issueTitle: followUpTitle,
          issueDescription: followUpDesc,
          priority: followUpPriority,
          dueDate: followUpDueDate,
          createdByUid: profile.uid,
          createdByName: profile.displayName,
        });
      }

      setFeedbackMsg(
        `บันทึกผลการประเมิน "${selectedVendor.name}" (${computedScores.percentage}% · ${computedScores.grade}) เรียบร้อยแล้ว`
      );
      setItemScores({});
      setSummaryNote('');
      setCreateFollowUp(false);
      setFollowUpTitle('');
      setFollowUpDesc('');
      setSubTab('history');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถบันทึกการประเมินได้');
    } finally {
      setSaving(false);
    }
  };

  const filteredEvaluations = evaluations.filter((ev) => {
    if (isVendorOnly && ev.vendorId !== profile.assignedVendorId) return false;
    if (gradeFilter !== 'all' && ev.grade !== gradeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        ev.vendorName.toLowerCase().includes(q) ||
        ev.stallNumber.toLowerCase().includes(q) ||
        ev.roundLabel.toLowerCase().includes(q) ||
        ev.evaluatorName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCommitteeApprove = async () => {
    if (!detailEval) return;
    setApproving(true);
    try {
      await approveEvaluationByCommittee({
        evaluationId: detailEval.id,
        approverUid: profile.uid,
        approverName: profile.displayName,
        committeeComment: committeeCommentInput || 'รับรองผลการประเมินตามมาตรฐาน',
      });
      setDetailEval({
        ...detailEval,
        committeeApproved: true,
        committeeApproverName: profile.displayName,
        committeeComment: committeeCommentInput || 'รับรองผลการประเมินตามมาตรฐาน',
      });
      setCommitteeCommentInput('');
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            ระบบประเมินมาตรฐานความสะอาด 5 หมวดหมู่
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            บันทึกคะแนนตรวจประเมินรายร้านค้า ตรวจสอบประวัติย้อนหลัง และรับรองผลโดยคณะกรรมการ
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0 self-start">
          {canCreateEvaluation && (
            <button
              type="button"
              onClick={() => setSubTab('form')}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                subTab === 'form'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              แบบประเมินใหม่
            </button>
          )}
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'history'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            ประวัติการประเมิน ({filteredEvaluations.length})
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-sm flex items-center gap-2 no-print">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm no-print">
          {errorMsg}
        </div>
      )}

      {subTab === 'form' && canCreateEvaluation ? (
        <form onSubmit={handleSaveEvaluation} className="space-y-6 no-print">
          {/* Metadata Selection + Live Score Banner */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  เลือกร้านค้าที่รับการประเมิน
                </label>
                <select
                  value={currentVendorId}
                  onChange={(e) => setSelectedVendorId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  {activeVendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.stallNumber} — {v.name} ({v.ownerName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  วันที่ประเมิน
                </label>
                <input
                  type="date"
                  value={evaluationDate}
                  onChange={(e) => setEvaluationDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  รอบการประเมิน / ภาคเรียน
                </label>
                <input
                  type="text"
                  value={roundLabel}
                  onChange={(e) => setRoundLabel(e.target.value)}
                  placeholder="เช่น ภาคเรียนที่ 2/2569 - รอบตรวจประจำเดือน"
                  maxLength={80}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                สรุปคะแนนรวมแบบเรียลไทม์
              </div>
              <div className="flex items-baseline gap-3 my-2">
                <span className="text-3xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {computedScores.percentage}%
                </span>
                <span className="text-sm font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  ({computedScores.total}/{computedScores.maxTotal} คะแนน)
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300">
                ระดับมาตรฐาน:{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {computedScores.grade}
                </span>{' '}
                · {computedScores.percentage >= 80 ? 'ผ่านเกณฑ์ (≥80%)' : 'ต้องปรับปรุง (<80%)'}
              </div>
            </div>
          </div>

          {/* 5 Cleanliness Categories */}
          <div className="space-y-4">
            {CLEANLINESS_CATEGORIES.map((cat) => {
              const catItems = activeCriteria.filter((c) => c.categoryKey === cat.key);
              const catScorePct = computedScores.catScores[cat.key];
              return (
                <div
                  key={cat.key}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {cat.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {cat.subtitle}
                      </p>
                    </div>
                    <div className="text-sm font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                      หมวดนี้ {catScorePct}%
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {catItems.map((item) => {
                      const val = getItemScore(item);
                      const scoreChoices = Array.from(
                        { length: item.maxScore + 1 },
                        (_, idx) => idx
                      );

                      return (
                        <div
                          key={item.id}
                          className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="space-y-0.5 max-w-2xl">
                            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              <span className="font-mono text-emerald-700 dark:text-emerald-400 mr-2">
                                {item.code}
                              </span>
                              {item.title}
                            </div>
                            {item.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {scoreChoices.map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() =>
                                  setItemScores((prev) => ({ ...prev, [item.id]: n }))
                                }
                                className={`w-9 h-9 text-xs font-mono font-semibold rounded-lg border transition-colors ${
                                  val === n
                                    ? 'bg-emerald-700 border-emerald-700 text-white'
                                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                              >
                                {n}
                              </button>
                            ))}
                            <span className="text-xs font-mono text-slate-400 ml-1">
                              /{item.maxScore}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                    {catItems.length === 0 && (
                      <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                        ไม่มีข้อคำถามที่เปิดใช้งานในหมวดนี้
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Note + Optional Follow-up Action Item */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                ข้อสังเกตและคำแนะนำเพิ่มเติมจากการตรวจประเมิน
              </label>
              <textarea
                rows={3}
                value={summaryNote}
                onChange={(e) => setSummaryNote(e.target.value)}
                maxLength={1000}
                placeholder="บันทึกจุดเด่นหรือประเด็นที่ควรปรับปรุงเพิ่มเติม..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={createFollowUp}
                  onChange={(e) => setCreateFollowUp(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-700"
                />
                <Wrench className="w-4 h-4 text-amber-600" />
                <span>สร้างรายการติดตามการปรับปรุงความสะอาดพร้อมกันทันที</span>
              </label>

              {createFollowUp && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-1">
                    <label className="block text-xs text-slate-600 dark:text-slate-400">
                      หมวดหมู่ที่ต้องปรับปรุง
                    </label>
                    <select
                      value={followUpCategory}
                      onChange={(e) => setFollowUpCategory(e.target.value as CategoryKey)}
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
                    <label className="block text-xs text-slate-600 dark:text-slate-400">
                      ระดับความเร่งด่วน
                    </label>
                    <select
                      value={followUpPriority}
                      onChange={(e) =>
                        setFollowUpPriority(e.target.value as ImprovementPriority)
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
                  <div className="space-y-1">
                    <label className="block text-xs text-slate-600 dark:text-slate-400">
                      กำหนดส่งผลการแก้ไข
                    </label>
                    <input
                      type="date"
                      value={followUpDueDate}
                      onChange={(e) => setFollowUpDueDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-3">
                    <label className="block text-xs text-slate-600 dark:text-slate-400">
                      หัวข้อที่ต้องแก้ไข
                    </label>
                    <input
                      type="text"
                      value={followUpTitle}
                      onChange={(e) => setFollowUpTitle(e.target.value)}
                      placeholder="เช่น เปลี่ยนตะแกรงดักเศษอาหารและทำความสะอาดบ่อดักไขมัน"
                      maxLength={200}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-3">
                    <label className="block text-xs text-slate-600 dark:text-slate-400">
                      รายละเอียดคำแนะนำการปรับปรุง
                    </label>
                    <textarea
                      rows={2}
                      value={followUpDesc}
                      onChange={(e) => setFollowUpDesc(e.target.value)}
                      placeholder="ระบุแนวทางการแก้ไขให้ได้มาตรฐาน..."
                      maxLength={1000}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <ClipboardCheck className="w-4 h-4" />
                {saving ? 'กำลังบันทึก...' : 'บันทึกผลการประเมิน'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* History List */
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 no-print">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อร้าน ล็อก รอบการประเมิน หรือผู้ตรวจ..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
              {['all', 'ดีมาก', 'ดี', 'พอใช้', 'ต้องปรับปรุง'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    gradeFilter === g
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {g === 'all' ? 'ทั้งหมด' : g}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden no-print">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">วันที่</th>
                    <th className="text-left font-medium px-4 py-3">ร้านค้า</th>
                    <th className="text-right font-medium px-3 py-3">ม.1</th>
                    <th className="text-right font-medium px-3 py-3">ม.2</th>
                    <th className="text-right font-medium px-3 py-3">ม.3</th>
                    <th className="text-right font-medium px-3 py-3">ม.4</th>
                    <th className="text-right font-medium px-3 py-3">ม.5</th>
                    <th className="text-right font-medium px-4 py-3">รวม (%)</th>
                    <th className="text-left font-medium px-4 py-3">การรับรอง</th>
                    <th className="text-right font-medium px-4 py-3">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredEvaluations.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 text-xs font-mono whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {formatThaiDate(ev.evaluationDate)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {ev.vendorName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {ev.stallNumber} · {ev.roundLabel}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-xs">
                        {ev.categoryScores.cat1}%
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-xs">
                        {ev.categoryScores.cat2}%
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-xs">
                        {ev.categoryScores.cat3}%
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-xs">
                        {ev.categoryScores.cat4}%
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-xs">
                        {ev.categoryScores.cat5}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                        <span
                          className={
                            ev.passed
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }
                        >
                          {ev.percentage}% · {ev.grade}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {ev.committeeApproved ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            รับรองแล้ว
                          </span>
                        ) : (
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            รอคณะกรรมการ
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailEval(ev)}
                            className="px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-md"
                          >
                            รายละเอียด
                          </button>
                          {profile.role === 'Admin' && (
                            <button
                              type="button"
                              onClick={() => {
                                void deleteEvaluation(ev.id);
                              }}
                              aria-label="ลบผลประเมิน"
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredEvaluations.length === 0 && (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                      >
                        ไม่พบข้อมูลการประเมินที่ตรงกับเงื่อนไข
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Inspection Detail + Committee Approval + Print Modal */}
      {detailEval && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full p-6 space-y-5 my-8">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ใบรายงานผลการประเมินมาตรฐานความสะอาดโรงอาหาร
                </p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {detailEval.stallNumber} — {detailEval.vendorName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  วันที่ {formatThaiDate(detailEval.evaluationDate)} · {detailEval.roundLabel} ·
                  ผู้ตรวจ {detailEval.evaluatorName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailEval(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg no-print"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">คะแนนรวม</div>
                <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {detailEval.percentage}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500 dark:text-slate-400">คะแนนดิบ</div>
                <div className="text-xl font-bold font-mono tabular-nums">
                  {detailEval.totalScore}/{detailEval.maxPossibleScore}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 col-span-2 sm:col-span-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">ระดับมาตรฐาน</div>
                <div className="text-xl font-bold text-slate-900 dark:text-white">
                  {detailEval.grade}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                ผลคะแนนแยกตาม 5 หมวดหมู่
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                {CLEANLINESS_CATEGORIES.map((cat) => (
                  <div
                    key={cat.key}
                    className="px-3.5 py-2.5 flex items-center justify-between text-xs sm:text-sm"
                  >
                    <span className="text-slate-700 dark:text-slate-200">{cat.title}</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {detailEval.categoryScores[cat.key]}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {detailEval.summaryNote && (
              <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-lg">
                <span className="font-semibold">หมายเหตุผู้ประเมิน: </span>
                {detailEval.summaryNote}
              </div>
            )}

            {/* Committee Approval Section */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              {detailEval.committeeApproved ? (
                <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    รับรองผลโดยคณะกรรมการ: {detailEval.committeeApproverName}
                  </div>
                  <p>{detailEval.committeeComment}</p>
                </div>
              ) : canCommitteeApprove ? (
                <div className="space-y-2.5 no-print">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    ความเห็นคณะกรรมการตรวจสอบและรับรองผลการประเมิน
                  </label>
                  <input
                    type="text"
                    value={committeeCommentInput}
                    onChange={(e) => setCommitteeCommentInput(e.target.value)}
                    placeholder="ระบุข้อเสนอแนะหรือข้อความรับรอง..."
                    maxLength={1000}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    disabled={approving}
                    onClick={handleCommitteeApprove}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {approving ? 'กำลังรับรอง...' : 'รับรองผลการประเมิน (Committee)'}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  สถานะ: รอคณะกรรมการตรวจสอบและรับรองผล
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={triggerPrintPdfReport}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Printer className="w-4 h-4" />
                พิมพ์ / บันทึก PDF
              </button>
              <button
                type="button"
                onClick={() => setDetailEval(null)}
                className="px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
