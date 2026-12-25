import {
  CategoryKey,
  CanteenZone,
  CleanlinessGrade,
  CommentType,
  ImprovementPriority,
  ImprovementStatus,
  UserRole,
  VendorCategory,
} from '../types';

export const COLLEGE_CODE = 'SWDTC' as const;
export const COLLEGE_NAME_TH = 'วิทยาลัยเทคนิคสว่างแดนดิน';
export const SYSTEM_NAME_TH = 'ระบบประเมินมาตรฐานความสะอาดโรงอาหาร';
export const BOOTSTRAP_ADMIN_EMAIL = '67219010011@swdtcmail.com';

export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const FIELD_LIMITS = {
  idMax: 128,
  displayNameMax: 100,
  departmentMax: 120,
  emailMax: 160,
  phoneMax: 30,
  stallNumberMax: 30,
  vendorNameMax: 120,
  ownerNameMax: 100,
  categoryTitleMax: 120,
  codeMax: 20,
  criterionTitleMax: 200,
  descriptionMax: 500,
  roundLabelMax: 80,
  noteMax: 1000,
  issueTitleMax: 200,
} as const;

export interface CategoryMeta {
  key: CategoryKey;
  shortLabel: string;
  title: string;
  subtitle: string;
}

export const CLEANLINESS_CATEGORIES: CategoryMeta[] = [
  {
    key: 'cat1',
    shortLabel: 'หมวด 1 สถานที่',
    title: 'หมวดที่ 1: สถานที่ประกอบและจำหน่ายอาหาร',
    subtitle: 'ความสะอาดพื้น ผนัง เพดาน โต๊ะเตรียมอาหาร การระบายอากาศ และแสงสว่าง',
  },
  {
    key: 'cat2',
    shortLabel: 'หมวด 2 อาหารและวัตถุดิบ',
    title: 'หมวดที่ 2: อาหารและวัตถุดิบ',
    subtitle: 'ความสดใหม่ การเก็บรักษาอุณหภูมิ การปกปิดอาหารปรุงสำเร็จ และปราศจากสารปนเปื้อน',
  },
  {
    key: 'cat3',
    shortLabel: 'หมวด 3 ภาชนะและอุปกรณ์',
    title: 'หมวดที่ 3: ภาชนะและอุปกรณ์',
    subtitle: 'การล้างทำความสะอาด 3 ขั้นตอน การฆ่าเชื้อ การคว่ำเก็บ และแยกเขียง-มีด',
  },
  {
    key: 'cat4',
    shortLabel: 'หมวด 4 สุขลักษณะผู้สัมผัสอาหาร',
    title: 'หมวดที่ 4: สุขลักษณะผู้สัมผัสอาหาร',
    subtitle: 'ผ้ากันเปื้อน หมวกคลุมผม เล็บสั้นสะอาด ใช้อุปกรณ์หยิบจับอาหาร และตรวจสุขภาพประจำปี',
  },
  {
    key: 'cat5',
    shortLabel: 'หมวด 5 ขยะและน้ำเสีย',
    title: 'หมวดที่ 5: การจัดการขยะและน้ำเสีย',
    subtitle: 'ถังขยะมีฝาปิดมิดชิด การคัดแยกขยะ บ่อดักไขมัน และท่อระบายน้ำไม่อุดตัน',
  },
];

export const VENDOR_CATEGORIES: VendorCategory[] = [
  'อาหารตามสั่ง',
  'ข้าวราดแกง',
  'ก๋วยเตี๋ยว',
  'เครื่องดื่มและของหวาน',
  'อาหารฮาลาล/อื่นๆ',
];

export const CANTEEN_ZONES: CanteenZone[] = ['โซน A', 'โซน B', 'โซนเครื่องดื่ม'];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  Admin: 'ผู้ดูแลระบบ (Admin)',
  Evaluator: 'ผู้ประเมินมาตรฐาน (Evaluator)',
  Vendor: 'ผู้ประกอบการร้านค้า (Vendor)',
  Committee: 'คณะกรรมการตรวจสอบ (Committee)',
};

export const IMPROVEMENT_STATUS_LABELS: Record<ImprovementStatus, string> = {
  pending: 'รอดำเนินการ',
  in_progress: 'กำลังแก้ไข',
  submitted: 'ร้านค้าส่งผลแล้ว',
  verified: 'ตรวจรับรองผ่านแล้ว',
};

export const PRIORITY_OPTIONS: ImprovementPriority[] = ['สูง', 'ปานกลาง', 'ต่ำ'];

