import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BarChart3,
  Boxes,
  FolderKanban,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  MailCheck,
  Menu,
  MessageSquare,
  Package,
  Power,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Users,
  X,
} from 'lucide-react';
import {
  auth,
  sendFirebaseEmailVerificationLink,
  sendFirebasePasswordResetLink,
  signInWithGooglePopup,
  signOutFirebase,
} from '../../lib/firebase';
import {
  checkCurrentUserStaffRole,
  fetchActivityLogs,
  fetchAllCategoriesForStaff,
  fetchAllEnquiriesForStaff,
  fetchAllFeedbackForStaff,
  fetchAllProductsForStaff,
  fetchAllReviewsForStaff,
  fetchAllStaffMembers,
  subscribeStaffOrders,
} from '../../services/firestoreService';
import { AnalyticsPanel } from './AnalyticsPanel';
import { ProductManager } from './ProductManager';
import { OrdersManager } from './OrdersManager';
import { ReviewsManager } from './ReviewsManager';
import { MasterControls } from './MasterControls';
import type {
  ActivityLogRecord,
  CategoryRecord,
  CustomTranslations,
  EnquiryRecord,
  FeedbackRecord,
  Language,
  OrderRecord,
  PortalSession,
  ProductRecord,
  PublicSettings,
  ReviewRecord,
  StaffMember,
} from '../../types';

