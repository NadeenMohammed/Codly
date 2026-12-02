import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Brain,
  ChevronDown,
  Cloud,
  Code2,
  Gamepad2,
  Globe,
  Heart,
  LogOut,
  Menu,
  Moon,
  Palette,
  PlusCircle,
  Search,
  Shield,
  ShoppingCart,
  Smartphone,
  Star,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { getDashboardPathForRole, usePlatform } from '../../context/PlatformContext';
import { fallbackCategories, fallbackCourses } from '../../data/catalogFallback';
import { CourseThumbnailArt, getCourseMetadata } from '../courses/CourseCard';

const categoryIconMap: Record<string, React.ReactNode> = {
  'web-development': <Code2 size={15} />,
  'data-ai': <Brain size={15} />,
  'kids-coding': <Gamepad2 size={15} />,
  'mobile-development': <Smartphone size={15} />,
  cybersecurity: <Shield size={15} />,
  'cloud-devops': <Cloud size={15} />,
  'ui-ux-design': <Palette size={15} />,
};

export const Navbar: React.FC = () => {
  const { user, lang, setLang, theme, setTheme, t, logout, openDirectChat } = usePlatform();

  const resolveNotificationRoute = (n: Record<string, any>): string => {
    const raw = String(n.deepLink || '').trim();
    if (raw === '/instructor/submissions') return '/instructor?section=grading';
    if (raw) return raw;
    switch (n.type) {
      case 'NEW_ENROLLMENT':
        return '/instructor?section=students';
      case 'NEW_SUBMISSION':
        return '/instructor?section=grading';
      case 'NEW_QUIZ_ATTEMPT':
        return '/instructor?section=assessments';
      case 'DIRECT_MESSAGE':
      case 'STUDENT_MESSAGE':
      case 'LIVE_CHAT_MESSAGE':
        return user?.role === 'INSTRUCTOR' || user?.role === 'TEACHING_ASSISTANT' ? '/instructor?section=students' : '/student';
      case 'COURSE_APPROVED':
      case 'COURSE_REJECTED':
        return '/instructor';
      case 'CERTIFICATE_ISSUED':
      case 'CONGRATS_GRADUATION':
        return '/student?section=certificates';
      case 'NEW_ASSIGNMENT':
      case 'NEW_QUIZ':
      case 'UPCOMING_LIVE_SESSION':
        return '/student';
      case 'COURSE_AWAITING_APPROVAL':
      case 'NEW_ACCOUNT_REGISTERED':
        return '/admin';
      default:
        return getDashboardPathForRole(user?.role || 'STUDENT');
    }
  };
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaPinned, setMegaPinned] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [navQuery, setNavQuery] = useState('');
  const megaRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const profileDrawerRef = useRef<HTMLElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const isLearnerOrInstructor =
    user?.role === 'STUDENT' || user?.role === 'INSTRUCTOR' || user?.role === 'TEACHING_ASSISTANT';
  const isInstructor = user?.role === 'INSTRUCTOR' || user?.role === 'TEACHING_ASSISTANT';
  const isDemoSession = sessionStorage.getItem('codly_access_token') === 'codly-demo-access-token';

  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data,
    enabled: Boolean(user) && !isDemoSession,
    retry: false,
  });

  const { data: homeCatalogData } = useQuery({
    queryKey: ['public-home'],
    queryFn: async () => (await api.get('/public/home')).data,
    staleTime: 30_000,
    retry: false,
  });

  useEffect(() => {
    setMegaOpen(false);
    setMegaPinned(false);
    setProfileOpen(false);
    setNotifOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(event.target as Node)) {
        setMegaOpen(false);
        setMegaPinned(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node) &&
        (!profileDrawerRef.current || !profileDrawerRef.current.contains(event.target as Node))
      ) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMegaOpen(false);
        setMegaPinned(false);
        setProfileOpen(false);
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const liveNavCourses: Record<string, any>[] =
    homeCatalogData?.publishedCourses?.length > 0
      ? homeCatalogData.publishedCourses
      : fallbackCourses;

  const popularCourses = [...liveNavCourses].slice(0, 4);

  const isCoursesActive = location.pathname.startsWith('/courses');
  const displayName =
    user?.profile?.displayName ||
    `${user?.profile?.firstName || ''} ${user?.profile?.lastName || ''}`.trim() ||
    user?.email ||
    'CODLY Member';
  const initials = (
    `${user?.profile?.firstName?.[0] || ''}${user?.profile?.lastName?.[0] || ''}` ||
    displayName.slice(0, 2)
  ).toUpperCase();
  const unreadCount = notifData?.unreadCount ?? (isLearnerOrInstructor ? 2 : 0);

  const homeHref = user && isLearnerOrInstructor ? (isInstructor ? '/instructor' : '/student') : '/';

  return (
    <>
    <header
      style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      <div
        className="courses-container site-header-inner"
        style={{
          height: '72px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div className="site-header-primary">
          <Link to={homeHref} style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flex: '0 0 auto' }}>
            <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
              <defs>
                <linearGradient id="codlyGrad" x1="0" y1="0" x2="40" y2="40">
                  <stop offset="0%" stopColor="#7657FF" />
                  <stop offset="100%" stopColor="#25D9C3" />
                </linearGradient>
              </defs>
              <path
                d="M28 11.5A12 12 0 1 0 28 28.5"
                stroke="url(#codlyGrad)"
                strokeWidth="5.5"
                strokeLinecap="round"
              />
              <path
                d="M19 15.5L24.5 20L19 24.5"
                stroke="url(#codlyGrad)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span style={{ fontSize: '1.42rem', fontWeight: 800, letterSpacing: '-0.03em' }}>CODLY</span>
          </Link>

          <nav id="site-primary-nav" className="site-header-nav">
            {!isLearnerOrInstructor && (
              <Link to="/" className={location.pathname === '/' ? 'nav-link-active' : ''} onClick={() => setMobileMenuOpen(false)}>
                {t('Home', 'الرئيسية')}
              </Link>
            )}

            <div
              ref={megaRef}
              className={`nav-courses-wrap${megaOpen ? ' is-open' : ''}`}
              onMouseEnter={() => {
                if (window.innerWidth > 900) setMegaOpen(true);
              }}
              onMouseLeave={() => {
                if (window.innerWidth > 900 && !megaPinned) setMegaOpen(false);
              }}
            >
              <div className="nav-courses-trigger-group">
                <Link
                  to="/courses"
                  className={isCoursesActive ? 'nav-link-active' : ''}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setMegaOpen(false);
                    setMegaPinned(false);
                  }}
                >
                  {isLearnerOrInstructor ? t('Explore', 'استكشف') : t('Courses', 'الدورات')}
                </Link>
                <button
                  type="button"
                  className="nav-courses-caret"
                  aria-label={t('Toggle courses menu', 'فتح قائمة الدورات')}
                  aria-expanded={megaOpen}
                  onClick={() => {
                    if (megaPinned) {
                      setMegaPinned(false);
                      setMegaOpen(false);
                    } else {
                      setMegaPinned(true);
                      setMegaOpen(true);
                    }
                  }}
                >
                  <ChevronDown size={15} />
                </button>
              </div>

              {megaOpen && (
                <div className="nav-mega-menu" role="region" aria-label={t('Course categories and popular courses', 'تصنيفات الدورات والدورات الشائعة')}>
                  <div className="nav-mega-categories">
                    <div className="nav-mega-header">
                      <span className="nav-mega-kicker">{t('COURSE CATEGORIES', 'تصنيفات الدورات')}</span>
                      <Link to="/courses" className="nav-mega-view-all" onClick={() => setMegaOpen(false)}>
                        {t('View All Courses', 'عرض جميع الدورات')} <ArrowRight size={14} />
                      </Link>
                    </div>

                    <div className="nav-mega-cat-grid">
                      {(homeCatalogData?.categories?.length ? homeCatalogData.categories : fallbackCategories).map((cat: Record<string, any>) => {
                        const count = liveNavCourses.filter((c) => c.category?.slug === cat.slug).length;
                        return (
                          <Link
                            key={cat.id}
                            to={`/courses?category=${cat.slug}`}
                            className="nav-mega-cat-item"
                            onClick={() => setMegaOpen(false)}
                          >
                            <span className="nav-mega-cat-left">
                              <span className="nav-mega-cat-icon">{categoryIconMap[cat.slug] ?? <Code2 size={15} />}</span>
                              <span>{lang === 'ar' ? cat.nameAr : cat.nameEn}</span>
                            </span>
                            <span className="nav-mega-cat-count">{count}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  <div className="nav-mega-popular">
                    <div className="nav-mega-header">
                      <span className="nav-mega-kicker">{t('POPULAR COURSES', 'الدورات الأكثر طلباً')}</span>
                    </div>

                    <div className="nav-mega-popular-list">
                      {popularCourses.map((course) => {
                        const meta = getCourseMetadata(course);
                        return (
                          <Link
                            key={course.id}
                            to={`/courses/${course.slug}`}
                            className="nav-mega-popular-item"
                            onClick={() => setMegaOpen(false)}
                          >
                            <span className="nav-mega-thumb">
                              <CourseThumbnailArt theme={meta.coverTheme} compact />
                            </span>
                            <span className="nav-mega-popular-info">
                              <strong>{lang === 'ar' ? course.titleAr : course.titleEn}</strong>
                              <span className="nav-mega-popular-rating">
                                {meta.reviewCount > 0 && meta.rating !== null ? (
                                  <>
                                    <Star size={12} fill="#F59E0B" color="#F59E0B" />
                                    {meta.rating.toFixed(1)} <em>({meta.reviewCount})</em>
                                  </>
                                ) : (
                                  <em>{t('New', 'جديد')}</em>
                                )}
                              </span>
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link to="/paths" className={location.pathname === '/paths' ? 'nav-link-active' : ''} onClick={() => setMobileMenuOpen(false)}>
              {t('Learning Paths', 'المسارات')}
            </Link>
            {!isLearnerOrInstructor && (
              <>
                <Link to="/pricing" className={location.pathname === '/pricing' ? 'nav-link-active' : ''} onClick={() => setMobileMenuOpen(false)}>
                  {t('Pricing', 'الأسعار')}
                </Link>
                <Link to="/blog" className={location.pathname === '/blog' ? 'nav-link-active' : ''} onClick={() => setMobileMenuOpen(false)}>
                  {t('Blog', 'المدونة')}
                </Link>
                <Link to="/contact" className={location.pathname === '/contact' ? 'nav-link-active' : ''} onClick={() => setMobileMenuOpen(false)}>
                  {t('Contact', 'تواصل معنا')}
                </Link>
                {!user && (
                  <Link to="/login" className="nav-mobile-only-link" onClick={() => setMobileMenuOpen(false)}>
                    {t('Log In', 'تسجيل الدخول')}
                  </Link>
                )}
              </>
            )}
          </nav>
        </div>

        {/* Inline Pill Search Bar for Logged-In Students & Instructors (Udemy-style) */}
        {isLearnerOrInstructor && (
          <form
            className="nav-member-search"
            onSubmit={(e) => {
              e.preventDefault();
              navigate(`/courses${navQuery.trim() ? `?q=${encodeURIComponent(navQuery.trim())}` : ''}`);
            }}
          >
            <Search size={16} className="nav-member-search-icon" aria-hidden="true" />
            <input
              type="text"
              aria-label={t('Search for anything', 'ابحث عن أي دورة أو مهارة')}
              placeholder={t('Search for anything', 'ابحث عن أي دورة أو مهارة...')}
              value={navQuery}
              onChange={(e) => setNavQuery(e.target.value)}
            />
          </form>
        )}

        <div className="site-header-actions">
          {isLearnerOrInstructor && user ? (
            <>
              {isInstructor ? (
                <>
                  <Link to="/instructor" className="nav-member-link">
                    {t('My courses', 'دوراتي')}
                  </Link>
                  <Link to="/instructor/create" className="nav-member-link nav-member-create">
                    <PlusCircle size={15} /> {t('Create course', 'إنشاء دورة')}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/instructor" className="nav-member-link">
                    {t('Teach on CODLY', 'درّس على كودلي')}
                  </Link>
                  <Link to="/student?section=learning" className="nav-member-link">
                    {t('My learning', 'تعلّمي')}
                  </Link>
                  <Link
                    to="/student?section=wishlist"
                    className="nav-icon-btn"
                    title={t('Wishlist', 'المفضلة')}
                    aria-label={t('Wishlist', 'المفضلة')}
                  >
                    <Heart size={18} />
                  </Link>
                  <Link
                    to="/courses"
                    className="nav-icon-btn"
                    title={t('My cart', 'سلة التسوق')}
                    aria-label={t('My cart', 'سلة التسوق')}
                  >
                    <ShoppingCart size={18} />
                  </Link>
                </>
              )}

              <div ref={notifRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="nav-icon-btn"
                  title={t('Notifications', 'الإشعارات')}
                  aria-label={t('Notifications', 'الإشعارات')}
                  aria-expanded={notifOpen}
                  onClick={() => setNotifOpen((o) => !o)}
                  data-navbar-notifications
                >
                  <Bell size={18} />
                  {unreadCount > 0 && <span className="nav-icon-dot" />}
                </button>
                {notifOpen && (
                  <div
                    className="card"
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 10px)',
                      insetInlineEnd: 0,
                      width: 'min(360px, 90vw)',
                      padding: '0.85rem',
                      zIndex: 200,
                      boxShadow: '0 18px 40px rgba(0,0,0,0.22)',
                      maxHeight: '420px',
                      overflowY: 'auto',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                      <strong>{t('Notifications', 'الإشعارات')} ({unreadCount})</strong>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
                          onClick={async () => {
                            await api.patch('/notifications/read-all');
                            queryClient.invalidateQueries({ queryKey: ['notifications'] });
                          }}
                        >
                          {t('Mark all read', 'تحديد الكل كمقروء')}
                        </button>
                      )}
                    </div>
                    {(notifData?.notifications ?? []).length === 0 ? (
                      <p style={{ margin: '0.75rem 0', fontSize: '0.84rem', color: 'var(--muted)' }}>
                        {t('You are all caught up! No notifications yet.', 'لا توجد إشعارات جديدة حالياً.')}
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {(notifData?.notifications ?? []).slice(0, 12).map((n: any) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (!n.isRead) {
                                api
                                  .patch(`/notifications/${n.id}/read`)
                                  .then(() => queryClient.invalidateQueries({ queryKey: ['notifications'] }))
                                  .catch(() => {});
                              }
                              setNotifOpen(false);
                              const targetRoute = resolveNotificationRoute(n);
                              if (n.type === 'DIRECT_MESSAGE' || targetRoute.includes('dm=')) {
                                const qIdx = targetRoute.indexOf('?');
                                const dmId = qIdx >= 0 ? new URLSearchParams(targetRoute.slice(qIdx)).get('dm') : null;
                                if (dmId) {
                                  openDirectChat({ conversationId: dmId });
                                  return;
                                }
                                openDirectChat();
                                return;
                              }
                              navigate(targetRoute);
                            }}
                            style={{
                              textAlign: 'start',
                              padding: '0.6rem 0.75rem',
                              borderRadius: '10px',
                              border: '1px solid var(--border)',
                              background: n.isRead ? 'transparent' : 'rgba(118,87,255,0.08)',
                              color: 'var(--text)',
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                              {lang === 'ar' ? n.titleAr : n.titleEn}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                              {lang === 'ar' ? n.bodyAr : n.bodyEn}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="nav-icon-btn"
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                title={t('Toggle Theme', 'تبديل المظهر')}
                aria-label={t('Toggle Theme', 'تبديل المظهر')}
              >
                {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
              </button>

              {/* Circular Avatar Button -> Opens Slide-In Profile Side Menu */}
              <div ref={profileRef} className="nav-profile-wrap">
                <button
                  type="button"
                  className="nav-avatar-btn"
                  aria-label={t('Account menu', 'قائمة الحساب')}
                  aria-expanded={profileOpen}
                  onClick={() => setProfileOpen((open) => !open)}
                >
                  {user.profile?.avatarUrl ? (
                    <img src={user.profile.avatarUrl} alt={displayName} className="nav-avatar-img" />
                  ) : (
                    <span>{initials}</span>
                  )}
                  <i className="nav-avatar-badge" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                className="btn btn-outline nav-guest-lang-btn"
                onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
                title={t('Switch Language', 'تغيير اللغة')}
                aria-label={t('Switch Language', 'تغيير اللغة')}
                style={{ padding: '0.45rem 0.75rem' }}
              >
                <Globe size={16} />
                <span className="nav-guest-lang-label">{lang === 'en' ? 'العربية' : 'EN'}</span>
              </button>

              <button
                className="btn btn-outline"
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                title="Toggle Theme"
                style={{ padding: '0.45rem 0.65rem' }}
              >
                {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              </button>

              {user ? (
                <>
                  <div ref={notifRef} style={{ position: 'relative' }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      aria-label={t('Open notifications', 'فتح الإشعارات')}
                      aria-expanded={notifOpen}
                      onClick={() => setNotifOpen((o) => !o)}
                      style={{ position: 'relative', padding: '0.45rem 0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                      data-navbar-notifications
                    >
                      <Bell size={16} />
                      {(notifData?.unreadCount ?? 0) > 0 && (
                        <span
                          style={{
                            background: '#7657FF',
                            color: '#fff',
                            borderRadius: '999px',
                            fontSize: '0.7rem',
                            padding: '0.05rem 0.4rem',
                          }}
                        >
                          {notifData.unreadCount}
                        </span>
                      )}
                    </button>
                    {notifOpen && (
                      <div
                        className="card"
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 10px)',
                          insetInlineEnd: 0,
                          width: 'min(360px, 90vw)',
                          padding: '0.85rem',
                          zIndex: 200,
                          boxShadow: '0 18px 40px rgba(0,0,0,0.22)',
                          maxHeight: '420px',
                          overflowY: 'auto',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                          <strong>{t('Notifications', 'الإشعارات')} ({notifData?.unreadCount ?? 0})</strong>
                          {(notifData?.unreadCount ?? 0) > 0 && (
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '0.2rem 0.55rem', fontSize: '0.75rem' }}
                              onClick={async () => {
                                await api.patch('/notifications/read-all');
                                queryClient.invalidateQueries({ queryKey: ['notifications'] });
                              }}
                            >
                              {t('Mark all read', 'تحديد الكل كمقروء')}
                            </button>
                          )}
                        </div>
                        {(notifData?.notifications ?? []).length === 0 ? (
                          <p style={{ margin: '0.75rem 0', fontSize: '0.84rem', color: 'var(--muted)' }}>
                            {t('You are all caught up! No notifications yet.', 'لا توجد إشعارات جديدة حالياً.')}
                          </p>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {(notifData?.notifications ?? []).slice(0, 12).map((n: any) => (
                              <button
                                key={n.id}
                                type="button"
                                onClick={async () => {
                                  if (!n.isRead) {
                                    await api.patch(`/notifications/${n.id}/read`).catch(() => {});
                                    queryClient.invalidateQueries({ queryKey: ['notifications'] });
                                  }
                                  setNotifOpen(false);
                                  if (n.deepLink) navigate(n.deepLink);
                                }}
                                style={{
                                  textAlign: 'start',
                                  padding: '0.6rem 0.75rem',
                                  borderRadius: '10px',
                                  border: '1px solid var(--border)',
                                  background: n.isRead ? 'transparent' : 'rgba(118,87,255,0.08)',
                                  color: 'var(--text)',
                                  cursor: 'pointer',
                                }}
                              >
                                <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                                  {lang === 'ar' ? n.titleAr : n.titleEn}
                                </div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                                  {lang === 'ar' ? n.bodyAr : n.bodyEn}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <Link to={getDashboardPathForRole(user.role)} className="btn btn-primary navbar-dashboard">
                    <UserIcon size={16} />
                    <span className="navbar-dashboard-label">{t('Dashboard', 'لوحة التحكم')}</span>
                  </Link>
                  <button
                    className="btn btn-outline"
                    onClick={() => {
                      logout();
                      navigate('/');
                    }}
                    title={t('Logout', 'تسجيل الخروج')}
                    aria-label={t('Log out', 'تسجيل الخروج')}
                    style={{ padding: '0.45rem 0.65rem' }}
                  >
                    <LogOut size={16} />
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline nav-guest-login-btn">
                    {t('Log In', 'تسجيل الدخول')}
                  </Link>
                  <Link to="/register" className="btn btn-primary">
                    {t('Start Free', 'ابدأ مجاناً')}
                  </Link>
                </>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          className="site-mobile-toggle"
          aria-label={mobileMenuOpen ? t('Close menu', 'إغلاق القائمة') : t('Open menu', 'فتح القائمة')}
          aria-expanded={mobileMenuOpen}
          aria-controls="site-mobile-drawer"
          onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>

    {/* Main Navigation Slide-In Side Drawer (Left Side) */}
    {mobileMenuOpen && (
      <div
        className="nav-drawer-backdrop"
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />
    )}
    <aside
      id="site-mobile-drawer"
      className={`nav-side-drawer is-left${mobileMenuOpen ? ' is-open' : ''}`}
      aria-label={t('Main navigation menu', 'القائمة الرئيسية')}
      aria-hidden={!mobileMenuOpen}
    >
      <div className="nav-drawer-topbar">
        <Link
          to={homeHref}
          className="nav-drawer-brand"
          onClick={() => setMobileMenuOpen(false)}
        >
          <strong>CODLY</strong>
        </Link>
        <button
          type="button"
          className="nav-drawer-close"
          aria-label={t('Close menu', 'إغلاق القائمة')}
          onClick={() => setMobileMenuOpen(false)}
        >
          <X size={20} />
        </button>
      </div>

      <div className="nav-drawer-scroll">
        {isLearnerOrInstructor && (
          <form
            className="nav-drawer-search"
            onSubmit={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              navigate(`/courses${navQuery.trim() ? `?q=${encodeURIComponent(navQuery.trim())}` : ''}`);
            }}
          >
            <Search size={16} aria-hidden="true" />
            <input
              type="text"
              placeholder={t('Search for anything', 'ابحث عن أي دورة...')}
              value={navQuery}
              onChange={(e) => setNavQuery(e.target.value)}
            />
          </form>
        )}

        <div className="nav-profile-group">
          {!isLearnerOrInstructor && (
            <Link to="/" className={location.pathname === '/' ? 'is-current' : ''} onClick={() => setMobileMenuOpen(false)}>
              {t('Home', 'الرئيسية')}
            </Link>
          )}
          <Link to="/courses" className={isCoursesActive ? 'is-current' : ''} onClick={() => setMobileMenuOpen(false)}>
            {isLearnerOrInstructor ? t('Explore Courses', 'استكشف الدورات') : t('Courses', 'الدورات')}
          </Link>
          <Link to="/paths" className={location.pathname === '/paths' ? 'is-current' : ''} onClick={() => setMobileMenuOpen(false)}>
            {t('Learning Paths', 'المسارات')}
          </Link>
          {!isLearnerOrInstructor && (
            <>
              <Link to="/pricing" className={location.pathname === '/pricing' ? 'is-current' : ''} onClick={() => setMobileMenuOpen(false)}>
                {t('Pricing', 'الأسعار')}
              </Link>
              <Link to="/blog" className={location.pathname === '/blog' ? 'is-current' : ''} onClick={() => setMobileMenuOpen(false)}>
                {t('Blog', 'المدونة')}
              </Link>
              <Link to="/contact" className={location.pathname === '/contact' ? 'is-current' : ''} onClick={() => setMobileMenuOpen(false)}>
                {t('Contact', 'تواصل معنا')}
              </Link>
            </>
          )}
        </div>

        <div className="nav-profile-group">
          <span className="nav-drawer-section-label">{t('POPULAR CATEGORIES', 'أبرز التخصصات')}</span>
          {fallbackCategories.map((cat) => (
            <Link
              key={cat.id}
              to={`/courses?category=${cat.slug}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {lang === 'ar' ? cat.nameAr : cat.nameEn}
            </Link>
          ))}
        </div>

        {!user && (
          <div className="nav-drawer-auth-footer">
            <Link to="/login" className="btn btn-outline" onClick={() => setMobileMenuOpen(false)}>
              {t('Log In', 'تسجيل الدخول')}
            </Link>
            <Link to="/register" className="btn btn-primary" onClick={() => setMobileMenuOpen(false)}>
              {t('Start Free', 'ابدأ مجاناً')}
            </Link>
          </div>
        )}
      </div>
    </aside>

    {/* Profile Slide-In Side Drawer (Right Side — Scrollable, Full Height) */}
    {isLearnerOrInstructor && user && (
      <>
        {profileOpen && (
          <div
            className="nav-drawer-backdrop"
            onClick={() => setProfileOpen(false)}
            aria-hidden="true"
          />
        )}
        <aside
          ref={profileDrawerRef}
          className={`nav-side-drawer is-right${profileOpen ? ' is-open' : ''}`}
          role="dialog"
          aria-modal={profileOpen}
          aria-label={t('Account menu', 'قائمة الحساب')}
          aria-hidden={!profileOpen}
        >
          <div className="nav-drawer-topbar">
            <span className="nav-drawer-title">{t('Account Menu', 'قائمة الحساب')}</span>
            <button
              type="button"
              className="nav-drawer-close"
              aria-label={t('Close account menu', 'إغلاق قائمة الحساب')}
              onClick={() => setProfileOpen(false)}
            >
              <X size={20} />
            </button>
          </div>

          <div className="nav-drawer-scroll">
            <Link
              to="/user/edit-profile?tab=profile"
              className="nav-profile-header"
              onClick={() => setProfileOpen(false)}
            >
              <span className="nav-profile-avatar-lg">
                {user.profile?.avatarUrl ? (
                  <img src={user.profile.avatarUrl} alt={displayName} className="nav-avatar-img" />
                ) : (
                  initials
                )}
              </span>
              <div className="nav-profile-identity">
                <strong>{displayName}</strong>
                <span>{user.email}</span>
              </div>
            </Link>

            <div className="nav-profile-group">
              {isInstructor ? (
                <>
                  <Link to="/instructor" onClick={() => setProfileOpen(false)}>
                    {t('My courses', 'دوراتي المنشورة')}
                  </Link>
                  <Link to="/instructor/create" onClick={() => setProfileOpen(false)}>
                    {t('Create new course', 'إنشاء دورة جديدة')}
                  </Link>
                  <Link to="/instructor/grading" onClick={() => setProfileOpen(false)}>
                    {t('Grading queue', 'تقييم الواجبات')}
                  </Link>
                  <Link to="/instructor?section=live" onClick={() => setProfileOpen(false)}>
                    {t('Live classes', 'الحصص المباشرة')}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/student?section=learning" onClick={() => setProfileOpen(false)}>
                    {t('My learning', 'تعلّمي')}
                  </Link>
                  <Link to="/courses" onClick={() => setProfileOpen(false)}>
                    {t('My cart', 'سلة التسوق')}
                  </Link>
                  <Link to="/student?section=wishlist" onClick={() => setProfileOpen(false)}>
                    {t('Wishlist', 'المفضلة')}
                  </Link>
                  <Link to="/instructor" onClick={() => setProfileOpen(false)}>
                    {t('Teach on CODLY', 'درّس على كودلي')}
                  </Link>
                </>
              )}
            </div>

            <div className="nav-profile-group">
              <Link
                to={isInstructor ? '/instructor/grading' : '/student?section=notifications'}
                className="nav-profile-row-between"
                onClick={() => setProfileOpen(false)}
              >
                <span>{t('Notifications', 'الإشعارات')}</span>
                {unreadCount > 0 && <em className="nav-profile-pill">{unreadCount}</em>}
              </Link>
              <Link
                to="/contact"
                className="nav-profile-row-between"
                onClick={() => setProfileOpen(false)}
              >
                <span>{t('Messages', 'الرسائل')}</span>
                <em className="nav-profile-pill">6</em>
              </Link>
            </div>

            <div className="nav-profile-group">
              <Link to="/user/edit-profile?tab=security" onClick={() => setProfileOpen(false)}>
                {t('Account settings', 'إعدادات الحساب')}
              </Link>
              <Link to="/user/edit-profile?tab=payments" onClick={() => setProfileOpen(false)}>
                {t('Payment methods', 'طرق الدفع')}
              </Link>
              <Link to="/user/edit-profile?tab=subscriptions" onClick={() => setProfileOpen(false)}>
                {t('Subscriptions', 'الاشتراكات')}
              </Link>
              <Link to="/user/edit-profile?tab=payments" onClick={() => setProfileOpen(false)}>
                {t('CODLY credits', 'رصيد كودلي')}
              </Link>
              <Link to="/user/edit-profile?tab=payments" onClick={() => setProfileOpen(false)}>
                {t('Purchase history', 'سجل المشتريات')}
              </Link>
            </div>

            <div className="nav-profile-group">
              <button
                type="button"
                className="nav-profile-row-between"
                onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              >
                <span>{t('Language', 'اللغة')}</span>
                <span className="nav-profile-lang">
                  {lang === 'en' ? 'English' : 'العربية'} <Globe size={14} />
                </span>
              </button>
            </div>

            <div className="nav-profile-group">
              <Link to="/user/edit-profile?tab=public" onClick={() => setProfileOpen(false)}>
                {t('Public profile', 'الملف الشخصي العام')}
              </Link>
              <Link to="/user/edit-profile?tab=profile" onClick={() => setProfileOpen(false)}>
                {t('Edit profile', 'تعديل الملف الشخصي')}
              </Link>
              <button
                type="button"
                className="nav-profile-logout"
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                  navigate('/');
                }}
              >
                <LogOut size={15} /> {t('Log out', 'تسجيل الخروج')}
              </button>
            </div>
          </div>
        </aside>
      </>
    )}
    </>
  );
};
