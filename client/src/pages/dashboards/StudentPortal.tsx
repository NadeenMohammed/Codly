import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Play,
  Send,
  Settings,
  Terminal,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import { fallbackCategories, fallbackCourses } from '../../data/catalogFallback';
import { CourseCard, CourseThumbnailArt, getCourseMetadata } from '../../components/courses/CourseCard';

const WISHLIST_STORAGE_KEY = 'codly_wishlist_courses';

function readWishlist(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const DEMO_STUDENT_ENROLLMENTS = [
  {
    id: 'demo-enr-1',
    progressPct: 68,
    lessonTitleEn: 'Types, Interfaces & Project Architecture',
    lessonTitleAr: 'الأنواع والواجهات وهيكلة المشروع',
    durationLabel: '18m',
    course: fallbackCourses[0],
  },
  {
    id: 'demo-enr-2',
    progressPct: 45,
    lessonTitleEn: 'Your First Python Program in CODLY Lab',
    lessonTitleAr: 'أول برنامج لك بلغة بايثون في مختبر كودلي',
    durationLabel: '14m',
    course: fallbackCourses[1],
  },
  {
    id: 'demo-enr-3',
    progressPct: 24,
    lessonTitleEn: 'From Web Components to Native Interfaces',
    lessonTitleAr: 'من مكونات الويب إلى واجهات الجوال',
    durationLabel: '11m',
    course: fallbackCourses[7],
  },
];

const DEMO_CERTIFICATES = [
  {
    id: 'demo-cert-1',
    certificateCode: 'CODLY-2026-PY9001',
    issuedAt: '2026-10-15T10:00:00Z',
    course: fallbackCourses[1],
  },
];

const DEMO_NOTIFICATIONS = [
  {
    id: 'demo-notif-1',
    titleEn: 'New live Q&A session scheduled',
    titleAr: 'تمت جدولة جلسة أسئلة مباشرة جديدة',
    bodyEn: 'Omar Khaled scheduled a live TypeScript Architecture Q&A for this Thursday.',
    bodyAr: 'قام عمر خالد بجدولة جلسة مباشرة لمراجعة معمارية TypeScript يوم الخميس.',
    isRead: false,
  },
  {
    id: 'demo-notif-2',
    titleEn: 'Keep your 9-day learning streak going!',
    titleAr: 'حافظ على سلسلة التزامك لـ 9 أيام!',
    bodyEn: 'Complete one short coding lab today to extend your weekly study streak.',
    bodyAr: 'أكمل تمريناً برمجياً قصيراً اليوم لمواصلة سلسلة إنجازك الأسبوعية.',
    isRead: false,
  },
];

const INTEREST_OPTIONS = [
  'Web Development',
  'Python & AI',
  'Mobile Apps',
  'UI/UX Design',
  'Cloud & DevOps',
  'Cybersecurity',
  'Kids & Game Coding',
];

interface CourseCarouselRailProps {
  title: React.ReactNode;
  exploreLink: string;
  exploreText: string;
  courses: typeof fallbackCourses;
}

const CourseCarouselRail: React.FC<CourseCarouselRailProps> = ({
  title,
  exploreLink,
  exploreText,
  courses,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 15);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 15);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [courses]);

  const scrollByAmount = (offset: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <div className="learner-rail">
      <div className="learner-rail-head">
        <h3>{title}</h3>
        <Link to={exploreLink} className="learner-text-link">
          {exploreText} <ArrowRight size={14} />
        </Link>
      </div>

      <div className="learner-carousel-wrap">
        {canScrollLeft && (
          <button
            type="button"
            className="learner-carousel-arrow learner-carousel-arrow-prev"
            aria-label="Previous courses"
            onClick={() => scrollByAmount(-320)}
          >
            <ChevronLeft size={20} />
          </button>
        )}

        <div className="learner-carousel-track" ref={scrollRef} onScroll={checkScroll}>
          {courses.map((course) => (
            <div key={course.id} className="learner-carousel-item">
              <CourseCard course={course} />
            </div>
          ))}
        </div>

        {canScrollRight && (
          <button
            type="button"
            className="learner-carousel-arrow learner-carousel-arrow-next"
            aria-label="Next courses"
            onClick={() => scrollByAmount(320)}
          >
            <ChevronRight size={20} />
          </button>
        )}
      </div>
    </div>
  );
};

