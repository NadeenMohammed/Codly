import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  BookOpen,
  Check,
  DollarSign,
  ExternalLink,
  Eye,
  FilePlus2,
  GraduationCap,
  LayoutDashboard,
  Mail,
  Presentation,
  Search,
  ShieldAlert,
  Tag,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import { PortalShell } from '../../components/layout/PortalShell';
import { fallbackCourses } from '../../data/catalogFallback';
import { fallbackBlogPosts } from '../../data/blogPostsData';
import { CourseThumbnailArt, resolveCoverTheme } from '../../components/courses/CourseCard';

const getApiErrorMessage = (error: unknown): string | undefined => {
  if (!axios.isAxiosError(error)) return undefined;
  const apiMessage = error.response?.data?.error;
  if (typeof apiMessage === 'string') return apiMessage;
  if (!error.response) return 'Backend API is unreachable.';
  return undefined;
};

interface AdminPerson {
  id: string;
  email: string;
  role: 'INSTRUCTOR' | 'STUDENT';
  status: 'ACTIVE' | 'SUSPENDED';
  approvalStatus: 'APPROVED' | 'PENDING' | 'REJECTED';
  createdAt: string;
  lastLoginAt?: string | null;
  profile: {
    firstName: string;
    lastName: string;
    displayName: string;
    avatarUrl?: string | null;
    phone?: string | null;
    bio?: string;
    learningHours?: number;
    streakDays?: number;
  };
  instructorProfile?: {
    headline?: string;
    biography?: string;
    expertise?: string[];
  };
  _count?: {
    coursesCreated?: number;
    enrollments?: number;
    certificates?: number;
  };
  coursesCreated?: Array<{ id: string; titleEn: string; titleAr: string; status: string; _count?: { enrollments: number } }>;
  enrollments?: Array<{ id: string; progressPct: number; course: { titleEn: string; titleAr: string } }>;
  certificates?: Array<{ certificateCode: string; course: { titleEn: string; titleAr: string } }>;
}

const INITIAL_DEMO_COURSES: Record<string, any>[] = [
  ...fallbackCourses.map((c, idx) => ({
    ...c,
    status: idx === 5 ? 'PENDING_APPROVAL' : 'PUBLISHED',
    _count: { enrollments: c.enrolledCount },
  })),
  {
    id: 'pending-nextjs-ai',
    slug: 'nextjs-ai-agents-bootcamp',
    titleEn: 'Next.js & AI Agents Production Bootcamp',
    titleAr: 'معسكر Next.js ووكلاء الذكاء الاصطناعي للإنتاج',
    level: 'ADVANCED',
    price: 89,
    discountPrice: 69,
    isFree: false,
    status: 'PENDING_APPROVAL',
    coverTheme: 'ml',
    category: fallbackCourses[0].category,
    instructor: { profile: { displayName: 'Nour Hassan' } },
    _count: { enrollments: 0 },
  },
];

const INITIAL_DEMO_INSTRUCTORS: AdminPerson[] = [
  {
    id: 'inst-1',
    email: 'instructor@codly.io',
    role: 'INSTRUCTOR',
    status: 'ACTIVE',
    approvalStatus: 'APPROVED',
    createdAt: '2026-01-14T09:00:00Z',
    lastLoginAt: '2026-11-29T18:20:00Z',
    profile: {
      firstName: 'Omar',
      lastName: 'Khaled',
      displayName: 'Omar Khaled',
      phone: '+20 100 555 0192',
      bio: 'Principal Full-Stack & Mobile Architect with 10+ years shipping production TypeScript SaaS systems.',
    },
    instructorProfile: {
      headline: 'Principal Full-Stack & Mobile Architect',
      biography: 'Building scalable web platforms and mentoring developers across MENA & Europe.',
      expertise: ['TypeScript', 'React', 'PostgreSQL', 'React Native'],
    },
    _count: { coursesCreated: 2 },
    coursesCreated: [
      { id: 'fullstack', titleEn: 'Full-Stack TypeScript & PostgreSQL Mastery', titleAr: 'احتراف TypeScript و PostgreSQL', status: 'PUBLISHED', _count: { enrollments: 1240 } },
      { id: 'mobile', titleEn: 'React Native Mobile App Development', titleAr: 'تطوير تطبيقات الجوال بـ React Native', status: 'PUBLISHED', _count: { enrollments: 1100 } },
    ],
  },
  {
    id: 'inst-2',
    email: 'nadia.mansour@codly.io',
    role: 'INSTRUCTOR',
    status: 'ACTIVE',
    approvalStatus: 'APPROVED',
    createdAt: '2026-02-10T11:30:00Z',
    lastLoginAt: '2026-11-28T14:10:00Z',
    profile: {
      firstName: 'Nadia',
      lastName: 'Mansour',
      displayName: 'Nadia Mansour',
      phone: '+20 101 555 0144',
      bio: 'Lead Python & Data Educator turning complete beginners into confident problem solvers.',
    },
    instructorProfile: {
      headline: 'Lead Python & Data Educator',
      biography: 'Curriculum designer and data science trainer with 1,500+ CODLY graduates.',
      expertise: ['Python', 'Data Analytics', 'Algorithms'],
    },
    _count: { coursesCreated: 1 },
    coursesCreated: [
      { id: 'python', titleEn: 'Python Foundations for Everyone', titleAr: 'أساسيات بايثون للجميع', status: 'PUBLISHED', _count: { enrollments: 1520 } },
    ],
  },
  {
    id: 'inst-3',
    email: 'tarek.hassan@codly.io',
    role: 'INSTRUCTOR',
    status: 'ACTIVE',
    approvalStatus: 'APPROVED',
    createdAt: '2026-03-04T08:45:00Z',
    lastLoginAt: '2026-11-27T16:40:00Z',
    profile: {
      firstName: 'Tarek',
      lastName: 'Hassan',
      displayName: 'Dr. Tarek Hassan',
      bio: 'AI & Machine Learning Researcher mentoring production ML engineering.',
    },
    instructorProfile: {
      headline: 'AI & Machine Learning Researcher',
      biography: 'Specializing in scikit-learn pipelines, model evaluation, and MLOps.',
      expertise: ['Machine Learning', 'scikit-learn', 'MLOps'],
    },
    _count: { coursesCreated: 1 },
  },
  {
    id: 'inst-4',
    email: 'nour.hassan@example.com',
    role: 'INSTRUCTOR',
    status: 'ACTIVE',
    approvalStatus: 'PENDING',
    createdAt: '2026-11-28T15:00:00Z',
    lastLoginAt: null,
    profile: {
      firstName: 'Nour',
      lastName: 'Hassan',
      displayName: 'Nour Hassan',
      phone: '+20 112 555 0188',
      bio: 'Senior Frontend & AI Engineer applying to teach Next.js & LLM Agents on CODLY.',
    },
    instructorProfile: {
      headline: 'Senior Next.js & AI Engineer',
      biography: '7 years building modern web products and developer workshops.',
      expertise: ['Next.js', 'AI Agents', 'TypeScript'],
    },
    _count: { coursesCreated: 1 },
  },
];

