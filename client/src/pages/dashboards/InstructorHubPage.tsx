import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  FileCode,
  Github,
  GraduationCap,
  Layers,
  ListChecks,
  Plus,
  PlusCircle,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import { fallbackCategories, fallbackCourses } from '../../data/catalogFallback';
import { CourseCard } from '../../components/courses/CourseCard';

interface LessonDraft {
  id: string;
  titleEn: string;
  titleAr: string;
  type: 'VIDEO' | 'CODING' | 'TEXT';
  durationMinutes: string;
  isFreePreview: boolean;
  videoUrl?: string;
  videoName?: string;
}

interface SectionDraft {
  id: string;
  titleEn: string;
  titleAr: string;
  lessons: LessonDraft[];
}

interface ObjectiveDraft {
  id: string;
  en: string;
  ar: string;
}

function createInitialObjectives(): ObjectiveDraft[] {
  return [
    { id: 'obj-1', en: 'Architect scalable full-stack applications with TypeScript and clean patterns', ar: 'بناء تطبيقات متكاملة وقابلة للتوسع باستخدام TypeScript وأنماط نظيفة' },
    { id: 'obj-2', en: 'Design relational database models and write production Prisma queries', ar: 'تصميم قواعد بيانات علائقية وكتابة استعلامات Prisma احترافية' },
  ];
}

function createInitialSections(): SectionDraft[] {
  return [
    {
      id: 'sec-1',
      titleEn: 'Course Foundations & Architecture',
      titleAr: 'الأساسيات وهيكلة المشروع',
      lessons: [
        {
          id: 'les-1-1',
          titleEn: 'Course Overview & Environment Setup',
          titleAr: 'نظرة عامة على الدورة وتجهيز البيئة',
          type: 'VIDEO',
          durationMinutes: '15',
          isFreePreview: true,
        },
        {
          id: 'les-1-2',
          titleEn: 'Strict Type Systems & Project Architecture',
          titleAr: 'الأنظمة الصارمة وهيكلة الملفات',
          type: 'CODING',
          durationMinutes: '25',
          isFreePreview: false,
        },
      ],
    },
    {
      id: 'sec-2',
      titleEn: 'Core Engineering & Real-World Projects',
      titleAr: 'التطوير الفعلي وبناء المشاريع',
      lessons: [
        {
          id: 'les-2-1',
          titleEn: 'Building Type-Safe REST Endpoints with Validation',
          titleAr: 'بناء واجهات REST برمجية آمنة مع التحقق',
          type: 'CODING',
          durationMinutes: '35',
          isFreePreview: false,
        },
        {
          id: 'les-2-2',
          titleEn: 'Capstone Release & Deployment Best Practices',
          titleAr: 'إطلاق المشروع النهائي وأفضل ممارسات النشر',
          type: 'VIDEO',
          durationMinutes: '20',
          isFreePreview: false,
        },
      ],
    },
  ];
}

const OBJECTIVE_TEMPLATES = [
  { en: 'Build production-ready web and cloud services', ar: 'بناء خدمات ويب وسحابية جاهزة لبيئة الإنتاج' },
  { en: 'Master automated tests, CI/CD, and quality workflows', ar: 'إتقان الاختبارات الآلية ومسارات CI/CD' },
  { en: 'Implement JWT authentication and role-based security', ar: 'تنفيذ مصادقة JWT وحماية الصلاحيات' },
  { en: 'Deploy autonomous AI agents with modern vector tools', ar: 'نشر وكلاء ذكاء اصطناعي بأحدث الأدوات' },
];

const PRICE_PRESETS = [0, 29, 49, 79, 99, 149];

const QUICK_FEEDBACK_CHIPS = [
  'Clean code architecture & modular folder structure! 🚀',
  'All unit and integration test suites passing cleanly! ✅',
  'Great work! Consider adding error handling for edge cases.',
  'Well documented with clear comments and helpful README.',
  'Exceptional craftsmanship! Ready to merge and deploy. 🌟',
];

