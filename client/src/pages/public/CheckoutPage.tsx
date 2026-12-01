import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Globe,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Ticket,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { getDashboardPathForRole, usePlatform } from '../../context/PlatformContext';

type PlanCode = 'FREE' | 'PRO_MONTHLY' | 'PRO_ANNUAL' | 'ENTERPRISE';
type PaymentProvider = 'STRIPE' | 'PAYPAL' | 'FAWRY' | 'EXPRESS';

interface PlanSpec {
  code: PlanCode;
  nameEn: string;
  nameAr: string;
  badgeEn: string;
  badgeAr: string;
  unitPrice: number;
  billingPeriodEn: string;
  billingPeriodAr: string;
  savingsNoteEn?: string;
  savingsNoteAr?: string;
  perksEn: string[];
  perksAr: string[];
}

const PLAN_SPECS: Record<PlanCode, PlanSpec> = {
  FREE: {
    code: 'FREE',
    nameEn: 'Starter Free',
    nameAr: 'الباقة الأساسية المجانية',
    badgeEn: 'FREE FOREVER',
    badgeAr: 'مجاناً مدى الحياة',
    unitPrice: 0,
    billingPeriodEn: 'Forever free • No card needed',
    billingPeriodAr: 'مجاناً للأبد • لا يتطلب بطاقة',
    perksEn: [
      'Access to 15+ foundational coding courses',
      'In-browser interactive coding lab & terminal',
      'Community Q&A discussions & public verify',
      'Upgrade to Pro anytime with 1 click',
    ],
    perksAr: [
      'وصول لأكثر من ١٥ دورة برمجية تأسيسية',
      'مختبر برمجة سحابي تفاعلي داخل المتصفح',
      'منتدى نقاشات المجتمع والتحقق من الشهادات',
      'الترقية لباقة برو في أي وقت بنقرة واحدة',
    ],
  },
  PRO_MONTHLY: {
    code: 'PRO_MONTHLY',
    nameEn: 'CODLY Pro Monthly',
    nameAr: 'كودلي برو الشهري',
    badgeEn: 'FLEXIBLE MONTHLY',
    badgeAr: 'اشتراك شهري مرن',
    unitPrice: 24,
    billingPeriodEn: 'Billed monthly • Cancel anytime',
    billingPeriodAr: 'دفع شهري مرن • إلغاء في أي وقت',
    perksEn: [
      'Unlimited access to all 50+ courses & paths',
      'Verified PDF & QR completion certificates',
      'Instructor code review on Capstone projects',
      'Weekly live workshops & priority support',
    ],
    perksAr: [
      'وصول غير محدود لجميع الدورات والمسارات (+٥٠ دورة)',
      'شهادات إتمام معتمدة برقم تسلسلي ورمز QR',
      'تقييم ومراجعة مشاريع التخرج من المدربين مباشرة',
      'ورش عمل أسبوعية مباشرة ودعم فني ذو أولوية',
    ],
  },
  PRO_ANNUAL: {
    code: 'PRO_ANNUAL',
    nameEn: 'CODLY Pro Annual',
    nameAr: 'كودلي برو السنوي',
    badgeEn: 'MOST POPULAR • SAVE 25%',
    badgeAr: 'الأكثر طلباً • وفر ٢٥٪',
    unitPrice: 216,
    billingPeriodEn: '$18/mo billed annually ($216/year)',
    billingPeriodAr: '١٨$ شهرياً تُدفع سنوياً (٢١٦$ / سنة)',
    savingsNoteEn: 'You save $72/year compared to monthly billing',
    savingsNoteAr: 'توفر ٧٢$ سنوياً مقارنة بالاشتراك الشهري',
    perksEn: [
      'Unlimited access to all 50+ courses & career paths',
      'Verified PDF & QR completion certificates',
      'Instructor Capstone code reviews & 1-on-1 feedback',
      '14-day money-back guarantee & Parent Portal included',
    ],
    perksAr: [
      'وصول غير محدود لجميع الدورات والمسارات المهنية',
      'شهادات إتمام معتمدة بصيغة PDF ورمز QR',
      'مراجعة مشاريع التخرج وتقييم مباشر من المدربين',
      'ضمان استرداد ١٤ يوماً وبوابة ولي الأمر مشمولة',
    ],
  },
  ENTERPRISE: {
    code: 'ENTERPRISE',
    nameEn: 'Enterprise & Teams',
    nameAr: 'باقة الشركات والفرق',
    badgeEn: 'TEAMS & ORGS',
    badgeAr: 'للشركات والفرق',
    unitPrice: 69,
    billingPeriodEn: '$69 / seat / month • Team Dashboard',
    billingPeriodAr: '٦٩$ / مستخدم / شهرياً • لوحة تحكم للفريق',
    perksEn: [
      'All CODLY Pro features for every team seat',
      'Centralized team progress & skill analytics',
      'Custom tech-stack paths & SAML/Okta SSO',
      'Dedicated success manager with 1h SLA',
    ],
    perksAr: [
      'جميع مميزات كودلي برو لكل عضو في فريقك',
      'لوحة متابعة مركزية وتحليلات شاملة لأداء الفريق',
      'مسارات مخصصة لتقنيات الشركة ودخول موحد SSO',
      'مدير نجاح مخصص واتفاقية استجابة خلال ساعة',
    ],
  },
};

