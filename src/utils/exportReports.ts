import * as XLSX from 'xlsx';
import {
  CLEANLINESS_CATEGORIES,
  COLLEGE_NAME_TH,
  IMPROVEMENT_STATUS_LABELS,
} from '../constants/standards';
import {
  CleanlinessEvaluation,
  ImprovementTask,
  VendorStall,
} from '../types';

export function formatThaiDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const thaiYear = Number(y) + 543;
  const months = [
    'ม.ค.',
    'ก.พ.',
    'มี.ค.',
    'เม.ย.',
    'พ.ค.',
    'มิ.ย.',
    'ก.ค.',
    'ส.ค.',
    'ก.ย.',
    'ต.ค.',
    'พ.ย.',
    'ธ.ค.',
  ];
  const monthLabel = months[Math.max(0, Math.min(11, Number(m) - 1))];
  return `${Number(d)} ${monthLabel} ${thaiYear}`;
}

export function exportCanteenExcelReport(params: {
  vendors: VendorStall[];
  evaluations: CleanlinessEvaluation[];
  improvements: ImprovementTask[];
  roundFilter?: string;
}): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Evaluations & 5 Categories
  const evalRows = params.evaluations.map((ev, index) => ({
    ลำดับ: index + 1,
    วันที่ประเมิน: formatThaiDate(ev.evaluationDate),
    รอบการประเมิน: ev.roundLabel,
    ล็อกร้าน: ev.stallNumber,
    ชื่อร้านค้า: ev.vendorName,
    'หมวด 1 สถานที่ (%)': ev.categoryScores.cat1,
    'หมวด 2 อาหารและวัตถุดิบ (%)': ev.categoryScores.cat2,
    'หมวด 3 ภาชนะและอุปกรณ์ (%)': ev.categoryScores.cat3,
    'หมวด 4 สุขลักษณะผู้สัมผัส (%)': ev.categoryScores.cat4,
    'หมวด 5 ขยะและน้ำเสีย (%)': ev.categoryScores.cat5,
    คะแนนรวม: ev.totalScore,
    คะแนนเต็ม: ev.maxPossibleScore,
    'ร้อยละ (%)': ev.percentage,
    ระดับมาตรฐาน: ev.grade,
    ผลการประเมิน: ev.passed ? 'ผ่านเกณฑ์ (>=80%)' : 'ต้องปรับปรุง (<80%)',
    ผู้ประเมิน: ev.evaluatorName,
    การรับรองคณะกรรมการ: ev.committeeApproved
      ? `รับรองแล้ว (${ev.committeeApproverName})`
      : 'รอรับรอง',
    หมายเหตุ: ev.summaryNote || '-',
  }));

  const ws1 = XLSX.utils.json_to_sheet(
    evalRows.length > 0
      ? evalRows
      : [{ หมายเหตุ: 'ยังไม่มีข้อมูลการประเมินในช่วงที่เลือก' }]
  );
  ws1['!cols'] = [
    { wch: 8 },
    { wch: 16 },
    { wch: 24 },
    { wch: 12 },
    { wch: 28 },
    { wch: 18 },
    { wch: 22 },
    { wch: 20 },
    { wch: 22 },
    { wch: 18 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 16 },
    { wch: 20 },
    { wch: 22 },
    { wch: 24 },
    { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, 'ผลประเมิน 5 หมวดหมู่');

  // Sheet 2: Vendor Summary
  const vendorRows = params.vendors.map((v, index) => ({
    ลำดับ: index + 1,
    ล็อก: v.stallNumber,
    ชื่อร้านค้า: v.name,
    ประเภทร้าน: v.category,
    โซน: v.zone,
    ผู้ประกอบการ: v.ownerName,
    สถานะร้าน: v.isActive ? 'เปิดจำหน่าย' : 'ปิดชั่วคราว',
    'คะแนนล่าสุด (%)': v.latestScore,
    ระดับมาตรฐานล่าสุด: v.latestGrade,
  }));
  const ws2 = XLSX.utils.json_to_sheet(
    vendorRows.length > 0 ? vendorRows : [{ หมายเหตุ: 'ยังไม่มีข้อมูลร้านค้า' }]
  );
  ws2['!cols'] = [
    { wch: 8 },
    { wch: 12 },
    { wch: 30 },
    { wch: 20 },
    { wch: 14 },
    { wch: 22 },
    { wch: 14 },
    { wch: 16 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, 'สรุปรายร้านค้า');

  // Sheet 3: Improvement Tracking
  const impRows = params.improvements.map((imp, index) => ({
    ลำดับ: index + 1,
    ล็อก: imp.stallNumber,
    ร้านค้า: imp.vendorName,
    หมวดหมู่:
      CLEANLINESS_CATEGORIES.find((c) => c.key === imp.categoryKey)?.shortLabel ||
      imp.categoryTitle,
    ประเด็นที่ต้องแก้ไข: imp.issueTitle,
    รายละเอียด: imp.issueDescription,
    ความเร่งด่วน: imp.priority,
    กำหนดแล้วเสร็จ: formatThaiDate(imp.dueDate),
    สถานะ: IMPROVEMENT_STATUS_LABELS[imp.status],
    คำชี้แจงร้านค้า: imp.vendorResponse || '-',
    ผู้ตรวจรับรอง: imp.verifiedByName || '-',
    หมายเหตุรับรอง: imp.verificationNote || '-',
  }));
  const ws3 = XLSX.utils.json_to_sheet(
    impRows.length > 0 ? impRows : [{ หมายเหตุ: 'ยังไม่มีรายการติดตามการปรับปรุง' }]
  );
  ws3['!cols'] = [
    { wch: 8 },
    { wch: 12 },
    { wch: 26 },
    { wch: 20 },
    { wch: 28 },
    { wch: 32 },
    { wch: 12 },
    { wch: 16 },
    { wch: 18 },
    { wch: 28 },
    { wch: 20 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, ws3, 'ติดตามการปรับปรุง');

  const today = new Date().toISOString().slice(0, 10);
  const safeRound = params.roundFilter ? `_${params.roundFilter.replace(/\s+/g, '_')}` : '';
  const fileName = `รายงานความสะอาดโรงอาหาร_${COLLEGE_NAME_TH}_${today}${safeRound}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

export function triggerPrintPdfReport(): void {
  window.print();
}