export const InstructorHubPage: React.FC<{ initialSection?: string }> = ({ initialSection }) => {
  const { user, lang, t, showToast, updateLocalProfile } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const section = searchParams.get('section') || initialSection || 'courses';

  // --- Course Creation State ---
  const [courseForm, setCourseForm] = useState({
    titleEn: '',
    titleAr: '',
    subtitleEn: '',
    subtitleAr: '',
    descriptionEn: '',
    descriptionAr: '',
    categoryId: '',
    level: 'INTERMEDIATE',
    isFree: false,
    price: '49',
    discountPrice: '39',
    thumbnailUrl: '',
  });
  const [coursePdfs, setCoursePdfs] = useState<Array<{ id: string; title: string; url: string }>>([]);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [objectives, setObjectives] = useState<ObjectiveDraft[]>(createInitialObjectives);
  const [curriculum, setCurriculum] = useState<SectionDraft[]>(createInitialSections);
  const [formError, setFormError] = useState('');

  const startEditingCourse = (course: Record<string, any>) => {
    setEditingCourseId(course.id);
    setCourseForm({
      titleEn: course.titleEn || '',
      titleAr: course.titleAr || '',
      subtitleEn: course.subtitleEn || '',
      subtitleAr: course.subtitleAr || '',
      descriptionEn: course.descriptionEn || '',
      descriptionAr: course.descriptionAr || '',
      categoryId: course.categoryId || categories[0]?.id || '',
      level: course.level || 'INTERMEDIATE',
      isFree: Boolean(course.isFree),
      price: String(course.price ?? 0),
      discountPrice: course.discountPrice ? String(course.discountPrice) : '',
      thumbnailUrl: course.thumbnailUrl || '',
    });
    const objEn: string[] = Array.isArray(course.objectivesEn) ? course.objectivesEn : [];
    const objAr: string[] = Array.isArray(course.objectivesAr) ? course.objectivesAr : [];
    if (objEn.length > 0 || objAr.length > 0) {
      const len = Math.max(objEn.length, objAr.length);
      setObjectives(
        Array.from({ length: len }, (_, i) => ({
          id: `obj-edit-${i}`,
          en: objEn[i] || '',
          ar: objAr[i] || '',
        }))
      );
    }
    if (Array.isArray(course.sections) && course.sections.length > 0) {
      setCurriculum(
        course.sections.map((sec: any) => ({
          id: sec.id || `sec-${Date.now()}`,
          titleEn: sec.titleEn || '',
          titleAr: sec.titleAr || '',
          lessons: (sec.lessons || []).map((les: any) => ({
            id: les.id || `les-${Date.now()}`,
            titleEn: les.titleEn || '',
            titleAr: les.titleAr || '',
            type: les.type || 'VIDEO',
            durationMinutes: String(Math.max(1, Math.round((les.durationSeconds || 900) / 60))),
            isFreePreview: Boolean(les.isFreePreview),
            videoUrl: les.videoUrl || '',
          })),
        }))
      );
    }
    const existingPdfs = (course.sections?.[0]?.lessons?.[0]?.resources || [])
      .filter((r: any) => r.type === 'PDF')
      .map((r: any) => ({ id: r.id, title: r.title, url: r.url }));
    setCoursePdfs(existingPdfs);
    setSection('create');
  };

  const handleFileUpload = (file: File | undefined, maxMb: number, onLoaded: (dataUrl: string, fileName: string) => void) => {
    if (!file) return;
    if (file.size > maxMb * 1024 * 1024) {
      showToast(t(`File too large (max ${maxMb}MB).`, `حجم الملف كبير جداً (الحد الأقصى ${maxMb} ميجابايت).`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  // --- Grading Queue State ---
  const [gradingTab, setGradingTab] = useState<'pending' | 'graded' | 'all'>('pending');
  const [gradingSearch, setGradingSearch] = useState('');
  const [gradingCourseFilter, setGradingCourseFilter] = useState('ALL');
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: string; feedback: string }>>({});

  // --- Live Session & Profile State ---
  const [liveForm, setLiveForm] = useState({
    courseId: '',
    titleEn: '',
    titleAr: '',
    provider: 'ZOOM',
    meetingUrl: 'https://meet.jit.si/codly-live-session',
    startsAt: '',
  });

  const [profileForm, setProfileForm] = useState({
    firstName: user?.profile?.firstName || '',
    lastName: user?.profile?.lastName || '',
    occupation: user?.profile?.occupation || 'Principal Software Instructor',
    bio: user?.profile?.bio || '',
  });

  useEffect(() => {
    setProfileForm({
      firstName: user?.profile?.firstName || '',
      lastName: user?.profile?.lastName || '',
      occupation: user?.profile?.occupation || 'Principal Software Instructor',
      bio: user?.profile?.bio || '',
    });
  }, [user]);

  // Queries
  const { data, isLoading } = useQuery({
    queryKey: ['instructor-dashboard'],
    queryFn: async () => (await api.get('/instructor/dashboard')).data,
    refetchInterval: 15000,
    retry: false,
  });

  const { data: homeData } = useQuery({
    queryKey: ['public-home'],
    queryFn: async () => (await api.get('/public/home')).data,
    retry: false,
  });

  const categories: Record<string, any>[] = homeData?.categories?.length ? homeData.categories : fallbackCategories;
  const myCourses: Record<string, any>[] = data?.courses ?? [];
  const liveSessions: Record<string, any>[] = data?.liveSessions ?? [];
  const pendingSubmissions: Record<string, any>[] = data?.pendingSubmissions ?? [];
  const gradedSubmissions: Record<string, any>[] = data?.gradedSubmissions ?? [];
  const quizzesList: Record<string, any>[] = data?.quizzes ?? [];
  const assignmentsList: Record<string, any>[] = data?.assignments ?? [];
  const studentEnrollments: Record<string, any>[] = data?.studentEnrollments ?? [];
  const quizAttemptsList: Record<string, any>[] = data?.quizAttempts ?? [];
  const allSubmissionsList: Record<string, any>[] = data?.allSubmissions ?? [];
  const completedStudentsList: Record<string, any>[] = data?.completedStudents ?? [];
  const [congratsMessageMap, setCongratsMessageMap] = useState<Record<string, string>>({});
  const [chatCourseId, setChatCourseId] = useState('');
  const [instructorChatInput, setInstructorChatInput] = useState('');

  useEffect(() => {
    if (myCourses.length > 0 && !chatCourseId) {
      setChatCourseId(myCourses[0].id);
    }
  }, [myCourses, chatCourseId]);

  const instructorChatQuery = useQuery({
    queryKey: ['course-chat', chatCourseId],
    queryFn: async () => (await api.get(`/instructor/courses/${chatCourseId}/chat`)).data,
    enabled: Boolean(chatCourseId) && (section === 'students' || section === 'chat'),
    refetchInterval: 3000,
  });
  const trendingCourses: Record<string, any>[] =
    homeData?.featuredCourses?.length > 0 ? homeData.featuredCourses.slice(0, 4) : fallbackCourses.slice(0, 4);

  // Assessments, Materials, Attendance & Announcements state
  const [assignmentForm, setAssignmentForm] = useState({
    courseId: '',
    titleEn: '',
    titleAr: '',
    instructions: '',
    maxScore: '100',
    dueDate: '',
  });
  const [quizForm, setQuizForm] = useState({
    courseId: '',
    titleEn: '',
    titleAr: '',
    passingScorePct: '70',
    timeLimitMinutes: '20',
    promptEn: '',
    promptAr: '',
    opt1: '',
    opt2: '',
    opt3: '',
    correctIdx: 0,
  });
  const [resourceForm, setResourceForm] = useState({
    lessonId: '',
    title: '',
    url: '',
    type: 'PDF',
  });
  const [announceForm, setAnnounceForm] = useState({
    courseId: '',
    titleEn: '',
    titleAr: '',
    bodyEn: '',
    bodyAr: '',
  });
  const [activeAttendanceSessionId, setActiveAttendanceSessionId] = useState<string | null>(null);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, 'PRESENT' | 'ABSENT' | 'LATE'>>({});

  useEffect(() => {
    if (myCourses.length > 0) {
      const firstId = myCourses[0].id;
      if (!assignmentForm.courseId) setAssignmentForm((p) => ({ ...p, courseId: firstId }));
      if (!quizForm.courseId) setQuizForm((p) => ({ ...p, courseId: firstId }));
      if (!announceForm.courseId) setAnnounceForm((p) => ({ ...p, courseId: firstId }));
      const firstLessonId = myCourses[0]?.sections?.[0]?.lessons?.[0]?.id || '';
      if (!resourceForm.lessonId && firstLessonId) setResourceForm((p) => ({ ...p, lessonId: firstLessonId }));
    }
  }, [myCourses]);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === courseForm.categoryId)) {
      setCourseForm((prev) => ({ ...prev, categoryId: categories[0].id }));
    }
  }, [categories, courseForm.categoryId]);

  useEffect(() => {
    if (myCourses.length > 0 && !liveForm.courseId) {
      setLiveForm((prev) => ({ ...prev, courseId: myCourses[0].id }));
    }
  }, [myCourses, liveForm.courseId]);

  const pendingCoursesCount = myCourses.filter((c) => c.status === 'PENDING_APPROVAL').length;
  const publishedCoursesCount = myCourses.filter((c) => c.status === 'PUBLISHED').length;

  const displayName =
    user?.profile?.displayName ||
    `${user?.profile?.firstName || ''} ${user?.profile?.lastName || ''}`.trim() ||
    user?.email ||
    'Instructor';
  const initials = (
    `${user?.profile?.firstName?.[0] || ''}${user?.profile?.lastName?.[0] || ''}` ||
    displayName.slice(0, 2)
  ).toUpperCase();

  // Navigation tabs helper
  const setSection = (next: string) => {
    if (next === 'courses') setSearchParams({});
    else setSearchParams({ section: next });
  };

  // Live Course Preview calculation
  const previewCourse = useMemo(() => {
    const matchedCat = categories.find((c) => c.id === courseForm.categoryId) || categories[0] || fallbackCategories[0];
    const totalSecs = curriculum.reduce((sum, s) => {
      return sum + s.lessons.reduce((lsum, l) => lsum + (Number(l.durationMinutes) || 15) * 60, 0);
    }, 0);
    const totalHours = Math.max(1, Math.round((totalSecs / 3600) * 10) / 10);
    const totalLessons = curriculum.reduce((sum, s) => sum + s.lessons.length, 0);

    return {
      id: 'live-preview-id',
      slug: courseForm.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'new-codly-course',
      titleEn: courseForm.titleEn.trim() || t('Your New Course Title', 'عنوان دورتك التدريبية الجديدة'),
      titleAr: courseForm.titleAr.trim() || courseForm.titleEn.trim() || t('عنوان دورتك التدريبية الجديدة', 'Your New Course Title'),
      subtitleEn: courseForm.subtitleEn.trim() || t('Interactive hands-on curriculum covering modern real-world skills', 'منهج تدريبي تطبيقي يغطي مهارات برمجية حقيقية'),
      subtitleAr: courseForm.subtitleAr.trim() || courseForm.subtitleEn.trim(),
      level: courseForm.level,
      price: courseForm.isFree ? 0 : Number(courseForm.price) || 0,
      discountPrice:
        !courseForm.isFree && courseForm.discountPrice && Number(courseForm.discountPrice) < Number(courseForm.price)
          ? Number(courseForm.discountPrice)
          : undefined,
      isFree: courseForm.isFree || Number(courseForm.price) === 0,
      thumbnailUrl: courseForm.thumbnailUrl || undefined,
      category: matchedCat,
      durationHours: totalHours,
      enrolledCount: 0,
      rating: 5.0,
      reviewCount: 0,
      instructor: {
        profile: {
          displayName,
        },
      },
      sections: curriculum.map((s, sIdx) => ({
        id: s.id,
        titleEn: s.titleEn || `Module 0${sIdx + 1}`,
        titleAr: s.titleAr || s.titleEn || `الوحدة 0${sIdx + 1}`,
        lessons: s.lessons.map((l) => ({
          id: l.id,
          titleEn: l.titleEn || 'Lesson',
          titleAr: l.titleAr || l.titleEn || 'درس',
          type: l.type,
          durationMin: Number(l.durationMinutes) || 15,
        })),
      })),
      _count: {
        sections: curriculum.length,
      },
      totalLessons,
    };
  }, [courseForm, curriculum, categories, displayName, t]);

  // Mutations
  const createCourseMutation = useMutation({
    mutationFn: async () => {
      setFormError('');

      const token = sessionStorage.getItem('codly_access_token');
      if (!user || !token) {
        throw {
          response: {
            status: 401,
            data: { error: 'Authentication required' },
          },
        };
      }

      const cleanedObjectivesEn = objectives.map((o) => o.en.trim()).filter(Boolean);
      const cleanedObjectivesAr = objectives
        .map((o) => o.ar.trim() || o.en.trim())
        .filter(Boolean);

      const cleanedSections = curriculum
        .filter((sec) => sec.titleEn.trim() || sec.titleAr.trim())
        .map((sec) => ({
          titleEn: sec.titleEn.trim() || sec.titleAr.trim(),
          titleAr: sec.titleAr.trim() || sec.titleEn.trim(),
          lessons: sec.lessons
            .filter((les) => les.titleEn.trim() || les.titleAr.trim())
            .map((les) => ({
              titleEn: les.titleEn.trim() || les.titleAr.trim(),
              titleAr: les.titleAr.trim() || les.titleEn.trim(),
              type: les.type,
              durationMinutes: Math.max(1, Number(les.durationMinutes) || 15),
              isFreePreview: les.isFreePreview,
              ...(les.videoUrl ? { videoUrl: les.videoUrl } : {}),
            })),
        }));

      const numericPrice = courseForm.isFree ? 0 : Math.max(0, Number(courseForm.price) || 0);
      const numericDiscount =
        !courseForm.isFree && courseForm.discountPrice.trim() !== ''
          ? Math.max(0, Number(courseForm.discountPrice))
          : null;

      const payload = {
        titleEn: courseForm.titleEn.trim(),
        titleAr: courseForm.titleAr.trim() || courseForm.titleEn.trim(),
        subtitleEn: courseForm.subtitleEn.trim(),
        subtitleAr: courseForm.subtitleAr.trim() || courseForm.subtitleEn.trim(),
        descriptionEn: courseForm.descriptionEn.trim(),
        descriptionAr: courseForm.descriptionAr.trim() || courseForm.descriptionEn.trim(),
        categoryId: courseForm.categoryId || categories[0]?.id,
        level: courseForm.level,
        isFree: courseForm.isFree || numericPrice === 0,
        price: numericPrice,
        discountPrice:
          numericDiscount !== null && numericDiscount < numericPrice ? numericDiscount : null,
        objectivesEn: cleanedObjectivesEn,
        objectivesAr: cleanedObjectivesAr,
        thumbnailUrl: courseForm.thumbnailUrl || undefined,
        coursePdfs: coursePdfs.map((p) => ({ title: p.title, url: p.url })),
        sections: cleanedSections,
      };
      const { data: saved } = editingCourseId
        ? await api.patch(`/instructor/courses/${editingCourseId}`, payload)
        : await api.post('/instructor/courses', payload);
      return saved;
    },
    onSuccess: () => {
      const wasEditing = Boolean(editingCourseId);
      setEditingCourseId(null);
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['public-home'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses-all'] });
      setCourseForm({
        titleEn: '',
        titleAr: '',
        subtitleEn: '',
        subtitleAr: '',
        descriptionEn: '',
        descriptionAr: '',
        categoryId: categories[0]?.id || '',
        level: 'INTERMEDIATE',
        isFree: false,
        price: '49',
        discountPrice: '',
        thumbnailUrl: '',
      });
      setCoursePdfs([]);
      setObjectives(createInitialObjectives());
      setCurriculum(createInitialSections());
      showToast(
        wasEditing
          ? t('Course updated live!', 'تم تحديث الدورة بنجاح!')
          : t(
              'Course saved & sent for Admin approval! It will go live once approved.',
              'تم حفظ الدورة وإرسالها لموافقة الإدارة! ستظهر على الموقع فور اعتمادها.'
            )
      );
      setSearchParams({});
    },
    onError: (err: any) => {
      if (err?.response?.status === 401 || err?.response?.data?.error?.includes('Authentication')) {
        const msg = t(
          'Authentication required: Please log in with your Instructor account (instructor@codly.io or your registered instructor account) to submit courses.',
          'تسجيل الدخول مطلوب: يرجى تسجيل الدخول بحساب المدرب (مثل instructor@codly.io أو حسابك المسجل) لإرسال الدورة.'
        );
        setFormError(msg);
        showToast(msg);
        return;
      }
      const msg =
        err?.response?.data?.error ||
        t('Could not save course. Please check all required fields.', 'تعذر حفظ الدورة. يرجى التأكد من جميع الحقول المطلوبة.');
      setFormError(msg);
      showToast(msg);
    },
  });

  const gradeMutation = useMutation({
    mutationFn: async (submissionId: string) => {
      const entry = gradeInputs[submissionId] || { score: '95', feedback: 'Great work! Clean code and architecture.' };
      return api.post(`/instructor/submissions/${submissionId}/grade`, {
        score: Number(entry.score) || 95,
        feedback: entry.feedback || 'Great work!',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
      showToast(t('Submission graded & student notified!', 'تم تقييم الواجب وإشعار الطالب بنجاح!'));
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.error || t('Could not submit grade.', 'تعذر حفظ التقييم.'));
    },
  });

  const scheduleLiveMutation = useMutation({
    mutationFn: async () => {
      const targetCourseId = liveForm.courseId || myCourses[0]?.id;
      if (!targetCourseId) {
        throw new Error(t('Create a course first before scheduling a live session.', 'أنشئ دورة أولاً قبل جدولة حصة مباشرة.'));
      }
      await api.post(`/instructor/courses/${targetCourseId}/live-sessions`, {
        titleEn: liveForm.titleEn,
        titleAr: liveForm.titleAr || liveForm.titleEn,
        provider: liveForm.provider,
        meetingUrl: liveForm.meetingUrl,
        startsAt: liveForm.startsAt || new Date(Date.now() + 86400000).toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
      setLiveForm({
        courseId: myCourses[0]?.id || '',
        titleEn: '',
        titleAr: '',
        provider: 'ZOOM',
        meetingUrl: 'https://meet.jit.si/codly-live-session',
        startsAt: '',
      });
      showToast(t('Live class scheduled & students notified!', 'تمت جدولة الحصة المباشرة وإشعار الطلاب!'));
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.error || err?.message || t('Unable to schedule live class.', 'تعذر جدولة الحصة المباشرة.'));
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: async () => {
      await api.patch('/auth/profile', {
        firstName: profileForm.firstName,
        lastName: profileForm.lastName,
        bio: profileForm.bio,
      });
    },
    onSuccess: () => {
      updateLocalProfile(profileForm);
      showToast(t('Instructor profile saved to database!', 'تم حفظ الملف الشخصي للمدرب بنجاح!'));
    },
    onError: () => {
      updateLocalProfile(profileForm);
      showToast(t('Profile updated.', 'تم تحديث الملف الشخصي.'));
    },
  });

  // Helpers for objectives
  const addObjective = (preset?: { en: string; ar: string }) => {
    setObjectives((prev) => [
      ...prev,
      { id: `obj-${Date.now()}`, en: preset?.en || '', ar: preset?.ar || preset?.en || '' },
    ]);
  };

  const removeObjective = (id: string) => {
    setObjectives((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  };

  const updateObjective = (id: string, field: 'en' | 'ar', value: string) => {
    setObjectives((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  // Helpers for curriculum
  const addModule = () => {
    const uid = Date.now();
    setCurriculum((prev) => [
      ...prev,
      {
        id: `sec-${uid}`,
        titleEn: '',
        titleAr: '',
        lessons: [
          {
            id: `les-${uid}-1`,
            titleEn: '',
            titleAr: '',
            type: 'VIDEO',
            durationMinutes: '20',
            isFreePreview: false,
          },
        ],
      },
    ]);
  };

  const removeModule = (secId: string) => {
    setCurriculum((prev) => (prev.length > 1 ? prev.filter((s) => s.id !== secId) : prev));
  };

  const updateModule = (secId: string, field: 'titleEn' | 'titleAr', value: string) => {
    setCurriculum((prev) => prev.map((s) => (s.id === secId ? { ...s, [field]: value } : s)));
  };

  const addLesson = (secId: string) => {
    setCurriculum((prev) =>
      prev.map((s) =>
        s.id === secId
          ? {
              ...s,
              lessons: [
                ...s.lessons,
                {
                  id: `les-${Date.now()}-${s.lessons.length + 1}`,
                  titleEn: '',
                  titleAr: '',
                  type: 'VIDEO',
                  durationMinutes: '15',
                  isFreePreview: false,
                },
              ],
            }
          : s
      )
    );
  };

  const removeLesson = (secId: string, lesId: string) => {
    setCurriculum((prev) =>
      prev.map((s) =>
        s.id === secId
          ? { ...s, lessons: s.lessons.length > 1 ? s.lessons.filter((l) => l.id !== lesId) : s.lessons }
          : s
      )
    );
  };

  const updateLesson = (secId: string, lesId: string, patch: Partial<LessonDraft>) => {
    setCurriculum((prev) =>
      prev.map((s) =>
        s.id === secId
          ? { ...s, lessons: s.lessons.map((l) => (l.id === lesId ? { ...l, ...patch } : l)) }
          : s
      )
    );
  };

  // Grade badge helper
  const getGradeBadge = (scoreStr: string) => {
    const score = Number(scoreStr);
    if (isNaN(score)) return { letter: 'A+', labelEn: 'Excellent', labelAr: 'ممتاز', cls: 'is-a' };
    if (score >= 90) return { letter: 'A+', labelEn: 'Excellent', labelAr: 'ممتاز', cls: 'is-a' };
    if (score >= 80) return { letter: 'B', labelEn: 'Very Good', labelAr: 'جيد جداً', cls: 'is-b' };
    if (score >= 70) return { letter: 'C', labelEn: 'Satisfactory', labelAr: 'مقبول', cls: 'is-c' };
    return { letter: 'Rev', labelEn: 'Needs Revision', labelAr: 'بحاجة لتعديل', cls: 'is-rev' };
  };

  // Submissions list based on active tab
  const activeSubmissionsList = useMemo(() => {
    if (gradingTab === 'pending') return pendingSubmissions;
    if (gradingTab === 'graded') return gradedSubmissions;
    return [...pendingSubmissions, ...gradedSubmissions];
  }, [gradingTab, pendingSubmissions, gradedSubmissions]);

  // Filtered submissions in grading queue
  const filteredSubmissions = useMemo(() => {
    return activeSubmissionsList.filter((sub: Record<string, any>) => {
      const q = gradingSearch.trim().toLowerCase();
      const studentName = sub.user?.profile?.displayName || '';
      const assignTitle = sub.assignment?.titleEn || sub.assignment?.titleAr || '';
      const courseTitle = sub.assignment?.course?.titleEn || '';

      const matchesSearch =
        !q ||
        studentName.toLowerCase().includes(q) ||
        assignTitle.toLowerCase().includes(q) ||
        courseTitle.toLowerCase().includes(q);

      const matchesCourse = gradingCourseFilter === 'ALL' || sub.assignment?.course?.id === gradingCourseFilter;

      return matchesSearch && matchesCourse;
    });
  }, [activeSubmissionsList, gradingSearch, gradingCourseFilter]);

  const renderCourseStatusPill = (status: string) => {
    if (status === 'PUBLISHED') {
      return (
        <span className="inst-course-status is-published">
          <CheckCircle2 size={13} /> {t('Published Live on Catalog', 'منشورة على الموقع')}
        </span>
      );
    }
    if (status === 'REJECTED') {
      return (
        <span className="inst-course-status is-rejected">
          <XCircle size={13} /> {t('Rejected by Admin', 'مرفوضة من الإدارة')}
        </span>
      );
    }
    return (
      <span className="inst-course-status is-pending">
        <Clock size={13} /> {t('Pending Admin Approval', 'بانتظار موافقة الإدارة')}
      </span>
    );
  };

  return (
    <div className="learner-page">
      {/* Clean Horizontal Top Navigation Strip */}
      <nav className="learner-cat-strip" aria-label={t('Instructor navigation', 'تنقل المدرب')}>
        <div className="courses-container learner-cat-inner">
          {(
            [
              { id: 'courses', labelEn: `My courses (${myCourses.length})`, labelAr: `دوراتي (${myCourses.length})` },
              { id: 'create', labelEn: 'Create course', labelAr: 'إنشاء دورة' },
              {
                id: 'grading',
                labelEn: `Grading queue (${pendingSubmissions.length})`,
                labelAr: `تقييم الواجبات (${pendingSubmissions.length})`,
              },
              { id: 'assessments', labelEn: 'Quizzes & Materials', labelAr: 'الاختبارات والمواد' },
              { id: 'live', labelEn: 'Live & Attendance', labelAr: 'الحصص والحضور' },
              { id: 'students', labelEn: 'Students & Announcements', labelAr: 'الطلاب والإعلانات' },
              { id: 'chat', labelEn: 'Live Chat', labelAr: 'الدردشة المباشرة' },
              { id: 'settings', labelEn: 'Profile & Settings', labelAr: 'الملف الشخصي والإعدادات' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`learner-cat-link learner-cat-btn${section === item.id ? ' is-active' : ''}`}
              onClick={() => setSection(item.id)}
            >
              {lang === 'ar' ? item.labelAr : item.labelEn}
            </button>
          ))}
        </div>
      </nav>

      {/* Welcome Back Header */}
      <section className="courses-container learner-welcome-section">
        <div className="instructor-welcome-wrap">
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
                <span className="learner-occupation-tag">
                  {user?.profile?.headline || user?.profile?.occupation || t('CODLY Instructor', 'مدرب معتمد في كودلي')}
                </span>
                <Link to="/profile?tab=profile" className="learner-interests-trigger">
                  {t('Edit instructor profile & bio', 'تعديل الملف الشخصي والنبذة')}
                </Link>
              </div>
            </div>
          </div>

          <button type="button" className="btn btn-primary" onClick={() => setSection('create')}>
            <PlusCircle size={16} /> {t('Create New Course', 'إنشاء دورة جديدة')}
          </button>
        </div>

        {/* Lightweight Summary Pills */}
        <div className="instructor-mini-stats">
          <div>
            <BookOpen size={16} />
            <strong>{publishedCoursesCount}</strong>
            <span>{t('Published Live', 'دورات منشورة')}</span>
          </div>
          <div>
            <Clock size={16} />
            <strong>{pendingCoursesCount}</strong>
            <span>{t('Pending Approval', 'بانتظار الموافقة')}</span>
          </div>
          <div>
            <CheckSquare size={16} />
            <strong>{pendingSubmissions.length}</strong>
            <span>{t('To Grade', 'واجب للتقييم')}</span>
          </div>
          <div>
            <Users size={16} />
            <strong>{data?.stats?.totalStudents ?? 0}</strong>
            <span>{t('Enrolled Learners', 'طالب مسجل')}</span>
          </div>
          <div>
            <Star size={16} fill="#F59E0B" color="#F59E0B" />
            <strong>{data?.stats?.avgRating ?? '4.9'}</strong>
            <span>{t('Instructor Rating', 'متوسط التقييم')}</span>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="courses-container learner-section">
        {/* TAB 1: MY COURSES */}
        {section === 'courses' && (
          <>
            <div className="learner-section-head">
              <h2>{t('Your submitted & published courses', 'دوراتك التدريبية في كودلي')}</h2>
              <button type="button" className="learner-text-link" onClick={() => setSection('create')}>
                {t('+ Create another course', '+ إنشاء دورة جديدة')} <ArrowRight size={14} />
              </button>
            </div>

            {isLoading ? (
              <div className="home-courses-grid">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton" style={{ height: '320px' }} />
                ))}
              </div>
            ) : myCourses.length === 0 ? (
              <div className="card inst-empty-courses">
                <Sparkles size={28} color="#4F46E5" />
                <h3>{t('You have not created any courses yet', 'لم تقم بإنشاء أي دورات بعد')}</h3>
                <p>
                  {t(
                    'Build your first course with full descriptions, pricing, learning objectives, and curriculum modules. Once submitted, our Admin team reviews and publishes it to the CODLY catalog.',
                    'أنشئ دورتك الأولى بكامل التفاصيل والسعر وأهداف التعلم والمنهج الدراسي. بعد الإرسال تقوم الإدارة بمراجعتها ونشرها في كتالوج كودلي.'
                  )}
                </p>
                <button type="button" className="btn btn-primary" onClick={() => setSection('create')}>
                  <PlusCircle size={16} /> {t('Create Your First Course', 'أنشئ دورتك الأولى')}
                </button>
              </div>
            ) : (
              <div className="home-courses-grid">
                {myCourses.map((course) => (
                  <div key={course.id} className="inst-course-card-wrap">
                    <div className="inst-course-status-bar">
                      {renderCourseStatusPill(course.status)}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="inst-course-meta-mini">
                          {course.sections?.length ?? course._count?.sections ?? 0} {t('modules', 'وحدات')}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline lp-btn-sm"
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.76rem' }}
                          onClick={() => startEditingCourse(course)}
                        >
                          {t('Edit Course', 'تعديل الدورة')}
                        </button>
                      </div>
                    </div>
                    <CourseCard course={course} />
                  </div>
                ))}
              </div>
            )}

            <div className="learner-rail" style={{ marginTop: '2.75rem' }}>
              <div className="learner-rail-head">
                <h3>{t('Trending across CODLY', 'الدورات الرائجة على كودلي')}</h3>
                <Link to="/courses" className="learner-text-link">
                  {t('Browse catalog', 'تصفح الكتالوج')} <ArrowRight size={14} />
                </Link>
              </div>
              <div className="home-courses-grid">
                {trendingCourses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </div>
          </>
        )}

        {/* TAB 2: CREATE COURSE STUDIO */}
        {section === 'create' && (
          <div className="inst-create-studio">
            <div className="inst-create-header">
              <span className="inst-create-kicker">
                <Sparkles size={14} /> {t('CODLY Course Authoring Studio', 'استوديو إنشاء الدورات في كودلي')}
              </span>
              <h2>{t('Create & Publish a Complete Course', 'إنشاء ونشر دورة تدريبية متكاملة')}</h2>
              <p>
                {t(
                  'Fill in every section displayed on the CODLY course page — details, pricing, learning outcomes, and curriculum modules. See the live course card preview on the right and submit for instant admin review.',
                  'أدخل جميع البيانات التي تظهر في صفحة الدورة — التفاصيل، السعر، مخرجات التعلم، والوحدات والدروس. شاهد المعاينة المباشرة على اليمين ثم أرسلها لمراجعة الإدارة.'
                )}
              </p>
            </div>

            {formError && (
              <div className="auth-error-banner" role="alert" style={{ marginBottom: '1rem' }}>
                {formError}
              </div>
            )}

            <div className="inst-create-layout">
              {/* Left Column: Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createCourseMutation.mutate();
                }}
                className="inst-create-form"
              >
                {/* Block 1: Course Identity & Descriptions */}
                <div className="card inst-form-block">
                  <div className="inst-form-block-head">
                    <span className="inst-step-num">01</span>
                    <div>
                      <h3>{t('Course Identity & Descriptions', 'بيانات الدورة والوصف')}</h3>
                      <p>{t('Shown on course cards, search results, and the single course hero.', 'تظهر على بطاقة الدورة وفي نتائج البحث وصفحة الدورة التفصيلية.')}</p>
                    </div>
                  </div>

                  <div className="grid-2">
                    <div>
                      <label className="courses-filter-label" htmlFor="course-title-en">
                        {t('Course Title (English) *', 'عنوان الدورة بالإنجليزية *')}
                      </label>
                      <input
                        id="course-title-en"
                        className="input"
                        required
                        minLength={3}
                        placeholder="e.g., Full-Stack TypeScript & AI Agents Bootcamp"
                        value={courseForm.titleEn}
                        onChange={(e) => setCourseForm({ ...courseForm, titleEn: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="courses-filter-label" htmlFor="course-title-ar">
                        {t('Course Title (Arabic)', 'عنوان الدورة بالعربية')}
                      </label>
                      <input
                        id="course-title-ar"
                        className="input"
                        placeholder="مثال: معسكر TypeScript ووكلاء الذكاء الاصطناعي الشامل"
                        value={courseForm.titleAr}
                        onChange={(e) => setCourseForm({ ...courseForm, titleAr: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid-2">
                    <div>
                      <label className="courses-filter-label" htmlFor="course-subtitle-en">
                        {t('Short Subtitle (English) *', 'الوصف المختصر بالإنجليزية *')}
                      </label>
                      <input
                        id="course-subtitle-en"
                        className="input"
                        required
                        placeholder="One-line pitch of what students will build and master"
                        value={courseForm.subtitleEn}
                        onChange={(e) => setCourseForm({ ...courseForm, subtitleEn: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="courses-filter-label" htmlFor="course-subtitle-ar">
                        {t('Short Subtitle (Arabic)', 'الوصف المختصر بالعربية')}
                      </label>
                      <input
                        id="course-subtitle-ar"
                        className="input"
                        placeholder="ملخص قصير من سطر واحد لما سيتقنه الطالب في الدورة"
                        value={courseForm.subtitleAr}
                        onChange={(e) => setCourseForm({ ...courseForm, subtitleAr: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid-2">
                    <div>
                      <label className="courses-filter-label" htmlFor="course-desc-en">
                        {t('Full Course Description (English) *', 'الوصف الكامل للدورة بالإنجليزية *')}
                      </label>
                      <textarea
                        id="course-desc-en"
                        className="textarea"
                        rows={4}
                        required
                        placeholder="Explain the projects, architecture, tools, and real-world skills covered..."
                        value={courseForm.descriptionEn}
                        onChange={(e) => setCourseForm({ ...courseForm, descriptionEn: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="courses-filter-label" htmlFor="course-desc-ar">
                        {t('Full Course Description (Arabic)', 'الوصف الكامل للدورة بالعربية')}
                      </label>
                      <textarea
                        id="course-desc-ar"
                        className="textarea"
                        rows={4}
                        placeholder="اشرح المشاريع والأدوات والمهارات العملية التي سيحصل عليها المتعلم..."
                        value={courseForm.descriptionAr}
                        onChange={(e) => setCourseForm({ ...courseForm, descriptionAr: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Course Cover Image Upload */}
                  <div style={{ marginTop: '1rem', padding: '0.85rem', borderRadius: '12px', border: '1px dashed var(--border)', background: 'var(--surface-2)' }}>
                    <label className="courses-filter-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
                      {t('Course Cover Image (Upload or URL)', 'صورة غلاف الدورة (رفع من الجهاز أو رابط)')}
                    </label>
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <label className="btn btn-outline lp-btn-sm" style={{ cursor: 'pointer' }}>
                        <Plus size={14} /> {t('Upload Course Image', 'رفع صورة الدورة')}
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) =>
                            handleFileUpload(e.target.files?.[0], 5, (dataUrl) => {
                              setCourseForm((prev) => ({ ...prev, thumbnailUrl: dataUrl }));
                              showToast(t('Course image uploaded!', 'تم رفع صورة الدورة!'));
                            })
                          }
                        />
                      </label>
                      <input
                        className="input"
                        style={{ flex: '1 1 220px' }}
                        placeholder={t('Or paste image URL (https://...)', 'أو الصق رابط الصورة (https://...)')}
                        value={courseForm.thumbnailUrl}
                        onChange={(e) => setCourseForm({ ...courseForm, thumbnailUrl: e.target.value })}
                      />
                      {courseForm.thumbnailUrl && (
                        <img
                          src={courseForm.thumbnailUrl}
                          alt="Course preview"
                          style={{ width: '72px', height: '42px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border)' }}
                        />
                      )}
                    </div>
                  </div>

                </div>

                {/* Block 2: Category, Difficulty & Pricing */}
                <div className="card inst-form-block">
                  <div className="inst-form-block-head">
                    <span className="inst-step-num">02</span>
                    <div>
                      <h3>{t('Category, Difficulty & Pricing', 'التصنيف والمستوى والتسعير')}</h3>
                      <p>{t('Controls catalog filtering, level badges, and checkout pricing.', 'تتحكم في تصفية الكتالوج وشارات المستوى وسعر الاشتراك.')}</p>
                    </div>
                  </div>

                  <div className="grid-2">
                    <div>
                      <label className="courses-filter-label" htmlFor="course-category">
                        {t('Category *', 'التصنيف *')}
                      </label>
                      <select
                        id="course-category"
                        className="select"
                        value={courseForm.categoryId}
                        onChange={(e) => setCourseForm({ ...courseForm, categoryId: e.target.value })}
                      >
                        {categories.map((cat: Record<string, any>) => (
                          <option key={cat.id} value={cat.id}>
                            {lang === 'ar' ? cat.nameAr : cat.nameEn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="courses-filter-label" htmlFor="course-level">
                        {t('Difficulty Level *', 'مستوى الدورة *')}
                      </label>
                      <select
                        id="course-level"
                        className="select"
                        value={courseForm.level}
                        onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
                      >
                        <option value="BEGINNER">{t('Beginner', 'مبتدئ')}</option>
                        <option value="INTERMEDIATE">{t('Intermediate', 'متوسط')}</option>
                        <option value="ADVANCED">{t('Advanced', 'متقدم')}</option>
                        <option value="KIDS">{t('Kids & Teens', 'الأطفال والناشئين')}</option>
                      </select>
                    </div>
                  </div>

                  {/* Free vs Paid Toggle */}
                  <label className="inst-free-toggle" style={{ marginTop: '0.75rem' }}>
                    <input
                      type="checkbox"
                      checked={courseForm.isFree}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          isFree: e.target.checked,
                          price: e.target.checked ? '0' : courseForm.price === '0' ? '49' : courseForm.price,
                          discountPrice: e.target.checked ? '' : courseForm.discountPrice,
                        })
                      }
                    />
                    <span>{t('Offer this course for free ($0)', 'اجعل هذه الدورة مجانية بالكامل ($0)')}</span>
                  </label>

                  {!courseForm.isFree && (
                    <>
                      <div className="grid-2" style={{ marginTop: '0.75rem' }}>
                        <div>
                          <label className="courses-filter-label" htmlFor="course-price">
                            {t('Regular Price (USD) *', 'السعر الأساسي ($) *')}
                          </label>
                          <input
                            id="course-price"
                            className="input"
                            type="number"
                            min="1"
                            step="1"
                            required
                            value={courseForm.price}
                            onChange={(e) => setCourseForm({ ...courseForm, price: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="courses-filter-label" htmlFor="course-discount">
                            {t('Discount / Promo Price (USD — Optional)', 'سعر الخصم ($ — اختياري)')}
                          </label>
                          <input
                            id="course-discount"
                            className="input"
                            type="number"
                            min="1"
                            step="1"
                            placeholder={t('e.g., 39 (lower than regular price)', 'مثال: 39 (أقل من السعر الأساسي)')}
                            value={courseForm.discountPrice}
                            onChange={(e) => setCourseForm({ ...courseForm, discountPrice: e.target.value })}
                          />
                        </div>
                      </div>

                      {/* Quick Price Preset Pills */}
                      <div className="inst-preset-row">
                        <span className="inst-preset-label">{t('Quick Presets:', 'أسعار سريعة:')}</span>
                        {PRICE_PRESETS.filter((p) => p > 0).map((p) => (
                          <button
                            key={p}
                            type="button"
                            className={`inst-preset-pill${courseForm.price === String(p) ? ' is-active' : ''}`}
                            onClick={() =>
                              setCourseForm({
                                ...courseForm,
                                price: String(p),
                                discountPrice: String(Math.max(1, Math.round(p * 0.75))),
                              })
                            }
                          >
                            ${p}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Block 3: What You'll Learn (Learning Objectives) */}
                <div className="card inst-form-block">
                  <div className="inst-form-block-head inst-head-between">
                    <div className="inst-form-block-left">
                      <span className="inst-step-num">03</span>
                      <div>
                        <h3>
                          <ListChecks size={17} style={{ verticalAlign: 'middle' }} />{' '}
                          {t("What Students Will Learn (Learning Objectives)", 'مخرجات التعلم (ماذا سيتعلم الطالب؟)')}
                        </h3>
                        <p>{t('Displayed in the "What you will learn" checklist box on the course page.', 'تظهر في صندوق "ماذا ستتعلم" في صفحة الدورة.')}</p>
                      </div>
                    </div>
                    <button type="button" className="btn btn-outline lp-btn-sm" onClick={() => addObjective()}>
                      <Plus size={14} /> {t('Add Objective', 'إضافة هدف')}
                    </button>
                  </div>

                  <div className="inst-repeat-list">
                    {objectives.map((obj, idx) => (
                      <div key={obj.id} className="inst-objective-row">
                        <span className="inst-row-idx">{idx + 1}</span>
                        <input
                          className="input"
                          placeholder={t(`Learning outcome #${idx + 1} (English)`, `هدف التعلم #${idx + 1} (بالإنجليزية)`)}
                          value={obj.en}
                          onChange={(e) => updateObjective(obj.id, 'en', e.target.value)}
                        />
                        <input
                          className="input"
                          placeholder={t(`Learning outcome #${idx + 1} (Arabic)`, `هدف التعلم #${idx + 1} (بالعربية)`)}
                          value={obj.ar}
                          onChange={(e) => updateObjective(obj.id, 'ar', e.target.value)}
                        />
                        <button
                          type="button"
                          className="inst-icon-remove"
                          aria-label={t('Remove objective', 'حذف الهدف')}
                          disabled={objectives.length === 1}
                          onClick={() => removeObjective(obj.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Objective Templates Shortcuts */}
                  <div className="inst-preset-row" style={{ marginTop: '0.9rem' }}>
                    <span className="inst-preset-label">{t('Suggested Templates:', 'نماذج مقترحة:')}</span>
                    {OBJECTIVE_TEMPLATES.map((tmpl, tIdx) => (
                      <button
                        key={tIdx}
                        type="button"
                        className="inst-preset-pill"
                        onClick={() => addObjective(tmpl)}
                      >
                        + {lang === 'ar' ? tmpl.ar : tmpl.en}
                      </button>
                    ))}
                  </div>

                </div>

                {/* Block 4: Curriculum Builder (Modules & Lessons) */}
                <div className="card inst-form-block">
                  <div className="inst-form-block-head inst-head-between">
                    <div className="inst-form-block-left">
                      <span className="inst-step-num">04</span>
                      <div>
                        <h3>
                          <Layers size={17} style={{ verticalAlign: 'middle' }} />{' '}
                          {t('Course Curriculum (Modules & Lessons)', 'المنهج الدراسي (الوحدات والدروس)')}
                        </h3>
                        <p>
                          {t(
                            'Build the interactive modules and lessons accordion shown on the single course page.',
                            'أنشئ الوحدات والدروس التي تظهر في قسم المنهج الدراسي بصفحة الدورة.'
                          )}
                        </p>
                      </div>
                    </div>
                    <button type="button" className="btn btn-outline lp-btn-sm" onClick={addModule}>
                      <Plus size={14} /> {t('Add Module', 'إضافة وحدة')}
                    </button>
                  </div>

                  <div className="inst-modules-stack">
                    {curriculum.map((sec, secIdx) => (
                      <div key={sec.id} className="inst-module-box">
                        <div className="inst-module-box-head">
                          <span className="inst-module-badge">
                            {t(`Module 0${secIdx + 1}`, `الوحدة 0${secIdx + 1}`)}
                          </span>
                          <div className="inst-module-title-grid">
                            <input
                              className="input"
                              placeholder={t('Module Title (English) *', 'عنوان الوحدة بالإنجليزية *')}
                              value={sec.titleEn}
                              onChange={(e) => updateModule(sec.id, 'titleEn', e.target.value)}
                            />
                            <input
                              className="input"
                              placeholder={t('Module Title (Arabic)', 'عنوان الوحدة بالعربية')}
                              value={sec.titleAr}
                              onChange={(e) => updateModule(sec.id, 'titleAr', e.target.value)}
                            />
                          </div>
                          <button
                            type="button"
                            className="inst-icon-remove"
                            aria-label={t('Remove module', 'حذف الوحدة')}
                            disabled={curriculum.length === 1}
                            onClick={() => removeModule(sec.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <div className="inst-lessons-stack">
                          {sec.lessons.map((les, lesIdx) => (
                            <div key={les.id} className="inst-lesson-builder-row">
                              <span className="inst-lesson-num">
                                {secIdx + 1}.{lesIdx + 1}
                              </span>
                              <input
                                className="input"
                                placeholder={t('Lesson Title (English)', 'عنوان الدرس بالإنجليزية')}
                                value={les.titleEn}
                                onChange={(e) => updateLesson(sec.id, les.id, { titleEn: e.target.value })}
                              />
                              <input
                                className="input"
                                placeholder={t('Lesson Title (Arabic)', 'عنوان الدرس بالعربية')}
                                value={les.titleAr}
                                onChange={(e) => updateLesson(sec.id, les.id, { titleAr: e.target.value })}
                              />
                              <select
                                className="select inst-lesson-type-sel"
                                value={les.type}
                                onChange={(e) =>
                                  updateLesson(sec.id, les.id, {
                                    type: e.target.value as 'VIDEO' | 'CODING' | 'TEXT',
                                  })
                                }
                              >
                                <option value="VIDEO">{t('Video', 'فيديو')}</option>
                                <option value="CODING">{t('Coding Lab', 'مختبر برمجي')}</option>
                                <option value="TEXT">{t('Article', 'قراءة')}</option>
                              </select>
                              <input
                                className="input inst-lesson-dur-in"
                                type="number"
                                min="1"
                                max="240"
                                title={t('Duration in minutes', 'المدة بالدقائق')}
                                value={les.durationMinutes}
                                onChange={(e) => updateLesson(sec.id, les.id, { durationMinutes: e.target.value })}
                              />
                              <label className="inst-preview-check" title={t('Allow free preview', 'معاينة مجانية')}>
                                <input
                                  type="checkbox"
                                  checked={les.isFreePreview}
                                  onChange={(e) => updateLesson(sec.id, les.id, { isFreePreview: e.target.checked })}
                                />
                                <span>{t('Free', 'معاينة')}</span>
                              </label>
                              <label className="btn btn-outline lp-btn-sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }} title={t('Upload Video for this lesson', 'رفع فيديو لهذا الدرس')}>
                                <Video size={13} /> {les.videoUrl ? t('Video Ready ✓', 'تم الرفع ✓') : t('Upload Video', 'رفع فيديو')}
                                <input
                                  type="file"
                                  accept="video/*"
                                  style={{ display: 'none' }}
                                  onChange={(e) =>
                                    handleFileUpload(e.target.files?.[0], 18, (dataUrl, fileName) => {
                                      updateLesson(sec.id, les.id, { videoUrl: dataUrl, videoName: fileName });
                                      showToast(t(`Video "${fileName}" attached!`, `تم إرفاق الفيديو "${fileName}"!`));
                                    })
                                  }
                                />
                              </label>
                              <button
                                type="button"
                                className="inst-icon-remove"
                                aria-label={t('Remove lesson', 'حذف الدرس')}
                                disabled={sec.lessons.length === 1}
                                onClick={() => removeLesson(sec.id, les.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            className="inst-add-lesson-btn"
                            onClick={() => addLesson(sec.id)}
                          >
                            <Plus size={14} /> {t('Add Lesson to Module', 'إضافة درس للوحدة')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Course PDFs Attachment Bar */}
                  <div style={{ marginTop: '1.1rem', padding: '0.9rem', borderRadius: '12px', border: '1px dashed var(--border)', background: 'var(--surface-2)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <div>
                        <strong style={{ fontSize: '0.9rem' }}>{t('Course PDFs & Study Handouts', 'ملفات PDF والمذكرات التعليمية للدورة')}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                          {t('Attach PDF workbooks, slides, or cheat sheets directly to this course.', 'أرفق ملفات PDF أو شرائح الشرح مباشرة مع الدورة.')}
                        </div>
                      </div>
                      <label className="btn btn-outline lp-btn-sm" style={{ cursor: 'pointer' }}>
                        <Plus size={14} /> {t('Add Course PDF', 'إضافة ملف PDF للدورة')}
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          style={{ display: 'none' }}
                          onChange={(e) =>
                            handleFileUpload(e.target.files?.[0], 10, (dataUrl, fileName) => {
                              setCoursePdfs((prev) => [...prev, { id: `pdf-${Date.now()}`, title: fileName, url: dataUrl }]);
                              showToast(t(`PDF "${fileName}" added!`, `تمت إضافة ملف "${fileName}"!`));
                            })
                          }
                        />
                      </label>
                    </div>
                    {coursePdfs.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
                        {coursePdfs.map((pdf) => (
                          <span key={pdf.id} className="badge badge-cyan" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.35rem 0.65rem' }}>
                            {pdf.title}
                            <button
                              type="button"
                              onClick={() => setCoursePdfs((prev) => prev.filter((x) => x.id !== pdf.id))}
                              style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 800 }}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit Actions Bar */}
                <div className="inst-submit-bar card">
                  <div className="inst-approval-note">
                    <Clock size={20} color="#D97706" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <strong>{t('Admin Review & Live Publishing Workflow', 'مسار المراجعة والاعتماد الفوري')}</strong>
                      <p>
                        {t(
                          'Saving submits your course to the CODLY database with "Pending Approval" status. Administrators can review the curriculum and approve it — making it live immediately on the catalog.',
                          'عند الحفظ، يتم إرسال دورتك لقاعدة البيانات بحالة "بانتظار الموافقة". تتم مراجعتها ونشرها مباشرة لتظهر للطلاب في الكتالوج العام.'
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="inst-submit-actions">
                    <button type="button" className="btn btn-outline" onClick={() => setSection('courses')}>
                      {t('Cancel', 'إلغاء')}
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={createCourseMutation.isPending}>
                      {createCourseMutation.isPending
                        ? t('Saving course...', 'جاري حفظ الدورة...')
                        : t('Save & Submit for Approval', 'حفظ وإرسال لموافقة الإدارة')}
                    </button>
                  </div>

                </div>
              </form>

              {/* Right Column: Sticky Live Preview */}
              <aside className="inst-create-preview-col">
                <div className="inst-preview-card">
                  <div className="inst-preview-card-head">
                    <h4>{t('Live Catalog Preview', 'معاينة بطاقة الدورة')}</h4>
                    <span className="inst-live-tag">
                      <Sparkles size={11} /> {t('REAL-TIME', 'مباشر')}
                    </span>
                  </div>

                  {/* Render the untouched unified CourseCard live! */}
                  <CourseCard course={previewCourse} />

                  <div className="inst-preview-meta-metrics">
                    <div className="inst-preview-metric-box">
                      <strong>{previewCourse.durationHours}h</strong>
                      <span>{t('Total Length', 'إجمالي المدة')}</span>
                    </div>
                    <div className="inst-preview-metric-box">
                      <strong>{curriculum.length}</strong>
                      <span>{t('Modules', 'وحدات')}</span>
                    </div>
                    <div className="inst-preview-metric-box">
                      <strong>{previewCourse.totalLessons}</strong>
                      <span>{t('Lessons', 'دروس')}</span>
                    </div>
                  </div>

                </div>

                <div className="card" style={{ padding: '1.25rem', borderRadius: '16px' }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', fontWeight: 700 }}>
                    💡 {t('Authoring Tip for Instructors', 'نصيحة تعليمية للمدرب')}
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--muted)', lineHeight: 1.55 }}>
                    {t(
                      'Courses with at least 2 hands-on coding labs and 1 free preview lesson achieve 3.4x higher learner completion rates.',
                      'الدورات التي تحتوي على مختبرين برمجيات تطبيقيين على الأقل ودرس معاينة مجاني تحقق معدل إكمال أعلى بـ 3.4 أضعاف.'
                    )}
                  </p>
                </div>
              </aside>
            </div>
          </div>
        )}

        {/* TAB 3: STUDENT ASSIGNMENT GRADING QUEUE */}
        {section === 'grading' && (
          <div className="grading-queue-studio">
            <div className="learner-section-head">
              <div>
                <h2>{t('Student Assignment Grading Queue', 'قائمة تقييم واجبات ومشاريع الطلاب')}</h2>
                <p style={{ margin: '0.25rem 0 0', color: 'var(--muted)', fontSize: '0.9rem' }}>
                  {t(
                    'Review submitted capstone projects and milestone code repositories, grade with rubrics, and provide feedback directly to students.',
                    'راجع مشاريع الطلاب وروابط الأكواد المرفوعة على GitHub، وقيّمها بالدرجات والملاحظات التشجيعية مباشرة.'
                  )}
                </p>
              </div>
            </div>

            {/* KPI Metric Strip */}
            <div className="grading-kpi-grid">
              <div className="grading-kpi-box">
                <div className="grading-kpi-top">
                  <span>{t('Pending Reviews', 'واجبات بانتظار التقييم')}</span>
                  <Clock size={16} color="#F59E0B" />
                </div>
                <div className="grading-kpi-val" style={{ color: '#F59E0B' }}>
                  {pendingSubmissions.length}
                </div>
                <div className="grading-kpi-sub">{t('Requires your feedback', 'تتطلب تقييمك وملاحظاتك')}</div>
              </div>

              <div className="grading-kpi-box">
                <div className="grading-kpi-top">
                  <span>{t('Graded Submissions', 'واجبات تم تقييمها')}</span>
                  <CheckCircle2 size={16} color="#10B981" />
                </div>
                <div className="grading-kpi-val" style={{ color: '#10B981' }}>
                  {data?.stats?.totalGraded ?? gradedSubmissions.length}
                </div>
                <div className="grading-kpi-sub">{t('Across all your courses', 'في جميع دوراتك التدريبية')}</div>
              </div>

              <div className="grading-kpi-box">
                <div className="grading-kpi-top">
                  <span>{t('Average Score', 'متوسط درجات الطلاب')}</span>
                  <Award size={16} color="#4F46E5" />
                </div>
                <div className="grading-kpi-val" style={{ color: '#4F46E5' }}>
                  92.4%
                </div>
                <div className="grading-kpi-sub">{t('High student mastery', 'نسبة استيعاب عالية')}</div>
              </div>

              <div className="grading-kpi-box">
                <div className="grading-kpi-top">
                  <span>{t('Avg Turnaround', 'سرعة التقييم')}</span>
                  <ZapIcon size={16} color="#0EA5E9" />
                </div>
                <div className="grading-kpi-val" style={{ color: '#0EA5E9' }}>
                  1.2 {t('days', 'يوم')}
                </div>
                <div className="grading-kpi-sub">{t('Faster than 94% of faculty', 'أسرع من 94% من المدربين')}</div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="grading-filter-bar">
              <div className="grading-tabs">
                <button
                  type="button"
                  className={`grading-tab-btn${gradingTab === 'pending' ? ' is-active' : ''}`}
                  onClick={() => setGradingTab('pending')}
                >
                  {t('Pending Review', 'بانتظار التقييم')} ({pendingSubmissions.length})
                </button>
                <button
                  type="button"
                  className={`grading-tab-btn${gradingTab === 'graded' ? ' is-active' : ''}`}
                  onClick={() => setGradingTab('graded')}
                >
                  {t('Graded History', 'سجل التقييمات')}
                </button>
                <button
                  type="button"
                  className={`grading-tab-btn${gradingTab === 'all' ? ' is-active' : ''}`}
                  onClick={() => setGradingTab('all')}
                >
                  {t('All Submissions', 'كل التسليمات')}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end' }}>
                <div className="grading-search-wrap">
                  <Search size={15} color="var(--muted)" />
                  <input
                    className="input"
                    placeholder={t('Search student or assignment...', 'ابحث عن طالب أو اسم الواجب...')}
                    value={gradingSearch}
                    onChange={(e) => setGradingSearch(e.target.value)}
                    style={{ padding: '0.45rem 0.75rem', fontSize: '0.85rem' }}
                  />
                </div>

                <select
                  className="select"
                  value={gradingCourseFilter}
                  onChange={(e) => setGradingCourseFilter(e.target.value)}
                  style={{ width: 'auto', padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
                >
                  <option value="ALL">{t('All Courses', 'جميع الدورات')}</option>
                  {myCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.titleAr : c.titleEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Submissions List */}
            {filteredSubmissions.length === 0 ? (
              <div className="grading-empty-card">
                <CheckCircle2 size={42} color="#10B981" />
                <h3>{t('All caught up! Zero pending submissions.', 'رائع! تم تقييم جميع واجبات الطلاب بالكامل.')}</h3>
                <p>
                  {t(
                    'When students enrolled in your courses submit new capstone projects or assignments, they will appear here automatically for review and grading.',
                    'عندما يرسل الطلاب المسجلون في دوراتك مشاريع جديدة أو واجبات برمجية، ستظهر هنا تلقائياً لتقييمها.'
                  )}
                </p>
              </div>
            ) : (
              <div className="grading-cards-stack">
                {filteredSubmissions.map((sub: Record<string, any>) => {
                  const currentInput = gradeInputs[sub.id] || { score: '95', feedback: '' };
                  const badge = getGradeBadge(currentInput.score);
                  const studentName = sub.user?.profile?.displayName || 'CODLY Student';
                  const studentInitials = (
                    `${sub.user?.profile?.firstName?.[0] || ''}${sub.user?.profile?.lastName?.[0] || ''}` ||
                    studentName.slice(0, 2)
                  ).toUpperCase();

                  return (
                    <div key={sub.id} className="grading-card">
                      {/* Student & Course Header */}
                      <div className="grading-card-head">
                        <div className="grading-student-row">
                          <div className="grading-avatar">{studentInitials}</div>
                          <div className="grading-student-info">
                            <strong>{studentName}</strong>
                            <span>
                              {sub.user?.email} • {t('Submitted', 'تم الإرسال')} {new Date(sub.submittedAt || Date.now()).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        <div className="grading-course-badge-row">
                          <span className="badge badge-purple">
                            {lang === 'ar' ? sub.assignment?.course?.titleAr : sub.assignment?.course?.titleEn}
                          </span>
                          <span className="badge badge-amber">{t('PENDING REVIEW', 'بانتظار التقييم')}</span>
                        </div>
                      </div>

                      {/* Details & Evaluation Grid */}
                      <div className="grading-details-grid">
                        {/* Artifact & Student notes */}
                        <div className="grading-artifact-box">
                          <div className="grading-artifact-title">
                            <FileCode size={14} style={{ verticalAlign: 'middle', marginInlineEnd: '4px' }} />
                            {lang === 'ar' ? sub.assignment?.titleAr : sub.assignment?.titleEn}
                          </div>

                          <div style={{ fontSize: '0.84rem', color: 'var(--muted)', lineHeight: 1.5 }}>
                            {sub.assignment?.instructions || t('Complete all requirements and submit repository link.', 'أكمل كافة المتطلبات وارفع رابط المشروع.')}
                          </div>

                          {sub.repoOrLinkUrl && (
                            <a
                              href={sub.repoOrLinkUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="grading-repo-link"
                            >
                              <Github size={16} />
                              <span>{sub.repoOrLinkUrl}</span>
                              <ExternalLink size={14} style={{ marginInlineStart: 'auto' }} />
                            </a>
                          )}

                          {sub.notes && (
                            <div>
                              <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 700, marginBottom: '0.3rem' }}>
                                {t('Student Notes:', 'ملاحظات الطالب:')}
                              </div>
                              <p className="grading-student-notes">"{sub.notes}"</p>
                            </div>
                          )}
                        </div>

                        {/* Interactive Evaluation Form */}
                        <div className="grading-eval-panel">
                          <div className="grading-score-row">
                            <label style={{ fontSize: '0.84rem', fontWeight: 700 }}>{t('Score:', 'الدرجة:')}</label>
                            <div className="grading-score-input-wrap">
                              <input
                                className="input"
                                type="number"
                                min="0"
                                max={sub.assignment?.maxScore || 100}
                                value={currentInput.score}
                                onChange={(e) =>
                                  setGradeInputs({
                                    ...gradeInputs,
                                    [sub.id]: { score: e.target.value, feedback: currentInput.feedback },
                                  })
                                }
                              />
                              <span className="grading-max-score">/ {sub.assignment?.maxScore || 100}</span>
                            </div>

                            <span className={`grading-letter-badge ${badge.cls}`}>
                              <Award size={13} /> {badge.letter} · {lang === 'ar' ? badge.labelAr : badge.labelEn}
                            </span>
                          </div>

                          {/* Quick Feedback Chips */}
                          <div className="grading-quick-chips">
                            {QUICK_FEEDBACK_CHIPS.map((chip, cIdx) => (
                              <button
                                key={cIdx}
                                type="button"
                                className="grading-chip"
                                onClick={() =>
                                  setGradeInputs({
                                    ...gradeInputs,
                                    [sub.id]: {
                                      score: currentInput.score,
                                      feedback: currentInput.feedback ? `${currentInput.feedback} ${chip}` : chip,
                                    },
                                  })
                                }
                              >
                                + {chip}
                              </button>
                            ))}
                          </div>

                          <textarea
                            className="textarea"
                            rows={3}
                            placeholder={t('Write instructor feedback for the student...', 'اكتب ملاحظاتك وتوجيهاتك للطالب...')}
                            value={currentInput.feedback}
                            onChange={(e) =>
                              setGradeInputs({
                                ...gradeInputs,
                                [sub.id]: { score: currentInput.score, feedback: e.target.value },
                              })
                            }
                          />

                          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                            <button
                              type="button"
                              className="btn btn-mint"
                              disabled={gradeMutation.isPending}
                              onClick={() => gradeMutation.mutate(sub.id)}
                            >
                              <Check size={16} /> {t('Submit Grade & Notify Student', 'اعتماد الدرجة وإشعار الطالب')}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Students Who Completed Instructor Courses — Send Certificate or Congrats */}
            <div className="card" style={{ marginTop: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h3 style={{ margin: 0 }}>
                    <Award size={18} style={{ verticalAlign: 'middle', color: '#25D9C3' }} />{' '}
                    {t('Students Who Finished Your Courses', 'الطلاب الذين أتموا دوراتك')} ({completedStudentsList.length})
                  </h3>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: 'var(--muted)' }}>
                    {t('Send an official completion certificate or a personalized congratulations message.', 'أرسل شهادة إتمام رسمية أو رسالة تهنئة مخصصة للطالب.')}
                  </p>
                </div>
              </div>
              {completedStudentsList.length === 0 ? (
                <p style={{ color: 'var(--muted)', margin: 0 }}>
                  {t('No students have reached 100% completion yet.', 'لم يصل أي طالب إلى نسبة إتمام 100% بعد.')}
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {completedStudentsList.map((item: any) => {
                    const key = `${item.courseId}-${item.userId}`;
                    return (
                      <div key={key} style={{ padding: '0.85rem', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div>
                          <strong>{item.user?.profile?.displayName || item.user?.email}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                            {lang === 'ar' ? item.course?.titleAr : item.course?.titleEn} • 100% {t('Completed', 'مكتمل')}
                            {item.certificate ? ` • ${t('Cert:', 'الشهادة:')} ${item.certificate.certificateCode}` : ''}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', flex: '1 1 320px', justifyContent: 'flex-end' }}>
                          <input
                            className="input"
                            style={{ maxWidth: '240px', padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}
                            placeholder={t('Optional congrats note...', 'رسالة تهنئة اختيارية...')}
                            value={congratsMessageMap[key] || ''}
                            onChange={(e) => setCongratsMessageMap({ ...congratsMessageMap, [key]: e.target.value })}
                          />
                          <button
                            type="button"
                            className="btn btn-mint lp-btn-sm"
                            onClick={async () => {
                              await api.post(`/instructor/courses/${item.courseId}/congratulate`, {
                                userId: item.userId,
                                messageEn: congratsMessageMap[key] || undefined,
                                messageAr: congratsMessageMap[key] || undefined,
                                issueCertificate: true,
                              });
                              setCongratsMessageMap({ ...congratsMessageMap, [key]: '' });
                              queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
                              showToast(t('Certificate & Congrats message sent!', 'تم إرسال الشهادة ورسالة التهنئة للطالب!'));
                            }}
                          >
                            <Award size={14} /> {item.certificate ? t('Send Congrats', 'إرسال تهنئة') : t('Issue Cert & Congrats', 'إصدار شهادة وتهنئة')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: LIVE CLASSES */}
        {section === 'live' && (
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="card">
              <h2 style={{ marginTop: 0 }}>
                <Video size={20} style={{ verticalAlign: 'middle' }} /> {t('Schedule a Live Session', 'جدولة حصة مباشرة')}
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  scheduleLiveMutation.mutate();
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
              >
                <select
                  className="select"
                  value={liveForm.courseId}
                  onChange={(e) => setLiveForm({ ...liveForm, courseId: e.target.value })}
                >
                  {myCourses.length === 0 ? (
                    <option value="">{t('Create a course first', 'أنشئ دورة أولاً')}</option>
                  ) : (
                    myCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {lang === 'ar' ? c.titleAr : c.titleEn}
                      </option>
                    ))
                  )}
                </select>
                <input
                  className="input"
                  required
                  placeholder={t('Session Title', 'عنوان الحصة المباشرة')}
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
                <button type="submit" className="btn btn-primary" disabled={myCourses.length === 0 || scheduleLiveMutation.isPending}>
                  {t('Schedule & Notify Students', 'جدولة وإشعار الطلاب')}
                </button>
              </form>
            </div>

            <div className="card">
              <h2 style={{ marginTop: 0 }}>{t('Scheduled Live Sessions', 'الحصص المباشرة المجدولة')}</h2>
              {liveSessions.length === 0 ? (
                <p style={{ color: 'var(--muted)' }}>
                  {t('No live sessions scheduled yet.', 'لا توجد حصص مباشرة مجدولة بعد.')}
                </p>
              ) : (
                liveSessions.map((ses: Record<string, any>) => (
                  <div
                    key={ses.id}
                    style={{
                      padding: '0.9rem',
                      borderRadius: '12px',
                      border: '1px solid var(--border)',
                      marginBottom: '0.75rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                    }}
                  >
                    <div>
                      <strong>{lang === 'ar' ? ses.titleAr : ses.titleEn}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                        {new Date(ses.startsAt).toLocaleString()} • {ses.provider} • {ses._count?.attendances || 0}{' '}
                        {t('attended', 'حضور')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-outline lp-btn-sm"
                        onClick={async () => {
                          if (activeAttendanceSessionId === ses.id) {
                            setActiveAttendanceSessionId(null);
                            return;
                          }
                          try {
                            const res = await api.get(`/instructor/live-sessions/${ses.id}/attendance`);
                            const map: Record<string, 'PRESENT' | 'ABSENT' | 'LATE'> = {};
                            for (const r of res.data.roster || []) {
                              map[r.userId] = r.status === 'ABSENT' || r.status === 'LATE' ? r.status : 'PRESENT';
                            }
                            setAttendanceMap(map);
                            setActiveAttendanceSessionId(ses.id);
                          } catch {
                            showToast(t('Could not load attendance roster', 'تعذر تحميل كشف الحضور'));
                          }
                        }}
                      >
                        {t('Attendance Roster', 'كشف الحضور')}
                      </button>
                      <a href={ses.meetingUrl} target="_blank" rel="noreferrer" className="btn btn-outline lp-btn-sm">
                        {t('Launch', 'انضمام')}
                      </a>
                    </div>
                  </div>
                ))
              )}

              {activeAttendanceSessionId && (
                <div style={{ marginTop: '1rem', padding: '1rem', borderRadius: '12px', border: '1px solid var(--primary)', background: 'var(--surface-2)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <strong>{t('Mark Student Attendance', 'تسجيل حضور وغياب الطلاب')}</strong>
                    <button
                      type="button"
                      className="btn btn-primary lp-btn-sm"
                      onClick={async () => {
                        const records = Object.entries(attendanceMap).map(([userId, status]) => ({ userId, status }));
                        await api.post(`/instructor/live-sessions/${activeAttendanceSessionId}/attendance`, { records });
                        queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
                        showToast(t('Attendance saved & eligibility checked!', 'تم حفظ الحضور والتحقق من استحقاق الشهادة!'));
                      }}
                    >
                      {t('Save Attendance', 'حفظ الحضور')}
                    </button>
                  </div>
                  {Object.keys(attendanceMap).length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--muted)' }}>
                      {t('No students enrolled in this course yet.', 'لا يوجد طلاب مسجلون في هذه الدورة بعد.')}
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {studentEnrollments
                        .filter((e) => attendanceMap[e.userId])
                        .map((enr) => (
                          <div key={enr.userId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ fontSize: '0.88rem' }}>{enr.user?.profile?.displayName || enr.user?.email}</span>
                            <select
                              className="select"
                              style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.82rem' }}
                              value={attendanceMap[enr.userId] || 'PRESENT'}
                              onChange={(e) =>
                                setAttendanceMap((prev) => ({
                                  ...prev,
                                  [enr.userId]: e.target.value as 'PRESENT' | 'ABSENT' | 'LATE',
                                }))
                              }
                            >
                              <option value="PRESENT">{t('Present', 'حاضر')}</option>
                              <option value="LATE">{t('Late', 'متأخر')}</option>
                              <option value="ABSENT">{t('Absent', 'غائب')}</option>
                            </select>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: QUIZZES, ASSIGNMENTS & MATERIALS */}
        {section === 'assessments' && (
          <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
            <div className="card">
              <h2 style={{ marginTop: 0 }}>{t('Create Assignment', 'إنشاء واجب جديد')}</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!assignmentForm.courseId || !assignmentForm.titleEn) return;
                  try {
                    await api.post(`/instructor/courses/${assignmentForm.courseId}/assignments`, {
                      titleEn: assignmentForm.titleEn,
                      titleAr: assignmentForm.titleAr || assignmentForm.titleEn,
                      instructions: assignmentForm.instructions,
                      maxScore: Number(assignmentForm.maxScore) || 100,
                      dueDate: assignmentForm.dueDate || undefined,
                    });
                    setAssignmentForm((p) => ({ ...p, titleEn: '', titleAr: '', instructions: '' }));
                    queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
                    showToast(t('Assignment created & students notified!', 'تم إنشاء الواجب وإشعار الطلاب!'));
                  } catch {
                    showToast(t('Failed to create assignment', 'تعذر إنشاء الواجب'));
                  }
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
              >
                <select
                  className="select"
                  value={assignmentForm.courseId}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, courseId: e.target.value })}
                >
                  {myCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.titleAr : c.titleEn}
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  required
                  placeholder={t('Assignment Title (EN)', 'عنوان الواجب (إنجليزي)')}
                  value={assignmentForm.titleEn}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, titleEn: e.target.value })}
                />
                <input
                  className="input"
                  placeholder={t('Assignment Title (AR)', 'عنوان الواجب (عربي)')}
                  value={assignmentForm.titleAr}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, titleAr: e.target.value })}
                />
                <textarea
                  className="textarea"
                  rows={3}
                  required
                  placeholder={t('Instructions & deliverables...', 'التعليمات والمطلوب تسليمه...')}
                  value={assignmentForm.instructions}
                  onChange={(e) => setAssignmentForm({ ...assignmentForm, instructions: e.target.value })}
                />
                <div className="grid-2">
                  <input
                    className="input"
                    type="number"
                    placeholder={t('Max Score', 'الدرجة القصوى')}
                    value={assignmentForm.maxScore}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, maxScore: e.target.value })}
                  />
                  <input
                    className="input"
                    type="date"
                    value={assignmentForm.dueDate}
                    onChange={(e) => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  {t('Publish Assignment', 'نشر الواجب')}
                </button>
              </form>
              <div style={{ marginTop: '1rem', fontSize: '0.84rem', color: 'var(--muted)' }}>
                {t('Published assignments:', 'الواجبات المنشورة:')} <strong>{assignmentsList.length}</strong>
              </div>
            </div>

            <div className="card">
              <h2 style={{ marginTop: 0 }}>{t('Create Quiz / Exam', 'إنشاء اختبار إلكتروني')}</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!quizForm.courseId || !quizForm.titleEn || !quizForm.promptEn) return;
                  try {
                    await api.post(`/instructor/courses/${quizForm.courseId}/quizzes`, {
                      titleEn: quizForm.titleEn,
                      titleAr: quizForm.titleAr || quizForm.titleEn,
                      passingScorePct: Number(quizForm.passingScorePct) || 70,
                      timeLimitMinutes: Number(quizForm.timeLimitMinutes) || 20,
                      questions: [
                        {
                          promptEn: quizForm.promptEn,
                          promptAr: quizForm.promptAr || quizForm.promptEn,
                          type: 'MCQ',
                          points: 10,
                          options: [
                            { textEn: quizForm.opt1, isCorrect: quizForm.correctIdx === 0 },
                            { textEn: quizForm.opt2, isCorrect: quizForm.correctIdx === 1 },
                            ...(quizForm.opt3 ? [{ textEn: quizForm.opt3, isCorrect: quizForm.correctIdx === 2 }] : []),
                          ],
                        },
                      ],
                    });
                    setQuizForm((p) => ({ ...p, titleEn: '', titleAr: '', promptEn: '', promptAr: '', opt1: '', opt2: '', opt3: '' }));
                    queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
                    showToast(t('Quiz published & students notified!', 'تم نشر الاختبار وإشعار الطلاب!'));
                  } catch {
                    showToast(t('Failed to create quiz', 'تعذر إنشاء الاختبار'));
                  }
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
              >
                <select
                  className="select"
                  value={quizForm.courseId}
                  onChange={(e) => setQuizForm({ ...quizForm, courseId: e.target.value })}
                >
                  {myCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.titleAr : c.titleEn}
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  required
                  placeholder={t('Quiz Title (EN)', 'عنوان الاختبار (إنجليزي)')}
                  value={quizForm.titleEn}
                  onChange={(e) => setQuizForm({ ...quizForm, titleEn: e.target.value })}
                />
                <div className="grid-2">
                  <input
                    className="input"
                    type="number"
                    placeholder={t('Pass %', 'نسبة النجاح %')}
                    value={quizForm.passingScorePct}
                    onChange={(e) => setQuizForm({ ...quizForm, passingScorePct: e.target.value })}
                  />
                  <input
                    className="input"
                    type="number"
                    placeholder={t('Minutes', 'المدة بالدقائق')}
                    value={quizForm.timeLimitMinutes}
                    onChange={(e) => setQuizForm({ ...quizForm, timeLimitMinutes: e.target.value })}
                  />
                </div>
                <input
                  className="input"
                  required
                  placeholder={t('Question Prompt', 'نص السؤال')}
                  value={quizForm.promptEn}
                  onChange={(e) => setQuizForm({ ...quizForm, promptEn: e.target.value })}
                />
                <input
                  className="input"
                  required
                  placeholder={t('Option 1', 'الخيار الأول')}
                  value={quizForm.opt1}
                  onChange={(e) => setQuizForm({ ...quizForm, opt1: e.target.value })}
                />
                <input
                  className="input"
                  required
                  placeholder={t('Option 2', 'الخيار الثاني')}
                  value={quizForm.opt2}
                  onChange={(e) => setQuizForm({ ...quizForm, opt2: e.target.value })}
                />
                <input
                  className="input"
                  placeholder={t('Option 3 (Optional)', 'الخيار الثالث (اختياري)')}
                  value={quizForm.opt3}
                  onChange={(e) => setQuizForm({ ...quizForm, opt3: e.target.value })}
                />
                <select
                  className="select"
                  value={quizForm.correctIdx}
                  onChange={(e) => setQuizForm({ ...quizForm, correctIdx: Number(e.target.value) })}
                >
                  <option value={0}>{t('Correct: Option 1', 'الإجابة الصحيحة: الخيار الأول')}</option>
                  <option value={1}>{t('Correct: Option 2', 'الإجابة الصحيحة: الخيار الثاني')}</option>
                  <option value={2}>{t('Correct: Option 3', 'الإجابة الصحيحة: الخيار الثالث')}</option>
                </select>
                <button type="submit" className="btn btn-primary">
                  {t('Publish Quiz', 'نشر الاختبار')}
                </button>
              </form>
              <div style={{ marginTop: '1rem', fontSize: '0.84rem', color: 'var(--muted)' }}>
                {t('Active quizzes:', 'الاختبارات النشطة:')} <strong>{quizzesList.length}</strong>
              </div>
            </div>

            <div className="card">
              <h2 style={{ marginTop: 0 }}>{t('Upload Videos & PDF Files', 'رفع الفيديوهات والملفات')}</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!resourceForm.lessonId || !resourceForm.title || !resourceForm.url) return;
                  try {
                    await api.post(`/instructor/lessons/${resourceForm.lessonId}/resources`, {
                      title: resourceForm.title,
                      url: resourceForm.url,
                      type: resourceForm.type,
                    });
                    setResourceForm((p) => ({ ...p, title: '', url: '' }));
                    queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
                    showToast(t('Material attached to lesson!', 'تم إرفاق الملف بالدرس بنجاح!'));
                  } catch {
                    showToast(t('Failed to attach material', 'تعذر إرفاق الملف'));
                  }
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
              >
                <select
                  className="select"
                  value={resourceForm.lessonId}
                  onChange={(e) => setResourceForm({ ...resourceForm, lessonId: e.target.value })}
                >
                  {myCourses.flatMap((c) =>
                    (c.sections || []).flatMap((sec: any) =>
                      (sec.lessons || []).map((les: any) => (
                        <option key={les.id} value={les.id}>
                          {(lang === 'ar' ? c.titleAr : c.titleEn)} — {(lang === 'ar' ? les.titleAr : les.titleEn)}
                        </option>
                      ))
                    )
                  )}
                </select>
                <select
                  className="select"
                  value={resourceForm.type}
                  onChange={(e) => setResourceForm({ ...resourceForm, type: e.target.value })}
                >
                  <option value="PDF">{t('PDF Document / Slides', 'ملف PDF / عرض تقديمي')}</option>
                  <option value="VIDEO">{t('Recorded Lecture Video', 'فيديو محاضرة مسجلة')}</option>
                  <option value="CODE">{t('Starter Code / Zip', 'ملف كود برمجي')}</option>
                  <option value="LINK">{t('Reference Link', 'رابط مرجعي')}</option>
                </select>
                <input
                  className="input"
                  required
                  placeholder={t('File / Video Title', 'عنوان الملف أو الفيديو')}
                  value={resourceForm.title}
                  onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })}
                />
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label className="btn btn-outline lp-btn-sm" style={{ cursor: 'pointer' }}>
                    <Plus size={14} /> {t('Upload File (PDF/Video)', 'رفع ملف من الجهاز')}
                    <input
                      type="file"
                      accept=".pdf,application/pdf,video/*"
                      style={{ display: 'none' }}
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], 18, (dataUrl, fileName) => {
                          setResourceForm((p) => ({
                            ...p,
                            title: p.title || fileName,
                            url: dataUrl,
                            type: fileName.toLowerCase().endsWith('.pdf') ? 'PDF' : 'VIDEO',
                          }));
                          showToast(t(`File "${fileName}" ready to attach!`, `الملف "${fileName}" جاهز للإرفاق!`));
                        })
                      }
                    />
                  </label>
                  <input
                    className="input"
                    required
                    type="text"
                    style={{ flex: '1 1 180px' }}
                    placeholder={t('Or paste URL (https://...)', 'أو الصق رابط (https://...)')}
                    value={resourceForm.url}
                    onChange={(e) => setResourceForm({ ...resourceForm, url: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  {t('Attach Material', 'إرفاق المادة التعليمية')}
                </button>
              </form>
            </div>
          </div>
          <div className="grid-2" style={{ marginTop: '1.25rem' }}>
            <div className="card">
              <h3 style={{ marginTop: 0 }}>
                {t('Live Student Quiz Attempts', 'محاولات حل الاختبارات المباشرة')} ({quizAttemptsList.length})
              </h3>
              {quizAttemptsList.length === 0 ? (
                <p style={{ color: 'var(--muted)', margin: 0 }}>
                  {t('When students solve your quizzes, their scores and status appear here immediately.', 'عند قيام أي طالب بحل الاختبار، ستظهر نتيجته هنا مباشرة.')}
                </p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{t('Student', 'الطالب')}</th>
                        <th>{t('Quiz / Course', 'الاختبار / الدورة')}</th>
                        <th>{t('Score', 'الدرجة')}</th>
                        <th>{t('Date', 'التاريخ')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quizAttemptsList.map((qa: any) => (
                        <tr key={qa.id}>
                          <td><strong>{qa.user?.profile?.displayName || qa.user?.email}</strong></td>
                          <td>
                            <div>{lang === 'ar' ? qa.quiz?.titleAr : qa.quiz?.titleEn}</div>
                            <small style={{ color: 'var(--muted)' }}>{lang === 'ar' ? qa.quiz?.course?.titleAr : qa.quiz?.course?.titleEn}</small>
                          </td>
                          <td>
                            <span className={`badge ${qa.passed ? 'badge-mint' : 'badge-amber'}`}>
                              {Math.round(qa.scorePct)}% {qa.passed ? t('PASSED', 'ناجح') : t('RETRY', 'إعادة')}
                            </span>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{new Date(qa.startedAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h3 style={{ margin: 0 }}>
                  {t('Student Assignment Submissions', 'تسليمات واجبات الطلاب')} ({allSubmissionsList.length})
                </h3>
                <button type="button" className="btn btn-outline lp-btn-sm" onClick={() => setSection('grading')}>
                  {t('Open Grading Queue', 'فتح قائمة التصحيح')}
                </button>
              </div>
              {allSubmissionsList.length === 0 ? (
                <p style={{ color: 'var(--muted)', margin: 0 }}>
                  {t('When students submit assignments, they appear here automatically.', 'عند تسليم أي طالب للواجب، سيظهر هنا تلقائياً.')}
                </p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{t('Student', 'الطالب')}</th>
                        <th>{t('Assignment', 'الواجب')}</th>
                        <th>{t('Status / Grade', 'الحالة / الدرجة')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allSubmissionsList.map((sub: any) => (
                        <tr key={sub.id}>
                          <td><strong>{sub.user?.profile?.displayName || sub.user?.email}</strong></td>
                          <td>
                            <div>{lang === 'ar' ? sub.assignment?.titleAr : sub.assignment?.titleEn}</div>
                            {sub.repoOrLinkUrl && (
                              <a href={sub.repoOrLinkUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.76rem', color: '#7657FF' }}>
                                {sub.repoOrLinkUrl}
                              </a>
                            )}
                          </td>
                          <td>
                            {sub.status === 'GRADED' ? (
                              <span className="badge badge-mint">{sub.grade?.score ?? 0}/{sub.assignment?.maxScore || 100}</span>
                            ) : (
                              <span className="badge badge-amber">{t('PENDING GRADE', 'بانتظار التصحيح')}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
          </>
        )}

        {/* TAB: STUDENTS & ANNOUNCEMENTS */}
        {section === 'students' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr', gap: '1.25rem' }}>
            <div className="card">
              <h2 style={{ marginTop: 0 }}>{t('Student Level & Performance Tracking', 'متابعة مستوى وتقدم الطلاب')}</h2>
              {studentEnrollments.length === 0 ? (
                <p style={{ color: 'var(--muted)' }}>
                  {t('No student enrollments in your courses yet.', 'لا يوجد طلاب مسجلون في دوراتك بعد.')}
                </p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>{t('Student', 'الطالب')}</th>
                        <th>{t('Course', 'الدورة')}</th>
                        <th>{t('Progress', 'التقدم')}</th>
                        <th>{t('Quizzes', 'الاختبارات')}</th>
                        <th>{t('Attendance', 'الحضور')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentEnrollments.map((enr: any) => {
                        const quizScores = enr.user?.quizAttempts || [];
                        const avgQuiz =
                          quizScores.length > 0
                            ? `${Math.round(quizScores.reduce((s: number, a: any) => s + a.scorePct, 0) / quizScores.length)}%`
                            : '—';
                        const attCount = (enr.user?.attendances || []).filter((a: any) => a.status !== 'ABSENT').length;
                        return (
                          <tr key={enr.id}>
                            <td>
                              <strong>{enr.user?.profile?.displayName || enr.user?.email}</strong>
                            </td>
                            <td>{lang === 'ar' ? enr.course?.titleAr : enr.course?.titleEn}</td>
                            <td>
                              <span className="badge badge-cyan">{Math.round(enr.progressPct)}%</span>
                            </td>
                            <td>{avgQuiz}</td>
                            <td>{attCount}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <h2 style={{ marginTop: 0 }}>{t('Send Student Announcement', 'إرسال إعلان أو رسالة للطلاب')}</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!announceForm.courseId || !announceForm.titleEn || !announceForm.bodyEn) return;
                  try {
                    const res = await api.post(`/instructor/courses/${announceForm.courseId}/announcements`, announceForm);
                    setAnnounceForm((p) => ({ ...p, titleEn: '', titleAr: '', bodyEn: '', bodyAr: '' }));
                    showToast(
                      t(
                        `Announcement sent to ${res.data.sentTo} students!`,
                        `تم إرسال الإعلان إلى ${res.data.sentTo} طالب!`
                      )
                    );
                  } catch {
                    showToast(t('Could not send announcement', 'تعذر إرسال الإعلان'));
                  }
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
              >
                <select
                  className="select"
                  value={announceForm.courseId}
                  onChange={(e) => setAnnounceForm({ ...announceForm, courseId: e.target.value })}
                >
                  {myCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.titleAr : c.titleEn}
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  required
                  placeholder={t('Announcement Subject (EN)', 'عنوان الإعلان (إنجليزي)')}
                  value={announceForm.titleEn}
                  onChange={(e) => setAnnounceForm({ ...announceForm, titleEn: e.target.value })}
                />
                <input
                  className="input"
                  placeholder={t('Subject (AR)', 'عنوان الإعلان (عربي)')}
                  value={announceForm.titleAr}
                  onChange={(e) => setAnnounceForm({ ...announceForm, titleAr: e.target.value })}
                />
                <textarea
                  className="textarea"
                  rows={4}
                  required
                  placeholder={t('Write announcement for enrolled students...', 'اكتب رسالة أو تنبيه لجميع طلاب الدورة...')}
                  value={announceForm.bodyEn}
                  onChange={(e) => setAnnounceForm({ ...announceForm, bodyEn: e.target.value })}
                />
                <button type="submit" className="btn btn-primary">
                  {t('Send to All Enrolled Students', 'إرسال لجميع الطلاب المسجلين')}
                </button>
              </form>
            </div>

            {/* Live Chat with Students */}
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <h2 style={{ margin: 0 }}>
                  {t('Live Chat with Students', 'الدردشة المباشرة مع الطلاب')}{' '}
                  <span className="badge badge-mint" style={{ fontSize: '0.72rem', verticalAlign: 'middle' }}>LIVE</span>
                </h2>
                <select
                  className="select"
                  style={{ width: 'auto', minWidth: '240px' }}
                  value={chatCourseId}
                  onChange={(e) => setChatCourseId(e.target.value)}
                >
                  {myCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.titleAr : c.titleEn}
                    </option>
                  ))}
                </select>
              </div>
              <div
                style={{
                  maxHeight: '280px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                  padding: '0.85rem',
                  borderRadius: '12px',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  marginBottom: '0.85rem',
                }}
              >
                {(instructorChatQuery.data?.messages ?? []).length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.85rem' }}>
                    {t('No live chat messages in this course yet.', 'لا توجد رسائل دردشة في هذه الدورة بعد.')}
                  </p>
                ) : (
                  (instructorChatQuery.data?.messages ?? []).map((msg: any) => {
                    const isMe = msg.user?.id === user?.id;
                    return (
                      <div
                        key={msg.id}
                        style={{
                          alignSelf: isMe ? 'flex-end' : 'flex-start',
                          maxWidth: '75%',
                          padding: '0.55rem 0.8rem',
                          borderRadius: '12px',
                          fontSize: '0.85rem',
                          background: isMe ? '#7657FF' : 'var(--surface)',
                          color: isMe ? '#fff' : 'var(--text)',
                          border: isMe ? 'none' : '1px solid var(--border)',
                        }}
                      >
                        <div style={{ fontSize: '0.72rem', opacity: 0.8, fontWeight: 700, marginBottom: '0.2rem' }}>
                          {msg.user?.profile?.displayName || msg.user?.email} · {new Date(msg.createdAt).toLocaleTimeString()}
                        </div>
                        <div>{msg.body}</div>
                      </div>
                    );
                  })
                )}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!chatCourseId || !instructorChatInput.trim()) return;
                  await api.post(`/instructor/courses/${chatCourseId}/chat`, { body: instructorChatInput.trim() });
                  setInstructorChatInput('');
                  queryClient.invalidateQueries({ queryKey: ['course-chat', chatCourseId] });
                }}
                style={{ display: 'flex', gap: '0.6rem' }}
              >
                <input
                  className="input"
                  placeholder={t('Reply to students in real-time...', 'اكتب ردك للطلاب مباشرة...')}
                  value={instructorChatInput}
                  onChange={(e) => setInstructorChatInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  {t('Send', 'إرسال')}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB: DEDICATED LIVE CHAT */}
        {section === 'chat' && (
          <div className="card" style={{ maxWidth: '920px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <h2 style={{ margin: 0 }}>
                {t('Live Chat with Students', 'الدردشة المباشرة مع الطلاب')}{' '}
                <span className="badge badge-mint" style={{ fontSize: '0.72rem', verticalAlign: 'middle' }}>LIVE</span>
              </h2>
              <select
                className="select"
                style={{ width: 'auto', minWidth: '240px' }}
                value={chatCourseId}
                onChange={(e) => setChatCourseId(e.target.value)}
              >
                {myCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ar' ? c.titleAr : c.titleEn}
                  </option>
                ))}
              </select>
            </div>
            <div
              style={{
                minHeight: '280px',
                maxHeight: '380px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
                padding: '0.9rem',
                borderRadius: '12px',
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                marginBottom: '0.85rem',
              }}
            >
              {(instructorChatQuery.data?.messages ?? []).length === 0 ? (
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.88rem' }}>
                  {t('No live chat messages in this course yet. Send a welcome message to your students!', 'لا توجد رسائل دردشة في هذه الدورة بعد. أرسل رسالة ترحيب لطلابك!')}
                </p>
              ) : (
                (instructorChatQuery.data?.messages ?? []).map((msg: any) => {
                  const isMe = msg.user?.id === user?.id;
                  return (
                    <div
                      key={msg.id}
                      style={{
                        alignSelf: isMe ? 'flex-end' : 'flex-start',
                        maxWidth: '75%',
                        padding: '0.6rem 0.85rem',
                        borderRadius: '12px',
                        fontSize: '0.86rem',
                        background: isMe ? '#7657FF' : 'var(--surface)',
                        color: isMe ? '#fff' : 'var(--text)',
                        border: isMe ? 'none' : '1px solid var(--border)',
                      }}
                    >
                      <div style={{ fontSize: '0.72rem', opacity: 0.8, fontWeight: 700, marginBottom: '0.2rem' }}>
                        {msg.user?.profile?.displayName || msg.user?.email} · {new Date(msg.createdAt).toLocaleTimeString()}
                      </div>
                      <div>{msg.body}</div>
                    </div>
                  );
                })
              )}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!chatCourseId || !instructorChatInput.trim()) return;
                await api.post(`/instructor/courses/${chatCourseId}/chat`, { body: instructorChatInput.trim() });
                setInstructorChatInput('');
                queryClient.invalidateQueries({ queryKey: ['course-chat', chatCourseId] });
              }}
              style={{ display: 'flex', gap: '0.6rem' }}
            >
              <input
                className="input"
                placeholder={t('Reply to students in real-time...', 'اكتب ردك للطلاب مباشرة...')}
                value={instructorChatInput}
                onChange={(e) => setInstructorChatInput(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                {t('Send', 'إرسال')}
              </button>
            </form>
          </div>
        )}

        {/* TAB 5: PROFILE & SETTINGS */}
        {section === 'settings' && (
          <div className="card" style={{ maxWidth: '620px' }}>
            <h2 style={{ marginTop: 0 }}>
              <Settings size={20} style={{ verticalAlign: 'middle' }} />{' '}
              {t('Instructor Profile & Settings', 'الملف الشخصي وإعدادات المدرب')}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveProfileMutation.mutate();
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
                <label className="courses-filter-label">{t('Professional Headline', 'المسمى المهني')}</label>
                <input
                  className="input"
                  value={profileForm.occupation}
                  onChange={(e) => setProfileForm({ ...profileForm, occupation: e.target.value })}
                />
              </div>
              <div>
                <label className="courses-filter-label">{t('Instructor Biography', 'نبذة عن المدرب')}</label>
                <textarea
                  className="textarea"
                  rows={4}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saveProfileMutation.isPending}>
                {t('Save Profile', 'حفظ التغييرات')}
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
};

function ZapIcon(props: any) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={props.size || 16}
      height={props.size || 16}
      stroke={props.color || 'currentColor'}
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}
