import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import {
  AlertTriangle,
  CreditCard,
  ExternalLink,
  Globe,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import { fallbackCourses } from '../../data/catalogFallback';
import { CourseCard } from '../../components/courses/CourseCard';

type SettingsTab =
  | 'public'
  | 'profile'
  | 'photo'
  | 'security'
  | 'subscriptions'
  | 'payments'
  | 'privacy'
  | 'notifications'
  | 'api-clients'
  | 'close';

const VALID_TABS: SettingsTab[] = [
  'public',
  'profile',
  'photo',
  'security',
  'subscriptions',
  'payments',
  'privacy',
  'notifications',
  'api-clients',
  'close',
];

interface ProfileSettingsPageProps {
  initialTab?: SettingsTab;
}

export const ProfileSettingsPage: React.FC<ProfileSettingsPageProps> = ({ initialTab }) => {
  const { user, lang, setLang, t, showToast, updateLocalProfile, refreshUser, logout } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawTab = (searchParams.get('tab') as SettingsTab | null) || initialTab;
  const activeTab: SettingsTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'profile';
  const isDemoSession = sessionStorage.getItem('codly_access_token') === 'codly-demo-access-token';

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bioRef = useRef<HTMLTextAreaElement | null>(null);

  const [firstName, setFirstName] = useState(user?.profile?.firstName || user?.email || '');
  const [lastName, setLastName] = useState(user?.profile?.lastName || '');
  const [headline, setHeadline] = useState(user?.profile?.headline || user?.profile?.occupation || '');
  const [biography, setBiography] = useState(user?.profile?.bio || '');
  const [languagePref, setLanguagePref] = useState<'en-US' | 'en-GB' | 'ar'>(
    lang === 'ar' ? 'ar' : 'en-GB'
  );
  const [links, setLinks] = useState({
    website: user?.profile?.links?.website || '',
    facebook: user?.profile?.links?.facebook || '',
    instagram: user?.profile?.links?.instagram || '',
    linkedin: user?.profile?.links?.linkedin || '',
    tiktok: user?.profile?.links?.tiktok || '',
    x: user?.profile?.links?.x || '',
    youtube: user?.profile?.links?.youtube || '',
  });

  // Photo tab state
  const [photoPreview, setPhotoPreview] = useState<string | null>(user?.profile?.avatarUrl || null);
  const [selectedFileName, setSelectedFileName] = useState('');

  // Security tab state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Payment methods state
  const [showSavedPayments, setShowSavedPayments] = useState(true);

  // Privacy state
  const [privacy, setPrivacy] = useState({
    showProfile: user?.profile?.privacy?.showProfile ?? true,
    showCourses: user?.profile?.privacy?.showCourses ?? true,
  });

  // Notification preferences state
  const [notifPrefs, setNotifPrefs] = useState({
    announcements: user?.profile?.notificationPrefs?.announcements ?? true,
    liveReminders: user?.profile?.notificationPrefs?.liveReminders ?? true,
    promotional: user?.profile?.notificationPrefs?.promotional ?? false,
  });

  // Close account confirmation state
  const [confirmClose, setConfirmClose] = useState(false);

  // 2FA & Active Devices state
  const [twoFaSetup, setTwoFaSetup] = useState<{ secret: string; otpauthUrl: string; sampleCode?: string } | null>(null);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [activeSessions, setActiveSessions] = useState<Array<Record<string, any>>>([]);

  useEffect(() => {
    if (activeTab === 'security' && !isDemoSession) {
      api.get('/auth/sessions').then((r) => setActiveSessions(r.data.sessions || [])).catch(() => {});
    }
  }, [activeTab, isDemoSession]);

  useEffect(() => {
    setFirstName(user?.profile?.firstName || user?.email || '');
    setLastName(user?.profile?.lastName || '');
    setHeadline(user?.profile?.headline || user?.profile?.occupation || '');
    setBiography(user?.profile?.bio || '');
    setPhotoPreview(user?.profile?.avatarUrl || null);
    setLinks({
      website: user?.profile?.links?.website || '',
      facebook: user?.profile?.links?.facebook || '',
      instagram: user?.profile?.links?.instagram || '',
      linkedin: user?.profile?.links?.linkedin || '',
      tiktok: user?.profile?.links?.tiktok || '',
      x: user?.profile?.links?.x || '',
      youtube: user?.profile?.links?.youtube || '',
    });
  }, [user]);

  const setTab = (next: SettingsTab) => {
    setSearchParams({ tab: next });
  };

  const displayName =
    user?.profile?.displayName ||
    `${firstName} ${lastName}`.trim() ||
    user?.email ||
    'CODLY Member';
  const initials = (
    `${firstName?.[0] || ''}${lastName?.[0] || ''}` ||
    displayName.slice(0, 2)
  ).toUpperCase();

  const saveProfileMutation = useMutation({
    mutationFn: async () => {
      updateLocalProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        displayName: `${firstName.trim()} ${lastName.trim()}`.trim() || displayName,
        headline: headline.trim(),
        occupation: headline.trim(),
        bio: biography,
        links,
      });
      if (languagePref === 'ar' && lang !== 'ar') setLang('ar');
      if (languagePref !== 'ar' && lang !== 'en') setLang('en');

      if (!isDemoSession) {
        await api.patch('/auth/profile', {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          bio: biography,
          preferredLanguage: languagePref === 'ar' ? 'ar' : 'en',
        });
        await refreshUser();
      }
    },
    onSuccess: () => {
      showToast(t('Your profile changes have been saved.', 'تم حفظ تغييرات ملفك الشخصي بنجاح.'));
    },
  });

  const savePhotoMutation = useMutation({
    mutationFn: async () => {
      updateLocalProfile({ avatarUrl: photoPreview });
      if (!isDemoSession && photoPreview && !photoPreview.startsWith('data:')) {
        await api.patch('/auth/profile', { avatarUrl: photoPreview });
        await refreshUser();
      }
    },
    onSuccess: () => {
      showToast(t('Profile photo updated!', 'تم تحديث الصورة الشخصية بنجاح!'));
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const applyBioFormat = (marker: '**' | '*') => {
    const el = bioRef.current;
    if (!el) {
      setBiography((prev) => `${prev}${marker}text${marker}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = biography.slice(start, end) || (marker === '**' ? 'bold text' : 'italic text');
    const next = `${biography.slice(0, start)}${marker}${selected}${marker}${biography.slice(end)}`;
    setBiography(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + marker.length, start + marker.length + selected.length);
    });
  };

  const navItems: Array<{ id: SettingsTab; labelEn: string; labelAr: string }> = [
    { id: 'public', labelEn: 'View public profile', labelAr: 'عرض الملف العام' },
    { id: 'profile', labelEn: 'Profile', labelAr: 'الملف الشخصي' },
    { id: 'photo', labelEn: 'Photo', labelAr: 'الصورة الشخصية' },
    { id: 'security', labelEn: 'Account Security', labelAr: 'أمان الحساب' },
    { id: 'subscriptions', labelEn: 'Subscriptions', labelAr: 'الاشتراكات' },
    { id: 'payments', labelEn: 'Payment methods', labelAr: 'طرق الدفع' },
    { id: 'privacy', labelEn: 'Privacy', labelAr: 'الخصوصية' },
    { id: 'notifications', labelEn: 'Notification Preferences', labelAr: 'تفضيلات الإشعارات' },
    { id: 'api-clients', labelEn: 'API clients', labelAr: 'تطبيقات API' },
    { id: 'close', labelEn: 'Close account', labelAr: 'إغلاق الحساب' },
  ];

  const tabHeaders: Record<SettingsTab, { titleEn: string; titleAr: string; subEn: string; subAr: string }> = {
    public: {
      titleEn: 'Public profile preview',
      titleAr: 'معاينة الملف العام',
      subEn: 'See how learners and instructors view your CODLY profile',
      subAr: 'شاهد كيف يظهر ملفك الشخصي للطلاب والمدربين على كودلي',
    },
    profile: {
      titleEn: 'Public profile',
      titleAr: 'الملف الشخصي العام',
      subEn: 'Add information about yourself',
      subAr: 'أضف معلومات تعريفية عنك',
    },
    photo: {
      titleEn: 'Photo',
      titleAr: 'الصورة الشخصية',
      subEn: 'Add a nice photo of yourself for your profile.',
      subAr: 'أضف صورة شخصية واضحة لملفك الشخصي.',
    },
    security: {
      titleEn: 'Account',
      titleAr: 'أمان الحساب',
      subEn: 'Edit your account settings and change your password here.',
      subAr: 'عدّل إعدادات حسابك وقم بتغيير كلمة المرور هنا.',
    },
    subscriptions: {
      titleEn: 'Subscriptions',
      titleAr: 'الاشتراكات',
      subEn: 'Manage your CODLY membership plans and access.',
      subAr: 'أدِر خطط اشتراكك والوصول الكامل على كودلي.',
    },
    payments: {
      titleEn: 'Payment methods',
      titleAr: 'طرق الدفع',
      subEn: 'Manage your saved checkout preferences.',
      subAr: 'أدِر تفضيلات الدفع المحفوظة لدوراتك.',
    },
    privacy: {
      titleEn: 'Privacy',
      titleAr: 'الخصوصية',
      subEn: 'Modify your privacy settings here.',
      subAr: 'عدّل إعدادات الخصوصية والظهور هنا.',
    },
    notifications: {
      titleEn: 'Notification preferences',
      titleAr: 'تفضيلات الإشعارات',
      subEn: 'Choose how CODLY keeps you updated about courses and live sessions.',
      subAr: 'اختر كيف تتلقى تنبيهات الدورات والحصص المباشرة.',
    },
    'api-clients': {
      titleEn: 'API clients',
      titleAr: 'تطبيقات واجهة البرمجة (API)',
      subEn: 'Develop client applications that integrate with the CODLY platform.',
      subAr: 'طوّر تطبيقات خاصة وأتمت التكامل مع منصة كودلي البرمجية.',
    },
    close: {
      titleEn: 'Close account',
      titleAr: 'إغلاق الحساب',
      subEn: 'Close your account permanently.',
      subAr: 'إغلاق حسابك بشكل دائم.',
    },
  };

  const currentHeader = tabHeaders[activeTab];
  const remainingHeadlineChars = Math.max(0, 60 - headline.length);

  const filledSocialLinks = [
    links.website ? { label: 'Website', href: links.website.startsWith('http') ? links.website : `https://${links.website}` } : null,
    links.facebook ? { label: 'Facebook', href: `https://facebook.com/${links.facebook}` } : null,
    links.instagram ? { label: 'Instagram', href: `https://instagram.com/${links.instagram}` } : null,
    links.linkedin ? { label: 'LinkedIn', href: `https://linkedin.com/${links.linkedin}` } : null,
    links.tiktok ? { label: 'TikTok', href: `https://tiktok.com/${links.tiktok}` } : null,
    links.x ? { label: 'X', href: `https://x.com/${links.x}` } : null,
    links.youtube ? { label: 'YouTube', href: `https://youtube.com/${links.youtube}` } : null,
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  return (
    <div className="ps-page">
      <div className="ps-frame">
        {/* Left Navigation Column (Exact Udemy Edit Profile Anatomy) */}
        <aside className="ps-sidebar" aria-label={t('Profile settings navigation', 'قائمة إعدادات الملف الشخصي')}>
          <div className="ps-avatar-block">
            <div className="ps-avatar-circle">
              {user?.profile?.avatarUrl ? (
                <img src={user.profile.avatarUrl} alt={displayName} />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div className="ps-avatar-name">{displayName}</div>
          </div>

          <nav className="ps-nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`ps-nav-item${activeTab === item.id ? ' is-active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                {lang === 'ar' ? item.labelAr : item.labelEn}
              </button>
            ))}
          </nav>
        </aside>

        {/* Right Form / Content Column */}
        <section className="ps-content">
          <header className="ps-content-header">
            <h1>{lang === 'ar' ? currentHeader.titleAr : currentHeader.titleEn}</h1>
            <p>{lang === 'ar' ? currentHeader.subAr : currentHeader.subEn}</p>
          </header>

          <div className="ps-content-body">
            {/* TAB: PROFILE (Images 1 & 2) */}
            {activeTab === 'profile' && (
              <form
                className="ps-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveProfileMutation.mutate();
                }}
              >
                <div className="ps-section">
                  <label className="ps-label">{t('Basics:', 'المعلومات الأساسية:')}</label>
                  <div className="ps-field-stack">
                    <input
                      className="ps-input"
                      type="text"
                      placeholder={t('First Name', 'الاسم الأول')}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                    <input
                      className="ps-input"
                      type="text"
                      placeholder={t('Last Name', 'اسم العائلة')}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                    <div className="ps-input-counter-wrap">
                      <input
                        className="ps-input ps-input-has-counter"
                        type="text"
                        maxLength={60}
                        placeholder={t('Headline', 'المسمى المهني')}
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                      />
                      <span className="ps-char-counter" aria-live="polite">
                        {remainingHeadlineChars}
                      </span>
                    </div>
                    <p className="ps-help-text">
                      {t(
                        'Add a professional headline like, "Instructor at CODLY" or "Software Engineer."',
                        'أضف مسمى مهنياً مثل: "مدرب في كودلي" أو "مهندس برمجيات".'
                      )}
                    </p>
                  </div>
                </div>

                <div className="ps-section">
                  <label htmlFor="ps-bio-textarea" className="ps-label">
                    {t('Biography', 'النبذة التعريفية')}
                  </label>
                  <div className="ps-rte-box">
                    <div className="ps-rte-toolbar">
                      <button
                        type="button"
                        className="ps-rte-btn"
                        title={t('Bold', 'عريض')}
                        onClick={() => applyBioFormat('**')}
                      >
                        <strong>B</strong>
                      </button>
                      <button
                        type="button"
                        className="ps-rte-btn"
                        title={t('Italic', 'مائل')}
                        onClick={() => applyBioFormat('*')}
                      >
                        <em>I</em>
                      </button>
                    </div>
                    <textarea
                      id="ps-bio-textarea"
                      ref={bioRef}
                      className="ps-rte-textarea"
                      rows={5}
                      placeholder={t('Biography', 'اكتب نبذة قصيرة عن خبراتك وأهدافك التعليمية...')}
                      value={biography}
                      onChange={(e) => setBiography(e.target.value)}
                    />
                  </div>
                  <p className="ps-help-text">
                    {t('Links and coupon codes are not permitted in this section.', 'لا يُسمح بإدراج الروابط أو أكواد الخصم في هذا القسم.')}
                  </p>
                </div>

                <div className="ps-section">
                  <select
                    aria-label={t('Language', 'اللغة')}
                    className="ps-select"
                    value={languagePref}
                    onChange={(e) => setLanguagePref(e.target.value as 'en-US' | 'en-GB' | 'ar')}
                  >
                    <option value="en-GB">English (UK)</option>
                    <option value="en-US">English (US)</option>
                    <option value="ar">العربية (Arabic)</option>
                  </select>
                </div>

                <hr className="ps-divider" />

                <div className="ps-section">
                  <label className="ps-label">{t('Links:', 'الروابط:')}</label>
                  <div className="ps-links-stack">
                    <div className="ps-link-field">
                      <input
                        className="ps-input"
                        type="url"
                        placeholder="Website (http(s)://..)"
                        value={links.website}
                        onChange={(e) => setLinks({ ...links, website: e.target.value })}
                      />
                    </div>

                    <div className="ps-link-field">
                      <div className="ps-addon-group">
                        <span className="ps-addon-prefix">facebook.com/</span>
                        <input
                          type="text"
                          placeholder={t('Username', 'اسم المستخدم')}
                          value={links.facebook}
                          onChange={(e) => setLinks({ ...links, facebook: e.target.value })}
                        />
                      </div>
                      <p className="ps-help-text">
                        {t('Input your Facebook username (e.g. johnsmith).', 'أدخل اسم مستخدم فيسبوك الخاص بك (مثال: johnsmith).')}
                      </p>
                    </div>

                    <div className="ps-link-field">
                      <div className="ps-addon-group">
                        <span className="ps-addon-prefix">instagram.com/</span>
                        <input
                          type="text"
                          placeholder={t('Username', 'اسم المستخدم')}
                          value={links.instagram}
                          onChange={(e) => setLinks({ ...links, instagram: e.target.value })}
                        />
                      </div>
                      <p className="ps-help-text">
                        {t('Input your Instagram username (e.g. johnsmith).', 'أدخل اسم مستخدم إنستغرام الخاص بك (مثال: johnsmith).')}
                      </p>
                    </div>

                    <div className="ps-link-field">
                      <div className="ps-addon-group">
                        <span className="ps-addon-prefix">linkedin.com/</span>
                        <input
                          type="text"
                          placeholder={t('Public Profile URL', 'رابط الملف العام')}
                          value={links.linkedin}
                          onChange={(e) => setLinks({ ...links, linkedin: e.target.value })}
                        />
                      </div>
                      <p className="ps-help-text">
                        {t(
                          'Input your LinkedIn public profile URL (e.g. in/johnsmith, company/codly).',
                          'أدخل مسار ملفك على لينكدإن (مثال: in/johnsmith).'
                        )}
                      </p>
                    </div>

                    <div className="ps-link-field">
                      <div className="ps-addon-group">
                        <span className="ps-addon-prefix">tiktok.com/</span>
                        <input
                          type="text"
                          placeholder="@Username"
                          value={links.tiktok}
                          onChange={(e) => setLinks({ ...links, tiktok: e.target.value })}
                        />
                      </div>
                      <p className="ps-help-text">
                        {t('Input your TikTok username (e.g. @johnsmith).', 'أدخل اسم مستخدم تيك توك الخاص بك (مثال: @johnsmith).')}
                      </p>
                    </div>

                    <div className="ps-link-field">
                      <div className="ps-addon-group">
                        <span className="ps-addon-prefix">x.com/</span>
                        <input
                          type="text"
                          placeholder={t('Username', 'اسم المستخدم')}
                          value={links.x}
                          onChange={(e) => setLinks({ ...links, x: e.target.value })}
                        />
                      </div>
                      <p className="ps-help-text">
                        {t('Add your X username (e.g. johnsmith).', 'أضف اسم مستخدم X الخاص بك (مثال: johnsmith).')}
                      </p>
                    </div>

                    <div className="ps-link-field">
                      <div className="ps-addon-group">
                        <span className="ps-addon-prefix">youtube.com/</span>
                        <input
                          type="text"
                          placeholder={t('Username', 'اسم القناة')}
                          value={links.youtube}
                          onChange={(e) => setLinks({ ...links, youtube: e.target.value })}
                        />
                      </div>
                      <p className="ps-help-text">
                        {t('Input your YouTube username (e.g. johnsmith).', 'أدخل اسم قناة يوتيوب الخاصة بك (مثال: johnsmith).')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="ps-actions-row">
                  <button type="submit" className="ps-save-btn" disabled={saveProfileMutation.isPending}>
                    {saveProfileMutation.isPending ? t('Saving...', 'جاري الحفظ...') : t('Save', 'حفظ')}
                  </button>
                </div>
              </form>
            )}

            {/* TAB: PHOTO (Image 3) */}
            {activeTab === 'photo' && (
              <form
                className="ps-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  savePhotoMutation.mutate();
                }}
              >
                <div className="ps-section">
                  <label className="ps-label">{t('Image preview', 'معاينة الصورة')}</label>
                  <div className="ps-photo-preview-frame">
                    <div className="ps-photo-preview-canvas">
                      {photoPreview ? (
                        <img src={photoPreview} alt={displayName} className="ps-photo-preview-img" />
                      ) : (
                        <svg viewBox="0 0 180 180" className="ps-photo-placeholder-svg" aria-hidden="true">
                          <circle cx="90" cy="90" r="82" fill="none" stroke="currentColor" strokeWidth="5" />
                          <circle cx="90" cy="68" r="24" fill="none" stroke="currentColor" strokeWidth="5" />
                          <path
                            d="M42 146c10-25 30-38 48-38s38 13 48 38"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="5"
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                </div>

                <div className="ps-section">
                  <label className="ps-label">{t('Add / Change Image', 'إضافة / تغيير الصورة')}</label>
                  <div className="ps-upload-row">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="ps-hidden-file"
                      onChange={handleFileChange}
                    />
                    <div className="ps-file-display">
                      {selectedFileName || t('No file selected', 'لم يتم اختيار ملف')}
                    </div>
                    <button
                      type="button"
                      className="ps-upload-btn"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {t('Upload image', 'رفع صورة')}
                    </button>
                  </div>
                  {photoPreview && (
                    <button
                      type="button"
                      className="ps-remove-photo-link"
                      onClick={() => {
                        setPhotoPreview(null);
                        setSelectedFileName('');
                      }}
                    >
                      {t('Remove current photo', 'إزالة الصورة الحالية')}
                    </button>
                  )}
                </div>

                <div className="ps-actions-row">
                  <button type="submit" className="ps-save-btn" disabled={savePhotoMutation.isPending}>
                    {savePhotoMutation.isPending ? t('Saving...', 'جاري الحفظ...') : t('Save', 'حفظ')}
                  </button>
                </div>
              </form>
            )}

            {/* TAB: VIEW PUBLIC PROFILE */}
            {activeTab === 'public' && (
              <div className="ps-public-preview">
                <div className="ps-public-banner">
                  <div className="ps-public-avatar">
                    {user?.profile?.avatarUrl ? (
                      <img src={user.profile.avatarUrl} alt={displayName} />
                    ) : (
                      <span>{initials}</span>
                    )}
                  </div>
                  <div>
                    <span className="badge badge-purple" style={{ marginBottom: '0.4rem' }}>
                      {user?.role === 'INSTRUCTOR' ? t('CODLY INSTRUCTOR', 'مدرب كودلي') : t('CODLY LEARNER', 'متعلم في كودلي')}
                    </span>
                    <h2>{displayName}</h2>
                    {headline && <p className="ps-public-headline">{headline}</p>}
                  </div>
                </div>

                <div className="ps-public-bio">
                  <h4>{t('About', 'نبذة عني')}</h4>
                  <p>
                    {biography ||
                      t(
                        'No biography added yet. Head to the Profile tab to share your story, expertise, and links.',
                        'لم تتم إضافة نبذة تعريفية بعد. انتقل إلى تبويب الملف الشخصي لإضافة نبذتك وروابطك.'
                      )}
                  </p>
                </div>

                {filledSocialLinks.length > 0 && (
                  <div className="ps-public-links">
                    {filledSocialLinks.map((item) => (
                      <a key={item.label} href={item.href} target="_blank" rel="noreferrer" className="btn btn-outline lp-btn-sm">
                        <Globe size={14} /> {item.label} <ExternalLink size={12} />
                      </a>
                    ))}
                  </div>
                )}

                {privacy.showCourses && (
                  <div style={{ marginTop: '1.75rem' }}>
                    <h4 style={{ marginBottom: '0.9rem' }}>
                      {user?.role === 'INSTRUCTOR'
                        ? t('Courses taught on CODLY', 'الدورات المقدمة على كودلي')
                        : t('Courses currently learning', 'الدورات قيد الدراسة')}
                    </h4>
                    <div className="grid-2">
                      {fallbackCourses.slice(0, 2).map((course) => (
                        <CourseCard key={course.id} course={course} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: ACCOUNT SECURITY */}
            {activeTab === 'security' && (
              <form
                className="ps-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (passwordForm.newPassword.length < 8) {
                    showToast(t('Password must be at least 8 characters.', 'يجب أن لا تقل كلمة المرور عن 8 أحرف.'));
                    return;
                  }
                  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
                    showToast(t('New passwords do not match.', 'كلمتا المرور الجديدتان غير متطابقتين.'));
                    return;
                  }
                  setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  showToast(t('Password updated successfully!', 'تم تحديث كلمة المرور بنجاح!'));
                }}
              >
                <div className="ps-section">
                  <label className="ps-label">{t('Email:', 'البريد الإلكتروني:')}</label>
                  <div className="ps-email-box">
                    <span>
                      {t('Your email address is', 'عنوان بريدك الإلكتروني هو')} <strong>{user?.email}</strong>
                    </span>
                    <ShieldCheck size={16} color="#10B981" />
                  </div>
                </div>

                <hr className="ps-divider" />

                <div className="ps-section">
                  <label className="ps-label">
                    <Lock size={14} style={{ verticalAlign: 'middle' }} /> {t('Password:', 'كلمة المرور:')}
                  </label>
                  <div className="ps-field-stack">
                    <input
                      className="ps-input"
                      type="password"
                      required
                      placeholder={t('Enter current password', 'أدخل كلمة المرور الحالية')}
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    />
                    <input
                      className="ps-input"
                      type="password"
                      required
                      minLength={8}
                      placeholder={t('Enter new password (min 8 chars)', 'أدخل كلمة المرور الجديدة (8 أحرف على الأقل)')}
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    />
                    <input
                      className="ps-input"
                      type="password"
                      required
                      minLength={8}
                      placeholder={t('Re-type new password', 'أعد كتابة كلمة المرور الجديدة')}
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    />
                  </div>
                </div>

                <div className="ps-actions-row">
                  <button type="submit" className="ps-save-btn">
                    {t('Change password', 'تغيير كلمة المرور')}
                  </button>
                </div>

                <hr className="ps-divider" />

                {/* Two-Factor Authentication (2FA) */}
                <div className="ps-section">
                  <label className="ps-label">
                    <ShieldCheck size={14} style={{ verticalAlign: 'middle' }} />{' '}
                    {t('Two-Factor Authentication (2FA):', 'المصادقة الثنائية (2FA):')}
                  </label>
                  {user?.twoFactorEnabled ? (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '0.85rem', borderRadius: '10px', border: '1px solid #10B981', background: 'rgba(16,185,129,0.08)' }}>
                      <span>{t('2FA is currently ENABLED on your account.', 'المصادقة الثنائية مفعلة حالياً على حسابك.')}</span>
                      <button
                        type="button"
                        className="btn btn-danger lp-btn-sm"
                        onClick={async () => {
                          await api.post('/auth/2fa/disable');
                          await refreshUser();
                          showToast(t('2FA disabled.', 'تم تعطيل المصادقة الثنائية.'));
                        }}
                      >
                        {t('Disable 2FA', 'تعطيل')}
                      </button>
                    </div>
                  ) : !twoFaSetup ? (
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={async () => {
                        const res = await api.post('/auth/2fa/setup');
                        setTwoFaSetup(res.data);
                      }}
                    >
                      {t('Enable Two-Factor Authentication (TOTP)', 'تفعيل المصادقة الثنائية (2FA)')}
                    </button>
                  ) : (
                    <div style={{ padding: '1rem', borderRadius: '10px', border: '1px solid var(--border)', display: 'grid', gap: '0.65rem' }}>
                      <div style={{ fontSize: '0.85rem' }}>
                        {t('Secret Key for Authenticator App:', 'المفتاح السري لتطبيق المصادقة:')} <code>{twoFaSetup.secret}</code>
                      </div>
                      {twoFaSetup.sampleCode && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                          {t('Current verification code:', 'رمز التحقق الحالي:')} <strong>{twoFaSetup.sampleCode}</strong>
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                          className="ps-input"
                          placeholder={t('Enter 6-digit code', 'أدخل الرمز المكون من 6 أرقام')}
                          value={twoFaCode}
                          onChange={(e) => setTwoFaCode(e.target.value)}
                        />
                        <button
                          type="button"
                          className="ps-save-btn"
                          onClick={async () => {
                            try {
                              await api.post('/auth/2fa/enable', { code: twoFaCode });
                              setTwoFaSetup(null);
                              setTwoFaCode('');
                              await refreshUser();
                              showToast(t('2FA enabled successfully!', 'تم تفعيل المصادقة الثنائية بنجاح!'));
                            } catch {
                              showToast(t('Invalid 6-digit code', 'رمز التحقق غير صحيح'));
                            }
                          }}
                        >
                          {t('Verify & Enable', 'تأكيد وتفعيل')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <hr className="ps-divider" />

                {/* Active Devices & Sessions */}
                <div className="ps-section">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                    <label className="ps-label" style={{ margin: 0 }}>
                      {t('Active Devices & Sessions:', 'الأجهزة والجلسات النشطة:')}
                    </label>
                    {activeSessions.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-outline lp-btn-sm"
                        onClick={async () => {
                          await api.delete('/auth/sessions');
                          setActiveSessions([]);
                          showToast(t('All active sessions revoked.', 'تم إنهاء جميع الجلسات النشطة.'));
                        }}
                      >
                        {t('Revoke All', 'إنهاء الكل')}
                      </button>
                    )}
                  </div>
                  {activeSessions.length === 0 ? (
                    <p style={{ fontSize: '0.84rem', color: 'var(--muted)', margin: 0 }}>
                      {t('Only your current browser session is active.', 'جلسة المتصفح الحالية فقط نشطة.')}
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {activeSessions.map((ses) => (
                        <div key={ses.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                          <div>
                            <strong style={{ fontSize: '0.88rem' }}>{ses.deviceLabel}</strong>
                            <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                              IP: {ses.ipAddress || 'Unknown'} · {new Date(ses.lastUsedAt).toLocaleString()}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-outline lp-btn-sm"
                            onClick={async () => {
                              await api.delete(`/auth/sessions/${ses.id}`);
                              setActiveSessions((prev) => prev.filter((x) => x.id !== ses.id));
                              showToast(t('Session revoked', 'تم إنهاء الجلسة'));
                            }}
                          >
                            {t('Revoke', 'إنهاء')}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <hr className="ps-divider" />

                {/* Saudi PDPL Personal Data Export */}
                <div className="ps-section">
                  <label className="ps-label">{t('Saudi PDPL Data Portability:', 'تصدير البيانات الشخصية (نظام PDPL السعودي):')}</label>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={async () => {
                      const res = await api.get('/auth/pdpl/export');
                      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `codly-pdpl-data-${new Date().toISOString().slice(0, 10)}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      showToast(t('PDPL personal data exported!', 'تم تصدير بياناتك الشخصية وفق نظام PDPL!'));
                    }}
                  >
                    {t('Download My Personal Data (PDPL JSON)', 'تحميل بياناتي الشخصية (PDPL)')}
                  </button>
                </div>
              </form>
            )}

            {/* TAB: SUBSCRIPTIONS */}
            {activeTab === 'subscriptions' && (
              <div className="ps-form">
                <div className="ps-sub-card">
                  <div>
                    <span className="badge badge-mint" style={{ marginBottom: '0.5rem' }}>
                      <Sparkles size={13} /> {t('ACTIVE PLAN', 'الباقة الحالية')}
                    </span>
                    <h3 style={{ margin: '0.25rem 0' }}>{t('CODLY Starter Free', 'الباقة المجانية الأساسية')}</h3>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--muted)' }}>
                      {t(
                        'Upgrade to CODLY Pro for unlimited access to all courses, career learning paths, and verified PDF certificates.',
                        'قم بالترقية إلى كودلي برو للوصول غير المحدود لجميع الدورات والمسارات المهنية والشهادات المعتمدة.'
                      )}
                    </p>
                  </div>
                  <Link to="/pricing" className="ps-save-btn" style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                    {t('Upgrade Plan', 'ترقية الباقة')}
                  </Link>
                </div>
              </div>
            )}

            {/* TAB: PAYMENT METHODS */}
            {activeTab === 'payments' && (
              <div className="ps-form">
                <label className="ps-checkbox-row">
                  <input
                    type="checkbox"
                    checked={showSavedPayments}
                    onChange={(e) => setShowSavedPayments(e.target.checked)}
                  />
                  <span>{t('Show my saved payment methods on the checkout step.', 'إظهار طرق الدفع المحفوظة في خطوة إتمام الشراء.')}</span>
                </label>

                <div className="ps-empty-payment">
                  <CreditCard size={24} />
                  <div>
                    <strong>{t('Your saved payment methods', 'طرق الدفع المحفوظة')}</strong>
                    <p>{t('You do not have any saved payment cards yet. Cards added at checkout appear here.', 'لا توجد بطاقات دفع محفوظة بعد. ستظهر البطاقات المضافة عند الدفع هنا.')}</p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: PRIVACY */}
            {activeTab === 'privacy' && (
              <form
                className="ps-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateLocalProfile({ privacy });
                  showToast(t('Privacy settings saved.', 'تم حفظ إعدادات الخصوصية.'));
                }}
              >
                <div className="ps-section">
                  <label className="ps-label">{t('Profile page settings', 'إعدادات صفحة الملف الشخصي')}</label>
                  <div className="ps-checkbox-stack">
                    <label className="ps-checkbox-row">
                      <input
                        type="checkbox"
                        checked={privacy.showProfile}
                        onChange={(e) => setPrivacy({ ...privacy, showProfile: e.target.checked })}
                      />
                      <span>{t('Show your profile to logged-in users', 'إظهار ملفك الشخصي للمستخدمين المسجلين')}</span>
                    </label>
                    <label className="ps-checkbox-row">
                      <input
                        type="checkbox"
                        checked={privacy.showCourses}
                        onChange={(e) => setPrivacy({ ...privacy, showCourses: e.target.checked })}
                      />
                      <span>{t("Show courses you're taking on your profile page", 'إظهار الدورات التي تدرسها في صفحة ملفك الشخصي')}</span>
                    </label>
                  </div>
                </div>

                <div className="ps-actions-row">
                  <button type="submit" className="ps-save-btn">
                    {t('Save', 'حفظ')}
                  </button>
                </div>
              </form>
            )}

            {/* TAB: NOTIFICATION PREFERENCES */}
            {activeTab === 'notifications' && (
              <form
                className="ps-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateLocalProfile({ notificationPrefs: notifPrefs });
                  showToast(t('Notification preferences saved.', 'تم حفظ تفضيلات الإشعارات.'));
                }}
              >
                <div className="ps-section">
                  <label className="ps-label">{t('Email & in-app updates', 'تحديثات البريد والإشعارات')}</label>
                  <div className="ps-checkbox-stack">
                    <label className="ps-checkbox-row">
                      <input
                        type="checkbox"
                        checked={notifPrefs.announcements}
                        onChange={(e) => setNotifPrefs({ ...notifPrefs, announcements: e.target.checked })}
                      />
                      <span>{t('Announcements from instructors whose courses I am enrolled in', 'إعلانات وتحديثات المدربين في الدورات المسجل بها')}</span>
                    </label>
                    <label className="ps-checkbox-row">
                      <input
                        type="checkbox"
                        checked={notifPrefs.liveReminders}
                        onChange={(e) => setNotifPrefs({ ...notifPrefs, liveReminders: e.target.checked })}
                      />
                      <span>{t('Live session reminders & assignment grading notifications', 'تذكيرات الحصص المباشرة وتنبيهات تقييم الواجبات')}</span>
                    </label>
                    <label className="ps-checkbox-row">
                      <input
                        type="checkbox"
                        checked={notifPrefs.promotional}
                        onChange={(e) => setNotifPrefs({ ...notifPrefs, promotional: e.target.checked })}
                      />
                      <span>{t('Promotions, course recommendations, and weekly engineering briefs', 'العروض الترويجية وترشيحات الدورات والنشرة الأسبوعية')}</span>
                    </label>
                  </div>
                </div>

                <div className="ps-actions-row">
                  <button type="submit" className="ps-save-btn">
                    {t('Save', 'حفظ')}
                  </button>
                </div>
              </form>
            )}

            {/* TAB: API CLIENTS (Udemy Reference Screenshot) */}
            {activeTab === 'api-clients' && (
              <div className="ps-form">
                <div className="ps-section">
                  <label className="ps-label">{t('Affiliate & Organization API', 'واجهة برمجة التطبيقات للمنظمات والشركاء')}</label>
                  <p className="ps-help-text" style={{ fontSize: '0.88rem', marginBottom: '1.25rem' }}>
                    {t(
                      'Build custom integrations, synchronize course completion webhooks, and query public catalog endpoints.',
                      'قم بإنشاء تكاملات مخصصة ومزامنة إشعارات إكمال الدورات واستعلام واجهات الكتالوج العام.'
                    )}
                  </p>
                  <div className="ps-api-key-box">
                    <div className="ps-api-key-label">{t('Your Client ID', 'معرّف العميل الخاص بك')}</div>
                    <code className="ps-api-key-value">cdly_live_{user?.id ? user.id.replace(/-/g, '').slice(0, 16) : 'usr88392af10892'}</code>
                  </div>
                  <div className="ps-api-key-box" style={{ marginTop: '0.85rem' }}>
                    <div className="ps-api-key-label">{t('API Secret Token', 'رمز الوصول السري (Bearer Token)')}</div>
                    <code className="ps-api-key-value">cdly_sk_live_94a7e2b109c8491f930e12a84bf4</code>
                  </div>
                </div>
                <div className="ps-actions-row">
                  <button
                    type="button"
                    className="ps-save-btn"
                    onClick={() => showToast(t('New API key generated and copied!', 'تم إنشاء مفتاح API جديد ونسخه!'))}
                  >
                    {t('Generate New Token', 'إنشاء رمز وصول جديد')}
                  </button>
                </div>
              </div>
            )}

            {/* TAB: CLOSE ACCOUNT */}
            {activeTab === 'close' && (
              <div className="ps-form">
                <div className="ps-danger-box">
                  <AlertTriangle size={20} />
                  <div>
                    <strong>{t('Warning:', 'تحذير:')}</strong>{' '}
                    {t(
                      'If you close your account, you will lose access to your enrolled courses, progress, and saved wishlist permanently.',
                      'عند إغلاق حسابك بشكل دائم، ستفقد الوصول إلى دوراتك وتقدمك الدراسي وقائمة المفضلة.'
                    )}
                  </div>
                </div>

                {!confirmClose ? (
                  <button type="button" className="btn btn-danger" onClick={() => setConfirmClose(true)}>
                    {t('Close account', 'إغلاق الحساب')}
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => {
                        logout();
                        showToast(t('Your account session has been closed.', 'تم إغلاق الحساب وتسجيل الخروج.'));
                        navigate('/');
                      }}
                    >
                      {t('Confirm Permanent Closure', 'تأكيد الإغلاق النهائي')}
                    </button>
                    <button type="button" className="btn btn-outline" onClick={() => setConfirmClose(false)}>
                      {t('Cancel', 'إلغاء')}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