export const StudentDashboardPage: React.FC = () => {
  const { user, lang, t, showToast, refreshUser, updateLocalProfile } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const section = searchParams.get('section') || 'home';
  const isDemoSession = sessionStorage.getItem('codly_access_token') === 'codly-demo-access-token';

  const [promoDismissed, setPromoDismissed] = useState(false);
  const [interestsModalOpen, setInterestsModalOpen] = useState(false);
  const [occupationInput, setOccupationInput] = useState(user?.profile?.occupation || '');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(user?.profile?.interests || []);
  const [wishlistKeys, setWishlistKeys] = useState<string[]>(() => readWishlist());
  const [profileForm, setProfileForm] = useState({
    firstName: user?.profile?.firstName || '',
    lastName: user?.profile?.lastName || '',
    bio: user?.profile?.bio || '',
    avatarUrl: user?.profile?.avatarUrl || '',
    occupation: user?.profile?.occupation || '',
  });

  useEffect(() => {
    setWishlistKeys(readWishlist());
  }, [section]);

  useEffect(() => {
    setProfileForm({
      firstName: user?.profile?.firstName || '',
      lastName: user?.profile?.lastName || '',
      bio: user?.profile?.bio || '',
      avatarUrl: user?.profile?.avatarUrl || '',
      occupation: user?.profile?.occupation || '',
    });
    setOccupationInput(user?.profile?.occupation || '');
    setSelectedInterests(user?.profile?.interests || []);
  }, [user]);

  const { data } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: async () => (await api.get('/student/dashboard')).data,
    enabled: !isDemoSession,
    retry: false,
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      if (isDemoSession) return;
      await api.patch('/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      showToast(t('All notifications marked read', 'تم تحديد جميع الإشعارات كمقروءة'));
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      updateLocalProfile({
        firstName: profileForm.firstName,
        lastName: profileForm.lastName,
        bio: profileForm.bio,
        avatarUrl: profileForm.avatarUrl,
        occupation: profileForm.occupation,
      });
      if (!isDemoSession) {
        await api.patch('/auth/profile', profileForm);
        await refreshUser();
      }
    },
    onSuccess: () => {
      showToast(t('Profile updated!', 'تم تحديث الملف الشخصي!'));
    },
  });

  const enrollments = isDemoSession ? DEMO_STUDENT_ENROLLMENTS : (data?.enrollments ?? []);
  const certificates = isDemoSession ? DEMO_CERTIFICATES : (data?.certificates ?? []);
  const notifications = isDemoSession ? DEMO_NOTIFICATIONS : (data?.recentNotifications ?? []);

  const wishlistedCourses = useMemo(
    () => fallbackCourses.filter((c) => wishlistKeys.includes(c.slug) || wishlistKeys.includes(c.id)),
    [wishlistKeys]
  );

  const displayName =
    user?.profile?.displayName ||
    `${user?.profile?.firstName || ''} ${user?.profile?.lastName || ''}`.trim() ||
    user?.email ||
    'Learner';
  const initials = (
    `${user?.profile?.firstName?.[0] || ''}${user?.profile?.lastName?.[0] || ''}` ||
    displayName.slice(0, 2)
  ).toUpperCase();

  const trendingCourses = fallbackCourses;
  const developmentCourses = fallbackCourses.filter((c) =>
    ['fullstack', 'nextjs', 'mobile', 'cloud', 'cyber'].includes(c.id)
  );
  const aiAndDesignCourses = fallbackCourses.filter((c) =>
    ['python', 'ml', 'design', 'kids'].includes(c.id)
  );

  const handleSaveInterests = (e: React.FormEvent) => {
    e.preventDefault();
    updateLocalProfile({
      occupation: occupationInput.trim(),
      interests: selectedInterests,
    });
    setInterestsModalOpen(false);
    showToast(t('Learning profile preferences saved!', 'تم حفظ اهتماماتك ومسارك المهني!'));
  };

  const toggleInterest = (topic: string) => {
    setSelectedInterests((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic]
    );
  };

  const setSection = (nextSection: string) => {
    if (nextSection === 'home') {
      setSearchParams({});
    } else {
      setSearchParams({ section: nextSection });
    }
  };

  // Sub-views (My learning, Wishlist, Certificates, Notifications, Account Settings) — clean Udemy-style header tabs, NO sidebar!
  if (section !== 'home') {
    const activeSubTab = section === 'profile' ? 'settings' : section;
    return (
      <div className="learner-page">
        <section className="learner-sub-banner">
          <div className="courses-container">
            <button type="button" className="learner-back-btn" onClick={() => setSection('home')}>
              <ArrowLeft size={15} /> {t('Back to Learning Home', 'العودة إلى الرئيسية')}
            </button>
            <h1>
              {activeSubTab === 'learning'
                ? t('My learning', 'دوراتي وتعلّمي')
                : activeSubTab === 'wishlist'
                ? t('Wishlist', 'قائمة المفضلة')
                : activeSubTab === 'certificates'
                ? t('My Certificates', 'شهاداتي المعتمدة')
                : activeSubTab === 'notifications'
                ? t('Notifications', 'الإشعارات')
                : t('Account & Profile Settings', 'إعدادات الحساب والملف الشخصي')}
            </h1>

            <div className="learner-sub-tabs" role="tablist">
              {(
                [
                  { id: 'learning', labelEn: 'All courses', labelAr: 'دوراتي', icon: <BookOpen size={15} /> },
                  { id: 'wishlist', labelEn: `Wishlist (${wishlistedCourses.length})`, labelAr: `المفضلة (${wishlistedCourses.length})`, icon: <Heart size={15} /> },
                  { id: 'certificates', labelEn: 'Certificates', labelAr: 'الشهادات', icon: <Award size={15} /> },
                  { id: 'notifications', labelEn: 'Notifications', labelAr: 'الإشعارات', icon: <Bell size={15} /> },
                  { id: 'settings', labelEn: 'Account settings', labelAr: 'إعدادات الحساب', icon: <Settings size={15} /> },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSubTab === item.id}
                  className={activeSubTab === item.id ? 'is-active' : ''}
                  onClick={() => setSection(item.id)}
                >
                  {item.icon}
                  <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="courses-container learner-sub-body">
          {activeSubTab === 'learning' &&
            (enrollments.length === 0 ? (
              <div className="card courses-empty-state">
                <h3>{t("You haven't enrolled in any courses yet", 'لم تسجل في أي دورة بعد')}</h3>
                <p>
                  {t(
                    'Explore our catalog and start your first course — your progress will appear right here.',
                    'تصفح كتالوج الدورات وابدأ أولى دوراتك الآن، وسيظهر تقدمك الدراسي هنا.'
                  )}
                </p>
                <Link to="/courses" className="btn btn-primary">
                  {t('Browse Courses', 'تصفح الدورات')}
                </Link>
              </div>
            ) : (
              <div className="home-courses-grid">
                {enrollments.map((enr: Record<string, any>) => (
                  <CourseCard
                    key={enr.id}
                    course={enr.course}
                    to={isDemoSession ? `/courses/${enr.course.slug}` : `/student/learn/${enr.course.slug}`}
                    progressPct={enr.progressPct ?? 0}
                    actionLabel={t('Continue', 'متابعة')}
                  />
                ))}
              </div>
            ))}

          {activeSubTab === 'wishlist' &&
            (wishlistedCourses.length === 0 ? (
              <div className="card courses-empty-state">
                <h3>{t('Your wishlist is empty', 'قائمة المفضلة فارغة حالياً')}</h3>
                <p>
                  {t(
                    'Tap the heart icon on any CODLY course card to save courses for later.',
                    'اضغط على أيقونة القلب في أي دورة لحفظها والعودة إليها لاحقاً.'
                  )}
                </p>
                <Link to="/courses" className="btn btn-primary">
                  {t('Browse Courses', 'تصفح الدورات')}
                </Link>
              </div>
            ) : (
              <div className="home-courses-grid">
                {wishlistedCourses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            ))}

          {activeSubTab === 'certificates' &&
            (certificates.length === 0 ? (
              <div className="card courses-empty-state">
                <h3>{t('No certificates earned yet', 'لا توجد شهادات مكتسبة بعد')}</h3>
                <p>
                  {t(
                    'Complete 100% of a course to automatically unlock your verifiable CODLY certificate.',
                    'أتمم ١٠٠٪ من أي دورة للحصول على شهادتك المعتمدة القابلة للتحقق تلقائياً.'
                  )}
                </p>
                <Link to="/courses" className="btn btn-primary">
                  {t('Explore Courses', 'استكشف الدورات')}
                </Link>
              </div>
            ) : (
              <div className="grid-3">
                {certificates.map((cert: Record<string, any>) => (
                  <div key={cert.id} className="card-featured-dark">
                    <span className="badge badge-mint">{t('VERIFIED CREDENTIAL', 'شهادة معتمدة')}</span>
                    <h3 style={{ margin: '0.85rem 0 0.35rem' }}>
                      {lang === 'ar' ? cert.course.titleAr : cert.course.titleEn}
                    </h3>
                    <p style={{ fontSize: '0.84rem', color: '#B4BCE0', marginBottom: '1.1rem' }}>
                      ID: {cert.certificateCode}
                    </p>
                    <Link to={`/verify/${cert.certificateCode}`} className="btn btn-mint" style={{ width: '100%' }}>
                      {t('View & Verify Certificate', 'عرض والتحقق من الشهادة')}
                    </Link>
                  </div>
                ))}
              </div>
            ))}

          {activeSubTab === 'notifications' && (
            <div className="card" style={{ maxWidth: '820px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0 }}>{t('Recent Notifications', 'أحدث الإشعارات')}</h3>
                <button type="button" className="btn btn-outline" onClick={() => markAllRead.mutate()}>
                  {t('Mark All Read', 'تحديد الكل كمقروء')}
                </button>
              </div>
              {notifications.map((n: Record<string, any>) => (
                <div
                  key={n.id}
                  style={{
                    padding: '0.95rem',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                    marginBottom: '0.65rem',
                    background: n.isRead ? 'transparent' : 'var(--surface-alt)',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: '0.2rem' }}>{lang === 'ar' ? n.titleAr : n.titleEn}</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--muted)' }}>{lang === 'ar' ? n.bodyAr : n.bodyEn}</div>
                </div>
              ))}
            </div>
          )}

          {activeSubTab === 'settings' && (
            <div className="card" style={{ maxWidth: '620px' }}>
              <h3 style={{ marginTop: 0 }}>{t('Public Profile & Account Settings', 'الملف الشخصي وإعدادات الحساب')}</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateProfileMutation.mutate();
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
              >
                <div className="grid-2">
                  <div>
                    <label className="courses-filter-label">{t('First Name', 'الاسم الأول')}</label>
                    <input
                      className="input"
                      value={profileForm.firstName}
                      onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="courses-filter-label">{t('Last Name', 'اسم العائلة')}</label>
                    <input
                      className="input"
                      value={profileForm.lastName}
                      onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="courses-filter-label">{t('Occupation / Goal', 'التخصص أو الهدف المهني')}</label>
                  <input
                    className="input"
                    placeholder={t('e.g., CS Student, Frontend Developer...', 'مثال: طالب علوم حاسب، مطور واجهات...')}
                    value={profileForm.occupation}
                    onChange={(e) => setProfileForm({ ...profileForm, occupation: e.target.value })}
                  />
                </div>
                <div>
                  <label className="courses-filter-label">{t('Short Bio', 'نبذة شخصية')}</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    placeholder={t('Tell instructors and peers about your learning goals...', 'عرّف المدربين بأهدافك التعليمية...')}
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={updateProfileMutation.isPending}>
                  {t('Save Changes', 'حفظ التغييرات')}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    );
  }

  // Default Student Home — Udemy-style Full-Width Learning Experience (NO Sidebar Dashboard!)
  return (
    <div className="learner-page">
      {/* 0. Dismissible Top Promo Banner matching Udemy Reference Screenshot #1 */}
      {!promoDismissed && (
        <aside className="learner-promo-bar" aria-label="Special offer banner">
          <div className="learner-promo-text">
            {t(
              'Ends in 8h 39m 32s. Last hours of Cyber Monday. Courses from E£299.99. Ends tonight.',
              'ينتهي العرض خلال 8 ساعات و39 دقيقة. عروض الجمعة الإلكترونية. تبدأ الدورات من 299.99 ج.م. ينتهي الليلة.'
            )}
          </div>
          <button
            type="button"
            className="learner-promo-close"
            onClick={() => setPromoDismissed(true)}
            aria-label={t('Dismiss promo banner', 'إغلاق الإعلان')}
          >
            <X size={16} />
          </button>
        </aside>
      )}

      {/* 1. Secondary Category Strip directly beneath Navbar */}
      <nav className="learner-cat-strip" aria-label={t('Course categories', 'تصنيفات الدورات')}>
        <div className="courses-container learner-cat-inner">
          {fallbackCategories.map((cat) => (
            <Link key={cat.id} to={`/courses?category=${cat.slug}`} className="learner-cat-link">
              {lang === 'ar' ? cat.nameAr : cat.nameEn}
            </Link>
          ))}
        </div>
      </nav>

      {/* 2. Welcome Back Row */}
      <section className="courses-container learner-welcome-section">
        <div className="learner-welcome-row">
          <div className="learner-welcome-avatar" aria-hidden="true">
            {user?.profile?.avatarUrl ? (
              <img src={user.profile.avatarUrl} alt={displayName} className="nav-avatar-img" />
            ) : (
              initials
            )}
          </div>
          <div>
            <h1>
              {t('Welcome back,', 'أهلاً بعودتك،')} {displayName}
            </h1>
            <div className="learner-welcome-sub">
              {user?.profile?.occupation && (
                <span className="learner-occupation-tag">{user.profile.occupation}</span>
              )}
              <button
                type="button"
                className="learner-interests-trigger"
                onClick={() => setInterestsModalOpen(true)}
              >
                {user?.profile?.occupation || (user?.profile?.interests?.length ?? 0) > 0
                  ? t('Edit occupation and interests', 'تعديل التخصص والاهتمامات')
                  : t('Add occupation and interests', 'إضافة التخصص والاهتمامات')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Let's Start Learning (Shown ONLY once the student enrolls in at least 1 course) */}
      {enrollments.length > 0 && (
        <section className="courses-container learner-section">
          <div className="learner-section-head">
            <h2>{t("Let's start learning", 'لنبدأ التعلم الآن')}</h2>
            <button type="button" className="learner-text-link" onClick={() => setSection('learning')}>
              {t('My learning', 'كل دوراتي')} <ArrowRight size={15} />
            </button>
          </div>

          <div className="learner-resume-grid">
            {enrollments.slice(0, 3).map((enr: Record<string, any>) => {
              const meta = getCourseMetadata(enr.course);
              const target = isDemoSession
                ? `/courses/${enr.course.slug}`
                : `/student/learn/${enr.course.slug}`;
              const lessonTitle =
                lang === 'ar'
                  ? enr.lessonTitleAr || enr.course.subtitleAr || enr.course.titleAr
                  : enr.lessonTitleEn || enr.course.subtitleEn || enr.course.titleEn;

              return (
                <Link key={enr.id} to={target} className="learner-resume-card">
                  <div className="learner-resume-thumb">
                    <CourseThumbnailArt theme={meta.coverTheme} />
                    <span className="learner-resume-play" aria-hidden="true">
                      <Play size={18} fill="currentColor" />
                    </span>
                  </div>

                  <div className="learner-resume-body">
                    <span className="learner-resume-course">
                      {lang === 'ar' ? enr.course.titleAr : enr.course.titleEn}
                    </span>
                    <strong className="learner-resume-lesson">{lessonTitle}</strong>
                    <div className="learner-resume-meta">
                      <span>
                        {t('Lecture', 'درس')} • {enr.durationLabel || '15m'}
                      </span>
                      <span className="learner-resume-pct">{Math.round(enr.progressPct ?? 0)}%</span>
                    </div>
                    <div className="learner-resume-bar">
                      <div style={{ width: `${Math.min(100, Math.max(4, enr.progressPct ?? 10))}%` }} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. What to Learn Next (Trending + Top by Category — Horizontal Carousels matching Reference Screenshots #2 & #3) */}
      <section className="courses-container learner-section">
        <h2 className="learner-big-heading">{t('What to learn next', 'ماذا تتعلم بعد ذلك')}</h2>

        <CourseCarouselRail
          title={t('Trending courses', 'الدورات الرائجة الآن')}
          exploreLink="/courses"
          exploreText={t('See all', 'عرض الكل')}
          courses={trendingCourses}
        />

        <CourseCarouselRail
          title={
            <>
              {t('Top courses in', 'أفضل الدورات في')}{' '}
              <span className="learner-rail-accent">
                {t('Development & Cloud', 'التطوير والسحابة')}
              </span>
            </>
          }
          exploreLink="/courses?category=web-development"
          exploreText={t('Explore track', 'استكشف المسار')}
          courses={developmentCourses}
        />

        <CourseCarouselRail
          title={
            <>
              {t('Top courses in', 'أفضل الدورات في')}{' '}
              <span className="learner-rail-accent">
                {t('AI, Design & Kids', 'الذكاء الاصطناعي والتصميم والأطفال')}
              </span>
            </>
          }
          exploreLink="/courses?category=data-ai"
          exploreText={t('Explore track', 'استكشف المسار')}
          courses={aiAndDesignCourses}
        />
      </section>

      {/* Occupation & Interests Modal */}
      {interestsModalOpen && (
        <div
          className="cd-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t('Add occupation and interests', 'إضافة التخصص والاهتمامات')}
          onClick={() => setInterestsModalOpen(false)}
        >
          <div className="cd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cd-modal-head">
              <div>
                <h3 style={{ margin: 0 }}>{t('Personalize your learning', 'خصّص تجربة تعلمك')}</h3>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.85rem', color: 'var(--muted)' }}>
                  {t('Tell us your role and topics of interest to tailor course recommendations.', 'أخبرنا بتخصصك واهتماماتك لنرشح لك الدورات الأنسب.')}
                </p>
              </div>
              <button
                type="button"
                className="cd-modal-close"
                onClick={() => setInterestsModalOpen(false)}
                aria-label={t('Close modal', 'إغلاق')}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveInterests}>
              <div className="cd-modal-body">
                <div style={{ marginBottom: '1.15rem' }}>
                  <label className="courses-filter-label">{t('Current occupation or goal', 'الوظيفة الحالية أو الهدف')}</label>
                  <input
                    className="input"
                    placeholder={t('e.g., Computer Science Student, Software Engineer', 'مثال: طالب علوم حاسب، مهندس برمجيات')}
                    value={occupationInput}
                    onChange={(e) => setOccupationInput(e.target.value)}
                  />
                </div>
                <div>
                  <label className="courses-filter-label">{t('Topics you are interested in', 'المجالات التي تهمك')}</label>
                  <div className="learner-interest-chips">
                    {INTEREST_OPTIONS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        className={selectedInterests.includes(topic) ? 'is-selected' : ''}
                        onClick={() => toggleInterest(topic)}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="cd-modal-foot">
                <button type="button" className="btn btn-outline" onClick={() => setInterestsModalOpen(false)}>
                  {t('Cancel', 'إلغاء')}
                </button>
                <button type="submit" className="btn btn-primary">
                  {t('Save Preferences', 'حفظ التفضيلات')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const CoursePlayerPage: React.FC = () => {
  const { slug } = useParams();
  const { lang, t, showToast } = usePlatform();
  const queryClient = useQueryClient();
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [sandboxOutput, setSandboxOutput] = useState('');
  const [noteText, setNoteText] = useState('');
  const [assignmentLink, setAssignmentLink] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, { optionId?: string }>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['course-player', slug],
    queryFn: async () => (await api.get(`/student/learn/${slug}`)).data,
  });

  const completeLessonMutation = useMutation({
    mutationFn: async (lessonId: string) =>
      api.post(`/student/lessons/${lessonId}/progress`, { isCompleted: true, watchedSeconds: 300 }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['course-player', slug] });
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
      if (res.data?.certificate) {
        showToast(
          t(
            `Certificate Unlocked: ${res.data.certificate.certificateCode}`,
            `تم إصدار شهادتك: ${res.data.certificate.certificateCode}`
          )
        );
      } else {
        showToast(t('Lesson marked complete & progress synced!', 'تم إتمام الدرس ومزامنة التقدم!'));
      }
    },
  });

  const runCodeMutation = useMutation({
    mutationFn: async (payload: { language: string; code: string }) => api.post('/student/code/execute', payload),
    onSuccess: (res) => setSandboxOutput(res.data.stdout),
  });

  const saveNoteMutation = useMutation({
    mutationFn: async (lessonId: string) => api.post(`/student/lessons/${lessonId}/notes`, { content: noteText }),
    onSuccess: () => {
      setNoteText('');
      queryClient.invalidateQueries({ queryKey: ['course-player', slug] });
      showToast(t('Lesson note saved', 'تم حفظ الملاحظة'));
    },
  });

  const submitAssignmentMutation = useMutation({
    mutationFn: async (assignmentId: string) =>
      api.post(`/student/assignments/${assignmentId}/submit`, {
        repoOrLinkUrl: assignmentLink,
        notes: 'Submitted via CODLY Student Portal',
      }),
    onSuccess: () => {
      setAssignmentLink('');
      queryClient.invalidateQueries({ queryKey: ['course-player', slug] });
      showToast(t('Assignment submitted to instructor!', 'تم تسليم الواجب للمدرب!'));
    },
  });

  const submitQuizMutation = useMutation({
    mutationFn: async (quizId: string) => api.post(`/student/quizzes/${quizId}/submit`, { answers: quizAnswers }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['course-player', slug] });
      showToast(t(`Quiz scored: ${res.data.attempt.scorePct}%`, `نتيجة الاختبار: ${res.data.attempt.scorePct}%`));
    },
  });

  if (isLoading)
    return (
      <div className="container" style={{ padding: '2rem' }}>
        <div className="skeleton" style={{ height: '420px' }} />
      </div>
    );

  const course = data?.course;
  const allLessons = (course?.sections ?? []).flatMap((s: Record<string, any>) => s.lessons ?? []);
  const activeLesson = allLessons.find((l: Record<string, any>) => l.id === selectedLessonId) || allLessons[0];

  return (
    <div className="container" style={{ padding: '1.75rem 1.25rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.25rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <Link to="/student" style={{ color: 'var(--purple)', fontWeight: 700, fontSize: '0.88rem' }}>
            ← {t('Back to My Learning', 'العودة إلى تعلّمي')}
          </Link>
          <h2 style={{ margin: '0.35rem 0 0' }}>{lang === 'ar' ? course?.titleAr : course?.titleEn}</h2>
        </div>
        <div style={{ minWidth: '240px' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.3rem' }}>
            {t('Course Completion:', 'نسبة الإتمام:')} {Math.round(data?.enrollment?.progressPct ?? 0)}%
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${data?.enrollment?.progressPct ?? 0}%` }} />
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(290px, 1fr)', gap: '1.25rem', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {activeLesson && (
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <h3 style={{ margin: 0 }}>{lang === 'ar' ? activeLesson.titleAr : activeLesson.titleEn}</h3>
                <button
                  className="btn btn-mint"
                  onClick={() => completeLessonMutation.mutate(activeLesson.id)}
                  disabled={completeLessonMutation.isPending}
                >
                  <CheckCircle2 size={16} /> {t('Mark Lesson Complete', 'إتمام الدرس')}
                </button>
              </div>

              {activeLesson.type === 'CODING' ? (
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--purple)' }}>
                    <Terminal size={14} style={{ verticalAlign: 'middle' }} />{' '}
                    {t('CODLY Isolated Code Sandbox', 'مختبر كودلي البرمجي المعزول')} ({activeLesson.codeLanguage || 'javascript'})
                  </div>
                  <textarea
                    className="textarea"
                    rows={8}
                    style={{ fontFamily: 'monospace', background: '#0B0E1D', color: '#E2E8F0' }}
                    value={codeInput || activeLesson.starterCode || ''}
                    onChange={(e) => setCodeInput(e.target.value)}
                  />
                  <div style={{ marginTop: '0.75rem' }}>
                    <button
                      className="btn btn-primary"
                      onClick={() =>
                        runCodeMutation.mutate({
                          language: activeLesson.codeLanguage || 'javascript',
                          code: codeInput || activeLesson.starterCode || '',
                        })
                      }
                    >
                      {t('Run in Sandbox', 'تشغيل الكود')}
                    </button>
                  </div>
                  {sandboxOutput && (
                    <pre
                      style={{
                        marginTop: '0.75rem',
                        padding: '0.85rem',
                        borderRadius: '12px',
                        background: '#10152B',
                        color: '#25D9C3',
                        fontSize: '0.85rem',
                      }}
                    >
                      {sandboxOutput}
                    </pre>
                  )}
                </div>
              ) : (
                <div className="card-featured-dark" style={{ padding: '2rem' }}>
                  <span className="badge badge-mint" style={{ marginBottom: '0.75rem' }}>
                    {activeLesson.type} LESSON
                  </span>
                  <p style={{ lineHeight: 1.75, color: '#E2E8F8', margin: 0 }}>
                    {activeLesson.contentMarkdown ||
                      t(
                        'Interactive lesson stream active. Review the concepts and mark complete to sync your progress.',
                        'بث الدرس التفاعلي نشط. راجع المفاهيم ثم اضغط على إتمام الدرس لمزامنة تقدمك.'
                      )}
                  </p>
                </div>
              )}

              <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                <strong>{t('Personal Lesson Notes', 'ملاحظاتك الشخصية على الدرس')}</strong>
                <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.5rem' }}>
                  <input
                    className="input"
                    placeholder={t('Write a note for this lesson...', 'اكتب ملاحظة لهذا الدرس...')}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                  />
                  <button className="btn btn-outline" onClick={() => noteText.trim() && saveNoteMutation.mutate(activeLesson.id)}>
                    {t('Save', 'حفظ')}
                  </button>
                </div>
                {(activeLesson.notes ?? []).map((n: Record<string, any>) => (
                  <div
                    key={n.id}
                    style={{
                      marginTop: '0.5rem',
                      fontSize: '0.85rem',
                      padding: '0.55rem',
                      background: 'var(--surface-alt)',
                      borderRadius: '10px',
                    }}
                  >
                    {n.content}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid-2">
            <div className="card">
              <h3 style={{ marginTop: 0 }}>{t('Course Quizzes', 'الاختبارات التقييمية')}</h3>
              {(course?.quizzes ?? []).map((quiz: Record<string, any>) => (
                <div key={quiz.id} style={{ marginBottom: '1rem' }}>
                  <strong>{lang === 'ar' ? quiz.titleAr : quiz.titleEn}</strong>
                  {(quiz.questions ?? []).map((q: Record<string, any>) => (
                    <div key={q.id} style={{ marginTop: '0.6rem', fontSize: '0.88rem' }}>
                      <div>{lang === 'ar' ? q.promptAr || q.promptEn : q.promptEn}</div>
                      {(q.options ?? []).map((opt: Record<string, any>) => (
                        <label key={opt.id} style={{ display: 'block', marginTop: '0.3rem' }}>
                          <input
                            type="radio"
                            name={q.id}
                            onChange={() => setQuizAnswers({ ...quizAnswers, [q.id]: { optionId: opt.id } })}
                          />{' '}
                          {lang === 'ar' ? opt.textAr || opt.textEn : opt.textEn}
                        </label>
                      ))}
                    </div>
                  ))}
                  <button className="btn btn-primary" style={{ marginTop: '0.75rem' }} onClick={() => submitQuizMutation.mutate(quiz.id)}>
                    {t('Submit Quiz', 'إرسال الإجابات')}
                  </button>
                  {quiz.attempts?.[0] && (
                    <span className="badge badge-mint" style={{ marginInlineStart: '0.6rem' }}>
                      {t('Best Score:', 'النتيجة:')} {quiz.attempts[0].scorePct}%
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>{t('Assignments', 'الواجبات العملية')}</h3>
              {(course?.assignments ?? []).map((asg: Record<string, any>) => (
                <div key={asg.id}>
                  <strong>{lang === 'ar' ? asg.titleAr : asg.titleEn}</strong>
                  <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>{asg.instructions}</p>
                  <input
                    className="input"
                    placeholder={t('Paste GitHub repo or solution URL...', 'أدخل رابط الحل أو مستودع GitHub...')}
                    value={assignmentLink}
                    onChange={(e) => setAssignmentLink(e.target.value)}
                  />
                  <button
                    className="btn btn-primary"
                    style={{ marginTop: '0.6rem' }}
                    onClick={() => assignmentLink && submitAssignmentMutation.mutate(asg.id)}
                  >
                    <Send size={14} /> {t('Submit Assignment', 'تسليم الواجب')}
                  </button>
                  {asg.submissions?.[0] && (
                    <div style={{ marginTop: '0.65rem', fontSize: '0.85rem' }}>
                      <span className="badge badge-purple">{asg.submissions[0].status}</span>
                      {asg.submissions[0].grade && (
                        <strong style={{ marginInlineStart: '0.5rem' }}>
                          {t('Grade:', 'الدرجة:')} {asg.submissions[0].grade.score}/{asg.maxScore}
                        </strong>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>{t('Curriculum', 'محتويات الدورة')}</h3>
          {(course?.sections ?? []).map((sec: Record<string, any>) => (
            <div key={sec.id} style={{ marginBottom: '1rem' }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.4rem' }}>
                {lang === 'ar' ? sec.titleAr : sec.titleEn}
              </div>
              {(sec.lessons ?? []).map((les: Record<string, any>) => {
                const isDone = les.progress?.[0]?.isCompleted;
                const isCurrent = activeLesson?.id === les.id;
                return (
                  <button
                    key={les.id}
                    onClick={() => {
                      setSelectedLessonId(les.id);
                      setCodeInput(les.starterCode || '');
                      setSandboxOutput('');
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'start',
                      padding: '0.65rem 0.8rem',
                      marginBottom: '0.4rem',
                      borderRadius: '12px',
                      border: isCurrent ? '1px solid #7657FF' : '1px solid var(--border)',
                      background: isCurrent ? 'rgba(118,87,255,0.12)' : 'transparent',
                      color: 'var(--text)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ fontSize: '0.85rem', fontWeight: isCurrent ? 700 : 500 }}>
                      {lang === 'ar' ? les.titleAr : les.titleEn}
                    </span>
                    {isDone && <CheckCircle2 size={15} color="#25D9C3" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
