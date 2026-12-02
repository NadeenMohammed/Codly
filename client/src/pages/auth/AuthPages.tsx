import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Presentation,
  ShieldCheck,
  Sparkles,
  Terminal,
  User,
} from 'lucide-react';
import { api } from '../../lib/api';
import { getDashboardPathForRole, usePlatform } from '../../context/PlatformContext';

function toErrorString(err: any, fallback: string): string {
  const raw = err?.response?.data?.error ?? err?.response?.data?.message ?? err?.message;
  if (typeof raw === 'string' && raw.trim()) return raw;
  if (raw && typeof raw === 'object') {
    if (typeof raw.message === 'string' && raw.message.trim()) return raw.message;
    if (typeof raw.code === 'string') return raw.code;
  }
  return fallback;
}

type LoginRoleKey = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';

const QUICK_ROLES: Array<{
  role: LoginRoleKey;
  labelEn: string;
  labelAr: string;
  descEn: string;
  descAr: string;
  email: string;
  icon: React.ReactNode;
}> = [
  {
    role: 'STUDENT',
    labelEn: 'Student',
    labelAr: 'طالب',
    descEn: 'Learn & earn certificates',
    descAr: 'تعلّم واحصل على الشهادات',
    email: 'student@codly.io',
    icon: <GraduationCap size={18} />,
  },
  {
    role: 'INSTRUCTOR',
    labelEn: 'Instructor',
    labelAr: 'مدرب',
    descEn: 'Teach & mentor learners',
    descAr: 'درّس وأرشد المتعلمين',
    email: 'instructor@codly.io',
    icon: <Presentation size={18} />,
  },
  {
    role: 'ADMIN',
    labelEn: 'Admin',
    labelAr: 'إدارة',
    descEn: 'Manage platform & catalog',
    descAr: 'إدارة المنصة والمناهج',
    email: 'admin@codly.io',
    icon: <ShieldCheck size={18} />,
  },
];