function parsePlanParam(raw: string | null): PlanCode {
  const upper = (raw || 'PRO_ANNUAL').toUpperCase();
  if (upper === 'FREE' || upper === 'PRO_MONTHLY' || upper === 'PRO_ANNUAL' || upper === 'ENTERPRISE') {
    return upper;
  }
  return 'PRO_ANNUAL';
}

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
  return digits;
}

export const CheckoutPage: React.FC = () => {
  const { user, lang, t, showToast, login, register, refreshUser } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const selectedPlan = parsePlanParam(searchParams.get('plan'));
  const plan = PLAN_SPECS[selectedPlan];

  // Enterprise seats
  const [seats, setSeats] = useState(5);
  const [companyName, setCompanyName] = useState('');

  // Guest Inline Auth state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('student@codly.io');
  const [authPassword, setAuthPassword] = useState('');
  const [authFirstName, setAuthFirstName] = useState('');
  const [authLastName, setAuthLastName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Payment Method & Billing State
  const [provider, setProvider] = useState<PaymentProvider>('STRIPE');
  const [billingName, setBillingName] = useState(
    user ? `${user.profile?.firstName || ''} ${user.profile?.lastName || ''}`.trim() || user.email : ''
  );
  const [country, setCountry] = useState('Egypt');
  const [vatId, setVatId] = useState('');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('08 / 29');
  const [cardCvc, setCardCvc] = useState('842');
  const [walletPhone, setWalletPhone] = useState('+20 100 555 0192');

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountType: string;
    discountValue: number;
    discountAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  // Confirmation Receipt state (Step 3)
  const [completedOrder, setCompletedOrder] = useState<{
    orderNumber: string;
    planName: string;
    totalPaid: number;
    provider: string;
    validUntil: string;
    couponCode?: string;
    seats?: number;
  } | null>(null);

  const subtotal = useMemo(() => {
    if (selectedPlan === 'ENTERPRISE') return plan.unitPrice * seats;
    return plan.unitPrice;
  }, [selectedPlan, plan.unitPrice, seats]);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal === 0) return 0;
    if (appliedCoupon.discountType === 'PERCENT') {
      return Math.round(subtotal * (appliedCoupon.discountValue / 100) * 100) / 100;
    }
    return Math.min(subtotal, appliedCoupon.discountValue);
  }, [appliedCoupon, subtotal]);

  const totalDue = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  const selectPlan = (code: PlanCode) => {
    setSearchParams({ plan: code });
    if (code === 'FREE') {
      setAppliedCoupon(null);
      setCouponInput('');
    }
  };

  const handleInlineAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        const loggedUser = await login(authEmail, authPassword);
        setBillingName(`${loggedUser.profile?.firstName || ''} ${loggedUser.profile?.lastName || ''}`.trim() || loggedUser.email);
        showToast(t('Signed in! Complete your plan activation below.', 'تم تسجيل الدخول! أكمل تفعيل باقتك بالأسفل.'));
      } else {
        const result = await register({
          firstName: authFirstName.trim() || 'New',
          lastName: authLastName.trim() || 'Learner',
          email: authEmail.trim(),
          password: authPassword,
          role: 'STUDENT',
        });
        setBillingName(`${result.user.profile?.firstName || ''} ${result.user.profile?.lastName || ''}`.trim() || result.user.email);
        showToast(t('Account created! Ready to activate your plan.', 'تم إنشاء حسابك! يمكنك تفعيل الباقة الآن.'));
      }
    } catch (err: any) {
      setAuthError(err.response?.data?.error || t('Authentication failed. Please check your credentials.', 'تعذر تسجيل الدخول. يرجى التحقق من البيانات.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleApplyCoupon = async (overrideCode?: string) => {
    const codeToTry = (overrideCode ?? couponInput).trim().toUpperCase();
    if (!codeToTry) return;
    setCouponError('');
    setCouponLoading(true);
    try {
      const res = await api.post('/commerce/validate-coupon', {
        code: codeToTry,
        subtotal,
      });
      setAppliedCoupon({
        code: res.data.code,
        discountType: res.data.discountType,
        discountValue: res.data.discountValue,
        discountAmount: res.data.discountAmount,
      });
      setCouponInput(res.data.code);
      showToast(t(`Coupon ${res.data.code} applied!`, `تم تطبيق كود الخصم ${res.data.code} بنجاح!`));
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponError(err.response?.data?.error || t('Invalid or expired promo code.', 'كود الخصم غير صالح أو منتهي الصلاحية.'));
    } finally {
      setCouponLoading(false);
    }
  };

  const completeCheckoutMutation = useMutation({
    mutationFn: async () => {
      if (!user) {
        throw new Error(t('Please sign in or create an account in Step 1 first.', 'يرجى تسجيل الدخول أو إنشاء حساب في الخطوة ١ أولاً.'));
      }
      if (selectedPlan === 'FREE') {
        const validUntil = t('Lifetime Free Access', 'وصول مجاني مدى الحياة');
        setCompletedOrder({
          orderNumber: `FREE-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
          planName: lang === 'ar' ? plan.nameAr : plan.nameEn,
          totalPaid: 0,
          provider: t('No Payment Required', 'مجاني بالكامل'),
          validUntil,
        });
        showToast(t('Starter Free plan activated!', 'تم تفعيل الباقة المجانية بنجاح!'));
        return;
      }

      const checkoutRes = await api.post('/commerce/checkout', {
        planCode: selectedPlan,
        couponCode: appliedCoupon?.code,
        provider,
        seats: selectedPlan === 'ENTERPRISE' ? seats : 1,
      });

      const order = checkoutRes.data.order;
      await api.post('/commerce/webhooks/verify', {
        orderId: order.id,
        provider,
        billingName: billingName || user.email,
        country,
        companyName: selectedPlan === 'ENTERPRISE' ? companyName : undefined,
      });

      await refreshUser();

      const days = selectedPlan === 'PRO_ANNUAL' ? 365 : 30;
      const expiryDate = new Date(Date.now() + days * 86400000).toLocaleDateString(
        lang === 'ar' ? 'ar-EG' : 'en-US',
        { year: 'numeric', month: 'long', day: 'numeric' }
      );

      setCompletedOrder({
        orderNumber: order.orderNumber,
        planName: lang === 'ar' ? plan.nameAr : plan.nameEn,
        totalPaid: Number(order.totalAmount),
        provider:
          provider === 'STRIPE'
            ? t('Credit / Debit Card', 'بطاقة بنكية / ائتمان')
            : provider === 'PAYPAL'
            ? 'PayPal'
            : provider === 'FAWRY'
            ? t('Fawry / Mobile Wallet', 'فوري / محفظة إلكترونية')
            : t('Express Pay', 'الدفع السريع'),
        validUntil: expiryDate,
        couponCode: appliedCoupon?.code,
        seats: selectedPlan === 'ENTERPRISE' ? seats : undefined,
      });

      showToast(t('Payment verified & subscription activated!', 'تم تأكيد الدفع وتفعيل اشتراكك بنجاح!'));
    },
    onError: (err: any) => {
      showToast(err.response?.data?.error || err.message || t('Checkout failed. Please try again.', 'فشلت عملية الدفع. يرجى المحاولة مجدداً.'));
    },
  });

  const displayName = user
    ? `${user.profile?.firstName || ''} ${user.profile?.lastName || ''}`.trim() || user.email
    : '';
  const initials = displayName ? displayName.slice(0, 2).toUpperCase() : 'U';

  return (
    <div className="checkout-page">
      {/* Top Progress Stepper */}
      <div className="checkout-top-bar">
        <div className="container checkout-top-inner">
          <Link to="/pricing" className="checkout-back-link">
            <ArrowLeft size={16} />
            <span>{t('Back to Plans', 'العودة إلى الباقات')}</span>
          </Link>

          <ol className="checkout-stepper" aria-label={t('Checkout progress', 'خطوات الاشتراك')}>
            <li className="checkout-step is-done">
              <span className="checkout-step-dot">
                <Check size={13} />
              </span>
              <Link to="/pricing">{t('1. Choose Plan', '١. اختيار الباقة')}</Link>
            </li>
            <li className={`checkout-step${completedOrder ? ' is-done' : ' is-active'}`}>
              <span className="checkout-step-dot">
                {completedOrder ? <Check size={13} /> : '2'}
              </span>
              <span>{t('2. Billing & Payment', '٢. البيانات والدفع')}</span>
            </li>
            <li className={`checkout-step${completedOrder ? ' is-active' : ''}`}>
              <span className="checkout-step-dot">
                {completedOrder ? <Check size={13} /> : '3'}
              </span>
              <span>{t('3. Activation & Access', '٣. التفعيل والبدء')}</span>
            </li>
          </ol>

          <div className="checkout-ssl-pill">
            <Lock size={14} />
            <span>{t('256-bit SSL Secure', 'دفع آمن ومشفّر')}</span>
          </div>
        </div>
      </div>

      {/* STEP 3: SUCCESS CONFIRMATION & OFFICIAL RECEIPT */}
      {completedOrder ? (
        <section className="container checkout-success-section">
          <div className="checkout-success-card">
            <div className="checkout-success-icon">
              <CheckCircle2 size={44} />
            </div>
            <span className="checkout-success-kicker">
              <Sparkles size={13} /> {t('SUBSCRIPTION ACTIVE', 'تم تفعيل الاشتراك بنجاح')}
            </span>
            <h1>
              {t('Welcome to', 'أهلاً بك في')} {completedOrder.planName}!
            </h1>
            <p className="checkout-success-sub">
              {t(
                'Your account has been upgraded immediately. Your receipt and full learning access are ready right now.',
                'تمت ترقية حسابك فوراً. إيصال الاشتراك وجميع الدورات والمميزات متاحة لك الآن.'
              )}
            </p>

            <div className="checkout-receipt-box">
              <div className="checkout-receipt-row">
                <span>{t('Order Reference', 'رقم الطلب')}</span>
                <code>{completedOrder.orderNumber}</code>
              </div>
              <div className="checkout-receipt-row">
                <span>{t('Activated Plan', 'الباقة المفعّلة')}</span>
                <strong>
                  {completedOrder.planName}
                  {completedOrder.seats ? ` (${completedOrder.seats} ${t('seats', 'مقاعد')})` : ''}
                </strong>
              </div>
              <div className="checkout-receipt-row">
                <span>{t('Payment Method', 'وسيلة الدفع')}</span>
                <span>{completedOrder.provider}</span>
              </div>
              {completedOrder.couponCode && (
                <div className="checkout-receipt-row">
                  <span>{t('Promo Code Applied', 'كود الخصم المستخدم')}</span>
                  <span className="checkout-receipt-coupon">{completedOrder.couponCode}</span>
                </div>
              )}
              <div className="checkout-receipt-row">
                <span>{t('Valid Until', 'ساري حتى')}</span>
                <span>{completedOrder.validUntil}</span>
              </div>
              <div className="checkout-receipt-row is-total">
                <span>{t('Total Paid', 'الإجمالي المدفوع')}</span>
                <strong>${completedOrder.totalPaid.toFixed(2)} USD</strong>
              </div>
            </div>

            <div className="checkout-success-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate(user ? getDashboardPathForRole(user.role) : '/student')}
              >
                {t('Go to My Learning Hub', 'انتقل إلى بوابة التعلم')} <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => navigate('/courses')}
              >
                {t('Explore All Courses', 'استكشف جميع الدورات')}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => navigate('/user/edit-profile?tab=subscriptions')}
              >
                {t('Manage Subscription', 'إدارة اشتراكي')}
              </button>
            </div>
          </div>
        </section>
      ) : (
        /* STEP 2: MAIN 2-COLUMN CHECKOUT WORKSPACE */
        <section className="container checkout-main-section">
          <div className="checkout-grid">
            {/* LEFT COLUMN: ACCOUNT + PLAN OPTIONS + PAYMENT */}
            <div className="checkout-left-col">
              {/* SECTION 1: ACCOUNT IDENTITY */}
              <div className="checkout-card">
                <div className="checkout-card-head">
                  <span className="checkout-step-num">1</span>
                  <div>
                    <h2>{t('Account Details', 'بيانات الحساب')}</h2>
                    <p>{t('Your subscription and certificates will be linked to this CODLY account.', 'سيتم ربط الاشتراك والشهادات المعتمدة بهذا الحساب.')}</p>
                  </div>
                </div>

                {user ? (
                  <div className="checkout-verified-user">
                    <div className="checkout-user-avatar">{initials}</div>
                    <div className="checkout-user-meta">
                      <strong>{displayName}</strong>
                      <span>{user.email}</span>
                    </div>
                    <span className="checkout-verified-pill">
                      <UserCheck size={14} /> {t('Signed In', 'مسجل الدخول')}
                    </span>
                  </div>
                ) : (
                  <div className="checkout-guest-auth">
                    <div className="checkout-auth-tabs" role="tablist">
                      <button
                        type="button"
                        className={authMode === 'login' ? 'is-active' : ''}
                        onClick={() => {
                          setAuthMode('login');
                          setAuthError('');
                        }}
                      >
                        {t('Sign In to Existing Account', 'تسجيل الدخول لحساب حالي')}
                      </button>
                      <button
                        type="button"
                        className={authMode === 'register' ? 'is-active' : ''}
                        onClick={() => {
                          setAuthMode('register');
                          setAuthError('');
                        }}
                      >
                        {t('Create New Account', 'إنشاء حساب جديد')}
                      </button>
                    </div>

                    <form onSubmit={handleInlineAuth} className="checkout-inline-auth-form">
                      {authMode === 'register' && (
                        <div className="checkout-field-row">
                          <div className="checkout-field">
                            <label>{t('First Name', 'الاسم الأول')}</label>
                            <input
                              className="checkout-input"
                              required
                              placeholder={t('e.g. Ziad', 'مثال: زياد')}
                              value={authFirstName}
                              onChange={(e) => setAuthFirstName(e.target.value)}
                            />
                          </div>
                          <div className="checkout-field">
                            <label>{t('Last Name', 'اسم العائلة')}</label>
                            <input
                              className="checkout-input"
                              required
                              placeholder={t('e.g. Mahmoud', 'مثال: محمود')}
                              value={authLastName}
                              onChange={(e) => setAuthLastName(e.target.value)}
                            />
                          </div>
                        </div>
                      )}

                      <div className="checkout-field-row">
                        <div className="checkout-field">
                          <label>{t('Email Address', 'البريد الإلكتروني')}</label>
                          <input
                            type="email"
                            className="checkout-input"
                            required
                            value={authEmail}
                            onChange={(e) => setAuthEmail(e.target.value)}
                          />
                        </div>
                        <div className="checkout-field">
                          <label>{t('Password', 'كلمة المرور')}</label>
                          <input
                            type="password"
                            className="checkout-input"
                            required
                            minLength={6}
                            value={authPassword}
                            onChange={(e) => setAuthPassword(e.target.value)}
                          />
                        </div>
                      </div>

                      {authError && <div className="checkout-error-banner">{authError}</div>}

                      <div className="checkout-auth-actions">
                        <button type="submit" className="btn btn-primary" disabled={authLoading}>
                          {authLoading
                            ? t('Authenticating...', 'جاري التحقق...')
                            : authMode === 'login'
                            ? t('Sign In & Continue Checkout', 'دخول ومتابعة الاشتراك')
                            : t('Create Account & Continue', 'إنشاء الحساب والمتابعة')}
                        </button>
                        <Link
                          to={`/login?redirect=${encodeURIComponent(`/checkout?plan=${selectedPlan}`)}`}
                          className="checkout-alt-link"
                        >
                          {t('Use full login page instead', 'الذهاب لصفحة الدخول الكاملة')}
                        </Link>
                      </div>
                    </form>
                  </div>
                )}
              </div>

              {/* SECTION 2: SELECTED PLAN & SWITCHER */}
              <div className="checkout-card">
                <div className="checkout-card-head">
                  <span className="checkout-step-num">2</span>
                  <div>
                    <h2>{t('Selected Plan', 'الباقة المختارة')}</h2>
                    <p>{t('Confirm your plan or switch billing cycle anytime before checkout.', 'تأكد من الباقة المختارة أو بدّل بين الخطط قبل إتمام الدفع.')}</p>
                  </div>
                </div>

                <div className="checkout-plan-selector" role="radiogroup" aria-label={t('Select plan', 'اختر الباقة')}>
                  {(['PRO_ANNUAL', 'PRO_MONTHLY', 'ENTERPRISE', 'FREE'] as PlanCode[]).map((code) => {
                    const spec = PLAN_SPECS[code];
                    const isSelected = selectedPlan === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        className={`checkout-plan-option${isSelected ? ' is-selected' : ''}`}
                        onClick={() => selectPlan(code)}
                      >
                        <div className="checkout-plan-option-top">
                          <strong>{lang === 'ar' ? spec.nameAr : spec.nameEn}</strong>
                          <span className="checkout-plan-option-price">
                            {code === 'FREE'
                              ? '$0'
                              : code === 'PRO_ANNUAL'
                              ? '$18/mo'
                              : code === 'ENTERPRISE'
                              ? '$69/seat'
                              : '$24/mo'}
                          </span>
                        </div>
                        <span className="checkout-plan-option-badge">
                          {lang === 'ar' ? spec.badgeAr : spec.badgeEn}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedPlan === 'ENTERPRISE' && (
                  <div className="checkout-enterprise-box">
                    <div className="checkout-field-row">
                      <div className="checkout-field">
                        <label>{t('Company / Organization Name', 'اسم الشركة أو المؤسسة')}</label>
                        <input
                          className="checkout-input"
                          placeholder={t('e.g. Acme Engineering Ltd.', 'مثال: شركة التقنية المتقدمة')}
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                        />
                      </div>
                      <div className="checkout-field">
                        <label>{t('Number of Team Seats', 'عدد مقاعد الفريق')}</label>
                        <div className="checkout-seats-stepper">
                          <button
                            type="button"
                            onClick={() => setSeats((s) => Math.max(2, s - 1))}
                            aria-label={t('Decrease seats', 'تقليل المقاعد')}
                          >
                            −
                          </button>
                          <strong>{seats} {t('seats', 'مقاعد')}</strong>
                          <button
                            type="button"
                            onClick={() => setSeats((s) => Math.min(250, s + 1))}
                            aria-label={t('Increase seats', 'زيادة المقاعد')}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 3: PAYMENT METHOD & BILLING DETAILS */}
              {selectedPlan !== 'FREE' && (
                <div className="checkout-card">
                  <div className="checkout-card-head">
                    <span className="checkout-step-num">3</span>
                    <div>
                      <h2>{t('Payment Method & Billing', 'وسيلة الدفع وبيانات الفوترة')}</h2>
                      <p>{t('Choose your preferred payment method. All transactions are encrypted.', 'اختر وسيلة الدفع المفضلة لديك. جميع المعاملات مشفرة وآمنة.')}</p>
                    </div>
                  </div>

                  {/* Billing Country & Full Name */}
                  <div className="checkout-field-row" style={{ marginBottom: '1.25rem' }}>
                    <div className="checkout-field">
                      <label>{t('Full Name / Billing Contact', 'الاسم الكامل للفاتورة')}</label>
                      <input
                        className="checkout-input"
                        placeholder={t('Name on invoice', 'الاسم كما يظهر على الفاتورة')}
                        value={billingName}
                        onChange={(e) => setBillingName(e.target.value)}
                      />
                    </div>
                    <div className="checkout-field">
                      <label>{t('Billing Country', 'الدولة')}</label>
                      <select
                        className="checkout-input"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                      >
                        <option value="Egypt">Egypt (مصر)</option>
                        <option value="Saudi Arabia">Saudi Arabia (السعودية)</option>
                        <option value="United Arab Emirates">United Arab Emirates (الإمارات)</option>
                        <option value="Jordan">Jordan (الأردن)</option>
                        <option value="United Kingdom">United Kingdom</option>
                        <option value="United States">United States</option>
                        <option value="Germany">Germany</option>
                      </select>
                    </div>
                  </div>

                  {/* Payment Provider Tabs */}
                  <div className="checkout-provider-tabs" role="tablist">
                    <button
                      type="button"
                      className={`checkout-provider-tab${provider === 'STRIPE' ? ' is-active' : ''}`}
                      onClick={() => setProvider('STRIPE')}
                    >
                      <CreditCard size={17} />
                      <span>{t('Credit / Debit Card', 'بطاقة بنكية')}</span>
                    </button>
                    <button
                      type="button"
                      className={`checkout-provider-tab${provider === 'PAYPAL' ? ' is-active' : ''}`}
                      onClick={() => setProvider('PAYPAL')}
                    >
                      <Globe size={17} />
                      <span>PayPal</span>
                    </button>
                    <button
                      type="button"
                      className={`checkout-provider-tab${provider === 'FAWRY' ? ' is-active' : ''}`}
                      onClick={() => setProvider('FAWRY')}
                    >
                      <Wallet size={17} />
                      <span>{t('Fawry / Wallet', 'فوري / محفظة')}</span>
                    </button>
                    <button
                      type="button"
                      className={`checkout-provider-tab${provider === 'EXPRESS' ? ' is-active' : ''}`}
                      onClick={() => setProvider('EXPRESS')}
                    >
                      <Smartphone size={17} />
                      <span>{t('Apple / Google Pay', 'دفع سريع')}</span>
                    </button>
                  </div>

                  {/* Payment Provider Form Area */}
                  {provider === 'STRIPE' && (
                    <div className="checkout-card-inputs">
                      <div className="checkout-field">
                        <label>{t('Card Number', 'رقم البطاقة')}</label>
                        <div className="checkout-card-num-wrap">
                          <CreditCard size={17} className="checkout-card-icon" />
                          <input
                            className="checkout-input is-with-icon"
                            inputMode="numeric"
                            placeholder="4242 4242 4242 4242"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                          />
                          <span className="checkout-card-brands">VISA • MC • AMEX</span>
                        </div>
                      </div>

                      <div className="checkout-field-row">
                        <div className="checkout-field">
                          <label>{t('Expiration Date', 'تاريخ الانتهاء')}</label>
                          <input
                            className="checkout-input"
                            placeholder="MM / YY"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                          />
                        </div>
                        <div className="checkout-field">
                          <label>{t('Security Code (CVC)', 'رمز الأمان (CVC)')}</label>
                          <input
                            className="checkout-input"
                            inputMode="numeric"
                            maxLength={4}
                            placeholder="123"
                            value={cardCvc}
                            onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          />
                        </div>
                      </div>

                      <div className="checkout-field">
                        <label>{t('Tax / VAT ID (Optional for Company Receipts)', 'الرقم الضريبي (اختياري لفواتير الشركات)')}</label>
                        <input
                          className="checkout-input"
                          placeholder={t('Optional VAT / Tax registration number', 'رقم التسجيل الضريبي إن وجد')}
                          value={vatId}
                          onChange={(e) => setVatId(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {provider === 'PAYPAL' && (
                    <div className="checkout-alt-provider-box">
                      <Globe size={26} color="#0070BA" />
                      <div>
                        <strong>{t('Pay securely with PayPal', 'ادفع بأمان عبر باي بال')}</strong>
                        <p>
                          {t(
                            'Click "Complete Payment" to verify and activate your subscription instantaneously via PayPal Express.',
                            'اضغط "إتمام الدفع" لتأكيد وتفعيل اشتراكك فوراً عبر حساب باي بال.'
                          )}
                        </p>
                      </div>
                    </div>
                  )}

                  {provider === 'FAWRY' && (
                    <div className="checkout-card-inputs">
                      <div className="checkout-field">
                        <label>{t('Mobile Wallet / Fawry Phone Number', 'رقم المحفظة الإلكترونية أو رقم الهاتف لـ فوري')}</label>
                        <input
                          className="checkout-input"
                          placeholder="+20 100 000 0000"
                          value={walletPhone}
                          onChange={(e) => setWalletPhone(e.target.value)}
                        />
                      </div>
                      <p className="checkout-micro-note">
                        {t(
                          'Supports Vodafone Cash, Orange Cash, Etisalat Cash, InstaPay & Fawry Pay reference codes.',
                          'يدعم فودافون كاش، أورنج كاش، اتصالات كاش، إنستاباي، وأكواد فوري.'
                        )}
                      </p>
                    </div>
                  )}

                  {provider === 'EXPRESS' && (
                    <div className="checkout-alt-provider-box">
                      <Smartphone size={26} color="#7657FF" />
                      <div>
                        <strong>{t('1-Click Apple Pay & Google Pay', 'دفع فوري بنقرة واحدة عبر Apple / Google Pay')}</strong>
                        <p>
                          {t(
                            'Biometric tokenized checkout with zero manual card entry required.',
                            'دفع مشفر وفوري بدون الحاجة لإدخال بيانات البطاقة يدوياً.'
                          )}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: STICKY ORDER SUMMARY */}
            <aside className="checkout-summary-col">
              <div className="checkout-summary-card">
                <div className="checkout-summary-header">
                  <span className="checkout-summary-badge">
                    {lang === 'ar' ? plan.badgeAr : plan.badgeEn}
                  </span>
                  <h3>{lang === 'ar' ? plan.nameAr : plan.nameEn}</h3>
                  <p>{lang === 'ar' ? plan.billingPeriodAr : plan.billingPeriodEn}</p>
                </div>

                {plan.savingsNoteEn && (
                  <div className="checkout-savings-banner">
                    <Sparkles size={14} />
                    <span>{lang === 'ar' ? plan.savingsNoteAr : plan.savingsNoteEn}</span>
                  </div>
                )}

                <ul className="checkout-summary-perks">
                  {(lang === 'ar' ? plan.perksAr : plan.perksEn).map((perk) => (
                    <li key={perk}>
                      <Check size={15} className="checkout-perk-check" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>

                {/* Coupon Box (For Paid Plans) */}
                {selectedPlan !== 'FREE' && (
                  <div className="checkout-coupon-box">
                    <label htmlFor="checkout-coupon-input" className="checkout-coupon-label">
                      <Tag size={14} /> {t('Have a promo code?', 'هل لديك كود خصم؟')}
                    </label>
                    <div className="checkout-coupon-row">
                      <input
                        id="checkout-coupon-input"
                        className="checkout-input"
                        placeholder={t('Enter code (e.g. CODLY20)', 'أدخل الكود (مثال: CODLY20)')}
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      />
                      <button
                        type="button"
                        className="btn btn-outline checkout-coupon-btn"
                        disabled={couponLoading || !couponInput.trim()}
                        onClick={() => handleApplyCoupon()}
                      >
                        {couponLoading ? '...' : t('Apply', 'تطبيق')}
                      </button>
                    </div>

                    {appliedCoupon ? (
                      <div className="checkout-coupon-applied">
                        <span>
                          <Ticket size={14} />{' '}
                          <strong>{appliedCoupon.code}</strong> (−{appliedCoupon.discountValue}
                          {appliedCoupon.discountType === 'PERCENT' ? '%' : '$'})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponInput('');
                          }}
                          aria-label={t('Remove coupon', 'إزالة الكود')}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="checkout-coupon-hint"
                        onClick={() => handleApplyCoupon('CODLY20')}
                      >
                        {t('Click to apply 20% off welcome code:', 'اضغط لتطبيق كود خصم ٢٠٪ الترحيبي:')}{' '}
                        <strong>CODLY20</strong>
                      </button>
                    )}

                    {couponError && <p className="checkout-coupon-error">{couponError}</p>}
                  </div>
                )}

                {/* Price Totals */}
                <div className="checkout-totals">
                  <div className="checkout-total-row">
                    <span>
                      {selectedPlan === 'ENTERPRISE'
                        ? `${t('Subtotal', 'المجموع الفرعي')} (${seats} × $69)`
                        : t('Plan Subtotal', 'سعر الباقة')}
                    </span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="checkout-total-row is-discount">
                      <span>{t('Promo Discount', 'خصم الكوبون')} ({appliedCoupon?.code})</span>
                      <span>−${discountAmount.toFixed(2)}</span>
                    </div>
                  )}

                  <div className="checkout-total-row">
                    <span>{t('Taxes & Fees', 'الضرائب والرسوم')}</span>
                    <span>$0.00</span>
                  </div>

                  <div className="checkout-total-row is-grand">
                    <span>{t('Total Due Today', 'الإجمالي المستحق اليوم')}</span>
                    <strong>${totalDue.toFixed(2)}</strong>
                  </div>
                </div>

                {/* Primary Checkout Button */}
                <button
                  type="button"
                  className="btn btn-primary checkout-pay-btn"
                  disabled={completeCheckoutMutation.isPending || !user}
                  onClick={() => completeCheckoutMutation.mutate()}
                >
                  {completeCheckoutMutation.isPending ? (
                    <span>{t('Processing Payment...', 'جاري تأكيد عملية الدفع...')}</span>
                  ) : !user ? (
                    <>
                      <Lock size={16} />
                      <span>{t('Sign In Above to Continue', 'سجّل الدخول بالأعلى للمتابعة')}</span>
                    </>
                  ) : selectedPlan === 'FREE' ? (
                    <>
                      <Sparkles size={16} />
                      <span>{t('Activate Starter Free Plan', 'تفعيل الباقة المجانية الآن')}</span>
                    </>
                  ) : (
                    <>
                      <Lock size={16} />
                      <span>
                        {t('Complete Payment', 'إتمام الدفع وتفعيل الاشتراك')} • ${totalDue.toFixed(2)}
                      </span>
                    </>
                  )}
                </button>

                <div className="checkout-guarantee-foot">
                  <ShieldCheck size={16} color="#10B981" />
                  <span>
                    {t(
                      '14-day 100% money-back guarantee • Cancel anytime in 1 click',
                      'ضمان استرداد ١٠٠٪ خلال ١٤ يوماً • إلغاء في أي وقت بنقرة واحدة'
                    )}
                  </span>
                </div>

                {selectedPlan === 'ENTERPRISE' && (
                  <Link to="/contact?topic=enterprise" className="checkout-invoice-link">
                    <Building2 size={14} />
                    <span>{t('Need a custom purchase order / invoice? Talk to Sales', 'هل تحتاج فاتورة شركات مخصصة؟ تواصل مع المبيعات')}</span>
                  </Link>
                )}
              </div>
            </aside>
          </div>
        </section>
      )}
    </div>
  );
};
