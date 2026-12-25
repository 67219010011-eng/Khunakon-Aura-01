import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  ShieldAlert,
  Sun,
  UserCog,
  Wrench,
  X,
} from 'lucide-react';
import {
  COLLEGE_NAME_TH,
  SYSTEM_NAME_TH,
  USER_ROLE_LABELS,
} from '../constants/standards';
import { useAuth } from '../context/AuthContext';
import {
  seedDefaultCriteria,
  seedDefaultVendors,
  subscribeAllUsers,
  subscribeComments,
  subscribeCriteria,
  subscribeEvaluations,
  subscribeImprovements,
  subscribeVendors,
} from '../services/firestoreService';
import {
  AppTab,
  CleanlinessEvaluation,
  EvaluationCriterion,
  FeedbackComment,
  ImprovementTask,
  UserProfile,
  VendorStall,
} from '../types';
import { AdminManagementView } from './AdminManagementView';
import { CommentsView } from './CommentsView';
import { DashboardView } from './DashboardView';
import { EvaluationFormView } from './EvaluationFormView';
import { ImprovementsView } from './ImprovementsView';
import { ProfileModal } from './ProfileModal';
import { ReportsView } from './ReportsView';
import { UserGuideView } from './UserGuideView';

interface NavItem {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'ภาพรวม Dashboard', icon: LayoutDashboard },
  { id: 'evaluate', label: 'ประเมินความสะอาด 5 หมวด', icon: ClipboardCheck },
  { id: 'improvements', label: 'ติดตามการปรับปรุง', icon: Wrench },
  { id: 'comments', label: 'ความคิดเห็นและข้อเสนอแนะ', icon: MessageSquare },
  { id: 'reports', label: 'รายงาน Excel / PDF', icon: FileSpreadsheet },
  { id: 'manage', label: 'จัดการระบบและสมาชิก', icon: Settings, adminOnly: true },
  { id: 'guide', label: 'คู่มือติดตั้งและใช้งาน', icon: BookOpen },
];

export function AppShell() {
  const { profile, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const [vendors, setVendors] = useState<VendorStall[]>([]);
  const [criteria, setCriteria] = useState<EvaluationCriterion[]>([]);
  const [evaluations, setEvaluations] = useState<CleanlinessEvaluation[]>([]);
  const [improvements, setImprovements] = useState<ImprovementTask[]>([]);
  const [comments, setComments] = useState<FeedbackComment[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [dataReady, setDataReady] = useState(false);
  const seededOnceRef = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    if (!profile) return;

    const unsubs: Array<() => void> = [];
    let loadedFlags = { v: false, c: false };
    const markLoaded = (k: 'v' | 'c') => {
      loadedFlags[k] = true;
      if (loadedFlags.v && loadedFlags.c) {
        setDataReady(true);
      }
    };

    unsubs.push(
      subscribeVendors((items) => {
        setVendors(items);
        markLoaded('v');
        if (
          profile.role === 'Admin' &&
          items.length === 0 &&
          !seededOnceRef.current
        ) {
          seededOnceRef.current = true;
          void seedDefaultVendors();
          void seedDefaultCriteria();
        }
      })
    );

    unsubs.push(
      subscribeCriteria((items) => {
        setCriteria(items);
        markLoaded('c');
        if (
          profile.role === 'Admin' &&
          items.length === 0 &&
          !seededOnceRef.current
        ) {
          seededOnceRef.current = true;
          void seedDefaultVendors();
          void seedDefaultCriteria();
        }
      })
    );

    unsubs.push(subscribeEvaluations(setEvaluations));
    unsubs.push(subscribeImprovements(setImprovements));
    unsubs.push(subscribeComments(setComments));

    if (profile.role === 'Admin') {
      unsubs.push(subscribeAllUsers(setAllUsers));
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [profile]);

  if (!profile) return null;

  if (profile.status === 'suspended') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-center">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            บัญชีของคุณถูกระงับการใช้งานชั่วคราว
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            กรุณาติดต่อผู้ดูแลระบบของ{COLLEGE_NAME_TH} เพื่อตรวจสอบสิทธิ์การใช้งาน
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg"
          >
            <LogOut className="w-4 h-4" />
            ออกจากระบบ
          </button>
        </div>
      </div>
    );
  }

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || profile.role === 'Admin'
  );
  const currentNav = visibleNavItems.find((i) => i.id === activeTab) ?? visibleNavItems[0];

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 no-print">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          {!logoFailed ? (
            <img
              src="/src/assets/images/canteen_hygiene_emblem_1795764107727.jpg"
              alt="โลโก้ระบบ"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center font-bold text-sm shrink-0">
              ส.ด.
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 truncate">
              {COLLEGE_NAME_TH}
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {SYSTEM_NAME_TH}
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="text-xs space-y-0.5">
            <div className="font-semibold text-slate-900 dark:text-white truncate">
              {profile.displayName}
            </div>
            <div className="text-slate-500 dark:text-slate-400 truncate">
              {USER_ROLE_LABELS[profile.role]}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
            >
              <UserCog className="w-3.5 h-3.5" />
              บัญชี
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              ออก
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {COLLEGE_NAME_TH}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500"
                aria-label="ปิดเมนู"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setProfileModalOpen(true);
                }}
                className="w-full py-2 px-3 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-left"
              >
                แก้ไขข้อมูลบัญชี ({profile.displayName})
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full py-2 px-3 text-xs font-medium text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900 rounded-lg text-left"
              >
                ออกจากระบบ
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 sm:h-16 sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="เปิดเมนูนำทาง"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
              <span className="hidden sm:inline text-slate-400">{COLLEGE_NAME_TH} / </span>
              <span className="text-slate-900 dark:text-white font-semibold">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label="สลับโหมดสว่าง/มืด"
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
            >
              <span>{profile.displayName}</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 dark:text-emerald-400">{profile.role}</span>
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          {!dataReady ? (
            <div className="space-y-4">
              <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  profile={profile}
                  vendors={vendors}
                  evaluations={evaluations}
                  improvements={improvements}
                  onNavigate={handleSelectTab}
                />
              )}
              {activeTab === 'evaluate' && (
                <EvaluationFormView
                  profile={profile}
                  vendors={vendors}
                  criteria={criteria}
                  evaluations={evaluations}
                />
              )}
              {activeTab === 'improvements' && (
                <ImprovementsView
                  profile={profile}
                  vendors={vendors}
                  improvements={improvements}
                />
              )}
              {activeTab === 'comments' && (
                <CommentsView
                  profile={profile}
                  vendors={vendors}
                  comments={comments}
                />
              )}
              {activeTab === 'reports' && (
                <ReportsView
                  profile={profile}
                  vendors={vendors}
                  evaluations={evaluations}
                  improvements={improvements}
                />
              )}
              {activeTab === 'manage' && profile.role === 'Admin' && (
                <AdminManagementView
                  profile={profile}
                  users={allUsers}
                  vendors={vendors}
                  criteria={criteria}
                />
              )}
              {activeTab === 'guide' && <UserGuideView />}
            </>
          )}
        </main>
      </div>

      {profileModalOpen && (
        <ProfileModal onClose={() => setProfileModalOpen(false)} />
      )}
    </div>
  );
}
