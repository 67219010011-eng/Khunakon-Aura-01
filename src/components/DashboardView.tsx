import React from 'react';
import {
  ClipboardCheck,
  FileSpreadsheet,
  Printer,
  Store,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import {
  CLEANLINESS_CATEGORIES,
  IMPROVEMENT_STATUS_LABELS,
} from '../constants/standards';
import {
  AppTab,
  CategoryScoresMap,
  CleanlinessEvaluation,
  ImprovementTask,
  UserProfile,
  VendorStall,
} from '../types';
import {
  exportCanteenExcelReport,
  formatThaiDate,
  triggerPrintPdfReport,
} from '../utils/exportReports';
import {
  CategoryBarChart,
  EvaluationTrendChart,
  RadarHygieneChart,
  VendorComparisonChart,
} from './Charts';

interface DashboardViewProps {
  profile: UserProfile;
  vendors: VendorStall[];
  evaluations: CleanlinessEvaluation[];
  improvements: ImprovementTask[];
  onNavigate: (tab: AppTab) => void;
}

export function DashboardView({
  profile,
  vendors,
  evaluations,
  improvements,
  onNavigate,
}: DashboardViewProps) {
  const isVendorOnly = profile.role === 'Vendor' && profile.assignedVendorId;
  const scopedVendors = isVendorOnly
    ? vendors.filter((v) => v.id === profile.assignedVendorId)
    : vendors;
  const scopedEvals = isVendorOnly
    ? evaluations.filter((e) => e.vendorId === profile.assignedVendorId)
    : evaluations;
  const scopedImprovements = isVendorOnly
    ? improvements.filter((i) => i.vendorId === profile.assignedVendorId)
    : improvements;

  const evaluatedVendors = scopedVendors.filter((v) => v.latestGrade !== 'ยังไม่ประเมิน');
  const avgScore =
    scopedEvals.length > 0
      ? Math.round(
          (scopedEvals.reduce((sum, ev) => sum + ev.percentage, 0) / scopedEvals.length) *
            10
        ) / 10
      : 0;

  const passedCount = scopedEvals.filter((e) => e.passed).length;
  const passRate =
    scopedEvals.length > 0 ? Math.round((passedCount / scopedEvals.length) * 100) : 0;

  const openImprovements = scopedImprovements.filter((i) => i.status !== 'verified');

  const avgCategoryScores: CategoryScoresMap = {
    cat1: 0,
    cat2: 0,
    cat3: 0,
    cat4: 0,
    cat5: 0,
  };
  if (scopedEvals.length > 0) {
    for (const cat of CLEANLINESS_CATEGORIES) {
      const total = scopedEvals.reduce(
        (sum, ev) => sum + (ev.categoryScores?.[cat.key] ?? 0),
        0
      );
      avgCategoryScores[cat.key] = Math.round((total / scopedEvals.length) * 10) / 10;
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            ภาพรวมมาตรฐานความสะอาดโรงอาหาร
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isVendorOnly
              ? 'ข้อมูลคะแนนและติดตามการปรับปรุงเฉพาะร้านค้าของคุณ'
              : 'สรุปผลการตรวจประเมิน 5 หมวดหมู่มาตรฐานกรมอนามัย วิทยาลัยเทคนิคสว่างแดนดิน'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {(profile.role === 'Admin' || profile.role === 'Evaluator') && (
            <button
              type="button"
              onClick={() => onNavigate('evaluate')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="w-4 h-4" />
              ประเมินร้านค้าใหม่
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              exportCanteenExcelReport({
                vendors: scopedVendors,
                evaluations: scopedEvals,
                improvements: scopedImprovements,
              })
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            ส่งออก Excel
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('reports');
              setTimeout(() => triggerPrintPdfReport(), 250);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            พิมพ์ PDF
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>ร้านค้าในระบบ</span>
            <Store className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {scopedVendors.length} ร้าน
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ประเมินแล้ว {evaluatedVendors.length} ร้าน · เปิดจำหน่าย{' '}
            {scopedVendors.filter((v) => v.isActive).length} ร้าน
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>คะแนนความสะอาดเฉลี่ย</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {avgScore}%
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            จากผลประเมินทั้งหมด {scopedEvals.length} ครั้ง
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>อัตราผ่านเกณฑ์มาตรฐาน</span>
            <ClipboardCheck className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {passRate}%
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ผ่านเกณฑ์ ≥ 80% จำนวน {passedCount}/{scopedEvals.length} ครั้ง
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>รายการรอปรับปรุงแก้ไข</span>
            <Wrench className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {openImprovements.length} รายการ
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ส่งผลแล้วรอตรวจ {scopedImprovements.filter((i) => i.status === 'submitted').length}{' '}
            รายการ
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                คะแนนเฉลี่ยรายหมวดหมู่ (5 หมวดมาตรฐาน)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                เปรียบเทียบกับเกณฑ์มาตรฐานขั้นต่ำ 80% ของกรมอนามัย
              </p>
            </div>
          </div>
          <CategoryBarChart scores={avgCategoryScores} />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              สมดุลมาตรฐานสุขาภิบาล 5 ด้าน
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              จุดที่ต่ำกว่าเส้นประควรวางแผนปรับปรุงเร่งด่วน
            </p>
          </div>
          <RadarHygieneChart scores={avgCategoryScores} />
        </div>
      </div>

      {/* Vendor Ranking & Trend Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              อันดับคะแนนความสะอาดรายร้านค้าล่าสุด
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('evaluate')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              ดูประวัติทั้งหมด
            </button>
          </div>
          <VendorComparisonChart vendors={scopedVendors} />
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                แนวโน้มผลการประเมินล่าสุด
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ย้อนหลังสูงสุด 10 ครั้งล่าสุด
              </p>
            </div>
          </div>
          <EvaluationTrendChart evaluations={scopedEvals} />
        </div>
      </div>

      {/* Recent Evaluations & Open Improvements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              รายการประเมินล่าสุด
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('evaluate')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              จัดการประเมิน
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="text-left font-medium px-4 py-2.5">วันที่</th>
                  <th className="text-left font-medium px-4 py-2.5">ร้านค้า</th>
                  <th className="text-right font-medium px-4 py-2.5">คะแนน</th>
                  <th className="text-left font-medium px-4 py-2.5">ผลประเมิน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {scopedEvals.slice(0, 5).map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 text-xs font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatThaiDate(ev.evaluationDate)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {ev.vendorName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {ev.stallNumber} · ผู้ตรวจ {ev.evaluatorName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {ev.percentage}%
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          ev.passed
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : 'text-rose-700 dark:text-rose-400 font-medium'
                        }
                      >
                        {ev.grade} · {ev.committeeApproved ? 'รับรองแล้ว' : 'รอรับรอง'}
                      </span>
                    </td>
                  </tr>
                ))}
                {scopedEvals.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      ยังไม่มีประวัติการประเมินในระบบ
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              งานติดตามการปรับปรุงที่ยังไม่ปิด
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('improvements')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              ดูทั้งหมด
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {openImprovements.slice(0, 5).map((imp) => (
              <div key={imp.id} className="p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {imp.issueTitle}
                  </span>
                  <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
                    {IMPROVEMENT_STATUS_LABELS[imp.status]}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {imp.stallNumber} · {imp.vendorName} · กำหนด {formatThaiDate(imp.dueDate)}
                </p>
              </div>
            ))}
            {openImprovements.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                ไม่มีรายการค้างปรับปรุงความสะอาด
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
