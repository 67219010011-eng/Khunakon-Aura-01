export type UserRole = 'Admin' | 'Evaluator' | 'Vendor' | 'Committee';

export type AccountStatus = 'active' | 'suspended';

export type CategoryKey = 'cat1' | 'cat2' | 'cat3' | 'cat4' | 'cat5';

export type VendorCategory =
  | 'อาหารตามสั่ง'
  | 'ข้าวราดแกง'
  | 'ก๋วยเตี๋ยว'
  | 'เครื่องดื่มและของหวาน'
  | 'อาหารฮาลาล/อื่นๆ';

export type CanteenZone = 'โซน A' | 'โซน B' | 'โซนเครื่องดื่ม';

export type CleanlinessGrade = 'ดีมาก' | 'ดี' | 'พอใช้' | 'ต้องปรับปรุง';

export type VendorGradeStatus = CleanlinessGrade | 'ยังไม่ประเมิน';

export type ImprovementPriority = 'สูง' | 'ปานกลาง' | 'ต่ำ';

export type ImprovementStatus = 'pending' | 'in_progress' | 'submitted' | 'verified';

export type CommentType =
  | 'ข้อเสนอแนะ'
  | 'ชมเชย'
  | 'แจ้งแก้ไขเร่งด่วน'
  | 'คำชี้แจงร้านค้า';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  requestedRole: UserRole;
  department: string;
  assignedVendorId: string;
  status: AccountStatus;
  collegeCode: 'SWDTC';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone: string;
  updatedAt?: unknown;
}

export interface VendorStall {
  id: string;
  collegeCode: 'SWDTC';
  stallNumber: string;
  name: string;
  category: VendorCategory;
  zone: CanteenZone;
  ownerName: string;
  ownerUid: string;
  isActive: boolean;
  latestScore: number;
  latestGrade: VendorGradeStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EvaluationCriterion {
  id: string;
  collegeCode: 'SWDTC';
  categoryKey: CategoryKey;
  categoryTitle: string;
  code: string;
  title: string;
  description: string;
  maxScore: number;
  order: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryScoresMap {
  cat1: number;
  cat2: number;
  cat3: number;
  cat4: number;
  cat5: number;
}

export interface CleanlinessEvaluation {
  id: string;
  collegeCode: 'SWDTC';
  vendorId: string;
  vendorName: string;
  stallNumber: string;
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
  grade: CleanlinessGrade;
  passed: boolean;
  summaryNote: string;
  committeeApproved: boolean;
  committeeApproverUid: string;
  committeeApproverName: string;
  committeeComment: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ImprovementTask {
  id: string;
  collegeCode: 'SWDTC';
  evaluationId: string;
  vendorId: string;
  vendorName: string;
  stallNumber: string;
  categoryKey: CategoryKey;
  categoryTitle: string;
  issueTitle: string;
  issueDescription: string;
  priority: ImprovementPriority;
  dueDate: string;
  status: ImprovementStatus;
  createdByUid: string;
  createdByName: string;
  vendorResponse: string;
  verifiedByUid: string;
  verifiedByName: string;
  verificationNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FeedbackComment {
  id: string;
  collegeCode: 'SWDTC';
  vendorId: string;
  vendorName: string;
  evaluationId: string;
  authorUid: string;
  authorName: string;
  authorRole: UserRole;
  commentType: CommentType;
  content: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppTab =
  | 'dashboard'
  | 'evaluate'
  | 'improvements'
  | 'comments'
  | 'reports'
  | 'manage'
  | 'guide';
