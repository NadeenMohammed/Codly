import React, { useState } from 'react';
import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Check,
  CheckSquare,
  Eye,
  FilePlus2,
  LayoutDashboard,
  Mail,
  PlusCircle,
  Search,
  ShieldCheck,
  Tag,
  Users,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import { PortalShell } from '../../components/layout/PortalShell';
import { fallbackCourses } from '../../data/catalogFallback';

const getApiErrorMessage = (error: unknown): string | undefined => {
  if (!axios.isAxiosError(error)) return undefined;

  const apiMessage = error.response?.data?.error;
  if (typeof apiMessage === 'string') return apiMessage;
  if (!error.response) return 'Backend API is unreachable. Start the server and configure DATABASE_URL.';
  return undefined;
};

const AccountAvatar: React.FC<{ account: Record<string, any>; size?: number }> = ({ account, size = 42 }) => {
  const name = account.profile?.displayName || account.email || '';
  const initials = (
    `${account.profile?.firstName?.[0] || ''}${account.profile?.lastName?.[0] || ''}` ||
    name.slice(0, 2)
  ).toUpperCase();

  return (
    <div
      style={{
        width: size,
        height: size,
        flex: `0 0 ${size}px`,
        display: 'grid',
        placeItems: 'center',
        overflow: 'hidden',
        borderRadius: '50%',
        color: '#FFFFFF',
        background: 'linear-gradient(135deg, #7657FF, #25D9C3)',
        fontWeight: 800,
      }}
    >
      {account.profile?.avatarUrl ? (
        <img src={account.profile.avatarUrl} alt={`${name} profile`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        initials || '?'
      )}
    </div>
  );
};

export const InstructorDashboardPage: React.FC = () => {
  const { user, lang, t, showToast } = usePlatform();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('overview');
  const [courseForm, setCourseForm] = useState({
    titleEn: '',
    titleAr: '',
    subtitleEn: '',
    descriptionEn: '',
    categoryId: '',
    level: 'BEGINNER',
    price: '49',
  });
  const [liveForm, setLiveForm] = useState({
    courseId: '',
    titleEn: '',
    titleAr: '',
    provider: 'ZOOM',
    meetingUrl: 'https://meet.jit.si/codly-live-session',
    startsAt: '',
  });
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: string; feedback: string }>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['instructor-dashboard'],
    queryFn: async () => (await api.get('/instructor/dashboard')).data,
  });

  const { data: homeData } = useQuery({
    queryKey: ['public-home'],
    queryFn: async () => (await api.get('/public/home')).data,
  });

  const createCourseMutation = useMutation({
    mutationFn: async () =>
      api.post('/instructor/courses', {
        ...courseForm,
        categoryId: courseForm.categoryId || homeData?.categories?.[0]?.id,
        price: Number(courseForm.price),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
      setCourseForm({ titleEn: '', titleAr: '', subtitleEn: '', descriptionEn: '', categoryId: '', level: 'BEGINNER', price: '49' });
      showToast(t('Course created and submitted for Admin approval!', 'تم إنشاء الدورة وإرسالها لموافقة الإدارة!'));
    },
  });

  const scheduleLiveMutation = useMutation({
    mutationFn: async () => {
      const targetCourseId = liveForm.courseId || dashboardCourses[0]?.id;
      return api.post(`/instructor/courses/${targetCourseId}/live-sessions`, {
        ...liveForm,
        startsAt: liveForm.startsAt || new Date(Date.now() + 86400000).toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
      setLiveForm({ courseId: '', titleEn: '', titleAr: '', provider: 'ZOOM', meetingUrl: 'https://meet.jit.si/codly-live-session', startsAt: '' });
      showToast(t('Live class scheduled & students notified!', 'تمت جدولة الحصة المباشرة وإشعار الطلاب!'));
    },
  });

  const gradeMutation = useMutation({
    mutationFn: async (submissionId: string) => {
      const entry = gradeInputs[submissionId] || { score: '95', feedback: 'Great work!' };
      return api.post(`/instructor/submissions/${submissionId}/grade`, {
        score: Number(entry.score),
        feedback: entry.feedback,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
      showToast(t('Submission graded & student notified!', 'تم تقييم الواجب وإشعار الطالب!'));
    },
  });

  const isDemoInstructor =
    user?.email === 'instructor@codly.io' &&
    sessionStorage.getItem('codly_access_token') === 'codly-demo-access-token';
  const dashboardCourses = data?.courses?.length
    ? data.courses
    : isDemoInstructor
      ? fallbackCourses.map((course) => ({
          ...course,
          status: 'PUBLISHED',
          _count: { enrollments: 0 },
        }))
      : [];
  const stats = data?.stats ?? (isDemoInstructor
    ? {
        totalCourses: dashboardCourses.length,
        totalRevenue: 0,
        totalStudents: 0,
        avgRating: 4.9,
        pendingSubmissionsCount: 0,
      }
    : {});
  const navItems = [
    { id: 'overview', labelEn: 'Instructor Overview', labelAr: 'نظرة عامة', icon: <LayoutDashboard size={18} /> },
    { id: 'builder', labelEn: 'Create Course', labelAr: 'إنشاء دورة', icon: <PlusCircle size={18} /> },
    { id: 'grading', labelEn: 'Grading Queue', labelAr: 'تقييم الواجبات', icon: <CheckSquare size={18} />, badge: stats.pendingSubmissionsCount },
    { id: 'live', labelEn: 'Live Classes', labelAr: 'الحصص المباشرة', icon: <Video size={18} /> },
  ];

  return (
    <PortalShell
      roleTitleEn="INSTRUCTOR STUDIO"
      roleTitleAr="استوديو المدرب"
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
    >
      <h1 style={{ marginTop: 0 }}>{t('Instructor & Teaching Assistant Studio', 'لوحة تحكم المدربين والمساعدين')}</h1>

      {isLoading ? (
        <div className="skeleton" style={{ height: '300px' }} />
      ) : (
        <>
          <div className="grid-4" style={{ marginBottom: '1.75rem' }}>
            <div className="card-featured-dark">
              <div style={{ color: '#B4BCE0', fontSize: '0.82rem' }}>{t('Estimated Earnings', 'الأرباح المقدرة')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#25D9C3', marginTop: '0.35rem' }}>${stats.totalRevenue ?? 0}</div>
            </div>
            <div className="card">
              <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{t('Total Students', 'إجمالي الطلاب')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#7657FF', marginTop: '0.35rem' }}>{stats.totalStudents ?? 0}</div>
            </div>
            <div className="card">
              <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{t('Managed Courses', 'الدورات التدريبية')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.35rem' }}>{stats.totalCourses ?? 0}</div>
            </div>
            <div className="card">
              <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{t('Average Rating', 'متوسط التقييم')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.35rem' }}>{stats.avgRating ?? 4.9} ★</div>
            </div>
          </div>

          {(tab === 'overview' || tab === 'builder') && (
            <div className="grid-2" style={{ alignItems: 'start', marginBottom: '1.5rem' }}>
              <div className="card">
                <h3 style={{ marginTop: 0 }}>
                  <PlusCircle size={18} style={{ verticalAlign: 'middle' }} /> {t('Create & Submit New Course', 'إنشاء دورة تدريبية جديدة')}
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createCourseMutation.mutate();
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
                >
                  <input
                    className="input"
                    required
                    placeholder={t('Course Title (English)', 'عنوان الدورة بالإنجليزية')}
                    value={courseForm.titleEn}
                    onChange={(e) => setCourseForm({ ...courseForm, titleEn: e.target.value })}
                  />
                  <input
                    className="input"
                    placeholder={t('Course Title (Arabic)', 'عنوان الدورة بالعربية')}
                    value={courseForm.titleAr}
                    onChange={(e) => setCourseForm({ ...courseForm, titleAr: e.target.value })}
                  />
                  <input
                    className="input"
                    required
                    placeholder={t('Short Subtitle', 'وصف مختصر للدورة')}
                    value={courseForm.subtitleEn}
                    onChange={(e) => setCourseForm({ ...courseForm, subtitleEn: e.target.value })}
                  />
                  <textarea
                    className="textarea"
                    rows={3}
                    required
                    placeholder={t('Full Course Description', 'الوصف التفصيلي للدورة')}
                    value={courseForm.descriptionEn}
                    onChange={(e) => setCourseForm({ ...courseForm, descriptionEn: e.target.value })}
                  />
                  <div className="grid-2">
                    <select
                      className="select"
                      value={courseForm.categoryId}
                      onChange={(e) => setCourseForm({ ...courseForm, categoryId: e.target.value })}
                    >
                      {(homeData?.categories ?? []).map((cat: Record<string, any>) => (
                        <option key={cat.id} value={cat.id}>
                          {lang === 'ar' ? cat.nameAr : cat.nameEn}
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      placeholder={t('Price (USD)', 'السعر بالدولار')}
                      value={courseForm.price}
                      onChange={(e) => setCourseForm({ ...courseForm, price: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={createCourseMutation.isPending}>
                    {t('Submit Course for Admin Approval', 'إرسال الدورة للمراجعة والنشر')}
                  </button>
                </form>
              </div>

              <div className="card">
                <h3 style={{ marginTop: 0 }}>{t('My Courses & Publication Status', 'دوراتي وحالة النشر')}</h3>
                {dashboardCourses.map((c: Record<string, any>) => (
                  <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.8rem 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{lang === 'ar' ? c.titleAr : c.titleEn}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                        {c._count?.enrollments ?? 0} {t('students enrolled', 'طالب مسجل')}
                      </div>
                    </div>
                    <span className={c.status === 'PUBLISHED' ? 'badge badge-mint' : 'badge badge-amber'}>{c.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(tab === 'overview' || tab === 'grading') && (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ marginTop: 0 }}>{t('Pending Assignment Grading', 'الواجبات المقدمة للتقييم')}</h3>
              {(data?.pendingSubmissions ?? []).length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                  {t('All student submissions have been graded.', 'تم تقييم جميع الواجبات المقدمة.')}
                </p>
              ) : (
                data.pendingSubmissions.map((sub: Record<string, any>) => (
                  <div key={sub.id} style={{ padding: '1rem', borderRadius: '14px', background: 'var(--surface-alt)', marginBottom: '0.75rem' }}>
                    <div style={{ fontWeight: 700 }}>{sub.assignment.titleEn}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                      {sub.user?.profile?.displayName} • {sub.repoOrLinkUrl}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.65rem', flexWrap: 'wrap' }}>
                      <input
                        className="input"
                        style={{ width: '100px' }}
                        type="number"
                        placeholder="95"
                        value={gradeInputs[sub.id]?.score ?? ''}
                        onChange={(e) =>
                          setGradeInputs({
                            ...gradeInputs,
                            [sub.id]: { score: e.target.value, feedback: gradeInputs[sub.id]?.feedback || '' },
                          })
                        }
                      />
                      <input
                        className="input"
                        style={{ flex: 1, minWidth: '200px' }}
                        placeholder={t('Feedback for student...', 'ملاحظات التقييم للطالب...')}
                        value={gradeInputs[sub.id]?.feedback ?? ''}
                        onChange={(e) =>
                          setGradeInputs({
                            ...gradeInputs,
                            [sub.id]: { score: gradeInputs[sub.id]?.score || '95', feedback: e.target.value },
                          })
                        }
                      />
                      <button className="btn btn-mint" onClick={() => gradeMutation.mutate(sub.id)}>
                        {t('Submit Grade', 'اعتماد الدرجة')}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'live' && (
            <div className="grid-2">
              <div className="card">
                <h3 style={{ marginTop: 0 }}>{t('Schedule Live Class', 'جدولة حصة مباشرة')}</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    scheduleLiveMutation.mutate();
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
                >
                  <select
                    className="select"
                    value={liveForm.courseId}
                    onChange={(e) => setLiveForm({ ...liveForm, courseId: e.target.value })}
                  >
                    {dashboardCourses.map((c: Record<string, any>) => (
                      <option key={c.id} value={c.id}>
                        {lang === 'ar' ? c.titleAr : c.titleEn}
                      </option>
                    ))}
                  </select>
                  <input
                    className="input"
                    required
                    placeholder={t('Session Title (EN)', 'عنوان الجلسة بالإنجليزية')}
                    value={liveForm.titleEn}
                    onChange={(e) => setLiveForm({ ...liveForm, titleEn: e.target.value })}
                  />
                  <input
                    className="input"
                    type="datetime-local"
                    required
                    value={liveForm.startsAt}
                    onChange={(e) => setLiveForm({ ...liveForm, startsAt: e.target.value })}
                  />
                  <input
                    className="input"
                    required
                    placeholder="Meeting URL (Zoom / Google Meet / Jitsi)"
                    value={liveForm.meetingUrl}
                    onChange={(e) => setLiveForm({ ...liveForm, meetingUrl: e.target.value })}
                  />
                  <button type="submit" className="btn btn-primary">
                    {t('Schedule & Notify Students', 'جدولة وإشعار الطلاب')}
                  </button>
                </form>
              </div>
              <div className="card">
                <h3 style={{ marginTop: 0 }}>{t('Scheduled Sessions', 'الجلسات المجدولة')}</h3>
                {(data?.liveSessions ?? []).map((s: Record<string, any>) => (
                  <div key={s.id} style={{ padding: '0.75rem 0', borderBottom: '1px solid var(--border)' }}>
                    <strong>{lang === 'ar' ? s.titleAr : s.titleEn}</strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                      {new Date(s.startsAt).toLocaleString()} • {s.provider}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </PortalShell>
  );
};

export const AdminDashboardPage: React.FC = () => {
  const { lang, t, showToast } = usePlatform();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('overview');
  const [peopleRole, setPeopleRole] = useState<'INSTRUCTOR' | 'STUDENT'>('INSTRUCTOR');
  const [peopleFilter, setPeopleFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [peopleSearch, setPeopleSearch] = useState('');
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [accountForm, setAccountForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    avatarUrl: '',
    phone: '',
    bio: '',
    headline: '',
    biography: '',
    expertise: '',
  });
  const [couponForm, setCouponForm] = useState({ code: '', discountValue: '25' });
  const [blogForm, setBlogForm] = useState({ titleEn: '', titleAr: '', excerptEn: '', contentEn: '' });

  const { data, isLoading, isError: overviewError, error: overviewQueryError, refetch: refetchOverview } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get('/admin/overview')).data,
  });

  const accountsQuery = useQuery({
    queryKey: ['admin-accounts'],
    queryFn: async () => (await api.get('/admin/accounts')).data,
  });
  const overviewErrorMessage = getApiErrorMessage(overviewQueryError);
  const accountsErrorMessage = getApiErrorMessage(accountsQuery.error);

  const accountDetailsQuery = useQuery({
    queryKey: ['admin-account', selectedAccountId],
    queryFn: async () => (await api.get(`/admin/accounts/${selectedAccountId}`)).data,
    enabled: Boolean(selectedAccountId),
  });

  const reviewCourseMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api.patch(`/admin/courses/${id}/review`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      showToast(t('Course status updated across platform!', 'تم تحديث حالة الدورة في جميع أنحاء المنصة!'));
    },
  });

  const toggleUserStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api.patch(`/admin/users/${id}/status`, { status }),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['admin-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-account', variables.id] });
      showToast(t('User account status updated!', 'تم تحديث حالة حساب المستخدم!'));
    },
  });

  const createAccountMutation = useMutation({
    mutationFn: async () => api.post('/admin/accounts', { ...accountForm, role: peopleRole }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      setAccountForm({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        avatarUrl: '',
        phone: '',
        bio: '',
        headline: '',
        biography: '',
        expertise: '',
      });
      setShowAccountForm(false);
      showToast(t('Account created successfully.', 'تم إنشاء الحساب بنجاح.'));
    },
    onError: (error) => {
      showToast(getApiErrorMessage(error) ?? t('Could not create account. Check the email and try again.', 'تعذر إنشاء الحساب. راجعي البريد وحاولي مرة أخرى.'));
    },
  });

  const approvalMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'APPROVED' | 'REJECTED' }) =>
      api.patch(`/admin/accounts/${id}/approval`, { status }),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-account', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      showToast(t('Application status updated.', 'تم تحديث حالة الطلب.'));
    },
    onError: () => showToast(t('Could not update this application.', 'تعذر تحديث حالة هذا الطلب.')),
  });

  const createCouponMutation = useMutation({
    mutationFn: async () => api.post('/admin/coupons', couponForm),
    onSuccess: () => {
      setCouponForm({ code: '', discountValue: '25' });
      showToast(t('Promo coupon activated!', 'تم تفعيل كوبون الخصم!'));
    },
  });

  const createBlogMutation = useMutation({
    mutationFn: async () => api.post('/admin/blog', blogForm),
    onSuccess: () => {
      setBlogForm({ titleEn: '', titleAr: '', excerptEn: '', contentEn: '' });
      showToast(t('Blog article published!', 'تم نشر المقال في المدونة!'));
    },
  });

  const stats = data?.stats ?? {};
  const people = (peopleRole === 'INSTRUCTOR' ? accountsQuery.data?.instructors : accountsQuery.data?.students) ?? [];
  const filteredPeople = people.filter((account: Record<string, any>) => {
    const matchesStatus = peopleFilter === 'ALL' || account.approvalStatus === peopleFilter;
    const haystack = `${account.profile?.displayName || ''} ${account.email || ''} ${account.instructorProfile?.headline || ''}`.toLowerCase();
    return matchesStatus && haystack.includes(peopleSearch.trim().toLowerCase());
  });
  const pendingAccounts = [
    ...(accountsQuery.data?.instructors ?? []),
    ...(accountsQuery.data?.students ?? []),
  ].filter((account: Record<string, any>) => account.approvalStatus === 'PENDING');
  const navItems = [
    { id: 'overview', labelEn: 'Command Center', labelAr: 'لوحة القيادة', icon: <LayoutDashboard size={18} /> },
    { id: 'courses', labelEn: 'Course Approvals', labelAr: 'مراجعة الدورات', icon: <BookOpen size={18} />, badge: stats.pendingCourses },
    { id: 'users', labelEn: 'People & Applications', labelAr: 'المدرّسون والطلاب', icon: <Users size={18} />, badge: stats.pendingAccounts },
    { id: 'cms', labelEn: 'Coupons & CMS', labelAr: 'الكوبونات والمحتوى', icon: <Tag size={18} /> },
  ];

  return (
    <PortalShell
      roleTitleEn="CENTRAL ADMIN"
      roleTitleAr="الإدارة المركزية"
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
    >
      <h1 style={{ marginTop: 0 }}>{t('CODLY Central Administration', 'الإدارة المركزية لمنصة كودلي')}</h1>

      {isLoading ? (
        <div className="skeleton" style={{ height: '340px' }} />
      ) : (
        <>
          {overviewError && (
            <div className="card" role="alert" style={{ marginBottom: '1rem', borderColor: 'var(--danger)' }}>
              <p style={{ marginTop: 0 }}>
                {overviewErrorMessage || t('Admin overview could not load. Check the server/database connection.', 'تعذر تحميل بيانات لوحة الإدارة. تحققي من اتصال الخادم وقاعدة البيانات.')}
              </p>
              <button className="btn btn-outline" onClick={() => refetchOverview()}>
                {t('Retry', 'إعادة المحاولة')}
              </button>
            </div>
          )}
          <div className="grid-3" style={{ marginBottom: '1.75rem' }}>
            <div className="card-featured-dark">
              <div style={{ color: '#B4BCE0', fontSize: '0.82rem' }}>{t('Verified Revenue', 'الإيرادات المؤكدة')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#25D9C3', marginTop: '0.35rem' }}>{data ? `$${stats.totalRevenue ?? 0}` : '—'}</div>
            </div>
            <div className="card">
              <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{t('Total Users', 'إجمالي المستخدمين')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.35rem' }}>{data ? stats.totalUsers ?? 0 : '—'}</div>
            </div>
            <div className="card">
              <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{t('Instructors', 'المدرّسون')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#7657FF', marginTop: '0.35rem' }}>{data ? stats.totalInstructors ?? 0 : '—'}</div>
            </div>
            <div className="card">
              <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{t('Students', 'الطلاب')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#128F82', marginTop: '0.35rem' }}>{data ? stats.totalStudents ?? 0 : '—'}</div>
            </div>
            <div className="card">
              <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{t('Published Courses', 'الدورات المنشورة')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#7657FF', marginTop: '0.35rem' }}>{data ? stats.publishedCourses ?? 0 : '—'}</div>
            </div>
            <div className="card">
              <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>{t('Pending Account Applications', 'طلبات الحسابات المعلّقة')}</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#F59E0B', marginTop: '0.35rem' }}>{data ? stats.pendingAccounts ?? 0 : '—'}</div>
            </div>
          </div>

          {tab === 'overview' && pendingAccounts.length > 0 && (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                <div>
                  <h3 style={{ margin: 0 }}>{t('Pending account applications', 'طلبات الحسابات بانتظار المراجعة')}</h3>
                  <p style={{ margin: '0.35rem 0 0', color: 'var(--muted)' }}>
                    {t('Review new instructor and student applications.', 'راجعي طلبات المدرّسين والطلاب الجدد.')}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setPeopleFilter('PENDING');
                    setTab('users');
                  }}
                >
                  {t('Review all', 'مراجعة الكل')} ({pendingAccounts.length})
                </button>
              </div>
              <div style={{ display: 'grid', gap: '0.65rem', marginTop: '1rem' }}>
                {pendingAccounts.slice(0, 4).map((account: Record<string, any>) => (
                  <div
                    key={account.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      padding: '0.7rem 0',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                      <AccountAvatar account={account} size={38} />
                      <div style={{ minWidth: 0 }}>
                        <strong>{account.profile?.displayName || account.email}</strong>
                        <div style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
                          {account.role === 'INSTRUCTOR' ? t('Instructor applicant', 'طلب مدرّس') : t('Student applicant', 'طلب طالب')}
                          {' · '}{account.email}
                        </div>
                      </div>
                    </div>
                    <button className="btn btn-mint" onClick={() => approvalMutation.mutate({ id: account.id, status: 'APPROVED' })}>
                      <Check size={14} /> {t('Approve', 'موافقة')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(tab === 'overview' || tab === 'courses') && (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ marginTop: 0 }}>{t('Course Approval & Catalog Moderation', 'مراجعة الدورات واعتماد النشر')}</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>{t('Course', 'الدورة')}</th>
                      <th>{t('Instructor', 'المدرب')}</th>
                      <th>{t('Price', 'السعر')}</th>
                      <th>{t('Status', 'الحالة')}</th>
                      <th>{t('Actions', 'الإجراءات')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.courses ?? []).map((c: Record<string, any>) => (
                      <tr key={c.id}>
                        <td>{lang === 'ar' ? c.titleAr : c.titleEn}</td>
                        <td>{c.instructor?.profile?.displayName}</td>
                        <td>{c.isFree ? 'FREE' : `$${c.price}`}</td>
                        <td>
                          <span className={c.status === 'PUBLISHED' ? 'badge badge-mint' : 'badge badge-amber'}>{c.status}</span>
                        </td>
                        <td style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            className="btn btn-mint"
                            style={{ padding: '0.35rem 0.7rem', fontSize: '0.78rem' }}
                            onClick={() => reviewCourseMutation.mutate({ id: c.id, status: 'PUBLISHED' })}
                          >
                            <Check size={14} /> {t('Approve', 'اعتماد')}
                          </button>
                          <button
                            className="btn btn-danger"
                            style={{ padding: '0.35rem 0.7rem', fontSize: '0.78rem' }}
                            onClick={() => reviewCourseMutation.mutate({ id: c.id, status: 'REJECTED' })}
                          >
                            <X size={14} /> {t('Reject', 'رفض')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <section>
              <div className="card" style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <h2 style={{ margin: 0 }}>{t('People & Applications', 'المدرّسون والطلاب والطلبات')}</h2>
                    <p style={{ margin: '0.4rem 0 0', color: 'var(--muted)' }}>
                      {t('Review applications, create accounts, and inspect complete profiles.', 'راجعي الطلبات وأنشئي الحسابات واطّلعي على الملفات الشخصية.')}
                    </p>
                  </div>
                  <button className="btn btn-primary" onClick={() => setShowAccountForm((visible) => !visible)}>
                    <UserPlus size={16} /> {showAccountForm ? t('Close form', 'إغلاق النموذج') : t('Add new account', 'إضافة حساب جديد')}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginTop: '1.2rem' }}>
                  <button className={`btn ${peopleRole === 'INSTRUCTOR' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPeopleRole('INSTRUCTOR')}>
                    {t('Instructors', 'المدرّسون')} ({accountsQuery.data?.instructors?.length ?? 0})
                  </button>
                  <button className={`btn ${peopleRole === 'STUDENT' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPeopleRole('STUDENT')}>
                    {t('Students', 'الطلاب')} ({accountsQuery.data?.students?.length ?? 0})
                  </button>
                  <span style={{ flex: 1 }} />
                  {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((filter) => (
                    <button
                      key={filter}
                      className={`btn ${peopleFilter === filter ? 'btn-mint' : 'btn-outline'}`}
                      onClick={() => setPeopleFilter(filter)}
                    >
                      {filter === 'ALL'
                        ? t('All accounts', 'كل الحسابات')
                        : filter === 'PENDING'
                          ? t('Pending', 'بانتظار الموافقة')
                          : filter === 'APPROVED'
                            ? t('Approved', 'تمت الموافقة')
                            : t('Rejected', 'مرفوض')}
                      {filter === 'PENDING' && ` (${people.filter((account: Record<string, any>) => account.approvalStatus === 'PENDING').length})`}
                    </button>
                  ))}
                </div>
                <div style={{ position: 'relative', maxWidth: '360px', marginTop: '0.9rem' }}>
                  <Search size={16} style={{ position: 'absolute', insetInlineStart: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                  <input
                    className="input"
                    style={{ paddingInlineStart: '2.35rem' }}
                    value={peopleSearch}
                    onChange={(event) => setPeopleSearch(event.target.value)}
                    placeholder={t('Search by name, email or role details', 'ابحثي بالاسم أو البريد أو تفاصيل الحساب')}
                  />
                </div>
              </div>

              {showAccountForm && (
                <div className="card" style={{ marginBottom: '1.25rem' }}>
                  <h3 style={{ marginTop: 0 }}>
                    {peopleRole === 'INSTRUCTOR' ? t('Create instructor account', 'إنشاء حساب مدرّس') : t('Create student account', 'إنشاء حساب طالب')}
                  </h3>
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      createAccountMutation.mutate();
                    }}
                    style={{ display: 'grid', gap: '0.8rem' }}
                  >
                    <div className="grid-2">
                      <input className="input" required minLength={2} placeholder={t('First name', 'الاسم الأول')} value={accountForm.firstName} onChange={(event) => setAccountForm({ ...accountForm, firstName: event.target.value })} />
                      <input className="input" required minLength={2} placeholder={t('Last name', 'اسم العائلة')} value={accountForm.lastName} onChange={(event) => setAccountForm({ ...accountForm, lastName: event.target.value })} />
                    </div>
                    <div className="grid-2">
                      <input className="input" required type="email" placeholder={t('Email address', 'البريد الإلكتروني')} value={accountForm.email} onChange={(event) => setAccountForm({ ...accountForm, email: event.target.value })} />
                      <input className="input" required type="password" minLength={8} placeholder={t('Temporary password (8+ characters)', 'كلمة مرور مؤقتة (٨ أحرف على الأقل)')} value={accountForm.password} onChange={(event) => setAccountForm({ ...accountForm, password: event.target.value })} />
                    </div>
                    <div className="grid-2">
                      <input className="input" type="url" placeholder={t('Profile photo URL (optional)', 'رابط الصورة الشخصية (اختياري)')} value={accountForm.avatarUrl} onChange={(event) => setAccountForm({ ...accountForm, avatarUrl: event.target.value })} />
                      <input className="input" type="tel" placeholder={t('Phone (optional)', 'رقم الهاتف (اختياري)')} value={accountForm.phone} onChange={(event) => setAccountForm({ ...accountForm, phone: event.target.value })} />
                    </div>
                    <textarea className="textarea" rows={2} placeholder={t('Profile bio (optional)', 'نبذة شخصية (اختياري)')} value={accountForm.bio} onChange={(event) => setAccountForm({ ...accountForm, bio: event.target.value })} />
                    {peopleRole === 'INSTRUCTOR' && (
                      <>
                        <div className="grid-2">
                          <input className="input" placeholder={t('Professional headline', 'المسمى المهني')} value={accountForm.headline} onChange={(event) => setAccountForm({ ...accountForm, headline: event.target.value })} />
                          <input className="input" placeholder={t('Expertise (comma-separated)', 'مجالات الخبرة مفصولة بفواصل')} value={accountForm.expertise} onChange={(event) => setAccountForm({ ...accountForm, expertise: event.target.value })} />
                        </div>
                        <textarea className="textarea" rows={2} placeholder={t('Instructor biography (optional)', 'نبذة المدرّس (اختياري)')} value={accountForm.biography} onChange={(event) => setAccountForm({ ...accountForm, biography: event.target.value })} />
                      </>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                      <button type="button" className="btn btn-outline" onClick={() => setShowAccountForm(false)}>{t('Cancel', 'إلغاء')}</button>
                      <button type="submit" className="btn btn-primary" disabled={createAccountMutation.isPending}>
                        {createAccountMutation.isPending ? t('Creating…', 'جارٍ الإنشاء…') : t('Create account', 'إنشاء الحساب')}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="card">
                <h3 style={{ marginTop: 0 }}>
                  {peopleRole === 'INSTRUCTOR' ? t('Instructor accounts & applications', 'حسابات وطلبات المدرّسين') : t('Student accounts & applications', 'حسابات وطلبات الطلاب')}
                </h3>
                {accountsQuery.isLoading ? (
                  <div className="skeleton" style={{ height: '220px' }} />
                ) : accountsQuery.isError ? (
                  <div role="alert" style={{ color: 'var(--danger)' }}>
                    <p>{accountsErrorMessage || t('Could not load accounts. Please check the admin API connection.', 'تعذر تحميل الحسابات. تحققي من اتصال لوحة الإدارة.')}</p>
                    <button className="btn btn-outline" onClick={() => accountsQuery.refetch()}>{t('Retry', 'إعادة المحاولة')}</button>
                  </div>
                ) : filteredPeople.length === 0 ? (
                  <p style={{ color: 'var(--muted)' }}>{t('No accounts match this filter.', 'لا توجد حسابات مطابقة لهذا الاختيار.')}</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>{t('Profile', 'الملف الشخصي')}</th>
                          <th>{peopleRole === 'INSTRUCTOR' ? t('Courses', 'الدورات') : t('Enrolled courses', 'الدورات المسجل بها')}</th>
                          <th>{peopleRole === 'INSTRUCTOR' ? t('Expertise', 'مجالات الخبرة') : t('Learning', 'التعلّم')}</th>
                          <th>{t('Application / account', 'الطلب / الحساب')}</th>
                          <th>{t('Joined', 'تاريخ الانضمام')}</th>
                          <th>{t('Actions', 'الإجراءات')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPeople.map((account: Record<string, any>) => (
                          <tr key={account.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', minWidth: '220px' }}>
                                <AccountAvatar account={account} />
                                <div>
                                  <strong>{account.profile?.displayName || `${account.profile?.firstName || ''} ${account.profile?.lastName || ''}`}</strong>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--muted)', fontSize: '0.8rem' }}>
                                    <Mail size={12} /> {account.email}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td style={{ fontWeight: 700 }}>
                              {peopleRole === 'INSTRUCTOR' ? account._count?.coursesCreated ?? 0 : account._count?.enrollments ?? 0}
                            </td>
                            <td style={{ maxWidth: '210px', color: 'var(--muted)', fontSize: '0.83rem' }}>
                              {peopleRole === 'INSTRUCTOR'
                                ? account.instructorProfile?.expertise?.join(', ') || account.instructorProfile?.headline || '—'
                                : `${account.profile?.learningHours ?? 0} ${t('hours', 'ساعة')} · ${account._count?.certificates ?? 0} ${t('certificates', 'شهادات')}`}
                            </td>
                            <td>
                              <span className={`badge ${account.approvalStatus === 'APPROVED' ? 'badge-mint' : account.approvalStatus === 'PENDING' ? 'badge-amber' : 'badge-red'}`}>
                                {account.approvalStatus}
                              </span>
                              <div style={{ marginTop: '0.35rem', fontSize: '0.77rem', color: account.status === 'ACTIVE' ? 'var(--muted)' : 'var(--danger)' }}>
                                {account.status}
                              </div>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>{new Date(account.createdAt).toLocaleDateString()}</td>
                            <td>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', minWidth: '190px' }}>
                                <button className="btn btn-outline" style={{ padding: '0.35rem 0.55rem', fontSize: '0.78rem' }} onClick={() => setSelectedAccountId(account.id)}>
                                  <Eye size={14} /> {t('Profile', 'الملف')}
                                </button>
                                {account.approvalStatus !== 'APPROVED' && (
                                  <button className="btn btn-mint" style={{ padding: '0.35rem 0.55rem', fontSize: '0.78rem' }} disabled={approvalMutation.isPending} onClick={() => approvalMutation.mutate({ id: account.id, status: 'APPROVED' })}>
                                    <Check size={14} /> {t('Approve', 'موافقة')}
                                  </button>
                                )}
                                {account.approvalStatus === 'PENDING' && (
                                  <button className="btn btn-danger" style={{ padding: '0.35rem 0.55rem', fontSize: '0.78rem' }} disabled={approvalMutation.isPending} onClick={() => approvalMutation.mutate({ id: account.id, status: 'REJECTED' })}>
                                    <X size={14} /> {t('Reject', 'رفض')}
                                  </button>
                                )}
                                {account.approvalStatus === 'APPROVED' && (
                                  <button
                                    className={account.status === 'ACTIVE' ? 'btn btn-danger' : 'btn btn-mint'}
                                    style={{ padding: '0.35rem 0.55rem', fontSize: '0.78rem' }}
                                    disabled={toggleUserStatusMutation.isPending}
                                    onClick={() => toggleUserStatusMutation.mutate({ id: account.id, status: account.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}
                                  >
                                    {account.status === 'ACTIVE' ? t('Suspend', 'إيقاف') : t('Activate', 'تفعيل')}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {tab === 'cms' && (
            <div className="grid-2">
              <div className="card">
                <h3 style={{ marginTop: 0 }}>{t('Create Discount Coupon', 'إنشاء كوبون خصم')}</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createCouponMutation.mutate();
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
                >
                  <input
                    className="input"
                    required
                    placeholder="Coupon Code (e.g. LAUNCH30)"
                    value={couponForm.code}
                    onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
                  />
                  <input
                    className="input"
                    type="number"
                    required
                    placeholder="Discount %"
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                  />
                  <button type="submit" className="btn btn-primary">
                    {t('Create Coupon', 'تفعيل الكوبون')}
                  </button>
                </form>
              </div>

              <div className="card">
                <h3 style={{ marginTop: 0 }}>
                  <FilePlus2 size={18} style={{ verticalAlign: 'middle' }} /> {t('Publish Blog Article', 'نشر مقال في المدونة')}
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createBlogMutation.mutate();
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
                >
                  <input
                    className="input"
                    required
                    placeholder="Article Title (EN)"
                    value={blogForm.titleEn}
                    onChange={(e) => setBlogForm({ ...blogForm, titleEn: e.target.value })}
                  />
                  <input
                    className="input"
                    placeholder="Article Title (AR)"
                    value={blogForm.titleAr}
                    onChange={(e) => setBlogForm({ ...blogForm, titleAr: e.target.value })}
                  />
                  <input
                    className="input"
                    required
                    placeholder="Short Excerpt"
                    value={blogForm.excerptEn}
                    onChange={(e) => setBlogForm({ ...blogForm, excerptEn: e.target.value })}
                  />
                  <textarea
                    className="textarea"
                    rows={3}
                    required
                    placeholder="Article Content..."
                    value={blogForm.contentEn}
                    onChange={(e) => setBlogForm({ ...blogForm, contentEn: e.target.value })}
                  />
                  <button type="submit" className="btn btn-primary">
                    {t('Publish Article', 'نشر المقال')}
                  </button>
                </form>
              </div>
            </div>
          )}

          {selectedAccountId && (
            <div
              role="presentation"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setSelectedAccountId('');
              }}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 1000,
                display: 'grid',
                placeItems: 'center',
                padding: '1rem',
                background: 'rgba(11, 14, 29, 0.72)',
                overflowY: 'auto',
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="admin-account-profile-title"
                className="card"
                style={{ width: 'min(760px, 100%)', maxHeight: '90vh', overflowY: 'auto', padding: '1.5rem' }}
              >
                {accountDetailsQuery.isLoading ? (
                  <div className="skeleton" style={{ height: '360px' }} />
                ) : accountDetailsQuery.isError || !accountDetailsQuery.data?.user ? (
                  <div>
                    <p role="alert">{t('Could not load this profile.', 'تعذر تحميل هذا الملف الشخصي.')}</p>
                    <button className="btn btn-outline" onClick={() => accountDetailsQuery.refetch()}>{t('Retry', 'إعادة المحاولة')}</button>
                    <button className="btn btn-outline" onClick={() => setSelectedAccountId('')}>{t('Close', 'إغلاق')}</button>
                  </div>
                ) : (() => {
                  const profileAccount = accountDetailsQuery.data.user as Record<string, any>;
                  return (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <AccountAvatar account={profileAccount} size={72} />
                          <div>
                            <h2 id="admin-account-profile-title" style={{ margin: 0 }}>
                              {profileAccount.profile?.displayName || profileAccount.email}
                            </h2>
                            <div style={{ color: 'var(--muted)', marginTop: '0.3rem' }}>{profileAccount.role.replace('_', ' ')}</div>
                          </div>
                        </div>
                        <button className="btn btn-outline" onClick={() => setSelectedAccountId('')} aria-label={t('Close profile', 'إغلاق الملف')}>×</button>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '1rem 0' }}>
                        <span className={`badge ${profileAccount.approvalStatus === 'APPROVED' ? 'badge-mint' : profileAccount.approvalStatus === 'PENDING' ? 'badge-amber' : 'badge-red'}`}>
                          {profileAccount.approvalStatus}
                        </span>
                        <span className={`badge ${profileAccount.status === 'ACTIVE' ? 'badge-mint' : 'badge-red'}`}>{profileAccount.status}</span>
                      </div>

                      <div className="grid-2" style={{ gap: '0.85rem' }}>
                        <div className="card" style={{ boxShadow: 'none' }}>
                          <strong>{t('Contact & account', 'بيانات التواصل والحساب')}</strong>
                          <p style={{ margin: '0.75rem 0 0', display: 'grid', gap: '0.45rem', color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                            <span><Mail size={14} style={{ verticalAlign: 'middle' }} /> {profileAccount.email}</span>
                            <span>{t('Phone', 'الهاتف')}: {profileAccount.profile?.phone || '—'}</span>
                            <span>{t('Joined', 'تاريخ الانضمام')}: {new Date(profileAccount.createdAt).toLocaleString()}</span>
                            <span>{t('Last login', 'آخر تسجيل دخول')}: {profileAccount.lastLoginAt ? new Date(profileAccount.lastLoginAt).toLocaleString() : t('Never', 'لم يسجّل الدخول بعد')}</span>
                          </p>
                        </div>
                        <div className="card" style={{ boxShadow: 'none' }}>
                          <strong>{t('Profile information', 'معلومات الملف الشخصي')}</strong>
                          <p style={{ margin: '0.75rem 0 0', color: 'var(--muted)', lineHeight: 1.65 }}>
                            {profileAccount.profile?.bio || t('No profile bio has been added.', 'لم تتم إضافة نبذة شخصية بعد.')}
                          </p>
                          {profileAccount.role === 'STUDENT' && (
                            <div style={{ marginTop: '0.65rem', fontSize: '0.88rem' }}>
                              {profileAccount.profile?.learningHours ?? 0} {t('learning hours', 'ساعة تعلّم')} · {profileAccount.profile?.streakDays ?? 0} {t('day streak', 'يوم تواصل')}
                            </div>
                          )}
                          {profileAccount.role === 'INSTRUCTOR' && (
                            <>
                              <div style={{ marginTop: '0.65rem' }}><strong>{profileAccount.instructorProfile?.headline || t('CODLY Educator', 'مدرّس كودلي')}</strong></div>
                              <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>{profileAccount.instructorProfile?.biography || '—'}</p>
                              <div style={{ fontSize: '0.85rem' }}>{t('Expertise', 'مجالات الخبرة')}: {profileAccount.instructorProfile?.expertise?.join(', ') || '—'}</div>
                            </>
                          )}
                        </div>
                      </div>

                      {profileAccount.role === 'INSTRUCTOR' ? (
                        <div className="card" style={{ marginTop: '0.9rem', boxShadow: 'none' }}>
                          <h3 style={{ marginTop: 0 }}>{t('Courses created', 'الدورات التي أنشأها')} ({profileAccount._count?.coursesCreated ?? 0})</h3>
                          {profileAccount.coursesCreated?.length ? (
                            profileAccount.coursesCreated.map((course: Record<string, any>) => (
                              <div key={course.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '0.65rem 0', borderTop: '1px solid var(--border)' }}>
                                <span>{lang === 'ar' ? course.titleAr : course.titleEn}</span>
                                <span className="badge badge-purple">{course.status} · {course._count?.enrollments ?? 0} {t('students', 'طلاب')}</span>
                              </div>
                            ))
                          ) : (
                            <p style={{ color: 'var(--muted)' }}>{t('No courses created yet.', 'لم يتم إنشاء دورات بعد.')}</p>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="card" style={{ marginTop: '0.9rem', boxShadow: 'none' }}>
                            <h3 style={{ marginTop: 0 }}>{t('Course enrollments', 'الدورات المسجّل بها')} ({profileAccount._count?.enrollments ?? 0})</h3>
                            {profileAccount.enrollments?.length ? (
                              profileAccount.enrollments.map((enrollment: Record<string, any>) => (
                                <div key={enrollment.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', padding: '0.65rem 0', borderTop: '1px solid var(--border)' }}>
                                  <span>{lang === 'ar' ? enrollment.course.titleAr : enrollment.course.titleEn}</span>
                                  <span className="badge badge-purple">{Math.round(enrollment.progressPct)}%</span>
                                </div>
                              ))
                            ) : (
                              <p style={{ color: 'var(--muted)' }}>{t('No course enrollments yet.', 'لا توجد دورات مسجّل بها بعد.')}</p>
                            )}
                          </div>
                          <div className="card" style={{ marginTop: '0.9rem', boxShadow: 'none' }}>
                            <h3 style={{ marginTop: 0 }}>{t('Certificates', 'الشهادات')} ({profileAccount._count?.certificates ?? 0})</h3>
                            {profileAccount.certificates?.map((certificate: Record<string, any>) => (
                              <div key={certificate.certificateCode} style={{ padding: '0.55rem 0', borderTop: '1px solid var(--border)' }}>
                                {lang === 'ar' ? certificate.course.titleAr : certificate.course.titleEn}
                                <span style={{ color: 'var(--muted)', marginInlineStart: '0.5rem' }}>{certificate.certificateCode}</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}

                      {profileAccount.approvalStatus === 'PENDING' && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1rem' }}>
                          <button className="btn btn-danger" disabled={approvalMutation.isPending} onClick={() => approvalMutation.mutate({ id: profileAccount.id, status: 'REJECTED' })}>
                            <X size={14} /> {t('Reject application', 'رفض الطلب')}
                          </button>
                          <button className="btn btn-mint" disabled={approvalMutation.isPending} onClick={() => approvalMutation.mutate({ id: profileAccount.id, status: 'APPROVED' })}>
                            <Check size={14} /> {t('Approve account', 'الموافقة على الحساب')}
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </>
      )}
    </PortalShell>
  );
};