export const COMMENT_TYPES: CommentType[] = [
  'ข้อเสนอแนะ',
  'ชมเชย',
  'แจ้งแก้ไขเร่งด่วน',
  'คำชี้แจงร้านค้า',
];

export function calculateGrade(percentage: number): CleanlinessGrade {
  if (percentage >= 90) return 'ดีมาก';
  if (percentage >= 80) return 'ดี';
  if (percentage >= 70) return 'พอใช้';
  return 'ต้องปรับปรุง';
}

export interface SeedCriterionInput {
  id: string;
  categoryKey: CategoryKey;
  categoryTitle: string;
  code: string;
  title: string;
  description: string;
  maxScore: number;
  order: number;
}

export const DEFAULT_CRITERIA_SEED: SeedCriterionInput[] = [
  // หมวด 1
  {
    id: 'crit_1_1',
    categoryKey: 'cat1',
    categoryTitle: CLEANLINESS_CATEGORIES[0].title,
    code: '1.1',
    title: 'พื้น ผนัง และเพดานร้านสะอาด ไม่เปียกแฉะ',
    description: 'พื้นทำด้วยวัสดุเรียบ ล้างง่าย ไม่มีคราบไขมันหรือเศษอาหารตกค้าง',
    maxScore: 5,
    order: 1,
  },
  {
    id: 'crit_1_2',
    categoryKey: 'cat1',
    categoryTitle: CLEANLINESS_CATEGORIES[0].title,
    code: '1.2',
    title: 'โต๊ะเตรียมและปรุงอาหารสูงจากพื้นอย่างน้อย 60 ซม.',
    description: 'พื้นผิวโต๊ะเรียบ ทำความสะอาดง่าย ไม่อยู่ใกล้ห้องน้ำหรือจุดพักขยะ',
    maxScore: 5,
    order: 2,
  },
  {
    id: 'crit_1_3',
    categoryKey: 'cat1',
    categoryTitle: CLEANLINESS_CATEGORIES[0].title,
    code: '1.3',
    title: 'การระบายอากาศและแสงสว่างเพียงพอ ไม่มีกลิ่นอับหรือควันสะสม',
    description: 'มีปล่องดูดควันหรือพัดลมระบายอากาศทำงานปกติ แสงสว่างชัดเจนทั่วร้าน',
    maxScore: 5,
    order: 3,
  },
  {
    id: 'crit_1_4',
    categoryKey: 'cat1',
    categoryTitle: CLEANLINESS_CATEGORIES[0].title,
    code: '1.4',
    title: 'บริเวณหน้าร้านและโต๊ะรับประทานจัดเป็นระเบียบ ปลอดสัตว์พาหะ',
    description: 'ไม่พบแมลงวัน แมลงสาบ หรือหนูในพื้นที่จำหน่ายอาหาร',
    maxScore: 5,
    order: 4,
  },
  // หมวด 2
  {
    id: 'crit_2_1',
    categoryKey: 'cat2',
    categoryTitle: CLEANLINESS_CATEGORIES[1].title,
    code: '2.1',
    title: 'อาหารสดและวัตถุดิบสะอาด มีคุณภาพ และเก็บแยกเป็นสัดส่วน',
    description: 'เนื้อสัตว์ ผักสด เก็บในภาชนะสะอาด แยกอาหารสุกและอาหารดิบชัดเจน',
    maxScore: 5,
    order: 5,
  },
  {
    id: 'crit_2_2',
    categoryKey: 'cat2',
    categoryTitle: CLEANLINESS_CATEGORIES[1].title,
    code: '2.2',
    title: 'อาหารปรุงสำเร็จมีการปกปิดมิดชิดในตู้กระจกหรือภาชนะมีฝาปิด',
    description: 'ป้องกันฝุ่นละออง ละอองน้ำลาย และแมลงวันตอมอาหาร',
    maxScore: 5,
    order: 6,
  },
  {
    id: 'crit_2_3',
    categoryKey: 'cat2',
    categoryTitle: CLEANLINESS_CATEGORIES[1].title,
    code: '2.3',
    title: 'การเก็บรักษาอาหารแช่เย็น/แช่แข็งได้มาตรฐานอุณหภูมิ',
    description: 'ตู้เย็นสะอาด ไม่แช่ของปะปน อุณหภูมิช่องแช่เย็น ≤ 5°C ช่องแช่แข็ง ≤ -18°C',
    maxScore: 5,
    order: 7,
  },
  {
    id: 'crit_2_4',
    categoryKey: 'cat2',
    categoryTitle: CLEANLINESS_CATEGORIES[1].title,
    code: '2.4',
    title: 'เครื่องปรุงรสมีฉลาก อย. ชัดเจน ไม่หมดอายุ และปิดฝาสนิท',
    description: 'น้ำแข็งบริโภคเก็บในถังสะอาด มีที่ตักด้ามยาว และไม่แช่ขวดเครื่องดื่มปะปน',
    maxScore: 5,
    order: 8,
  },
  // หมวด 3
  {
    id: 'crit_3_1',
    categoryKey: 'cat3',
    categoryTitle: CLEANLINESS_CATEGORIES[2].title,
    code: '3.1',
    title: 'ภาชนะ จาน ชาม ช้อน ส้อม สะอาด ไม่มีคราบมันหรือบิ่นร้าว',
    description: 'ทำจากวัสดุปลอดภัย ไม่ใช้โฟมบรรจุอาหารร้อน',
    maxScore: 5,
    order: 9,
  },
  {
    id: 'crit_3_2',
    categoryKey: 'cat3',
    categoryTitle: CLEANLINESS_CATEGORIES[2].title,
    code: '3.2',
    title: 'ล้างภาชนะตามหลักสุขาภิบาล 3 ขั้นตอน สูงจากพื้น ≥ 60 ซม.',
    description: 'กวาดเศษอาหาร ล้างน้ำยาล้างจาน ล้างน้ำสะอาด 2 ครั้งอย่างถูกวิธี',
    maxScore: 5,
    order: 10,
  },
  {
    id: 'crit_3_3',
    categoryKey: 'cat3',
    categoryTitle: CLEANLINESS_CATEGORIES[2].title,
    code: '3.3',
    title: 'การจัดเก็บภาชนะคว่ำบนชั้นวางโปร่ง สูงจากพื้น ≥ 60 ซม.',
    description: 'ช้อน ส้อม ตะเกียบ วางด้ามขึ้นในภาชนะโปร่งสะอาดและมีฝาปิด',
    maxScore: 5,
    order: 11,
  },
  {
    id: 'crit_3_4',
    categoryKey: 'cat3',
    categoryTitle: CLEANLINESS_CATEGORIES[2].title,
    code: '3.4',
    title: 'แยกเขียงและมีดสำหรับอาหารสุกกับอาหารดิบชัดเจน',
    description: 'เขียงสะอาด ไม่มีร่องดำหรือเชื้อรา เปลี่ยนหรือทำความสะอาดสม่ำเสมอ',
    maxScore: 5,
    order: 12,
  },
  // หมวด 4
  {
    id: 'crit_4_1',
    categoryKey: 'cat4',
    categoryTitle: CLEANLINESS_CATEGORIES[3].title,
    code: '4.1',
    title: 'ผู้สัมผัสอาหารสวมเสื้อมีแขน ผ้ากันเปื้อนสะอาด และหมวกคลุมผม',
    description: 'แต่งกายเรียบร้อย สะอาดตา ตลอดเวลาที่ปรุงและจำหน่ายอาหาร',
    maxScore: 5,
    order: 13,
  },
  {
    id: 'crit_4_2',
    categoryKey: 'cat4',
    categoryTitle: CLEANLINESS_CATEGORIES[3].title,
    code: '4.2',
    title: 'ตัดเล็บสั้น สะอาด ไม่ทาสีเล็บ และไม่สวมเครื่องประดับที่มือ',
    description: 'ไม่มีบาดแผลเปิดที่มือ หรือหากมีต้องปิดพลาสเตอร์กันน้ำและสวมถุงมือ',
    maxScore: 5,
    order: 14,
  },
  {
    id: 'crit_4_3',
    categoryKey: 'cat4',
    categoryTitle: CLEANLINESS_CATEGORIES[3].title,
    code: '4.3',
    title: 'ใช้อุปกรณ์หยิบจับอาหารปรุงสำเร็จ ไม่ใช้มือเปล่าสัมผัสโดยตรง',
    description: 'ใช้ทัพพี ที่คีบ หรือถุงมืออาหาร (Food Grade) และไม่จับเงินสลับกับจับอาหาร',
    maxScore: 5,
    order: 15,
  },
  {
    id: 'crit_4_4',
    categoryKey: 'cat4',
    categoryTitle: CLEANLINESS_CATEGORIES[3].title,
    code: '4.4',
    title: 'มีใบรับรองการตรวจสุขภาพประจำปีและผ่านการอบรมสุขาภิบาลอาหาร',
    description: 'แสดงหลักฐานการตรวจสุขภาพผู้ประกอบการและลูกจ้างประจำร้านครบถ้วน',
    maxScore: 5,
    order: 16,
  },
  // หมวด 5
  {
    id: 'crit_5_1',
    categoryKey: 'cat5',
    categoryTitle: CLEANLINESS_CATEGORIES[4].title,
    code: '5.1',
    title: 'ถังขยะไม่รั่วซึม มีถุงรองรับและฝาปิดมิดชิดตลอดเวลา',
    description: 'ใช้ถังขยะแบบเท้าเหยียบหรือฝาปิดสนิท ไม่ล้นถัง และล้างทำความสะอาดทุกวัน',
    maxScore: 5,
    order: 17,
  },
  {
    id: 'crit_5_2',
    categoryKey: 'cat5',
    categoryTitle: CLEANLINESS_CATEGORIES[4].title,
    code: '5.2',
    title: 'มีการคัดแยกเศษอาหาร ขยะเปียก และขยะรีไซเคิลอย่างเหมาะสม',
    description: 'แยกเศษอาหารใส่ภาชนะเฉพาะ เพื่อนำไปกำจัดอย่างถูกสุขลักษณะ',
    maxScore: 5,
    order: 18,
  },
  {
    id: 'crit_5_3',
    categoryKey: 'cat5',
    categoryTitle: CLEANLINESS_CATEGORIES[4].title,
    code: '5.3',
    title: 'มีบ่อดักไขมันประจำร้านและตักไขมันทิ้งเป็นประจำ',
    description: 'บ่อดักไขมันทำงานปกติ ไม่มีคราบไขมันล้นหรือส่งกลิ่นเหม็น',
    maxScore: 5,
    order: 19,
  },
  {
    id: 'crit_5_4',
    categoryKey: 'cat5',
    categoryTitle: CLEANLINESS_CATEGORIES[4].title,
    code: '5.4',
    title: 'รางระบายน้ำและท่อระบายน้ำทิ้งสะอาด ไหลสะดวก ไม่อุดตัน',
    description: 'มีตะแกรงดักเศษอาหารก่อนลงท่อระบายน้ำ ไม่มีน้ำขังรอบบริเวณร้าน',
    maxScore: 5,
    order: 20,
  },
];