interface PortalDashboardProps {
  session: PortalSession;
  settings: PublicSettings;
  customTranslations: CustomTranslations | null;
  lang: Language;
  t: (key: string) => string;
  onLanguageChange: (lang: Language) => void;
  onBackToStore: () => void;
  onLogout: () => void;
  onPublicDataChanged: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type DashboardTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'orders'
  | 'reviews'
  | 'enquiries'
  | 'reports'
  | 'account'
  | 'staff'
  | 'settings'
  | 'languages'
  | 'websiteControl'
  | 'logs';

export function PortalDashboard({
  session,
  settings,
  customTranslations,
  lang,
  t,
  onLanguageChange,
  onBackToStore,
  onLogout,
  onPublicDataChanged,
  onNotify,
}: PortalDashboardProps) {
  const isMaster = session.role === 'MASTER_ADMIN';
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(auth.currentUser);
  const [firebaseAuthorized, setFirebaseAuthorized] = useState(false);
  const [resetEmailBusy, setResetEmailBusy] = useState(false);
  const [verifyEmailBusy, setVerifyEmailBusy] = useState(false);

  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [logs, setLogs] = useState<ActivityLogRecord[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.emailVerified) {
        const staffRole = await checkCurrentUserStaffRole();
        setFirebaseAuthorized(Boolean(staffRole));
      } else {
        setFirebaseAuthorized(false);
      }
    });
    return unsub;
  }, []);

  const refreshAllData = async () => {
    if (!firebaseAuthorized) return;
    try {
      const [cats, prods, revs, fbs, enqs] = await Promise.all([
        fetchAllCategoriesForStaff(),
        fetchAllProductsForStaff(),
        fetchAllReviewsForStaff(),
        fetchAllFeedbackForStaff(),
        fetchAllEnquiriesForStaff(),
      ]);
      setCategories(cats);
      setProducts(prods);
      setReviews(revs);
      setFeedback(fbs);
      setEnquiries(enqs);
      if (isMaster) {
        const [st, lg] = await Promise.all([fetchAllStaffMembers(), fetchActivityLogs()]);
        setStaffList(st);
        setLogs(lg);
      }
      await onPublicDataChanged();
    } catch {
      onNotify('error', 'Could not load some protected Firestore records.');
    }
  };

  useEffect(() => {
    if (!firebaseAuthorized) return;
    void refreshAllData();
    const unsubOrders = subscribeStaffOrders(
      (list) => setOrders(list),
      () => onNotify('error', 'Live orders feed encountered a permissions error.')
    );
    return unsubOrders;
  }, [firebaseAuthorized, isMaster]);

  const newOrderCount = orders.filter((o) => o.status === 'new').length;

  const navItems: { id: DashboardTab; label: string; icon: typeof LayoutDashboard; masterOnly?: boolean; badge?: number }[] = [
    { id: 'overview', label: t('tabOverview'), icon: LayoutDashboard },
    { id: 'orders', label: t('tabOrders'), icon: ShoppingCart, badge: newOrderCount > 0 ? newOrderCount : undefined },
    { id: 'products', label: t('tabProducts'), icon: Package },
    { id: 'categories', label: t('tabCategories'), icon: FolderKanban },
    { id: 'inventory', label: t('tabInventory'), icon: Boxes },
    { id: 'reviews', label: t('tabReviews'), icon: MessageSquare },
    { id: 'enquiries', label: t('tabEnquiries'), icon: Mail },
    { id: 'reports', label: t('tabReports'), icon: BarChart3 },
    ...(isMaster
      ? ([
          { id: 'staff', label: t('tabStaff'), icon: Users, masterOnly: true },
          { id: 'settings', label: t('tabSettings'), icon: Settings, masterOnly: true },
          { id: 'languages', label: t('tabLanguages'), icon: Globe, masterOnly: true },
          { id: 'websiteControl', label: t('tabWebsiteControl'), icon: Power, masterOnly: true },
          { id: 'logs', label: t('tabLogs'), icon: ScrollText, masterOnly: true },
        ] as const)
      : []),
    { id: 'account', label: t('tabAccount'), icon: ShieldCheck },
  ];

  const handleGoogleConnect = async () => {
    try {
      await signInWithGooglePopup();
      onNotify('success', 'Connected to Firebase Auth.');
    } catch {
      onNotify('error', 'Google Sign-In was cancelled or failed.');
    }
  };

  const handleSendPasswordReset = async () => {
    setResetEmailBusy(true);
    try {
      const targetEmail = firebaseUser?.email;
      if (targetEmail) {
        await sendFirebasePasswordResetLink(targetEmail);
      } else {
        const res = await fetch('/api/auth/resolve-recovery-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.token}`,
          },
          body: JSON.stringify({ role: session.role }),
        });
        const json = (await res.json()) as { recoveryEmail?: string; error?: string };
        if (!res.ok || !json.recoveryEmail) {
          onNotify('error', json.error || 'No recovery email found.');
          return;
        }
        await sendFirebasePasswordResetLink(json.recoveryEmail);
      }
      onNotify('success', 'Firebase password reset link sent to your registered email.');
    } catch {
      onNotify('error', 'Enable Email/Password in Firebase Console to send reset email links.');
    } finally {
      setResetEmailBusy(false);
    }
  };

  const handleSendVerification = async () => {
    if (!firebaseUser) {
      onNotify('error', 'Connect a Firebase account first.');
      return;
    }
    setVerifyEmailBusy(true);
    try {
      await sendFirebaseEmailVerificationLink(firebaseUser);
      onNotify('success', 'Firebase email verification link sent.');
    } catch {
      onNotify('error', 'Could not send email verification link.');
    } finally {
      setVerifyEmailBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcf9f2] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:flex lg:flex-col w-64 shrink-0 text-[#f5ede0] ${isMaster ? 'bg-[#1a1315]' : 'bg-[#231810]'}`}>
        <div className="px-5 py-6 border-b border-white/10">
          <p className="font-display text-2xl font-bold text-[#fcf9f2] leading-tight">
            {settings.businessName}
          </p>
          <p className="text-xs text-[#e0cfa8] mt-1">
            {isMaster ? t('masterPortalTitle') : t('ownerPortalTitle')}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#8e1c1c] text-white font-semibold'
                    : 'text-[#e0d4be] hover:bg-white/10'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono text-xs bg-[#c98a1a] text-[#231810] px-1.5 py-0.5 rounded font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1.5">
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#e0cfa8] hover:bg-white/10 rounded-lg cursor-pointer"
          >
            <Store className="h-4 w-4" aria-hidden="true" />
            {t('backToStore')}
          </button>
          <button
            type="button"
            onClick={() => {
              void signOutFirebase();
              onLogout();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#f2b8b5] hover:bg-white/10 rounded-lg cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {t('signOut')}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-[#e4d6be] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((p) => !p)}
              aria-label="Toggle dashboard menu"
              className="lg:hidden p-2 rounded-lg text-[#231810] hover:bg-[#f5ede0] cursor-pointer"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#8e1c1c] truncate">
              {isMaster ? t('masterPortalTitle') : t('ownerPortalTitle')}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={lang}
              onChange={(e) => onLanguageChange(e.target.value as Language)}
              aria-label="Dashboard language"
              className="text-xs border border-[#dcc9aa] rounded-lg px-2 py-1.5 bg-[#fcf9f2]"
            >
              <option value="en">EN</option>
              <option value="te">తెలుగు</option>
              <option value="hi">हिंदी</option>
            </select>
            <button
              type="button"
              onClick={onBackToStore}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#dcc9aa] rounded-lg hover:bg-[#f5ede0] cursor-pointer"
            >
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              {t('backToStore')}
            </button>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden bg-[#231810] text-[#f5ede0] px-4 py-3 grid grid-cols-2 gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                  activeTab === item.id ? 'bg-[#8e1c1c] text-white' : 'hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Firebase Auth Bridge Banner if not yet connected */}
          {!firebaseAuthorized && (
            <div className="bg-[#f5ede0] border border-[#c98a1a]/50 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-[#231810]">{t('firebaseLinkCardTitle')}</h2>
                <p className="text-xs text-[#5c4838] mt-1">{t('firebaseLinkCardDesc')}</p>
              </div>
              <button
                type="button"
                onClick={handleGoogleConnect}
                className="px-4 py-2.5 bg-[#245c36] text-white rounded-lg text-xs font-semibold hover:bg-[#1a4528] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('signInWithGoogle')}
              </button>
            </div>
          )}

          {(activeTab === 'overview' || activeTab === 'reports') && (
            <AnalyticsPanel
              mode={activeTab}
              orders={orders}
              products={products}
              reviews={reviews}
              t={t}
              onOpenOrders={() => setActiveTab('orders')}
            />
          )}

          {(activeTab === 'products' || activeTab === 'categories' || activeTab === 'inventory') && (
            <ProductManager
              mode={activeTab}
              role={session.role}
              categories={categories}
              products={products}
              firebaseAuthorized={firebaseAuthorized}
              t={t}
              onRefresh={refreshAllData}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersManager
              role={session.role}
              orders={orders}
              firebaseAuthorized={firebaseAuthorized}
              t={t}
              onNotify={onNotify}
            />
          )}

          {(activeTab === 'reviews' || activeTab === 'enquiries') && (
            <ReviewsManager
              mode={activeTab}
              role={session.role}
              reviews={reviews}
              feedback={feedback}
              enquiries={enquiries}
              firebaseAuthorized={firebaseAuthorized}
              t={t}
              onRefresh={refreshAllData}
              onNotify={onNotify}
            />
          )}

          {isMaster &&
            (activeTab === 'staff' ||
              activeTab === 'settings' ||
              activeTab === 'languages' ||
              activeTab === 'websiteControl' ||
              activeTab === 'logs') && (
              <MasterControls
                tab={activeTab}
                session={session}
                settings={settings}
                categories={categories}
                products={products}
                orders={orders}
                reviews={reviews}
                feedback={feedback}
                enquiries={enquiries}
                staffList={staffList}
                logs={logs}
                customTranslations={customTranslations}
                firebaseAuthorized={firebaseAuthorized}
                t={t}
                onRefresh={refreshAllData}
                onNotify={onNotify}
              />
            )}

          {activeTab === 'account' && (
            <div className="space-y-6 max-w-2xl">
              <h2 className="font-display text-3xl font-bold text-[#231810]">{t('tabAccount')}</h2>
              <div className="bg-white border border-[#e4d6be] rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#231810]">
                  <MailCheck className="h-4 w-4 text-[#245c36]" aria-hidden="true" />
                  Firebase Email Verification & Password Reset Link
                </div>
                <p className="text-xs text-[#5c4838] leading-relaxed">
                  Password changes use Firebase email verification links instead of SMS OTP codes.
                  Connected Firebase account: <span className="font-mono">{firebaseUser?.email || 'Not connected'}</span>
                  {firebaseUser && (
                    <span> ({firebaseUser.emailVerified ? 'Verified' : 'Unverified'})</span>
                  )}
                </p>
                {session.maskedRecoveryEmail && (
                  <p className="text-xs text-[#7c6653]">
                    Configured recovery target: <span className="font-mono">{session.maskedRecoveryEmail}</span>
                  </p>
                )}
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    disabled={verifyEmailBusy || !firebaseUser}
                    onClick={handleSendVerification}
                    className="px-4 py-2.5 bg-[#245c36] text-white text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    {verifyEmailBusy ? t('loadingText') : t('sendVerifyLinkBtn')}
                  </button>
                  <button
                    type="button"
                    disabled={resetEmailBusy}
                    onClick={handleSendPasswordReset}
                    className="px-4 py-2.5 bg-[#8e1c1c] text-white text-xs font-semibold rounded-lg disabled:opacity-40 cursor-pointer"
                  >
                    {resetEmailBusy ? t('loadingText') : t('sendResetLinkBtn')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