const INITIAL_DEMO_STUDENTS: AdminPerson[] = [
  {
    id: 'stu-1',
    email: 'student@codly.io',
    role: 'STUDENT',
    status: 'ACTIVE',
    approvalStatus: 'APPROVED',
    createdAt: '2026-05-12T10:00:00Z',
    lastLoginAt: '2026-11-30T11:15:00Z',
    profile: {
      firstName: 'Ziad',
      lastName: 'Mahmoud',
      displayName: 'Ziad Mahmoud',
      bio: 'Computer Science student building Full-Stack TypeScript & AI portfolio apps.',
      learningHours: 28.5,
      streakDays: 9,
    },
    _count: { enrollments: 3, certificates: 1 },
    enrollments: [
      { id: 'e1', progressPct: 68, course: { titleEn: 'Full-Stack TypeScript & PostgreSQL Mastery', titleAr: 'احتراف TypeScript و PostgreSQL' } },
      { id: 'e2', progressPct: 100, course: { titleEn: 'Python Foundations for Everyone', titleAr: 'أساسيات بايثون للجميع' } },
    ],
    certificates: [
      { certificateCode: 'CODLY-2026-PY9001', course: { titleEn: 'Python Foundations for Everyone', titleAr: 'أساسيات بايثون للجميع' } },
    ],
  },
  {
    id: 'stu-2',
    email: 'yasmine.elsayed@example.com',
    role: 'STUDENT',
    status: 'ACTIVE',
    approvalStatus: 'APPROVED',
    createdAt: '2026-07-22T13:20:00Z',
    lastLoginAt: '2026-11-29T20:10:00Z',
    profile: {
      firstName: 'Yasmine',
      lastName: 'El-Sayed',
      displayName: 'Yasmine El-Sayed',
      bio: 'Junior Full-Stack Developer leveling up cloud & security engineering.',
      learningHours: 46,
      streakDays: 14,
    },
    _count: { enrollments: 4, certificates: 2 },
  },
  {
    id: 'stu-3',
    email: 'ahmed.mostafa@example.com',
    role: 'STUDENT',
    status: 'ACTIVE',
    approvalStatus: 'PENDING',
    createdAt: '2026-11-29T09:40:00Z',
    lastLoginAt: null,
    profile: {
      firstName: 'Ahmed',
      lastName: 'Mostafa',
      displayName: 'Ahmed Mostafa',
      bio: 'Final-year CS student applying for CODLY Pro Python & ML track.',
      learningHours: 0,
      streakDays: 0,
    },
    _count: { enrollments: 0, certificates: 0 },
  },
];

const INITIAL_DEMO_COUPONS = [
  { id: 'cp-1', code: 'CODLY20', discountValue: 20, usedCount: 142, maxUses: 500, isActive: true },
  { id: 'cp-2', code: 'LAUNCH30', discountValue: 30, usedCount: 68, maxUses: 200, isActive: true },
  { id: 'cp-3', code: 'STUDENTS15', discountValue: 15, usedCount: 94, maxUses: 300, isActive: false },
];

const CHART_DATA = [
  { month: 'Jun', revenue: 5100, enrollments: 310 },
  { month: 'Jul', revenue: 6400, enrollments: 390 },
  { month: 'Aug', revenue: 7250, enrollments: 455 },
  { month: 'Sep', revenue: 6900, enrollments: 430 },
  { month: 'Oct', revenue: 8650, enrollments: 560 },
  { month: 'Nov', revenue: 10240, enrollments: 690 },
];

