import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  HelpCircle,
  Layers,
  Mail,
  MapPin,
  MessageSquare,
  Minus,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';

/* =========================================================================
   1. LEARNING PATHS (Preserved Export for App compatibility)
   ========================================================================= */
export const LearningPathsPage: React.FC = () => {
  const { lang, t } = usePlatform();
  const { data, isLoading } = useQuery({
    queryKey: ['public-home'],
    queryFn: async () => (await api.get('/public/home')).data,
  });

  return (
    <div className="container" style={{ padding: '2.5rem 1.25rem' }}>
      <h1>{t('Structured Career Learning Paths', 'مسارات التعلم المهنية المنظمة')}</h1>
      <p style={{ color: 'var(--muted)', marginBottom: '2rem' }}>
        {t('Follow step-by-step roadmaps curated by senior engineers.', 'اتبع خرائط طريق خطوة بخطوة صممها كبار المهندسين.')}
      </p>
      {isLoading ? (
        <div className="skeleton" style={{ height: '240px' }} />
      ) : (
        <div className="grid-2">
          {(data?.learningPaths ?? []).map((path: Record<string, any>) => (
            <div key={path.id} className="card">
              <span className="badge badge-purple">
                <Compass size={14} /> {path.estimatedHrs} {t('Hours', 'ساعة تدريبية')}
              </span>
              <h2 style={{ margin: '0.75rem 0 0.4rem' }}>{lang === 'ar' ? path.titleAr : path.titleEn}</h2>
              <p style={{ color: 'var(--muted)' }}>{lang === 'ar' ? path.descriptionAr : path.descriptionEn}</p>
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {(path.courses ?? []).map((item: Record<string, any>, idx: number) => (
                  <Link
                    key={item.courseId}
                    to={`/courses/${item.course.slug}`}
                    style={{
                      padding: '0.65rem 0.9rem',
                      borderRadius: '10px',
                      background: 'var(--surface-alt)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontWeight: 600,
                    }}
                  >
                    <span>
                      {idx + 1}. {lang === 'ar' ? item.course.titleAr : item.course.titleEn}
                    </span>
                    <span style={{ color: 'var(--purple)' }}>→</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* =========================================================================
   2. REDESIGNED HIGH-END PRICING PAGE
   ========================================================================= */
export const PricingPage: React.FC = () => {
  const { lang, t } = usePlatform();
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleChoosePlan = (planCode: 'FREE' | 'PRO_MONTHLY' | 'PRO_ANNUAL' | 'ENTERPRISE') => {
    navigate(`/checkout?plan=${planCode}`);
  };

  const toggleFaq = (index: number) => {
    setOpenFaq((prev) => (prev === index ? null : index));
  };

  const pricingFaqs = [
    {
      qEn: 'Can I cancel or pause my subscription at any time?',
      qAr: 'هل يمكنني إلغاء أو إيقاف اشتراكي في أي وقت؟',
      aEn: 'Yes, absolutely. You can cancel your CODLY Pro membership with a single click from your Account Settings. You will retain full access until the end of your billing cycle with zero cancellation fees.',
      aAr: 'نعم، بكل تأكيد. يمكنك إلغاء اشتراكك بنقرة واحدة من صفحة إعدادات الحساب وستحتفظ بالوصول الكامل حتى نهاية الفترة المدفوعة دون أي رسوم إضافية.',
    },
    {
      qEn: 'What payment methods do you support?',
      qAr: 'ما هي طرق الدفع المدعومة على المنصة؟',
      aEn: 'We support all major Credit/Debit Cards (Visa, MasterCard, American Express), Apple Pay, Google Pay, PayPal, as well as local regional methods including Fawry and mobile wallets across MENA.',
      aAr: 'ندعم جميع البطاقات الائتمانية والبنكية (فيزا، ماستركارد)، وآبل باي، وجوجل باي، وباي بال، بالإضافة إلى وسائل الدفع المحلية مثل فوري والمحافظ الإلكترونية.',
    },
    {
      qEn: 'Are the course certificates officially verifiable by employers?',
      qAr: 'هل الشهادات معتمدة وقابلة للتحقق من قبل أصحاب العمل؟',
      aEn: 'Yes! Every certificate issued by CODLY includes a unique cryptographic verification hash and a permanent public QR verification link. Top tech recruiters can authenticate your capstones directly on our public portal.',
      aAr: 'نعم! تحتوي كل شهادة تصدرها كودلي على معرّف رقمي فريد ورابط تحقق فوري برمز QR، مما يمكن مديري التوظيف والشركات من التحقق من مشاريعك واعتمادك فوراً.',
    },
    {
      qEn: 'Can I switch between monthly and annual plans later?',
      qAr: 'هل يمكنني التبديل بين الخطة الشهرية والسنوية لاحقاً؟',
      aEn: 'Yes. You can upgrade from Monthly to Annual at any moment to lock in the 25% discount. Any unused days on your existing monthly plan will automatically be credited toward your annual membership.',
      aAr: 'نعم، يمكنك الترقية من الخطة الشهرية إلى السنوية في أي وقت للاستفادة من خصم الـ 25٪، وسيتم خصم الأيام المتبقية تلقائياً لصالح اشتراكك السنوي.',
    },
    {
      qEn: 'Do you offer student discounts or non-profit rates?',
      qAr: 'هل تتوفر خصومات خاصة للطلاب أو المنظمات غير الربحية؟',
      aEn: 'Yes, we believe in accessible education. Verified university students and non-profit organizations receive an additional 30% discount. Contact our support team with your student ID or organization email.',
      aAr: 'نعم، نوفر خصماً إضافياً بنسبة 30٪ لطلاب الجامعات والمنظمات غير الربحية. تواصل مع فريق الدعم وقدم بريدك الأكاديمي أو بطاقتك الجامعية لتفعيل الخصم.',
    },
    {
      qEn: 'How does the Enterprise & Teams plan work for corporate training?',
      qAr: 'كيف تعمل خطة الشركات والفرق لتدريب الموظفين؟',
      aEn: 'Enterprise plans include centralized admin seating, detailed employee learning analytics, custom skill roadmaps tailored to your company tech stack, and dedicated senior engineer code reviews.',
      aAr: 'تتضمن باقة الشركات لوحة إدارة مركزية، وتحليلات تفصيلية لتقدم الموظفين، ومسارات مخصصة تناسب بيئة العمل البرمجية لديكم، مع مراجعات كود فردية من كبار المهندسين.',
    },
  ];

  return (
    <div className="pricing-page">
      {/* 1. HERO HEADER */}
      <section className="pricing-hero">
        <div className="container">
          <div className="pricing-hero-badge">
            <Sparkles size={14} />
            <span>{t('TRANSPARENT & FLEXIBLE PLANS', 'خطط اشتراك شفافة ومرنة')}</span>
          </div>

          <h1 className="pricing-hero-title">
            {t('Invest in Your Software Engineering Future', 'استثمر في مستقبلك البرمجي والمهني')}
          </h1>

          <p className="pricing-hero-sub">
            {t(
              'Join thousands of developers mastering full-stack, cloud, AI, and cybersecurity. Start free or unlock full unrestricted catalog access.',
              'انضم إلى آلاف المطورين المتخصصين في تطوير الويب والذكاء الاصطناعي وهندسة السحابة. ابدأ مجاناً أو افتح الوصول الكامل لكل الدورات.'
            )}
          </p>

          {/* Billing Cycle Toggle */}
          <div className="pricing-cycle-switch" role="group" aria-label={t('Billing Cycle', 'دورة الدفع')}>
            <button
              type="button"
              className={`pricing-cycle-btn${billingCycle === 'monthly' ? ' is-active' : ''}`}
              onClick={() => setBillingCycle('monthly')}
            >
              {t('Monthly Billing', 'دفع شهري')}
            </button>
            <button
              type="button"
              className={`pricing-cycle-btn${billingCycle === 'annual' ? ' is-active' : ''}`}
              onClick={() => setBillingCycle('annual')}
            >
              <span>{t('Annual Billing', 'دفع سنوي')}</span>
              <em className="pricing-save-pill">{t('Save 25% + 2 Mo Free', 'وفر ٢٥٪ + شهرين مجاناً')}</em>
            </button>
          </div>
        </div>
      </section>

      {/* 2. THREE PRICING TIERS */}
      <section className="container pricing-cards-section">
        <div className="pricing-grid">
          {/* TIER 1: STARTER FREE */}
          <div className="pricing-card">
            <div className="pricing-card-header">
              <span className="pricing-tier-label">{t('Starter Free', 'الباقة الأساسية المجانية')}</span>
              <p className="pricing-tier-desc">
                {t(
                  'Explore programming fundamentals and interactive coding environments with zero credit card.',
                  'استكشف مبادئ البرمجة ومختبرات الكود التفاعلية مجاناً وبدون الحاجة لبطاقة ائتمان.'
                )}
              </p>
            </div>

            <div className="pricing-price-box">
              <div className="pricing-amount">$0</div>
              <div className="pricing-period">{t('Free forever', 'مجاناً مدى الحياة')}</div>
            </div>

            <div className="pricing-features-wrap">
              <span className="pricing-features-title">{t("WHAT'S INCLUDED:", 'المميزات المشمولة:')}</span>
              <ul className="pricing-features-list">
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('Access to 15+ free foundation courses', 'وصول لأكثر من ١٥ دورة تأسيسية مجانية')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('Interactive in-browser code sandbox', 'مختبر برمجة سحابي تفاعلي بالمتصفح')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('Community student Q&A discussions', 'المشاركة في مجتمع الطلاب والنقاشات البرمجية')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('Standard HD video streaming (720p)', 'مشاهدة الدروس بجودة قياسية (720p)')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('Public certificate verification search', 'التحقق العام من شهادات المطورين')}</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              className="btn btn-outline pricing-cta-btn"
              onClick={() => handleChoosePlan('FREE')}
            >
              {t('Start Learning Free', 'ابدأ التعلم مجاناً')}
            </button>
          </div>

          {/* TIER 2: CODLY PRO (HIGHLIGHTED) */}
          <div className="pricing-card is-popular">
            <div className="pricing-popular-badge">
              <Sparkles size={13} /> {t('MOST POPULAR • BEST VALUE', 'الأكثر طلباً • القيمة الأفضل')}
            </div>

            <div className="pricing-card-header">
              <span className="pricing-tier-label">{t('CODLY Pro All-Access', 'كودلي برو الشامل')}</span>
              <p className="pricing-tier-desc">
                {t(
                  'The complete pass for serious developers wanting fast career placement, real capstones, and certificates.',
                  'الاشتراك الكامل للمطورين الطموحين للوصول لكل مسارات الاحتراف والمشاريع الواقعية.'
                )}
              </p>
            </div>

            <div className="pricing-price-box">
              <div className="pricing-amount">
                {billingCycle === 'annual' ? '$18' : '$24'}
                <span className="pricing-unit">{t('/ month', '/ شهرياً')}</span>
              </div>
              <div className="pricing-period">
                {billingCycle === 'annual'
                  ? t('Billed $216 annually (Save $72/year)', 'يُحسب ٢١٦$ سنوياً (توفير ٧٢$ سنوياً)')
                  : t('Billed monthly, cancel anytime', 'اشتراك شهري مرن، إلغاء في أي وقت')}
              </div>
            </div>

            <div className="pricing-features-wrap">
              <span className="pricing-features-title">{t('EVERYTHING IN FREE, PLUS:', 'كل مميزات الباقة المجانية، بالإضافة إلى:')}</span>
              <ul className="pricing-features-list">
                <li>
                  <Check size={16} className="pricing-check-icon is-pro" />
                  <strong>{t('Unlimited access to all 50+ masterclasses & tracks', 'وصول غير محدود لجميع الدورات والمسارات الاحترافية')}</strong>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon is-pro" />
                  <strong>{t('Verified accredited certificates with unique QR codes', 'شهادات معتمدة برقم تسلسلي ورمز QR موثق')}</strong>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon is-pro" />
                  <span>{t('Instructor code review on Capstone assignments', 'مراجعة وتقييم مشاريع التخرج من المدربين مباشرة')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon is-pro" />
                  <span>{t('Weekly live engineering workshops & Q&A', 'ورش عمل برمجية أسبوعية وحصص إجابة مباشرة')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon is-pro" />
                  <span>{t('Full downloadable project source codes & assets', 'تحميل الأكواد المصدرية والمشاريع الكاملة')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon is-pro" />
                  <span>{t('Parent / Guardian monitoring portal included', 'بوابة متابعة ولي الأمر مشمولة')}</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              className="btn btn-primary pricing-cta-btn is-pro-btn"
              onClick={() => handleChoosePlan(billingCycle === 'annual' ? 'PRO_ANNUAL' : 'PRO_MONTHLY')}
            >
              {t('Continue with CODLY Pro', 'المتابعة بباقة كودلي برو')}
            </button>
          </div>

          {/* TIER 3: ENTERPRISE & TEAMS */}
          <div className="pricing-card">
            <div className="pricing-card-header">
              <span className="pricing-tier-label">{t('Enterprise & Teams', 'باقة الشركات والفرق')}</span>
              <p className="pricing-tier-desc">
                {t(
                  'Tailored tech stack roadmaps, centralized team progress analytics, and dedicated senior engineering mentors.',
                  'مسارات تدريب مخصصة لتقنيات شركتك، لوحة متابعة موحدة، ومدربون متخصصون لفرق العمل.'
                )}
              </p>
            </div>

            <div className="pricing-price-box">
              <div className="pricing-amount">
                $69
                <span className="pricing-unit">{t('/ seat / mo', '/ مستخدم / شهرياً')}</span>
              </div>
              <div className="pricing-period">{t('Billed annually or custom invoice', 'دفع سنوي أو فواتير مخصصة للشركات')}</div>
            </div>

            <div className="pricing-features-wrap">
              <span className="pricing-features-title">{t('DESIGNED FOR ORGANIZATIONS:', 'مخصصة للشركات والمنظمات:')}</span>
              <ul className="pricing-features-list">
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('All Pro features for every team member seat', 'جميع مميزات برو لكل مهندس في فريقك')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('Centralized team analytics & progress reporting', 'لوحة تحكم إدارية مركزية وتقارير أداء')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('Custom tailored curriculum aligned to your stack', 'مناهج تدريبية مخصصة لتقنيات شركتك')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('Single Sign-On (SAML / Okta / Google Workspace)', 'تسجيل دخول موحد (SSO / Okta)')}</span>
                </li>
                <li>
                  <Check size={16} className="pricing-check-icon" />
                  <span>{t('Dedicated customer success manager & 1h SLA', 'مدير حساب مخصص ودعم فني على مدار الساعة')}</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              className="btn btn-outline pricing-cta-btn"
              onClick={() => handleChoosePlan('ENTERPRISE')}
            >
              {t('Configure Enterprise Plan', 'إعداد باقة الشركات والفرق')}
            </button>
          </div>
        </div>
      </section>

      {/* 3. TRUST & GUARANTEE PILLARS */}
      <section className="container pricing-trust-section">
        <div className="pricing-trust-grid">
          <div className="pricing-trust-item">
            <div className="pricing-trust-icon">
              <ShieldCheck size={26} color="#10B981" />
            </div>
            <div>
              <h4>{t('14-Day Money-Back Guarantee', 'ضمان استرداد الأموال لمدة ١٤ يوماً')}</h4>
              <p>
                {t(
                  'Try CODLY Pro completely risk-free. If you are not satisfied with your progress, get a 100% full refund with no questions asked.',
                  'جرّب كودلي برو بأمان تام. إن لم تكن راضياً عن تقدمك خلال أول ١٤ يوماً، استرد اشتراكك بالكامل دون أي تعقيد.'
                )}
              </p>
            </div>
          </div>

          <div className="pricing-trust-item">
            <div className="pricing-trust-icon">
              <Clock size={26} color="#6366F1" />
            </div>
            <div>
              <h4>{t('1-Click Cancellation Anytime', 'إلغاء فوري بنقرة واحدة')}</h4>
              <p>
                {t(
                  'No long-term lock-ins or contracts. Easily cancel, pause, or switch plans from your profile settings anytime.',
                  'لا توجد أي عقود ملزمة أو رسوم خفية. يمكنك إيقاف أو إلغاء اشتراكك بسهولة بضغطة زر واحدة من إعدادات حسابك.'
                )}
              </p>
            </div>
          </div>

          <div className="pricing-trust-item">
            <div className="pricing-trust-icon">
              <Award size={26} color="#F59E0B" />
            </div>
            <div>
              <h4>{t('Accredited & Verifiable Certificates', 'شهادات معتمدة وموثقة')}</h4>
              <p>
                {t(
                  'Every certificate comes with a cryptographically verifiable code and direct 1-click sharing to LinkedIn and your resume.',
                  'تحمل كل شهادة رمزاً رقمياً معتمداً يمكن لأصحاب العمل والشركات التحقق منه بنقرة واحدة وإضافتها لـ LinkedIn.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FULL FEATURE COMPARISON MATRIX */}
      <section className="container pricing-matrix-section">
        <div className="pricing-section-header">
          <h2>{t('Detailed Plan Feature Comparison', 'مقارنة تفصيلية بين باقات الاشتراك')}</h2>
          <p>{t('Everything you need to know about what is included in each tier.', 'تعرف على كل المزايا والمواصفات المتاحة في كل باقة.')}</p>
        </div>

        <div className="pricing-table-frame">
          <table className="pricing-table">
            <thead>
              <tr>
                <th>{t('Features & Capabilities', 'الميزات والإمكانيات')}</th>
                <th>{t('Starter Free', 'الباقة المجانية')}</th>
                <th className="pricing-table-highlight">{t('CODLY Pro', 'كودلي برو')}</th>
                <th>{t('Enterprise', 'الشركات والفرق')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t('Course Access', 'الوصول للدورات')}</td>
                <td>{t('15+ Foundation Courses', '١٥+ دورة تأسيسية')}</td>
                <td className="pricing-table-highlight"><strong>{t('Full Catalog (50+ Courses)', 'الكتالوج كاملاً (٥٠+ دورة)')}</strong></td>
                <td><strong>{t('Full Catalog + Custom Paths', 'الكتالوج كاملاً + مسارات مخصصة')}</strong></td>
              </tr>
              <tr>
                <td>{t('Interactive Lab Sandbox', 'مختبر البرمجة السحابي')}</td>
                <td><Check size={18} color="#10B981" /></td>
                <td className="pricing-table-highlight"><Check size={18} color="#10B981" /></td>
                <td><Check size={18} color="#10B981" /></td>
              </tr>
              <tr>
                <td>{t('Verified Completion Certificates', 'شهادات الإتمام المعتمدة')}</td>
                <td><Minus size={18} color="var(--muted)" /></td>
                <td className="pricing-table-highlight"><Check size={18} color="#10B981" /></td>
                <td><Check size={18} color="#10B981" /></td>
              </tr>
              <tr>
                <td>{t('Instructor Capstone Grading & Feedback', 'تقييم الواجبات ومشاريع التخرج')}</td>
                <td><Minus size={18} color="var(--muted)" /></td>
                <td className="pricing-table-highlight"><Check size={18} color="#10B981" /></td>
                <td><Check size={18} color="#10B981" /></td>
              </tr>
              <tr>
                <td>{t('Weekly Live Q&A and Engineering Labs', 'ورش العمل وجلسات الأسئلة المباشرة')}</td>
                <td><Minus size={18} color="var(--muted)" /></td>
                <td className="pricing-table-highlight"><Check size={18} color="#10B981" /></td>
                <td><Check size={18} color="#10B981" /></td>
              </tr>
              <tr>
                <td>{t('Downloadable Project Source Codes', 'تحميل المشاريع والأكواد المصدرية')}</td>
                <td><Minus size={18} color="var(--muted)" /></td>
                <td className="pricing-table-highlight"><Check size={18} color="#10B981" /></td>
                <td><Check size={18} color="#10B981" /></td>
              </tr>
              <tr>
                <td>{t('Centralized Team Progress Analytics', 'لوحة تحكم وتقارير تقدم الفريق')}</td>
                <td><Minus size={18} color="var(--muted)" /></td>
                <td className="pricing-table-highlight"><Minus size={18} color="var(--muted)" /></td>
                <td><Check size={18} color="#10B981" /></td>
              </tr>
              <tr>
                <td>{t('Enterprise SSO & Custom Invoicing', 'تسجيل دخول موحد وفواتير ضريبية للشركات')}</td>
                <td><Minus size={18} color="var(--muted)" /></td>
                <td className="pricing-table-highlight"><Minus size={18} color="var(--muted)" /></td>
                <td><Check size={18} color="#10B981" /></td>
              </tr>
              <tr>
                <td>{t('Customer Support Level', 'مستوى الدعم الفني')}</td>
                <td>{t('Community Forums', 'منتدى المجتمع')}</td>
                <td className="pricing-table-highlight"><strong>{t('Priority 24/7 Support', 'دعم فني متميز على مدار الساعة')}</strong></td>
                <td><strong>{t('Dedicated Manager (1h SLA)', 'مدير حساب مخصص (استجابة خلال ساعة)')}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. PRICING FAQ ACCORDION */}
      <section className="container pricing-faq-section">
        <div className="pricing-section-header">
          <h2>{t('Frequently Asked Questions', 'الأسئلة الأكثر شيوعاً حول الاشتراكات')}</h2>
          <p>{t('Got a question about our pricing plans? We have got you covered.', 'كل ما تحتاج معرفته عن الأسعار وطرق الدفع والاشتراك.')}</p>
        </div>

        <div className="pricing-faq-list">
          {pricingFaqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className={`pricing-faq-card${isOpen ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="pricing-faq-question"
                  onClick={() => toggleFaq(idx)}
                  aria-expanded={isOpen}
                >
                  <span>{lang === 'ar' ? faq.qAr : faq.qEn}</span>
                  <span className="pricing-faq-icon">{isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</span>
                </button>
                {isOpen && (
                  <div className="pricing-faq-answer">
                    <p>{lang === 'ar' ? faq.aAr : faq.aEn}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. CALL TO ACTION STRIP */}
      <section className="container pricing-cta-strip">
        <div className="pricing-cta-box">
          <div className="pricing-cta-content">
            <h3>{t('Still have questions or need custom team training?', 'هل لديك استفسار إضافي أو تحتاج تدريباً مخصصاً لفريقك؟')}</h3>
            <p>
              {t(
                'Our learning advisors are available to guide you to the right plan and demonstrate platform features.',
                'فريقنا الاستشاري متواجد لمساعدتك في اختيار الباقة المناسبة وشرح ميزات المنصة بالكامل.'
              )}
            </p>
          </div>
          <div className="pricing-cta-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/contact?topic=enterprise')}
            >
              {t('Contact Advisory Team', 'تحدث مع مستشار تدريب')} <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

/* =========================================================================
   3. BLOG PAGE (Preserved Export for App compatibility)
   ========================================================================= */
export const BlogPage: React.FC = () => {
  const { lang, t } = usePlatform();
  const { data } = useQuery({
    queryKey: ['public-home'],
    queryFn: async () => (await api.get('/public/home')).data,
  });

  return (
    <div className="container" style={{ padding: '2.5rem 1.25rem' }}>
      <h1>{t('CODLY Engineering & EdTech Blog', 'مدونة كودلي الهندسية والتعليمية')}</h1>
      <div className="grid-2" style={{ marginTop: '1.5rem' }}>
        {(data?.blogPosts ?? []).map((post: Record<string, any>) => (
          <article key={post.id} className="card">
            <span className="badge badge-mint">
              <FileText size={13} /> {new Date(post.publishedAt || post.createdAt).toLocaleDateString()}
            </span>
            <h2 style={{ margin: '0.75rem 0 0.5rem' }}>{lang === 'ar' ? post.titleAr : post.titleEn}</h2>
            <p style={{ color: 'var(--muted)' }}>{lang === 'ar' ? post.excerptAr : post.excerptEn}</p>
            <p style={{ lineHeight: 1.65 }}>{lang === 'ar' ? post.contentAr : post.contentEn}</p>
          </article>
        ))}
      </div>
    </div>
  );
};

/* =========================================================================
   4. REDESIGNED HIGH-END CONTACT & HELP PAGE
   ========================================================================= */
export const ContactAndHelpPage: React.FC = () => {
  const { lang, t, showToast } = usePlatform();
  const [searchParams] = useSearchParams();
  const initialTopic = searchParams.get('topic') || 'general';

  const [selectedTopic, setSelectedTopic] = useState(initialTopic);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const mutation = useMutation({
    mutationFn: async () => {
      return api.post('/public/contact', {
        name: form.name.trim(),
        email: form.email.trim(),
        subject: `[${selectedTopic.toUpperCase()}] ${form.subject.trim()}`,
        message: form.phone.trim() ? `${form.message.trim()}\n\nContact Phone: ${form.phone.trim()}` : form.message.trim(),
      });
    },
    onSuccess: () => {
      showToast(t('Your inquiry has been received! Our support team will reply within 2 hours.', 'تم استلام رسالتك بنجاح! سيقوم فريق الدعم بالرد خلال ساعتين.'));
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    },
    onError: () => {
      showToast(t('Failed to deliver message. Please verify your fields or contact support directly.', 'تعذر إرسال الرسالة. يرجى التأكد من الحقول أو مراسلتنا مباشرة.'));
    },
  });

  const topics = [
    { id: 'general', labelEn: 'General Inquiry', labelAr: 'استفسار عام' },
    { id: 'curriculum', labelEn: 'Course & Curriculum', labelAr: 'مناهج ودورات' },
    { id: 'technical', labelEn: 'Technical & Platform Issue', labelAr: 'مشكلة تقنية' },
    { id: 'billing', labelEn: 'Billing & Refunds', labelAr: 'فواتير واشتراكات' },
    { id: 'enterprise', labelEn: 'Enterprise & Team Training', labelAr: 'تدريب الشركات والفرق' },
    { id: 'instructor', labelEn: 'Teach on CODLY', labelAr: 'انضم كمدرب' },
  ];

  const quickFaqs = [
    {
      qEn: 'How long does it take for instructor assignments to be evaluated?',
      qAr: 'كم من الوقت يستغرق تقييم الواجبات ومشاريع التخرج من المدربين؟',
      aEn: 'Our instructors review and score coding assignments within 24 to 48 hours, providing inline code feedback and rubric recommendations directly in your student hub.',
      aAr: 'يقوم مدربو كودلي بمراجعة وتقييم المشاريع البرمجية خلال ٢٤ إلى ٤٨ ساعة كحد أقصى، مع تقديم ملاحظات كود تفصيلية وتوجيهات عملية داخل بوابتك الدراسية.',
    },
    {
      qEn: 'I lost my password or cannot access my student account. What should I do?',
      qAr: 'فقدت كلمة المرور أو أواجه صعوبة في تسجيل الدخول، ماذا أفعل؟',
      aEn: 'You can use our automated Reset Password portal, or email support@codly.io with your registered email for an instant one-time login recovery link.',
      aAr: 'يمكنك استخدام رابط "نسيت كلمة المرور" لاستعادة كلمة المرور فوراً، أو مراسلة support@codly.io من بريدك المسجل لإرسال رابط دخول آمن فوري.',
    },
    {
      qEn: 'Can I get an official tax invoice or company receipt for my employer?',
      qAr: 'هل يمكنني الحصول على فاتورة ضريبية رسمية لتقديمها لجهة عملي؟',
      aEn: 'Yes! All Pro and Enterprise subscriptions provide downloadable official PDF VAT invoices directly in your Account Settings under the Payment Methods tab.',
      aAr: 'نعم! تتيح المنصة تحميل فواتير ضريبية رسمية بصيغة PDF فور إتمام أي اشتراك من خلال صفحة إعدادات الحساب > طرق الدفع وسجل المشتريات.',
    },
  ];

  return (
    <div className="contact-page">
      {/* 1. HERO HEADER */}
      <section className="contact-hero">
        <div className="container">
          <div className="contact-hero-badge">
            <MessageSquare size={14} />
            <span>{t('24/7 ENGINEERING & PLATFORM SUPPORT', 'دعم فني وهندسي على مدار الساعة')}</span>
          </div>

          <h1 className="contact-hero-title">
            {t("Let's Start a Conversation", 'تواصل مع فريق منصة كودلي')}
          </h1>

          <p className="contact-hero-sub">
            {t(
              'Have a question about a course track, enterprise team training, or technical assistance? Our global team is always ready to help you succeed.',
              'هل لديك استفسار عن مسار تعليمي، أو ترغب في تدريب فريق شركتك، أو تحتاج لمساعدة تقنية؟ فريقنا جاهز دائماً لمساعدتك.'
            )}
          </p>
        </div>
      </section>

      {/* 2. QUICK CONTACT CHANNELS STRIP */}
      <section className="container contact-channels-section">
        <div className="contact-channels-grid">
          <div className="contact-channel-card">
            <div className="contact-channel-icon is-live">
              <Zap size={22} />
            </div>
            <h3>{t('Live Support Chat', 'محادثة الدعم المباشر')}</h3>
            <p>{t('Chat directly with our technical advisors. Average response under 5 minutes.', 'تحدث فوراً مع مستشارينا التقنيين. متوسط الاستجابة أقل من ٥ دقائق.')}</p>
            <span className="contact-channel-link">
              {t('Available 24/7 in English & Arabic', 'متاح ٢٤/٧ بالعربية والإنجليزية')}
            </span>
          </div>

          <a href="mailto:support@codly.io" className="contact-channel-card">
            <div className="contact-channel-icon is-mail">
              <Mail size={22} />
            </div>
            <h3>{t('Email Support', 'الدعم عبر البريد')}</h3>
            <p>{t('Direct inbox for student support, bug reports, and certificate verification.', 'مكتب الدعم المباشر لاستفسارات الطلاب والشهادات والمساعدة التقنية.')}</p>
            <span className="contact-channel-link">support@codly.io →</span>
          </a>

          <a href="mailto:partners@codly.io" className="contact-channel-card">
            <div className="contact-channel-icon is-biz">
              <Building2 size={22} />
            </div>
            <h3>{t('Enterprise & Partners', 'الشركات والشركاء')}</h3>
            <p>{t('Custom corporate training solutions, university accreditations, and bulk seats.', 'حلول تدريب الشركات، شراكات الجامعات، والاشتراكات المؤسسية.')}</p>
            <span className="contact-channel-link">partners@codly.io →</span>
          </a>

          <div className="contact-channel-card">
            <div className="contact-channel-icon is-community">
              <Users size={22} />
            </div>
            <h3>{t('Developer Community', 'مجتمع المطورين')}</h3>
            <p>{t('Join over 15,000 developers on our official Discord and GitHub forums.', 'انضم لأكثر من ١٥ ألف مطور على مجتمع ديسكورد وجيت هب الرسمي.')}</p>
            <span className="contact-channel-link">{t('discord.gg/codly', 'discord.gg/codly')} →</span>
          </div>
        </div>
      </section>

      {/* 3. MAIN FORM & HELP INFO LAYOUT */}
      <section className="container contact-main-section">
        <div className="contact-layout">
          {/* LEFT: INTERACTIVE SUPPORT FORM */}
          <div className="contact-form-card">
            <div className="contact-form-header">
              <h2>{t('Send Us a Message', 'أرسل لنا رسالة')}</h2>
              <p>{t('Fill out the form below and an engineer will respond to your ticket promptly.', 'املأ النموذج أدناه وسيقوم أحد مهندسي الدعم بالرد عليك سريعاً.')}</p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                mutation.mutate();
              }}
              className="contact-form-body"
            >
              {/* Topic Picker Chips */}
              <div className="contact-field-group">
                <label className="contact-label">{t('What can we help you with?', 'ما هو موضوع استفسارك؟')}</label>
                <div className="contact-topic-chips" role="radiogroup">
                  {topics.map((tItem) => (
                    <button
                      key={tItem.id}
                      type="button"
                      className={`contact-chip${selectedTopic === tItem.id ? ' is-selected' : ''}`}
                      onClick={() => setSelectedTopic(tItem.id)}
                    >
                      {lang === 'ar' ? tItem.labelAr : tItem.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name & Email Row */}
              <div className="contact-input-row">
                <div className="contact-field-group">
                  <label htmlFor="contact-name" className="contact-label">
                    {t('Your Name', 'الاسم الكامل')} <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    id="contact-name"
                    className="contact-input"
                    required
                    placeholder={t('e.g. Sarah Jenkins', 'مثال: سارة أحمد')}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>

                <div className="contact-field-group">
                  <label htmlFor="contact-email" className="contact-label">
                    {t('Email Address', 'البريد الإلكتروني')} <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    className="contact-input"
                    required
                    placeholder="name@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>

              {/* Phone & Subject Row */}
              <div className="contact-input-row">
                <div className="contact-field-group">
                  <label htmlFor="contact-phone" className="contact-label">
                    {t('Phone / WhatsApp (Optional)', 'رقم الهاتف أو واتساب (اختياري)')}
                  </label>
                  <input
                    id="contact-phone"
                    className="contact-input"
                    placeholder="+20 100 000 0000"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>

                <div className="contact-field-group">
                  <label htmlFor="contact-subject" className="contact-label">
                    {t('Subject Line', 'موضوع الرسالة')} <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    id="contact-subject"
                    className="contact-input"
                    required
                    placeholder={t('Brief summary of inquiry', 'ملخص سريع للاستفسار')}
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                </div>
              </div>

              {/* Message Textarea */}
              <div className="contact-field-group">
                <label htmlFor="contact-message" className="contact-label">
                  {t('Detailed Message', 'تفاصيل الرسالة')} <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <textarea
                  id="contact-message"
                  className="contact-textarea"
                  rows={5}
                  required
                  placeholder={t(
                    'Please share any relevant details, course title, or links so we can assist you quickly...',
                    'يرجى توضيح أي تفاصيل مهمة، اسم الدورة، أو المشكلة لنتمكن من مساعدتك بأسرع شكل...'
                  )}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="btn btn-primary contact-submit-btn"
                disabled={mutation.isPending}
              >
                {mutation.isPending ? (
                  <span>{t('Sending Message...', 'جاري الإرسال...')}</span>
                ) : (
                  <>
                    <Send size={16} /> <span>{t('Send Support Ticket', 'إرسال التذكرة')}</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* RIGHT: LIVE HELP & FAQ SIDEBAR */}
          <div className="contact-sidebar">
            {/* Live Status Card */}
            <div className="contact-status-box">
              <div className="contact-status-indicator">
                <span className="contact-status-dot" />
                <strong>{t('Support Center Online', 'مركز الدعم متصل الآن')}</strong>
              </div>
              <p>
                {t(
                  'Our average first-response turnaround time is currently under 18 minutes.',
                  'متوسط زمن أول رد حالياً أقل من ١٨ دقيقة لجميع التذاكر الواردة.'
                )}
              </p>
              <div className="contact-status-badge">
                <ShieldCheck size={16} />
                <span>{t('98.4% Customer Satisfaction Rate', 'نسبة رضا ٩٨.٤٪ من الطلاب')}</span>
              </div>
            </div>

            {/* Global Offices Strip */}
            <div className="contact-locations-card">
              <h4>{t('Global Hubs & Campuses', 'المقرات والمراكز الإقليمية')}</h4>
              <ul className="contact-locations-list">
                <li>
                  <MapPin size={16} className="contact-pin-icon" />
                  <div>
                    <strong>{t('Cairo Tech Campus', 'فرع القاهرة التكنولوجي')}</strong>
                    <span>Smart Village, Building B12, Giza, Egypt</span>
                  </div>
                </li>
                <li>
                  <MapPin size={16} className="contact-pin-icon" />
                  <div>
                    <strong>{t('Dubai Silicon Oasis Hub', 'مقر دبي للابتكار')}</strong>
                    <span>Dtec Hub, Silicon Park, Dubai, UAE</span>
                  </div>
                </li>
                <li>
                  <MapPin size={16} className="contact-pin-icon" />
                  <div>
                    <strong>{t('London Headquarters', 'المقر الأوروبي - لندن')}</strong>
                    <span>Silicon Roundabout, Old St, London EC1V, UK</span>
                  </div>
                </li>
              </ul>
            </div>

            {/* Quick Support FAQs */}
            <div className="contact-quick-faqs">
              <h4>{t('Quick Self-Service Answers', 'إجابات فورية لأبرز التساؤلات')}</h4>
              <div className="contact-faq-stack">
                {quickFaqs.map((q, idx) => {
                  const isOpen = activeFaq === idx;
                  return (
                    <div key={idx} className={`contact-faq-item${isOpen ? ' is-active' : ''}`}>
                      <button
                        type="button"
                        className="contact-faq-header"
                        onClick={() => setActiveFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                      >
                        <span>{lang === 'ar' ? q.qAr : q.qEn}</span>
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                      {isOpen && (
                        <div className="contact-faq-body">
                          <p>{lang === 'ar' ? q.aAr : q.aEn}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

