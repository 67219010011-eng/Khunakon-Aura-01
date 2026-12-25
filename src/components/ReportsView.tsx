import React, { useState } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import {
  CLEANLINESS_CATEGORIES,
  COLLEGE_NAME_TH,
  IMPROVEMENT_STATUS_LABELS,
} from '../constants/standards';
import {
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

interface ReportsViewProps {
  profile: UserProfile;
  vendors: VendorStall[];
  evaluations: CleanlinessEvaluation[];
  improvements: ImprovementTask[];
}

export function ReportsView({
  profile,
  vendors,
  evaluations,
  improvements,
}: ReportsViewProps) {
  const isVendorScoped = profile.role === 'Vendor' && Boolean(profile.assignedVendorId);
  const [vendorFilter, setVendorFilter] = useState<string>(
    isVendorScoped ? profile.assignedVendorId : 'all'
  );
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const filteredEvaluations = evaluations.filter((ev) => {
    if (isVendorScoped && ev.vendorId !== profile.assignedVendorId) return false;
    if (vendorFilter !== 'all' && ev.vendorId !== vendorFilter) return false;
    if (dateFrom && ev.evaluationDate < dateFrom) return false;
    if (dateTo && ev.evaluationDate > dateTo) return false;
    return true;
  });

  const filteredVendors =
    vendorFilter === 'all'
      ? vendors
      : vendors.filter((v) => v.id === vendorFilter);

  const filteredImprovements = improvements.filter((imp) => {
    if (isVendorScoped && imp.vendorId !== profile.assignedVendorId) return false;
    if (vendorFilter !== 'all' && imp.vendorId !== vendorFilter) return false;
    return true;
  });

  const avgPct =
    filteredEvaluations.length > 0
      ? Math.round(
          (filteredEvaluations.reduce((s, e) => s + e.percentage, 0) /
            filteredEvaluations.length) *
            10
        ) / 10
      : 0;

  return (
    <div className="space-y-6">
      {/* Controls (Hidden on Print) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            ศูนย์รายงานมาตรฐานความสะอาด (Excel / PDF)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            ส่งออกไฟล์ Excel หลายชีต หรือพิมพ์รายงานราชการรูปแบบ PDF ขนาด A4
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              exportCanteenExcelReport({
                vendors: filteredVendors,
                evaluations: filteredEvaluations,
                improvements: filteredImprovements,
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            ดาวน์โหลด Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={triggerPrintPdfReport}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            พิมพ์ / ส่งออก PDF (A4)
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 no-print">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            เลือกร้านค้า
          </label>
          <select
            value={vendorFilter}
            disabled={isVendorScoped}
            onChange={(e) => setVendorFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="all">ทุกร้านค้าในโรงอาหาร</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.stallNumber} — {v.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            ตั้งแต่วันที่
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            ถึงวันที่
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
          />
        </div>
      </div>

      {/* Printable Official Report Sheet */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6 print:border-0 print:p-0">
        {/* Official Report Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {COLLEGE_NAME_TH} · งานสวัสดิการและโภชนาการ
            </p>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              รายงานสรุปผลการประเมินมาตรฐานความสะอาดโรงอาหาร
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ออกรายงานโดย: {profile.displayName} · วันที่ออกรายงาน:{' '}
              {formatThaiDate(new Date().toISOString().slice(0, 10))}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-xs text-slate-500 dark:text-slate-400">คะแนนเฉลี่ยรวม</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {avgPct}%
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              จำนวนการตรวจ {filteredEvaluations.length} ครั้ง
            </div>
          </div>
        </div>

        {/* Table 1: 5-Category Evaluations */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            1. ตารางสรุปคะแนนการประเมินราย 5 หมวดหมู่
          </h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="text-left font-medium px-3 py-2.5">วันที่</th>
                  <th className="text-left font-medium px-3 py-2.5">ร้านค้า</th>
                  {CLEANLINESS_CATEGORIES.map((c, i) => (
                    <th key={c.key} className="text-right font-medium px-2.5 py-2.5">
                      ม.{i + 1}
                    </th>
                  ))}
                  <th className="text-right font-medium px-3 py-2.5">รวม (%)</th>
                  <th className="text-left font-medium px-3 py-2.5">เกณฑ์</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredEvaluations.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-3 py-2.5 font-mono whitespace-nowrap">
                      {formatThaiDate(ev.evaluationDate)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono text-slate-500 mr-1.5">
                        {ev.stallNumber}
                      </span>
                      <span className="font-medium">{ev.vendorName}</span>
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                      {ev.categoryScores.cat1}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                      {ev.categoryScores.cat2}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                      {ev.categoryScores.cat3}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                      {ev.categoryScores.cat4}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                      {ev.categoryScores.cat5}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                      {ev.percentage}%
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {ev.grade} ({ev.passed ? 'ผ่าน' : 'ไม่ผ่าน'})
                    </td>
                  </tr>
                ))}
                {filteredEvaluations.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-3 py-6 text-center text-slate-500 dark:text-slate-400"
                    >
                      ไม่มีข้อมูลการประเมินในช่วงที่เลือก
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: Improvements Summary */}
        <div className="space-y-3 print-break-inside-avoid">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            2. สรุปรายการติดตามการปรับปรุงความสะอาด
          </h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="text-left font-medium px-3 py-2.5">ร้านค้า</th>
                  <th className="text-left font-medium px-3 py-2.5">ประเด็นที่ต้องแก้ไข</th>
                  <th className="text-left font-medium px-3 py-2.5">กำหนดส่ง</th>
                  <th className="text-left font-medium px-3 py-2.5">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredImprovements.map((imp) => (
                  <tr key={imp.id}>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {imp.stallNumber} · {imp.vendorName}
                    </td>
                    <td className="px-3 py-2.5">{imp.issueTitle}</td>
                    <td className="px-3 py-2.5 font-mono whitespace-nowrap">
                      {formatThaiDate(imp.dueDate)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {IMPROVEMENT_STATUS_LABELS[imp.status]}
                    </td>
                  </tr>
                ))}
                {filteredImprovements.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-6 text-center text-slate-500 dark:text-slate-400"
                    >
                      ไม่มีรายการติดตามการปรับปรุง
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Official Signature Block (Visible in print and preview) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 pt-8 border-t border-slate-200 dark:border-slate-800 print-break-inside-avoid text-center text-xs text-slate-600 dark:text-slate-400">
          <div className="space-y-8">
            <p>ลงชื่อ ................................................. ผู้รายงาน</p>
            <p>( {profile.displayName} )</p>
          </div>
          <div className="space-y-8">
            <p>ลงชื่อ ................................................. ประธานคณะกรรมการ</p>
            <p>( ................................................. )</p>
          </div>
          <div className="space-y-8">
            <p>ลงชื่อ ................................................. ผู้อำนวยการวิทยาลัย</p>
            <p>( ................................................. )</p>
          </div>
        </div>
      </div>
    </div>
  );
}