export interface SeedVendorInput {
  id: string;
  stallNumber: string;
  name: string;
  category: VendorCategory;
  zone: CanteenZone;
  ownerName: string;
}

export const DEFAULT_VENDORS_SEED: SeedVendorInput[] = [
  {
    id: 'vendor_stall_01',
    stallNumber: 'ล็อก 01',
    name: 'ร้านป้าศรี ข้าวราดแกงปักษ์ใต้-อีสาน',
    category: 'ข้าวราดแกง',
    zone: 'โซน A',
    ownerName: 'นางศรีวรรณ พรมมา',
  },
  {
    id: 'vendor_stall_02',
    stallNumber: 'ล็อก 02',
    name: 'ร้านครัวช่างเทคนิค อาหารตามสั่ง',
    category: 'อาหารตามสั่ง',
    zone: 'โซน A',
    ownerName: 'นายสมชาย แสงทอง',
  },
  {
    id: 'vendor_stall_03',
    stallNumber: 'ล็อก 03',
    name: 'ร้านก๋วยเตี๋ยวเรือรสเด็ด สว่างแดนดิน',
    category: 'ก๋วยเตี๋ยว',
    zone: 'โซน A',
    ownerName: 'นางสาวกัลยา มูลเมือง',
  },
  {
    id: 'vendor_stall_04',
    stallNumber: 'ล็อก 04',
    name: 'ร้านแม่ประนอม ข้าวมันไก่-ข้าวหมูแดง',
    category: 'ข้าวราดแกง',
    zone: 'โซน B',
    ownerName: 'นางประนอม วงศ์ษา',
  },
  {
    id: 'vendor_stall_05',
    stallNumber: 'ล็อก 05',
    name: 'ร้านฮาลาลฟู้ด & ยำรสแซ่บ',
    category: 'อาหารฮาลาล/อื่นๆ',
    zone: 'โซน B',
    ownerName: 'นางสาวนูรฮายาตี เจ๊ะมะ',
  },
  {
    id: 'vendor_stall_06',
    stallNumber: 'ล็อก 06',
    name: 'ร้านสดชื่นสมูทตี้ นมสด และน้ำผลไม้',
    category: 'เครื่องดื่มและของหวาน',
    zone: 'โซนเครื่องดื่ม',
    ownerName: 'นายธนกฤต สุขเจริญ',
  },
];