const AuthShowcasePanel: React.FC<{
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
}> = ({ titleEn, titleAr, subtitleEn, subtitleAr }) => {
  const { t } = usePlatform();

  return (
    <aside className="auth-showcase">
      <div className="auth-showcase-top">
        <span className="auth-showcase-badge">
          <Sparkles size={14} /> {t('Code Your Future. Create Your Success.', 'برمج مستقبلك. اصنع نجاحك.')}
        </span>

        <h2>{t(titleEn, titleAr)}</h2>
        <p>{t(subtitleEn, subtitleAr)}</p>

        <ul className="auth-showcase-list">
          <li>
            <CheckCircle2 size={17} />
            <span>{t('Interactive coding labs & real-world capstone projects', 'مختبرات برمجة تفاعلية ومشاريع عملية حقيقية')}</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span>{t('Full English & Arabic (RTL) bilingual learning experience', 'تجربة تعلم كاملة باللغتين العربية والإنجليزية')}</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span>{t('Structured career paths & publicly verifiable certificates', 'مسارات مهنية منظمة وشهادات معتمدة قابلة للتحقق')}</span>
          </li>
        </ul>
      </div>

      <div className="auth-showcase-footer">
        <div className="auth-showcase-stat">
          <Terminal size={16} />
          <div>
            <strong>8,500+</strong>
            <span>{t('Active Learners', 'متعلم نشط')}</span>
          </div>
        </div>
        <div className="auth-showcase-stat">
          <Award size={16} />
          <div>
            <strong>4.9 / 5</strong>
            <span>{t('Learner Rating', 'تقييم المتعلمين')}</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export const LoginPage: React.FC = () => {
  const { login, t, showToast } = usePlatform();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password, needsTwoFactor ? twoFactorCode : undefined);
      showToast(t('Signed in to CODLY', 'تم تسجيل الدخول إلى كودلي بنجاح'));
      const targetPath = redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : getDashboardPathForRole(user?.role || 'STUDENT');
      navigate(targetPath);
    } catch (err: any) {
      if (err?.requiresTwoFactor) {
        setNeedsTwoFactor(true);
        setError(t('Enter your 6-digit Two-Factor Authentication code.', 'أدخل رمز المصادقة الثنائية المكون من 6 أرقام.'));
      } else {
        setError(
          toErrorString(
            err,
            t('Invalid email or password. Please try again.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.')
          )
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <AuthShowcasePanel
          titleEn="Welcome back to your CODLY learning workspace"
          titleAr="أهلاً بعودتك إلى مساحة التعلم الخاصة بك في كودلي"
          subtitleEn="Sign in with your email and password — CODLY automatically routes you to your Student, Instructor, or Admin portal."
          subtitleAr="سجّل دخولك بالبريد الإلكتروني وكلمة المرور — وسيتم توجيهك تلقائياً إلى لوحة الطالب أو المدرب أو الإدارة."
        />

        <div className="auth-form-panel">
          <div className="auth-form-header">
            <h1>{t('Sign in to CODLY', 'تسجيل الدخول إلى كودلي')}</h1>
            <p>{t('Enter your email and password to continue.', 'أدخل بريدك الإلكتروني وكلمة المرور للمتابعة.')}</p>
          </div>

          {error && (
            <div className="auth-error-banner" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label htmlFor="login-email">{t('Email address', 'البريد الإلكتروني')}</label>
              <div className="auth-input-wrap">
                <Mail size={16} className="auth-input-icon" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="auth-field">
              <div className="auth-label-row">
                <label htmlFor="login-password">{t('Password', 'كلمة المرور')}</label>
                <Link to="/forgot-password" className="auth-forgot-link">
                  {t('Forgot password?', 'نسيت كلمة المرور؟')}
                </Link>
              </div>
              <div className="auth-input-wrap">
                <Lock size={16} className="auth-input-icon" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  aria-label={showPassword ? t('Hide password', 'إخفاء كلمة المرور') : t('Show password', 'إظهار كلمة المرور')}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {needsTwoFactor && (
              <div className="auth-field">
                <label htmlFor="login-2fa">{t('2FA Verification Code (6 digits)', 'رمز التحقق الثنائي (6 أرقام)')}</label>
                <div className="auth-input-wrap">
                  <Lock size={16} className="auth-input-icon" aria-hidden="true" />
                  <input
                    id="login-2fa"
                    type="text"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value)}
                  />
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary auth-submit-btn" disabled={submitting}>
              {submitting ? (
                t('Signing in...', 'جاري التحقق...')
              ) : (
                <>
                  {t('Log In', 'تسجيل الدخول')} <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="auth-bottom-link">
            <span>{t("Don't have an account yet?", 'ليس لديك حساب بعد؟')}</span>{' '}
            <Link to="/register">{t('Create free account', 'أنشئ حساباً مجانياً')}</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { register, lang, t, showToast } = usePlatform();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect');

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'STUDENT' as 'STUDENT' | 'INSTRUCTOR',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await register(form);
      if (result.pendingApproval) {
        showToast(
          t(
            'Your application is pending admin approval. You can sign in once it is approved.',
            'طلبك بانتظار موافقة الإدارة. يمكنك تسجيل الدخول بعد الموافقة عليه.'
          )
        );
        navigate('/login');
        return;
      }
      showToast(t('Welcome to CODLY! Account created.', 'أهلاً بك في كودلي! تم إنشاء حسابك بنجاح.'));
      navigate(redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : getDashboardPathForRole(result.user.role));
    } catch (err: any) {
      setError(toErrorString(err, t('Registration failed. Please check your details.', 'فشل إنشاء الحساب. يرجى مراجعة البيانات.')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <AuthShowcasePanel
          titleEn="Start learning and building real tech skills today"
          titleAr="ابدأ التعلم وبناء مهاراتك التقنية الحقيقية اليوم"
          subtitleEn="Join as a Student to explore hands-on courses and career paths, or as an Instructor to share your expertise with learners."
          subtitleAr="سجّل كطالب لاستكشاف الدورات العملية والمسارات المهنية، أو كمدرب لمشاركة خبرتك مع آلاف المتعلمين."
        />

        <div className="auth-form-panel">
          <div className="auth-form-header">
            <h1>{t('Create your CODLY account', 'أنشئ حسابك في كودلي')}</h1>
            <p>{t('Choose whether you are joining to learn or to teach.', 'اختر ما إذا كنت تنضم للتعلم أم للتدريس.')}</p>
          </div>

          <div className="auth-role-section">
            <span className="auth-role-caption">{t('Account type', 'نوع الحساب')}</span>
            <div className="auth-role-grid is-two" role="radiogroup" aria-label={t('Choose account type', 'اختر نوع الحساب')}>
              {(
                [
                  {
                    role: 'STUDENT',
                    labelEn: 'Student',
                    labelAr: 'طالب',
                    descEn: 'Explore courses, labs & certificates',
                    descAr: 'استكشف الدورات والمختبرات والشهادات',
                    icon: <GraduationCap size={18} />,
                  },
                  {
                    role: 'INSTRUCTOR',
                    labelEn: 'Instructor',
                    labelAr: 'مدرب',
                    descEn: 'Publish courses & host live classes',
                    descAr: 'انشر الدورات وقدّم حصصاً مباشرة',
                    icon: <Presentation size={18} />,
                  },
                ] as const
              ).map((item) => {
                const isActive = form.role === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    className={`auth-role-card${isActive ? ' is-active' : ''}`}
                    onClick={() => setForm({ ...form, role: item.role })}
                  >
                    <span className="auth-role-icon">{item.icon}</span>
                    <strong>{lang === 'ar' ? item.labelAr : item.labelEn}</strong>
                    <span>{lang === 'ar' ? item.descAr : item.descEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="auth-error-banner" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-name-row">
              <div className="auth-field">
                <label htmlFor="reg-first">{t('First Name', 'الاسم الأول')}</label>
                <div className="auth-input-wrap">
                  <User size={16} className="auth-input-icon" aria-hidden="true" />
                  <input
                    id="reg-first"
                    required
                    placeholder={t('First name', 'الاسم الأول')}
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  />
                </div>
              </div>
              <div className="auth-field">
                <label htmlFor="reg-last">{t('Last Name', 'اسم العائلة')}</label>
                <div className="auth-input-wrap">
                  <User size={16} className="auth-input-icon" aria-hidden="true" />
                  <input
                    id="reg-last"
                    required
                    placeholder={t('Last name', 'اسم العائلة')}
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="reg-email">{t('Email address', 'البريد الإلكتروني')}</label>
              <div className="auth-input-wrap">
                <Mail size={16} className="auth-input-icon" aria-hidden="true" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="reg-password">{t('Password', 'كلمة المرور')}</label>
              <div className="auth-input-wrap">
                <Lock size={16} className="auth-input-icon" aria-hidden="true" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder={t('At least 8 characters', '8 أحرف على الأقل')}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  aria-label={showPassword ? t('Hide password', 'إخفاء كلمة المرور') : t('Show password', 'إظهار كلمة المرور')}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary auth-submit-btn" disabled={submitting}>
              {submitting ? (
                t('Creating account...', 'جاري إنشاء الحساب...')
              ) : (
                <>
                  {t('Create Account', 'إنشاء الحساب')} <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="auth-bottom-link">
            <span>{t('Already have an account?', 'لديك حساب بالفعل؟')}</span>{' '}
            <Link to="/login">{t('Sign in', 'تسجيل الدخول')}</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { t, showToast } = usePlatform();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/auth/forgot-password', { email });
    } catch {
      // gracefully show confirmation message even in offline preview
    }
    setSent(true);
    showToast(t('Reset instructions sent if an account matches that email.', 'تم إرسال تعليمات الاستعادة إذا كان البريد مسجلاً لدينا.'));
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <AuthShowcasePanel
          titleEn="Recover access to your CODLY account"
          titleAr="استعد الوصول إلى حسابك في كودلي بسهولة"
          subtitleEn="Enter your account email and we will send you a secure link to set a new password and jump back in."
          subtitleAr="أدخل بريدك الإلكتروني وسنرسل لك رابطاً آمناً لتعيين كلمة مرور جديدة والعودة فوراً."
        />

        <div className="auth-form-panel">
          <Link to="/login" className="auth-back-link">
            <ArrowLeft size={15} /> {t('Back to Sign In', 'العودة إلى تسجيل الدخول')}
          </Link>

          <div className="auth-form-header">
            <h1>{t('Reset your password', 'استعادة كلمة المرور')}</h1>
            <p>
              {t(
                'Enter the email address associated with your Student, Instructor, or Admin account.',
                'أدخل البريد الإلكتروني المرتبط بحسابك (طالب أو مدرب أو إدارة).'
              )}
            </p>
          </div>

          {sent ? (
            <div className="auth-success-box">
              <CheckCircle2 size={20} />
              <div>
                <strong>{t('Check your inbox', 'تحقق من بريدك الإلكتروني')}</strong>
                <p>
                  {t(
                    `If ${email} is registered on CODLY, password reset instructions are on the way.`,
                    `إذا كان البريد ${email} مسجلاً على كودلي، فقد أرسلنا تعليمات استعادة كلمة المرور.`
                  )}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              <div className="auth-field">
                <label htmlFor="reset-email">{t('Account Email', 'البريد الإلكتروني للحساب')}</label>
                <div className="auth-input-wrap">
                  <Mail size={16} className="auth-input-icon" aria-hidden="true" />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary auth-submit-btn">
                {t('Send Reset Link', 'إرسال رابط الاستعادة')} <ArrowRight size={16} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