const AccountAvatar: React.FC<{ account: Record<string, any>; size?: number }> = ({ account, size = 40 }) => {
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
        background: 'linear-gradient(135deg, #4F46E5, #25D9C3)',
        fontWeight: 800,
        fontSize: size > 50 ? '1.25rem' : '0.82rem',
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

export const AdminDashboardPage: React.FC = () => {
  const { lang, t, showToast } = usePlatform();
  const queryClient = useQueryClient();
  const isDemoSession = sessionStorage.getItem('codly_access_token') === 'codly-demo-access-token';

  const [tab, setTab] = useState<'overview' | 'courses' | 'users' | 'cms'>('overview');
  const [chartMetric, setChartMetric] = useState<'revenue' | 'enrollments'>('revenue');

  // Local interactive demo state (used seamlessly when DB is offline / demo session)
  const [demoCourses, setDemoCourses] = useState<Record<string, any>[]>(INITIAL_DEMO_COURSES);
  const [demoInstructors, setDemoInstructors] = useState<AdminPerson[]>(INITIAL_DEMO_INSTRUCTORS);
  const [demoStudents, setDemoStudents] = useState<AdminPerson[]>(INITIAL_DEMO_STUDENTS);
  const [demoCoupons, setDemoCoupons] = useState(INITIAL_DEMO_COUPONS);
  const [demoBlogs, setDemoBlogs] = useState(
    fallbackBlogPosts.slice(0, 4).map((p) => ({
      id: p.id,
      titleEn: p.titleEn,
      titleAr: p.titleAr,
      publishedAt: p.publishedAt,
      category: p.categoryLabelEn,
    }))
  );
  const [activityFeed, setActivityFeed] = useState([
    { id: 'act-1', textEn: 'Nour Hassan submitted "Next.js & AI Agents Production Bootcamp" for review', textAr: 'قدمت نور حسن دورة "Next.js ووكلاء الذكاء الاصطناعي" للمراجعة', time: '14m ago' },
    { id: 'act-2', textEn: 'Ahmed Mostafa applied for a new Student account', textAr: 'تقدم أحمد مصطفى بطلب حساب طالب جديد', time: '1h ago' },
    { id: 'act-3', textEn: 'Coupon CODLY20 redeemed 12 times today', textAr: 'تم استخدام كوبون CODLY20 عدد 12 مرة اليوم', time: '3h ago' },
  ]);

  // Filters & Form states
  const [courseFilter, setCourseFilter] = useState<'ALL' | 'PUBLISHED' | 'PENDING_APPROVAL' | 'REJECTED'>('ALL');
  const [courseSearch, setCourseSearch] = useState('');
  const [peopleRole, setPeopleRole] = useState<'INSTRUCTOR' | 'STUDENT'>('INSTRUCTOR');
  const [peopleFilter, setPeopleFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [peopleSearch, setPeopleSearch] = useState('');
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedCourseForInspect, setSelectedCourseForInspect] = useState<Record<string, any> | null>(null);

  const [accountForm, setAccountForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    bio: '',
    headline: '',
    expertise: '',
  });
  const [couponForm, setCouponForm] = useState({ code: '', discountValue: '25', maxUses: '200' });
  const [blogForm, setBlogForm] = useState({ titleEn: '', titleAr: '', excerptEn: '', contentEn: '' });

  // Live API queries (disabled cleanly in demo mode so zero CORS noise)
  const overviewQuery = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get('/admin/overview')).data,
    enabled: !isDemoSession,
    retry: false,
  });

  const accountsQuery = useQuery({
    queryKey: ['admin-accounts'],
    queryFn: async () => (await api.get('/admin/accounts')).data,
    enabled: !isDemoSession,
    retry: false,
  });

  const usingDemoData = isDemoSession || overviewQuery.isError || !overviewQuery.data;

  const accountDetailsQuery = useQuery({
    queryKey: ['admin-account', selectedAccountId],
    queryFn: async () => (await api.get(`/admin/accounts/${selectedAccountId}`)).data,
    enabled: Boolean(selectedAccountId) && !usingDemoData,
    retry: false,
  });

  const pushActivity = (textEn: string, textAr: string) => {
    setActivityFeed((prev) => [{ id: `act-${Date.now()}`, textEn, textAr, time: t('Just now', 'الآن') }, ...prev.slice(0, 6)]);
  };

  // Unified data sources (live DB if reachable, interactive demo state otherwise)
  const coursesList: Record<string, any>[] = usingDemoData ? demoCourses : overviewQuery.data?.courses ?? [];
  const instructorsList: AdminPerson[] = usingDemoData ? demoInstructors : accountsQuery.data?.instructors ?? [];
  const studentsList: AdminPerson[] = usingDemoData ? demoStudents : accountsQuery.data?.students ?? [];
  const couponsList: Record<string, any>[] = usingDemoData ? demoCoupons : overviewQuery.data?.coupons ?? demoCoupons;
  const blogList: Record<string, any>[] = usingDemoData ? demoBlogs : overviewQuery.data?.blogPosts ?? demoBlogs;

  const displayActivities: Array<{ id: string; textEn: string; textAr: string; time: string }> = useMemo(() => {
    if (!usingDemoData && overviewQuery.data?.auditLogs && overviewQuery.data.auditLogs.length > 0) {
      return overviewQuery.data.auditLogs.map((log: any) => {
        const actorName = log.actor?.profile?.displayName || log.actor?.email || 'Platform User';
        let textEn = `${actorName}: ${log.action}`;
        let textAr = `${actorName}: ${log.action}`;
        if (log.action === 'USER_REGISTERED') {
          textEn = `${actorName} registered an account`;
          textAr = `قام ${actorName} بإنشاء حساب جديد`;
        } else if (log.action === 'COURSE_CREATED') {
          textEn = `${actorName} submitted a course for approval`;
          textAr = `قام ${actorName} بإرسال دورة جديدة للمراجعة`;
        } else if (log.action === 'COURSE_REVIEWED') {
          textEn = `${actorName} updated course review status`;
          textAr = `قام ${actorName} بتحديث حالة مراجعة الدورة`;
        }
        const timeAgo = new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        return {
          id: log.id,
          textEn,
          textAr,
          time: timeAgo,
        };
      });
    }
    return activityFeed;
  }, [usingDemoData, overviewQuery.data?.auditLogs, activityFeed]);

  const pendingCoursesList = useMemo(
    () => coursesList.filter((c) => c.status === 'PENDING_APPROVAL'),
    [coursesList]
  );
  const pendingAccountsList = useMemo(
    () => [...instructorsList, ...studentsList].filter((a) => a.approvalStatus === 'PENDING'),
    [instructorsList, studentsList]
  );

  const stats = usingDemoData
    ? {
        totalRevenue: 44540,
        totalUsers: instructorsList.length + studentsList.length + 1,
        totalInstructors: instructorsList.length,
        totalStudents: studentsList.length,
        publishedCourses: coursesList.filter((c) => c.status === 'PUBLISHED').length,
        pendingCourses: pendingCoursesList.length,
        pendingAccounts: pendingAccountsList.length,
      }
    : overviewQuery.data?.stats ?? {};

  // Mutations (work cleanly in BOTH live backend mode AND demo mode!)
  const reviewCourseMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'PUBLISHED' | 'REJECTED' }) => {
      if (usingDemoData) {
        const target = demoCourses.find((c) => c.id === id);
        setDemoCourses((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
        if (target) {
          pushActivity(
            `${status === 'PUBLISHED' ? 'Approved' : 'Rejected'} course "${target.titleEn}"`,
            `تم ${status === 'PUBLISHED' ? 'اعتماد' : 'رفض'} دورة "${target.titleAr}"`
          );
        }
        return;
      }
      await api.patch(`/admin/courses/${id}/review`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses-all'] });
      queryClient.invalidateQueries({ queryKey: ['public-home'] });
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
      setSelectedCourseForInspect(null);
      showToast(t('Course status updated across platform!', 'تم تحديث حالة الدورة في جميع أنحاء المنصة!'));
    },
  });

  const approvalMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'APPROVED' | 'REJECTED' }) => {
      if (usingDemoData) {
        setDemoInstructors((prev) => prev.map((u) => (u.id === id ? { ...u, approvalStatus: status } : u)));
        setDemoStudents((prev) => prev.map((u) => (u.id === id ? { ...u, approvalStatus: status } : u)));
        pushActivity(
          `${status === 'APPROVED' ? 'Approved' : 'Rejected'} account application`,
          `تم ${status === 'APPROVED' ? 'اعتماد' : 'رفض'} طلب الحساب`
        );
        return;
      }
      await api.patch(`/admin/accounts/${id}/approval`, { status });
    },
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-account', vars.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      showToast(t('Application status updated.', 'تم تحديث حالة الطلب بنجاح.'));
    },
  });

  const toggleUserStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'ACTIVE' | 'SUSPENDED' }) => {
      if (usingDemoData) {
        setDemoInstructors((prev) => prev.map((u) => (u.id === id ? { ...u, status } : u)));
        setDemoStudents((prev) => prev.map((u) => (u.id === id ? { ...u, status } : u)));
        return;
      }
      await api.patch(`/admin/users/${id}/status`, { status });
    },
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-account', vars.id] });
      showToast(t('Account status updated!', 'تم تحديث حالة الحساب!'));
    },
  });

  const createAccountMutation = useMutation({
    mutationFn: async () => {
      if (usingDemoData) {
        const created: AdminPerson = {
          id: `usr-${Date.now()}`,
          email: accountForm.email.trim(),
          role: peopleRole,
          status: 'ACTIVE',
          approvalStatus: 'APPROVED',
          createdAt: new Date().toISOString(),
          lastLoginAt: null,
          profile: {
            firstName: accountForm.firstName.trim(),
            lastName: accountForm.lastName.trim(),
            displayName: `${accountForm.firstName.trim()} ${accountForm.lastName.trim()}`.trim(),
            phone: accountForm.phone.trim() || null,
            bio: accountForm.bio.trim(),
            learningHours: 0,
            streakDays: 0,
          },
          ...(peopleRole === 'INSTRUCTOR'
            ? {
                instructorProfile: {
                  headline: accountForm.headline.trim() || 'CODLY Instructor',
                  biography: accountForm.bio.trim(),
                  expertise: accountForm.expertise
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                },
                _count: { coursesCreated: 0 },
              }
            : { _count: { enrollments: 0, certificates: 0 } }),
        };
        if (peopleRole === 'INSTRUCTOR') {
          setDemoInstructors((prev) => [created, ...prev]);
        } else {
          setDemoStudents((prev) => [created, ...prev]);
        }
        pushActivity(
          `Created approved ${peopleRole.toLowerCase()} account for ${created.profile.displayName}`,
          `تم إنشاء حساب ${peopleRole === 'INSTRUCTOR' ? 'مدرب' : 'طالب'} معتمد لـ ${created.profile.displayName}`
        );
        return;
      }
      await api.post('/admin/accounts', { ...accountForm, role: peopleRole });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      setAccountForm({ firstName: '', lastName: '', email: '', password: '', phone: '', bio: '', headline: '', expertise: '' });
      setShowAccountForm(false);
      showToast(t('Account created successfully!', 'تم إنشاء الحساب بنجاح!'));
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err) ?? t('Could not create account.', 'تعذر إنشاء الحساب.'));
    },
  });

  const createCouponMutation = useMutation({
    mutationFn: async () => {
      if (usingDemoData) {
        const code = couponForm.code.trim().toUpperCase();
        setDemoCoupons((prev) => [
          {
            id: `cp-${Date.now()}`,
            code,
            discountValue: Number(couponForm.discountValue),
            usedCount: 0,
            maxUses: Number(couponForm.maxUses) || 200,
            isActive: true,
          },
          ...prev,
        ]);
        pushActivity(`Activated promo coupon ${code} (${couponForm.discountValue}% OFF)`, `تم تفعيل كوبون الخصم ${code} بنسبة ${couponForm.discountValue}%`);
        return;
      }
      await api.post('/admin/coupons', couponForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      setCouponForm({ code: '', discountValue: '25', maxUses: '200' });
      showToast(t('Promo coupon activated!', 'تم تفعيل كوبون الخصم!'));
    },
  });

  const toggleCouponMutation = useMutation({
    mutationFn: async (id: string) => {
      if (usingDemoData) {
        setDemoCoupons((prev) => prev.map((item) => (item.id === id ? { ...item, isActive: !item.isActive } : item)));
        return;
      }
      await api.patch(`/admin/coupons/${id}/toggle`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      showToast(t('Coupon status updated!', 'تم تحديث حالة الكوبون!'));
    },
  });

  const createBlogMutation = useMutation({
    mutationFn: async () => {
      if (usingDemoData) {
        setDemoBlogs((prev) => [
          {
            id: `b-${Date.now()}`,
            titleEn: blogForm.titleEn.trim(),
            titleAr: blogForm.titleAr.trim() || blogForm.titleEn.trim(),
            publishedAt: new Date().toISOString().slice(0, 10),
            category: 'Engineering',
          },
          ...prev,
        ]);
        pushActivity(`Published blog article "${blogForm.titleEn.trim()}"`, `تم نشر مقال "${blogForm.titleAr.trim() || blogForm.titleEn.trim()}"`);
        return;
      }
      await api.post('/admin/blog', blogForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['public-blogs'] });
      setBlogForm({ titleEn: '', titleAr: '', excerptEn: '', contentEn: '' });
      showToast(t('Blog article published!', 'تم نشر المقال في المدونة!'));
    },
  });

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return coursesList.filter((c) => {
      const matchesStatus = courseFilter === 'ALL' || c.status === courseFilter;
      const hay = `${c.titleEn || ''} ${c.titleAr || ''} ${c.instructor?.profile?.displayName || ''} ${c.category?.nameEn || ''}`.toLowerCase();
      return matchesStatus && (!q || hay.includes(q));
    });
  }, [coursesList, courseFilter, courseSearch]);

  const activePeopleList = peopleRole === 'INSTRUCTOR' ? instructorsList : studentsList;
  const filteredPeople = useMemo(() => {
    const q = peopleSearch.trim().toLowerCase();
    return activePeopleList.filter((acc) => {
      const matchesStatus = peopleFilter === 'ALL' || acc.approvalStatus === peopleFilter;
      const hay = `${acc.profile?.displayName || ''} ${acc.email || ''} ${acc.instructorProfile?.headline || ''}`.toLowerCase();
      return matchesStatus && (!q || hay.includes(q));
    });
  }, [activePeopleList, peopleFilter, peopleSearch]);

  const inspectedAccount = useMemo(() => {
    if (!selectedAccountId) return null;
    if (!usingDemoData && accountDetailsQuery.data?.user) return accountDetailsQuery.data.user;
    return [...instructorsList, ...studentsList].find((u) => u.id === selectedAccountId) ?? null;
  }, [selectedAccountId, usingDemoData, accountDetailsQuery.data, instructorsList, studentsList]);

  const maxChartVal = Math.max(...CHART_DATA.map((d) => (chartMetric === 'revenue' ? d.revenue : d.enrollments)));

  const navItems = [
    { id: 'overview', labelEn: 'Command Center', labelAr: 'لوحة القيادة', icon: <LayoutDashboard size={18} /> },
    { id: 'courses', labelEn: 'Course Moderation', labelAr: 'مراجعة الدورات', icon: <BookOpen size={18} />, badge: stats.pendingCourses },
    { id: 'users', labelEn: 'Instructors & Students', labelAr: 'المدربون والطلاب', icon: <Users size={18} />, badge: stats.pendingAccounts },
    { id: 'cms', labelEn: 'Coupons & Blog CMS', labelAr: 'الكوبونات والمدونة', icon: <Tag size={18} /> },
  ];

  return (
    <PortalShell
      roleTitleEn="CODLY ADMIN"
      roleTitleAr="إدارة كودلي"
      navItems={navItems}
      activeTab={tab}
      onSelectTab={(id) => setTab(id as typeof tab)}
    >
      {/* Executive Top Header */}
      <div className="adm-header">
        <div>
          <div className="adm-header-kicker">
            <span className="adm-status-dot" />
            <span>
              {usingDemoData
                ? t('Interactive Admin Workspace', 'مساحة الإدارة التفاعلية')
                : t('Live Production Database Connected', 'متصل بقاعدة البيانات المباشرة')}
            </span>
          </div>
          <h1>{t('CODLY Admin Command Center', 'مركز القيادة والإدارة — كودلي')}</h1>
          <p>
            {t(
              'Monitor revenue, moderate courses, approve Instructors & Students, and manage promotions.',
              'تابع الإيرادات، وراجع الدورات، واعتمد طلبات المدربين والطلاب، وأدِر العروض والمحتوى.'
            )}
          </p>
        </div>

        <div className="adm-header-actions">
          {(stats.pendingCourses > 0 || stats.pendingAccounts > 0) && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                if (stats.pendingAccounts > 0) {
                  setPeopleFilter('PENDING');
                  setTab('users');
                } else {
                  setCourseFilter('PENDING_APPROVAL');
                  setTab('courses');
                }
              }}
            >
              <ShieldAlert size={15} /> {t('Pending Reviews', 'بانتظار المراجعة')} ({(stats.pendingCourses ?? 0) + (stats.pendingAccounts ?? 0)})
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setTab('users');
              setShowAccountForm(true);
            }}
          >
            <UserPlus size={16} /> {t('Add Account', 'إضافة حساب')}
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="adm-kpi-grid">
        <div className="adm-kpi-card is-primary">
          <div className="adm-kpi-top">
            <span>{t('Verified Revenue', 'الإيرادات المؤكدة')}</span>
            <span className="adm-kpi-icon is-dark"><DollarSign size={17} /></span>
          </div>
          <div className="adm-kpi-value">${Number(stats.totalRevenue ?? 0).toLocaleString()}</div>
          <div className="adm-kpi-trend is-mint">
            <TrendingUp size={13} /> {t('+18.4% vs last month', '+18.4% مقارنة بالشهر الماضي')}
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span>{t('Students', 'الطلاب')}</span>
            <span className="adm-kpi-icon is-indigo"><GraduationCap size={17} /></span>
          </div>
          <div className="adm-kpi-value">{stats.totalStudents ?? 0}</div>
          <div className="adm-kpi-sub">{t('Active learners on platform', 'متعلم نشط على المنصة')}</div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-top">
            <span>{t('Instructors & Courses', 'المدربون والدورات')}</span>
            <span className="adm-kpi-icon is-sky"><Presentation size={17} /></span>
          </div>
          <div className="adm-kpi-value">
            {stats.totalInstructors ?? 0} <small>/ {stats.publishedCourses ?? 0} {t('live', 'منشورة')}</small>
          </div>
          <div className="adm-kpi-sub">{t('Verified faculty & published tracks', 'مدربون معتمدون ودورات منشورة')}</div>
        </div>

        <div
          className="adm-kpi-card is-clickable"
          onClick={() => {
            setCourseFilter('PENDING_APPROVAL');
            setTab('courses');
          }}
        >
          <div className="adm-kpi-top">
            <span>{t('Action Required', 'يتطلب إجراء')}</span>
            <span className="adm-kpi-icon is-amber"><ShieldAlert size={17} /></span>
          </div>
          <div className="adm-kpi-value is-amber">
            {(stats.pendingCourses ?? 0) + (stats.pendingAccounts ?? 0)}
          </div>
          <div className="adm-kpi-sub">
            {stats.pendingCourses ?? 0} {t('courses', 'دورات')} • {stats.pendingAccounts ?? 0} {t('applications', 'طلبات')}
          </div>
        </div>
      </div>

      {/* TAB 1: OVERVIEW / COMMAND CENTER */}
      {tab === 'overview' && (
        <div className="adm-overview-stack">
          <div className="adm-overview-grid">
            {/* Growth Chart Card */}
            <div className="card adm-chart-card">
              <div className="adm-card-head">
                <div>
                  <h3>
                    <BarChart3 size={18} /> {t('Platform Growth Overview', 'نمو المنصة والإيرادات')}
                  </h3>
                  <p>{t('6-month performance across paid orders and course enrollments', 'أداء آخر 6 أشهر للطلبات والتسجيلات')}</p>
                </div>
                <div className="adm-seg-toggle">
                  <button
                    type="button"
                    className={chartMetric === 'revenue' ? 'is-active' : ''}
                    onClick={() => setChartMetric('revenue')}
                  >
                    {t('Revenue', 'الإيرادات')}
                  </button>
                  <button
                    type="button"
                    className={chartMetric === 'enrollments' ? 'is-active' : ''}
                    onClick={() => setChartMetric('enrollments')}
                  >
                    {t('Enrollments', 'التسجيلات')}
                  </button>
                </div>
              </div>

              <div className="adm-bars-wrap">
                {CHART_DATA.map((pt) => {
                  const val = chartMetric === 'revenue' ? pt.revenue : pt.enrollments;
                  const pct = Math.max(14, Math.round((val / maxChartVal) * 100));
                  return (
                    <div key={pt.month} className="adm-bar-col">
                      <span className="adm-bar-val">
                        {chartMetric === 'revenue' ? `$${(val / 1000).toFixed(1)}k` : val}
                      </span>
                      <div className="adm-bar-track">
                        <div className={`adm-bar-fill${pt.month === 'Nov' ? ' is-peak' : ''}`} style={{ height: `${pct}%` }} />
                      </div>
                      <span className="adm-bar-label">{pt.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pending Approvals Quick Inbox */}
            <div className="card">
              <div className="adm-card-head">
                <div>
                  <h3>{t('Pending Approvals Queue', 'طلبات بانتظار الاعتماد')}</h3>
                  <p>{t('Quickly review new courses and accounts', 'مراجعة سريعة للدورات والحسابات الجديدة')}</p>
                </div>
              </div>

              {pendingCoursesList.length === 0 && pendingAccountsList.length === 0 ? (
                <div className="adm-all-clear">
                  <Check size={20} />
                  <span>{t('All caught up! Zero pending approvals.', 'لا توجد طلبات معلّقة حالياً.')}</span>
                </div>
              ) : (
                <div className="adm-queue-list">
                  {pendingCoursesList.slice(0, 2).map((course) => (
                    <div key={course.id} className="adm-queue-item">
                      <div>
                        <span className="badge badge-purple" style={{ marginBottom: '0.25rem' }}>{t('COURSE', 'دورة')}</span>
                        <strong>{lang === 'ar' ? course.titleAr : course.titleEn}</strong>
                        <small>{course.instructor?.profile?.displayName}</small>
                      </div>
                      <div className="adm-queue-btns">
                        <button
                          type="button"
                          className="btn btn-outline adm-btn-xs"
                          title={t('Inspect course details', 'معاينة تفاصيل الدورة')}
                          onClick={() => setSelectedCourseForInspect(course)}
                        >
                          <Eye size={13} /> {t('Details', 'التفاصيل')}
                        </button>
                        <button
                          type="button"
                          className="btn btn-mint adm-btn-xs"
                          onClick={() => reviewCourseMutation.mutate({ id: course.id, status: 'PUBLISHED' })}
                        >
                          <Check size={14} /> {t('Approve', 'اعتماد')}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger adm-btn-xs"
                          onClick={() => reviewCourseMutation.mutate({ id: course.id, status: 'REJECTED' })}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {pendingAccountsList.slice(0, 3).map((acc) => (
                    <div key={acc.id} className="adm-queue-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <AccountAvatar account={acc} size={34} />
                        <div>
                          <strong>{acc.profile?.displayName}</strong>
                          <small>
                            {acc.role === 'INSTRUCTOR' ? t('Instructor Applicant', 'طلب مدرب') : t('Student Applicant', 'طلب طالب')} · {acc.email}
                          </small>
                        </div>
                      </div>
                      <div className="adm-queue-btns">
                        <button
                          type="button"
                          className="btn btn-mint adm-btn-xs"
                          onClick={() => approvalMutation.mutate({ id: acc.id, status: 'APPROVED' })}
                        >
                          <Check size={14} /> {t('Approve', 'موافقة')}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger adm-btn-xs"
                          onClick={() => approvalMutation.mutate({ id: acc.id, status: 'REJECTED' })}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="card">
            <div className="adm-card-head">
              <h3>
                <Activity size={17} /> {t('Recent Platform Activity', 'أحدث نشاطات المنصة')}
              </h3>
            </div>
            <div className="adm-activity-list">
              {displayActivities.map((item) => (
                <div key={item.id} className="adm-activity-row">
                  <span className="adm-activity-dot" />
                  <span className="adm-activity-text">{lang === 'ar' ? item.textAr : item.textEn}</span>
                  <span className="adm-activity-time">{item.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COURSE MODERATION */}
      {tab === 'courses' && (
        <div className="card">
          <div className="adm-toolbar">
            <div className="adm-filter-pills">
              {(
                [
                  { id: 'ALL', labelEn: `All (${coursesList.length})`, labelAr: `الكل (${coursesList.length})` },
                  { id: 'PUBLISHED', labelEn: 'Published', labelAr: 'منشورة' },
                  { id: 'PENDING_APPROVAL', labelEn: `Pending (${pendingCoursesList.length})`, labelAr: `بانتظار الموافقة (${pendingCoursesList.length})` },
                  { id: 'REJECTED', labelEn: 'Rejected', labelAr: 'مرفوضة' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={courseFilter === f.id ? 'is-active' : ''}
                  onClick={() => setCourseFilter(f.id)}
                >
                  {lang === 'ar' ? f.labelAr : f.labelEn}
                </button>
              ))}
            </div>

            <div className="adm-search-box">
              <Search size={15} />
              <input
                placeholder={t('Search courses or instructors...', 'ابحث عن دورة أو مدرب...')}
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('Course', 'الدورة')}</th>
                  <th>{t('Instructor', 'المدرب')}</th>
                  <th>{t('Price', 'السعر')}</th>
                  <th>{t('Learners', 'الطلاب')}</th>
                  <th>{t('Status', 'الحالة')}</th>
                  <th>{t('Actions', 'الإجراءات')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredCourses.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="adm-course-cell">
                        <span className="adm-course-thumb">
                          <CourseThumbnailArt theme={resolveCoverTheme(c)} compact />
                        </span>
                        <div>
                          <strong>{lang === 'ar' ? c.titleAr : c.titleEn}</strong>
                          <small>{lang === 'ar' ? c.category?.nameAr : c.category?.nameEn} · {c.level}</small>
                        </div>
                      </div>
                    </td>
                    <td>{c.instructor?.profile?.displayName || 'CODLY Faculty'}</td>
                    <td style={{ fontWeight: 700 }}>{c.isFree ? t('Free', 'مجاني') : `$${c.discountPrice ?? c.price}`}</td>
                    <td>{c._count?.enrollments ?? 0}</td>
                    <td>
                      <span
                        className={`badge ${
                          c.status === 'PUBLISHED'
                            ? 'badge-mint'
                            : c.status === 'PENDING_APPROVAL'
                            ? 'badge-amber'
                            : 'badge-red'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-outline adm-btn-xs"
                          title={t('Inspect full course details', 'معاينة تفاصيل الدورة بالكامل')}
                          onClick={() => setSelectedCourseForInspect(c)}
                        >
                          <Eye size={13} /> {t('Details', 'التفاصيل')}
                        </button>
                        {c.status !== 'PUBLISHED' && (
                          <button
                            type="button"
                            className="btn btn-mint adm-btn-xs"
                            onClick={() => reviewCourseMutation.mutate({ id: c.id, status: 'PUBLISHED' })}
                          >
                            <Check size={13} /> {t('Approve', 'اعتماد')}
                          </button>
                        )}
                        {c.status !== 'REJECTED' && (
                          <button
                            type="button"
                            className="btn btn-danger adm-btn-xs"
                            onClick={() => reviewCourseMutation.mutate({ id: c.id, status: 'REJECTED' })}
                          >
                            <X size={13} /> {t('Reject', 'رفض')}
                          </button>
                        )}
                        <Link to={`/courses/${c.slug}`} className="btn btn-outline adm-btn-xs">
                          <ExternalLink size={13} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: INSTRUCTORS & STUDENTS MANAGEMENT */}
      {tab === 'users' && (
        <div className="adm-overview-stack">
          <div className="card">
            <div className="adm-toolbar">
              <div className="adm-role-switch">
                <button
                  type="button"
                  className={peopleRole === 'INSTRUCTOR' ? 'is-active' : ''}
                  onClick={() => setPeopleRole('INSTRUCTOR')}
                >
                  <Presentation size={15} /> {t('Instructors', 'المدربون')} ({instructorsList.length})
                </button>
                <button
                  type="button"
                  className={peopleRole === 'STUDENT' ? 'is-active' : ''}
                  onClick={() => setPeopleRole('STUDENT')}
                >
                  <GraduationCap size={15} /> {t('Students', 'الطلاب')} ({studentsList.length})
                </button>
              </div>

              <button type="button" className="btn btn-primary" onClick={() => setShowAccountForm((v) => !v)}>
                <UserPlus size={15} />{' '}
                {showAccountForm
                  ? t('Close Form', 'إغلاق النموذج')
                  : peopleRole === 'INSTRUCTOR'
                  ? t('Add Instructor', 'إضافة مدرب')
                  : t('Add Student', 'إضافة طالب')}
              </button>
            </div>

            <div className="adm-toolbar" style={{ marginTop: '0.9rem', marginBottom: 0 }}>
              <div className="adm-filter-pills">
                {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={peopleFilter === f ? 'is-active' : ''}
                    onClick={() => setPeopleFilter(f)}
                  >
                    {f === 'ALL'
                      ? t('All', 'الكل')
                      : f === 'PENDING'
                      ? t('Pending', 'بانتظار الموافقة')
                      : f === 'APPROVED'
                      ? t('Approved', 'معتمد')
                      : t('Rejected', 'مرفوض')}
                  </button>
                ))}
              </div>

              <div className="adm-search-box">
                <Search size={15} />
                <input
                  placeholder={t('Search by name or email...', 'ابحث بالاسم أو البريد...')}
                  value={peopleSearch}
                  onChange={(e) => setPeopleSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          {showAccountForm && (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>
                {peopleRole === 'INSTRUCTOR' ? t('Create Approved Instructor Account', 'إنشاء حساب مدرب معتمد') : t('Create Approved Student Account', 'إنشاء حساب طالب معتمد')}
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createAccountMutation.mutate();
                }}
                style={{ display: 'grid', gap: '0.85rem' }}
              >
                <div className="grid-2">
                  <input className="input" required placeholder={t('First name', 'الاسم الأول')} value={accountForm.firstName} onChange={(e) => setAccountForm({ ...accountForm, firstName: e.target.value })} />
                  <input className="input" required placeholder={t('Last name', 'اسم العائلة')} value={accountForm.lastName} onChange={(e) => setAccountForm({ ...accountForm, lastName: e.target.value })} />
                </div>
                <div className="grid-2">
                  <input className="input" required type="email" placeholder={t('Email address', 'البريد الإلكتروني')} value={accountForm.email} onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })} />
                  <input className="input" required type="password" minLength={8} placeholder={t('Temporary password (8+ chars)', 'كلمة مرور مؤقتة (8+ أحرف)')} value={accountForm.password} onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })} />
                </div>
                {peopleRole === 'INSTRUCTOR' && (
                  <div className="grid-2">
                    <input className="input" placeholder={t('Headline (e.g. Senior React Engineer)', 'المسمى المهني')} value={accountForm.headline} onChange={(e) => setAccountForm({ ...accountForm, headline: e.target.value })} />
                    <input className="input" placeholder={t('Expertise (comma-separated)', 'مجالات الخبرة مفصولة بفواصل')} value={accountForm.expertise} onChange={(e) => setAccountForm({ ...accountForm, expertise: e.target.value })} />
                  </div>
                )}
                <textarea className="textarea" rows={2} placeholder={t('Short bio (optional)', 'نبذة قصيرة (اختياري)')} value={accountForm.bio} onChange={(e) => setAccountForm({ ...accountForm, bio: e.target.value })} />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setShowAccountForm(false)}>{t('Cancel', 'إلغاء')}</button>
                  <button type="submit" className="btn btn-primary" disabled={createAccountMutation.isPending}>
                    {t('Create Account', 'إنشاء الحساب')}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t('Account', 'الحساب')}</th>
                    <th>{peopleRole === 'INSTRUCTOR' ? t('Courses', 'الدورات') : t('Enrolled', 'الدورات')}</th>
                    <th>{peopleRole === 'INSTRUCTOR' ? t('Expertise', 'الخبرة') : t('Progress', 'التعلّم')}</th>
                    <th>{t('Status', 'الحالة')}</th>
                    <th>{t('Actions', 'الإجراءات')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPeople.map((acc) => (
                    <tr key={acc.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                          <AccountAvatar account={acc} />
                          <div>
                            <strong>{acc.profile.displayName}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <Mail size={12} /> {acc.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 700 }}>
                        {peopleRole === 'INSTRUCTOR' ? acc._count?.coursesCreated ?? 0 : acc._count?.enrollments ?? 0}
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                        {peopleRole === 'INSTRUCTOR'
                          ? acc.instructorProfile?.expertise?.join(', ') || acc.instructorProfile?.headline || '—'
                          : `${acc.profile.learningHours ?? 0} ${t('hrs', 'ساعة')} · ${acc._count?.certificates ?? 0} ${t('certs', 'شهادات')}`}
                      </td>
                      <td>
                        <span className={`badge ${acc.approvalStatus === 'APPROVED' ? 'badge-mint' : acc.approvalStatus === 'PENDING' ? 'badge-amber' : 'badge-red'}`}>
                          {acc.approvalStatus}
                        </span>
                        <div style={{ fontSize: '0.74rem', marginTop: '0.25rem', color: acc.status === 'ACTIVE' ? 'var(--muted)' : '#EF4444' }}>
                          {acc.status}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-outline adm-btn-xs" onClick={() => setSelectedAccountId(acc.id)}>
                            <Eye size={13} /> {t('Inspect', 'عرض')}
                          </button>
                          {acc.approvalStatus !== 'APPROVED' && (
                            <button type="button" className="btn btn-mint adm-btn-xs" onClick={() => approvalMutation.mutate({ id: acc.id, status: 'APPROVED' })}>
                              <Check size={13} /> {t('Approve', 'موافقة')}
                            </button>
                          )}
                          {acc.approvalStatus === 'PENDING' && (
                            <button type="button" className="btn btn-danger adm-btn-xs" onClick={() => approvalMutation.mutate({ id: acc.id, status: 'REJECTED' })}>
                              <X size={13} />
                            </button>
                          )}
                          {acc.approvalStatus === 'APPROVED' && (
                            <button
                              type="button"
                              className={`btn adm-btn-xs ${acc.status === 'ACTIVE' ? 'btn-danger' : 'btn-mint'}`}
                              onClick={() => toggleUserStatusMutation.mutate({ id: acc.id, status: acc.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })}
                            >
                              {acc.status === 'ACTIVE' ? t('Suspend', 'إيقاف') : t('Activate', 'تفعيل')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: COUPONS & BLOG CMS */}
      {tab === 'cms' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>
              <Tag size={18} style={{ verticalAlign: 'middle' }} /> {t('Promo Coupons Manager', 'إدارة كوبونات الخصم')}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createCouponMutation.mutate();
              }}
              style={{ display: 'grid', gap: '0.75rem', marginBottom: '1.35rem' }}
            >
              <div className="grid-2">
                <input className="input" required placeholder="Code (e.g. SPRING25)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} />
                <input className="input" type="number" min="5" max="90" required placeholder="Discount %" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary">{t('Create & Activate Coupon', 'إنشاء وتفعيل الكوبون')}</button>
            </form>

            <div className="adm-cms-list">
              {couponsList.map((cp) => (
                <div key={cp.id} className="adm-cms-row">
                  <div>
                    <strong>{cp.code}</strong>
                    <small>{cp.discountValue}% OFF · {cp.usedCount || 0}/{cp.maxUses || 200} {t('uses', 'استخدام')}</small>
                  </div>
                  <button
                    type="button"
                    className={`badge ${cp.isActive ? 'badge-mint' : 'badge-red'}`}
                    style={{ border: 0, cursor: 'pointer' }}
                    onClick={() => toggleCouponMutation.mutate(cp.id)}
                  >
                    {cp.isActive ? t('ACTIVE', 'نشط') : t('PAUSED', 'متوقف')}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>
              <FilePlus2 size={18} style={{ verticalAlign: 'middle' }} /> {t('Blog & Editorial CMS', 'نشر مقالات المدونة')}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createBlogMutation.mutate();
              }}
              style={{ display: 'grid', gap: '0.75rem', marginBottom: '1.35rem' }}
            >
              <input className="input" required placeholder={t('Article Title (English)', 'عنوان المقال بالإنجليزية')} value={blogForm.titleEn} onChange={(e) => setBlogForm({ ...blogForm, titleEn: e.target.value })} />
              <input className="input" placeholder={t('Article Title (Arabic)', 'عنوان المقال بالعربية')} value={blogForm.titleAr} onChange={(e) => setBlogForm({ ...blogForm, titleAr: e.target.value })} />
              <input className="input" required placeholder={t('Short Excerpt', 'ملخص قصير للمقال')} value={blogForm.excerptEn} onChange={(e) => setBlogForm({ ...blogForm, excerptEn: e.target.value })} />
              <textarea className="textarea" rows={3} required placeholder={t('Article Content...', 'محتوى المقال...')} value={blogForm.contentEn} onChange={(e) => setBlogForm({ ...blogForm, contentEn: e.target.value })} />
              <button type="submit" className="btn btn-primary">{t('Publish Article', 'نشر المقال')}</button>
            </form>

            <div className="adm-cms-list">
              {blogList.map((post) => (
                <div key={post.id} className="adm-cms-row">
                  <div>
                    <strong>{lang === 'ar' ? post.titleAr || post.titleEn : post.titleEn || post.titleAr}</strong>
                    <small>{post.categoryLabelEn || post.category || 'Tech'} · {post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : 'Recent'}</small>
                  </div>
                  <Link to="/blog" className="btn btn-outline adm-btn-xs">{t('View', 'عرض')}</Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Account Inspector Modal */}
      {selectedAccountId && inspectedAccount && (
        <div className="cd-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setSelectedAccountId('')}>
          <div className="cd-modal" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
            <div className="cd-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                <AccountAvatar account={inspectedAccount} size={56} />
                <div>
                  <h3 style={{ margin: 0 }}>{inspectedAccount.profile?.displayName}</h3>
                  <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                    {inspectedAccount.role} · {inspectedAccount.email}
                  </span>
                </div>
              </div>
              <button type="button" className="cd-modal-close" onClick={() => setSelectedAccountId('')}>
                <X size={18} />
              </button>
            </div>
            <div className="cd-modal-body">
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <span className={`badge ${inspectedAccount.approvalStatus === 'APPROVED' ? 'badge-mint' : inspectedAccount.approvalStatus === 'PENDING' ? 'badge-amber' : 'badge-red'}`}>
                  {inspectedAccount.approvalStatus}
                </span>
                <span className={`badge ${inspectedAccount.status === 'ACTIVE' ? 'badge-mint' : 'badge-red'}`}>
                  {inspectedAccount.status}
                </span>
              </div>
              <p style={{ color: 'var(--muted)', lineHeight: 1.65 }}>
                {inspectedAccount.profile?.bio || t('No biography provided.', 'لم تتم إضافة نبذة شخصية.')}
              </p>
              {inspectedAccount.instructorProfile?.expertise?.length ? (
                <div className="lp-skills-strip" style={{ marginTop: '0.75rem' }}>
                  {inspectedAccount.instructorProfile.expertise.map((skill: string) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="cd-modal-foot">
              {inspectedAccount.approvalStatus === 'PENDING' && (
                <>
                  <button type="button" className="btn btn-danger" onClick={() => { approvalMutation.mutate({ id: inspectedAccount.id, status: 'REJECTED' }); setSelectedAccountId(''); }}>
                    {t('Reject', 'رفض')}
                  </button>
                  <button type="button" className="btn btn-mint" onClick={() => { approvalMutation.mutate({ id: inspectedAccount.id, status: 'APPROVED' }); setSelectedAccountId(''); }}>
                    {t('Approve Account', 'اعتماد الحساب')}
                  </button>
                </>
              )}
              <button type="button" className="btn btn-outline" onClick={() => setSelectedAccountId('')}>
                {t('Close', 'إغلاق')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Course Details Inspector Modal */}
      {selectedCourseForInspect && (
        <div className="cd-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setSelectedCourseForInspect(null)}>
          <div className="cd-modal" style={{ maxWidth: '820px' }} onClick={(e) => e.stopPropagation()}>
            <div className="cd-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <span className="adm-course-thumb" style={{ width: '48px', height: '48px' }}>
                  <CourseThumbnailArt theme={resolveCoverTheme(selectedCourseForInspect)} compact />
                </span>
                <div>
                  <h3 style={{ margin: 0 }}>
                    {lang === 'ar' ? selectedCourseForInspect.titleAr || selectedCourseForInspect.titleEn : selectedCourseForInspect.titleEn || selectedCourseForInspect.titleAr}
                  </h3>
                  <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                    {t('Instructor:', 'المدرب:')}{' '}
                    <strong>
                      {selectedCourseForInspect.instructor?.profile?.displayName ||
                        `${selectedCourseForInspect.instructor?.profile?.firstName || ''} ${selectedCourseForInspect.instructor?.profile?.lastName || ''}`.trim() ||
                        selectedCourseForInspect.instructor?.email ||
                        'CODLY Instructor'}
                    </strong>{' '}
                    · {selectedCourseForInspect.instructor?.email}
                  </span>
                </div>
              </div>
              <button type="button" className="cd-modal-close" onClick={() => setSelectedCourseForInspect(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="cd-modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.1rem' }}>
                <span
                  className={`badge ${
                    selectedCourseForInspect.status === 'PUBLISHED'
                      ? 'badge-mint'
                      : selectedCourseForInspect.status === 'PENDING_APPROVAL'
                      ? 'badge-amber'
                      : 'badge-red'
                  }`}
                >
                  {selectedCourseForInspect.status}
                </span>
                <span className="badge badge-purple">{selectedCourseForInspect.level}</span>
                <span className="badge badge-blue">
                  {lang === 'ar' ? selectedCourseForInspect.category?.nameAr : selectedCourseForInspect.category?.nameEn}
                </span>
                <span className="badge badge-mint" style={{ fontWeight: 700 }}>
                  {selectedCourseForInspect.isFree ? t('FREE ($0)', 'مجاني ($0)') : `$${selectedCourseForInspect.discountPrice ?? selectedCourseForInspect.price}`}
                </span>
              </div>

              {/* Subtitle */}
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 700 }}>
                  {t('Subtitle', 'الوصف المختصر')}
                </div>
                <p style={{ margin: '0.25rem 0', fontWeight: 600 }}>
                  {lang === 'ar' ? selectedCourseForInspect.subtitleAr || selectedCourseForInspect.subtitleEn : selectedCourseForInspect.subtitleEn || selectedCourseForInspect.subtitleAr}
                </p>
              </div>

              {/* Description */}
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 700 }}>
                  {t('Course Description', 'الوصف التفصيلي')}
                </div>
                <p style={{ margin: '0.25rem 0', color: 'var(--muted)', lineHeight: 1.6 }}>
                  {lang === 'ar' ? selectedCourseForInspect.descriptionAr || selectedCourseForInspect.descriptionEn : selectedCourseForInspect.descriptionEn || selectedCourseForInspect.descriptionAr}
                </p>
              </div>

              {/* Learning Objectives */}
              {((lang === 'ar' ? selectedCourseForInspect.objectivesAr : selectedCourseForInspect.objectivesEn) || selectedCourseForInspect.objectivesEn)?.length > 0 && (
                <div style={{ marginBottom: '1.25rem' }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 700, marginBottom: '0.4rem' }}>
                    {t('Learning Objectives', 'أهداف ومخرجات التعلم')}
                  </div>
                  <ul style={{ margin: 0, paddingInlineStart: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {((lang === 'ar' ? selectedCourseForInspect.objectivesAr : selectedCourseForInspect.objectivesEn) || selectedCourseForInspect.objectivesEn).map((obj: string, i: number) => (
                      <li key={i} style={{ fontSize: '0.88rem' }}>{obj}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Curriculum */}
              {Array.isArray(selectedCourseForInspect.sections) && selectedCourseForInspect.sections.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 700, marginBottom: '0.5rem' }}>
                    {t('Curriculum Modules & Lessons', 'الوحدات والدروس في المنهج')} ({selectedCourseForInspect.sections.length} {t('modules', 'وحدات')})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {selectedCourseForInspect.sections.map((sec: Record<string, any>, secIdx: number) => (
                      <div key={sec.id || secIdx} style={{ padding: '0.75rem', borderRadius: '10px', background: 'var(--surface-alt)', border: '1px solid var(--border)' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.4rem' }}>
                          0{secIdx + 1}. {lang === 'ar' ? sec.titleAr || sec.titleEn : sec.titleEn || sec.titleAr}
                        </div>
                        {Array.isArray(sec.lessons) && sec.lessons.length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', paddingInlineStart: '0.5rem' }}>
                            {sec.lessons.map((les: Record<string, any>, lesIdx: number) => (
                              <div key={les.id || lesIdx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--muted)' }}>
                                <span>• {lang === 'ar' ? les.titleAr || les.titleEn : les.titleEn || les.titleAr} ({les.type})</span>
                                <span>
                                  {les.isFreePreview ? <span style={{ color: '#10B981', marginInlineEnd: '0.5rem' }}>{t('Free Preview', 'معاينة مجانية')}</span> : null}
                                  {les.durationSeconds ? `${Math.round(les.durationSeconds / 60)} min` : les.durationMin ? `${les.durationMin} min` : '15 min'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="cd-modal-foot">
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                {selectedCourseForInspect.status !== 'PUBLISHED' && (
                  <button
                    type="button"
                    className="btn btn-mint"
                    onClick={() => reviewCourseMutation.mutate({ id: selectedCourseForInspect.id, status: 'PUBLISHED' })}
                  >
                    <Check size={16} /> {t('Approve & Publish to Catalog', 'اعتماد ونشر في الكتالوج')}
                  </button>
                )}
                {selectedCourseForInspect.status !== 'REJECTED' && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => reviewCourseMutation.mutate({ id: selectedCourseForInspect.id, status: 'REJECTED' })}
                  >
                    <X size={16} /> {t('Reject Course', 'رفض الدورة')}
                  </button>
                )}
              </div>
              <button type="button" className="btn btn-outline" onClick={() => setSelectedCourseForInspect(null)}>
                {t('Close', 'إغلاق')}
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalShell>
  );
};
