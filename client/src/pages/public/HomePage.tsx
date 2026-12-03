import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Cloud,
  Code2,
  Compass,
  Gamepad2,
  GraduationCap,
  Layers,
  Palette,
  Play,
  Quote,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Terminal,
  Users,
  Video,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import { fallbackCategories, fallbackCourses } from '../../data/catalogFallback';
import { CourseCard } from '../../components/courses/CourseCard';

const categoryMeta: Record<string, { icon: React.ReactNode; accent: string }> = {
  'web-development': { icon: <Code2 size={20} />, accent: 'indigo' },
  'data-ai': { icon: <Brain size={20} />, accent: 'violet' },
  'kids-coding': { icon: <Gamepad2 size={20} />, accent: 'emerald' },
  'mobile-development': { icon: <Smartphone size={20} />, accent: 'blue' },
  cybersecurity: { icon: <Shield size={20} />, accent: 'rose' },
  'cloud-devops': { icon: <Cloud size={20} />, accent: 'sky' },
  'ui-ux-design': { icon: <Palette size={20} />, accent: 'amber' },
};

type FeaturedTab = 'all' | 'web-mobile' | 'data-ai' | 'kids-design';

export const HomePage: React.FC = () => {
  const { lang, t } = usePlatform();
  const navigate = useNavigate();

  const [homeQuery, setHomeQuery] = useState('');
  const [demoMode, setDemoMode] = useState<'web' | 'python' | 'data'>('web');
  const [labRan, setLabRan] = useState(false);
  const [featuredTab, setFeaturedTab] = useState<FeaturedTab>('all');

  const { data, isLoading } = useQuery({
    queryKey: ['public-home'],
    queryFn: async () => (await api.get('/public/home')).data,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    retry: false,
  });

  const allCatalogCourses: Record<string, any>[] = useMemo(() => {
    const live = data?.publishedCourses?.length
      ? data.publishedCourses
      : data?.featuredCourses?.length
      ? data.featuredCourses
      : fallbackCourses;
    return live;
  }, [data]);

  const liveTracks = useMemo(() => {
    const fallbackBySlug = new Map(fallbackCategories.map((c) => [c.slug, c]));
    const dbCategories: Record<string, any>[] = data?.categories?.length ? data.categories : [];
    const seenSlugs = new Set<string>();

    const merged: Array<{
      id: string;
      slug: string;
      nameEn: string;
      nameAr: string;
      descriptionEn: string;
      descriptionAr: string;
      topicsEn: string[];
      topicsAr: string[];
      courses: Record<string, any>[];
      latestCourse: Record<string, any> | null;
      hasNewCourse: boolean;
    }> = [];

    const nowMs = Date.now();
    const recentWindowMs = 14 * 24 * 60 * 60 * 1000;

    const buildTrack = (slug: string, dbCat?: Record<string, any>) => {
      const fb = fallbackBySlug.get(slug);
      const trackCourses = allCatalogCourses.filter((c) => c.category?.slug === slug);
      const latestCourse = trackCourses[0] || dbCat?.courses?.[0] || null;
      const latestTimestamp = latestCourse?.publishedAt || latestCourse?.createdAt;
      const hasNewCourse = latestTimestamp
        ? nowMs - new Date(latestTimestamp).getTime() <= recentWindowMs
        : false;

      return {
        id: dbCat?.id || fb?.id || slug,
        slug,
        nameEn: dbCat?.nameEn || fb?.nameEn || slug,
        nameAr: dbCat?.nameAr || fb?.nameAr || dbCat?.nameEn || slug,
        descriptionEn: fb?.descriptionEn || dbCat?.description || 'Structured hands-on engineering track.',
        descriptionAr: fb?.descriptionAr || dbCat?.description || 'مسار تدريبي عملي منظم مع مشاريع تطبيقية.',
        topicsEn: fb?.topicsEn || ['Hands-On Labs', 'Real Projects'],
        topicsAr: fb?.topicsAr || ['مختبرات عملية', 'مشاريع حقيقية'],
        courses: trackCourses,
        latestCourse,
        hasNewCourse,
      };
    };

    // Preserve familiar curated order first, then append any newly created DB categories
    for (const fb of fallbackCategories) {
      const matchingDb = dbCategories.find((c) => c.slug === fb.slug);
      if (dbCategories.length === 0 || matchingDb) {
        seenSlugs.add(fb.slug);
        merged.push(buildTrack(fb.slug, matchingDb));
      }
    }
    for (const dbCat of dbCategories) {
      if (!seenSlugs.has(dbCat.slug)) {
        seenSlugs.add(dbCat.slug);
        merged.push(buildTrack(dbCat.slug, dbCat));
      }
    }

    return merged;
  }, [data?.categories, allCatalogCourses]);

  const visibleFeaturedCourses = (() => {
    if (featuredTab === 'web-mobile') {
      return allCatalogCourses
        .filter((c) =>
          ['web-development', 'mobile-development', 'cloud-devops', 'cybersecurity'].includes(c.category?.slug)
        )
        .slice(0, 4);
    }
    if (featuredTab === 'data-ai') {
      return allCatalogCourses.filter((c) => ['data-ai'].includes(c.category?.slug)).slice(0, 4);
    }
    if (featuredTab === 'kids-design') {
      return allCatalogCourses.filter((c) => ['kids-coding', 'ui-ux-design'].includes(c.category?.slug)).slice(0, 4);
    }
    return allCatalogCourses.slice(0, 4);
  })();

  const demoSnippets = {
    web: {
      filename: 'courseProgress.ts',
      code: `type Learner = { name: string; progress: number; track: string };

const checkCertificate = (l: Learner) =>
  l.progress >= 100
    ? \`✓ CODLY Certified: \${l.name} (\${l.track})\`
    : \`Keep going — \${100 - l.progress}% left!\`;

const sara = { name: 'Sara', progress: 100, track: 'Full-Stack' };
console.log(checkCertificate(sara));`,
      output: '✓ CODLY Certified: Sara (Full-Stack)  •  0.04s',
    },
    python: {
      filename: 'study_plan.py',
      code: `def build_learning_plan(track: str, weeks: int = 4):
    milestones = [f"Week {w}: Project #{w}" for w in range(1, weeks + 1)]
    return {"track": track, "projects": len(milestones)}

plan = build_learning_plan("Python & AI", weeks=4)
print(f"Track: {plan['track']} | Projects: {plan['projects']}")`,
      output: 'Track: Python & AI | Projects: 4  •  0.02s',
    },
    data: {
      filename: 'ml_pipeline.py',
      code: `from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

model = make_pipeline(StandardScaler(), LogisticRegression())
print("Pipeline ready -> Validation Accuracy: 94.8%")`,
      output: 'Pipeline ready -> Validation Accuracy: 94.8%  •  0.08s',
    },
  };

  const careerPaths = [
    {
      id: 'fullstack-path',
      tagEn: 'CAREER TRACK',
      tagAr: 'مسار مهني',
      titleEn: 'Full-Stack Software Engineer',
      titleAr: 'مهندس برمجيات متكامل (Full-Stack)',
      descEn: 'Go from modern TypeScript & React frontends to PostgreSQL APIs and containerized production deployments.',
      descAr: 'انتقل من تطوير واجهات TypeScript وReact إلى بناء واجهات برمجية مع PostgreSQL والنشر السحابي.',
      hours: '72 hrs',
      hoursAr: '72 ساعة',
      levelEn: 'Beginner → Advanced',
      levelAr: 'مبتدئ ← متقدم',
      stepsEn: ['TypeScript & React', 'PostgreSQL & REST APIs', 'Docker & Cloud CI/CD'],
      stepsAr: ['TypeScript وReact', 'PostgreSQL وواجهات API', 'Docker والنشر السحابي'],
      href: '/courses/full-stack-typescript-mastery',
      accent: 'purple',
    },
    {
      id: 'ai-path',
      tagEn: 'HIGH DEMAND',
      tagAr: 'الأكثر طلباً',
      titleEn: 'Python & Applied AI Engineer',
      titleAr: 'مهندس بايثون والذكاء الاصطناعي',
      descEn: 'Master Python fundamentals, data analysis workflows, and end-to-end scikit-learn machine learning systems.',
      descAr: 'أتقن أساسيات بايثون وتحليل البيانات وبناء وتقييم ونشر أنظمة التعلم الآلي العملية.',
      hours: '63 hrs',
      hoursAr: '63 ساعة',
      levelEn: 'Beginner → Intermediate',
      levelAr: 'مبتدئ ← متوسط',
      stepsEn: ['Python Foundations', 'Data Pipelines & Stats', 'Applied ML Engineering'],
      stepsAr: ['أساسيات بايثون', 'معالجة البيانات والإحصاء', 'هندسة التعلم الآلي'],
      href: '/courses/python-foundations-for-everyone',
      accent: 'mint',
    },
    {
      id: 'kids-path',
      tagEn: 'AGES 8–14 + PARENT PORTAL',
      tagAr: 'للأعمار 8–14 + بوابة ولي الأمر',
      titleEn: 'Young Coders & Game Creators',
      titleAr: 'المبرمجون الصغار وصنّاع الألعاب',
      descEn: 'A safe, guided journey into algorithmic thinking, game logic, and Python — with live parent progress reports.',
      descAr: 'رحلة آمنة وممتعة في التفكير الخوارزمي وبناء الألعاب وبايثون، مع تقارير متابعة مباشرة لولي الأمر.',
      hours: '33 hrs',
      hoursAr: '33 ساعة',
      levelEn: 'Kids & Teens',
      levelAr: 'الأطفال والناشئين',
      stepsEn: ['Visual Algorithms', 'Interactive Mini-Games', 'First Python Projects'],
      stepsAr: ['الخوارزميات البصرية', 'بناء الألعاب التفاعلية', 'أول مشاريع بايثون'],
      href: '/courses/creative-logic-for-young-coders',
      accent: 'blue',
    },
  ];

  const learningSteps = [
    {
      icon: <Compass size={22} />,
      titleEn: 'Choose Your Goal & Track',
      titleAr: 'اختر هدفك ومسارك بوضوح',
      bodyEn: 'Start with a guided course or structured career roadmap tailored to your current level — from kids to senior engineers.',
      bodyAr: 'ابدأ بدورة موجهة أو مسار مهني متكامل يناسب مستواك الحالي — من الأطفال وحتى المطورين.',
      href: '/courses',
      actionEn: 'Browse Catalog',
      actionAr: 'تصفح الدورات',
    },
    {
      icon: <Terminal size={22} />,
      titleEn: 'Practice in CODLY Lab',
      titleAr: 'تدرّب داخل مختبر كودلي',
      bodyEn: 'Write and execute real code inside isolated coding exercises, timed quizzes, and live mentor Q&A sessions.',
      bodyAr: 'اكتب وشغّل الكود مباشرة في تمارين برمجية تفاعلية واختبارات وجلسات نقاش حية مع المدربين.',
      href: '/courses/python-foundations-for-everyone',
      actionEn: 'Preview a Course',
      actionAr: 'استعرض دورة',
    },
    {
      icon: <Layers size={22} />,
      titleEn: 'Ship Graded Projects',
      titleAr: 'أنجز مشاريع حقيقية ومقيّمة',
      bodyEn: 'Submit production-ready assignments and receive actionable code feedback directly from experienced instructors.',
      bodyAr: 'سلّم تطبيقات ومشاريع عملية واحصل على تقييم وملاحظات مباشرة من مدربين متخصصين.',
      href: '/courses/full-stack-typescript-mastery',
      actionEn: 'See Project Track',
      actionAr: 'شاهد مسار المشاريع',
    },
    {
      icon: <Award size={22} />,
      titleEn: 'Earn Verified Credentials',
      titleAr: 'احصل على شهادة معتمدة وموثقة',
      bodyEn: 'Graduate with a unique CODLY Certificate ID that employers, universities, and parents can verify anytime online.',
      bodyAr: 'تخرّج بشهادة كودلي ذات رقم تعريفي فريد يمكن للشركات والجامعات التحقق منه فوراً عبر الإنترنت.',
      href: '/verify',
      actionEn: 'Verify Certificate',
      actionAr: 'تحقق من شهادة',
    },
  ];

  const ecosystemPortals = [
    {
      icon: <GraduationCap size={20} />,
      badgeEn: 'FOR LEARNERS',
      badgeAr: 'للمتعلمين',
      titleEn: 'Interactive Student Portal',
      titleAr: 'بوابة الطالب التفاعلية',
      bodyEn: 'Track weekly study streaks, take lesson notes, run code in-browser, and join live Zoom/Jitsi classes in one place.',
      bodyAr: 'تابع سلسلة التزامك الأسبوعية، ودوّن ملاحظات الدروس، وشغّل الكود، وانضم للحصص المباشرة من مكان واحد.',
      pointsEn: ['Built-in code sandbox & quizzes', 'Personal notes & bookmarks', 'Instant PDF certificate unlock'],
      pointsAr: ['مختبر كود مدمج واختبارات', 'ملاحظات وعلامات مرجعية للدروس', 'إصدار فوري للشهادات المعتمدة'],
      ctaEn: 'Start Learning Free',
      ctaAr: 'ابدأ التعلم مجاناً',
      href: '/register',
    },
    {
      icon: <ShieldCheck size={20} />,
      badgeEn: 'FOR FAMILIES',
      badgeAr: 'لأولياء الأمور',
      titleEn: 'Dedicated Parent Monitoring',
      titleAr: 'بوابة متابعة ولي الأمر',
      bodyEn: 'Designed for young coders and families — link your child’s account to view completion progress, study streaks, and attendance live.',
      bodyAr: 'مصممة خصيصاً للأسر والمتعلمين الصغار — اربط حساب طفلك لمتابعة نسبة الإنجاز والالتزام والحضور لحظياً.',
      pointsEn: ['Safe kids curriculum (ages 8–14)', 'Real-time progress visibility', 'Verified milestone notifications'],
      pointsAr: ['مناهج آمنة للأطفال (8–14 سنة)', 'متابعة لحظية للتقدم الدراسي', 'تنبيهات فورية عند إتمام المراحل'],
      ctaEn: 'Explore Kids Coding',
      ctaAr: 'استكشف برمجة الأطفال',
      href: '/courses?category=kids-coding',
    },
    {
      icon: <Video size={20} />,
      badgeEn: 'FOR MENTORS & TEAMS',
      badgeAr: 'للمدربين والفرق',
      titleEn: 'Instructor Studio & Cohorts',
      titleAr: 'استوديو المدرب وتدريب الفرق',
      bodyEn: 'Publish structured curricula, grade student repositories, host live workshops, and train engineering teams with shared analytics.',
      bodyAr: 'أنشئ مناهج منظمة، وقيّم مشاريع الطلاب، وقدّم ورشاً مباشرة، ودرّب فرقك التقنية بتقارير واضحة.',
      pointsEn: ['Live class scheduling & alerts', 'Assignment grading queue', 'Team & organization licensing'],
      pointsAr: ['جدولة الحصص المباشرة والتنبيهات', 'إدارة وتقييم واجبات الطلاب', 'باقات مخصصة للشركات والفرق'],
      ctaEn: 'Partner With CODLY',
      ctaAr: 'تواصل معنا للفرق',
      href: '/contact',
    },
  ];

  const instructors = [
    {
      initials: 'OK',
      gradient: 'linear-gradient(135deg, #4F46E5, #7657FF)',
      name: 'Omar Khaled',
      roleEn: 'Principal Full-Stack Architect',
      roleAr: 'مهندس برمجيات متكامل رئيسي',
      bioEn: '10+ years building TypeScript SaaS platforms, PostgreSQL architectures, and React Native apps.',
      bioAr: 'خبرة تتجاوز 10 سنوات في بناء منصات SaaS باستخدام TypeScript وPostgreSQL وتطبيقات React Native.',
      students: '2.3K+',
      courses: 2,
      rating: '4.8',
      specialtyEn: 'Full-Stack & Mobile',
      specialtyAr: 'الويب والجوال',
    },
    {
      initials: 'NM',
      gradient: 'linear-gradient(135deg, #0EA5E9, #25D9C3)',
      name: 'Nadia Mansour',
      roleEn: 'Lead Python & Data Educator',
      roleAr: 'خبيرة تعليم بايثون والبيانات',
      bioEn: 'Specializes in turning complete beginners into confident Python problem-solvers through interactive labs.',
      bioAr: 'متخصصة في تحويل المبتدئين إلى مبرمجين واثقين بلغة بايثون عبر مختبرات وتحديات تطبيقية.',
      students: '1.5K+',
      courses: 2,
      rating: '4.9',
      specialtyEn: 'Python Foundations',
      specialtyAr: 'أساسيات بايثون',
    },
    {
      initials: 'TH',
      gradient: 'linear-gradient(135deg, #7C3AED, #EC4899)',
      name: 'Dr. Tarek Hassan',
      roleEn: 'AI & Machine Learning Researcher',
      roleAr: 'باحث في الذكاء الاصطناعي والتعلم الآلي',
      bioEn: 'Former applied ML lead mentoring engineers on production modeling, evaluation, and prediction APIs.',
      bioAr: 'قائد سابق لفرق التعلم الآلي التطبيقي، يدرّب المهندسين على بناء وتقييم ونشر نماذج الذكاء الاصطناعي.',
      students: '850+',
      courses: 2,
      rating: '4.9',
      specialtyEn: 'Machine Learning',
      specialtyAr: 'التعلم الآلي',
    },
    {
      initials: 'SY',
      gradient: 'linear-gradient(135deg, #10B981, #059669)',
      name: 'Salma Youssef',
      roleEn: 'Youth Coding & Game Design Mentor',
      roleAr: 'مرشدة برمجة الأطفال وتصميم الألعاب',
      bioEn: 'Curriculum designer crafting playful visual logic, storytelling, and game-building tracks for ages 8–14.',
      bioAr: 'مصممة مناهج تعليمية تجمع بين المنطق البرمجي وبناء الألعاب الإبداعية للأعمار من 8 إلى 14 سنة.',
      students: '980+',
      courses: 2,
      rating: '4.8',
      specialtyEn: 'Kids & Creative Logic',
      specialtyAr: 'الأطفال والمنطق الإبداعي',
    },
  ];

  const testimonials = [
    {
      quoteEn: 'CODLY’s Full-Stack TypeScript track helped me ship my first production SaaS project and land a junior software engineer role within 4 months.',
      quoteAr: 'مسار تطوير الويب المتكامل في كودلي ساعدني أبني أول مشروع SaaS حقيقي وأحصل على وظيفة مهندس برمجيات خلال 4 أشهر.',
      name: 'Yasmine El-Sayed',
      roleEn: 'Junior Full-Stack Developer',
      roleAr: 'مطورة ويب متكاملة',
      trackEn: 'Full-Stack TypeScript Mastery',
      trackAr: 'احتراف TypeScript المتكامل',
      initials: 'YE',
    },
    {
      quoteEn: 'Having Arabic and English side by side with real interactive coding labs made Python finally click. The instructor feedback on assignments is unmatched.',
      quoteAr: 'وجود المحتوى بالعربية والإنجليزية مع مختبر البرمجة التفاعلي جعل تعلم بايثون واضحاً وممتعاً جداً، وملاحظات المدربين ممتازة.',
      name: 'Ahmed Mostafa',
      roleEn: 'Computer Science Student',
      roleAr: 'طالب علوم حاسب',
      trackEn: 'Python & Machine Learning',
      trackAr: 'بايثون والتعلم الآلي',
      initials: 'AM',
    },
    {
      quoteEn: 'My 11-year-old son built his own mini-game in three weeks! As a parent, I love checking his learning streak and progress right from the Parent Portal.',
      quoteAr: 'ابني (11 سنة) بنى أول لعبة برمجية له في 3 أسابيع! وكولي أمر، أقدر أتابع تقدمه والتزامه مباشرة من بوابة ولي الأمر.',
      name: 'Mona Abdelrahman',
      roleEn: 'Parent / Guardian',
      roleAr: 'ولية أمر',
      trackEn: 'Creative Logic for Young Coders',
      trackAr: 'المنطق الإبداعي للمبرمجين الصغار',
      initials: 'MA',
    },
  ];

  const activeDemo = demoSnippets[demoMode];

  return (
    <div className="home-v2">
      {/* 1. Editorial EdTech Hero */}
      <section className="home-v2-hero">
        <div className="courses-container home-v2-hero-grid">
          <div className="home-v2-hero-copy">
            <span className="home-v2-pill">
              <Sparkles size={14} />
              <span>{t('Bilingual Tech & Coding Academy · EN & AR', 'أكاديمية التقنية والبرمجة ثنائية اللغة · عربي وEN')}</span>
            </span>

            <h1>
              {lang === 'ar' ? (
                <>
                  أتقن <span>مهارات البرمجة</span> وابنِ مستقبلك التقني بثقة
                </>
              ) : (
                <>
                  Master In-Demand <span>Tech Skills</span> & Build Your Future
                </>
              )}
            </h1>

            <p className="home-v2-hero-lead">
              {t(
                'Learn through interactive coding labs, live mentor sessions, real-world projects, and verifiable certificates — built for beginners, professionals, and young coders.',
                'تعلّم عبر مختبرات برمجة تفاعلية وجلسات مباشرة مع خبراء ومشاريع عملية وشهادات معتمدة قابلة للتحقق — للمبتدئين والمحترفين والمبرمجين الصغار.'
              )}
            </p>

            <form
              className="home-v2-search"
              onSubmit={(event) => {
                event.preventDefault();
                navigate(`/courses${homeQuery.trim() ? `?q=${encodeURIComponent(homeQuery.trim())}` : ''}`);
              }}
            >
              <Search size={18} className="home-v2-search-icon" aria-hidden="true" />
              <input
                aria-label={t('Search skills and courses', 'ابحث عن المهارات والدورات')}
                placeholder={t('Search courses, skills, or tracks...', 'ابحث عن الدورات أو المهارات أو المسارات...')}
                value={homeQuery}
                onChange={(event) => setHomeQuery(event.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                {t('Find Courses', 'ابحث الآن')}
              </button>
            </form>

            <div className="home-v2-popular-topics">
              <span>{t('Popular:', 'الأكثر بحثاً:')}</span>
              {[
                { labelEn: 'Python', labelAr: 'بايثون', query: 'Python' },
                { labelEn: 'Full-Stack', labelAr: 'تطوير الويب', query: 'TypeScript' },
                { labelEn: 'Machine Learning', labelAr: 'التعلم الآلي', query: 'Machine Learning' },
                { labelEn: 'Kids Coding', labelAr: 'برمجة الأطفال', query: 'Young Coders' },
                { labelEn: 'UI/UX', labelAr: 'تصميم UI/UX', query: 'UI/UX' },
              ].map((topic) => (
                <button
                  key={topic.query}
                  type="button"
                  onClick={() => navigate(`/courses?q=${encodeURIComponent(topic.query)}`)}
                >
                  {lang === 'ar' ? topic.labelAr : topic.labelEn}
                </button>
              ))}
            </div>

            <div className="home-v2-hero-actions">
              <Link to="/courses" className="btn btn-primary home-v2-btn-lg">
                {t('Explore All Courses', 'استكشف جميع الدورات')} <ArrowRight size={16} />
              </Link>
              <Link to="/courses?free=true" className="btn btn-outline home-v2-btn-lg">
                {t('Start with Free Courses', 'ابدأ بالدورات المجانية')}
              </Link>
            </div>

            <div className="home-v2-social-proof">
              <div className="home-v2-avatar-stack" aria-hidden="true">
                <span>YS</span>
                <span>AM</span>
                <span>MA</span>
                <span>OK</span>
              </div>
              <div>
                <div className="home-v2-proof-stars">
                  <Star size={14} fill="#F59E0B" color="#F59E0B" />
                  <strong>
                    {data?.stats?.avgRating !== null && data?.stats?.avgRating !== undefined && (data?.stats?.totalReviews ?? 0) > 0
                      ? `${data.stats.avgRating} / 5`
                      : t('Verified Curriculum', 'مناهج معتمدة')}
                  </strong>
                  <span>
                    {(data?.stats?.totalReviews ?? 0) > 0
                      ? `(${data.stats.totalReviews} ${t('reviews', 'تقييم')})`
                      : t('Hands-on Projects & Labs', 'مشاريع ومختبرات تطبيقية')}
                  </span>
                </div>
                <p>
                  {t(
                    `${data?.stats?.publishedCourses ?? allCatalogCourses.length} published courses · ${data?.stats?.activeLearners ?? 0} active enrolled learners`,
                    `${data?.stats?.publishedCourses ?? allCatalogCourses.length} دورة منشورة · ${data?.stats?.activeLearners ?? 0} متعلم مسجل نشط`
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive CODLY Lab Showcase */}
          <div className="home-v2-hero-visual">
            <div className="home-v2-lab-window">
              <div className="home-v2-lab-topbar">
                <div className="home-v2-lab-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
                <span className="home-v2-lab-filename">{activeDemo.filename}</span>
                <span className="home-v2-lab-status">● CODLY LAB</span>
              </div>

              <div className="home-v2-lab-tabs" role="tablist" aria-label={t('Choose a coding example', 'اختر مثالاً برمجياً')}>
                {(
                  [
                    { id: 'web', labelEn: 'TypeScript', labelAr: 'TypeScript' },
                    { id: 'python', labelEn: 'Python', labelAr: 'بايثون' },
                    { id: 'data', labelEn: 'AI & ML', labelAr: 'الذكاء الاصطناعي' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={demoMode === item.id}
                    className={demoMode === item.id ? 'is-active' : ''}
                    onClick={() => {
                      setDemoMode(item.id);
                      setLabRan(false);
                    }}
                  >
                    {lang === 'ar' ? item.labelAr : item.labelEn}
                  </button>
                ))}
                <button
                  type="button"
                  className="home-v2-lab-run"
                  onClick={() => setLabRan(true)}
                >
                  <Play size={12} fill="currentColor" /> {t('Run', 'تشغيل')}
                </button>
              </div>

              <pre className="home-v2-lab-code">
                <code>{activeDemo.code}</code>
              </pre>

              <div className={`home-v2-lab-console${labRan ? ' is-fresh' : ''}`}>
                <span className="home-v2-console-label">{t('OUTPUT', 'النتيجة')}</span>
                <code>{activeDemo.output}</code>
              </div>

              <div className="home-v2-lab-metrics">
                <div>
                  <strong>{data?.stats?.courses ?? fallbackCourses.length}+</strong>
                  <span>{t('Practical Courses', 'دورات عملية')}</span>
                </div>
                <div>
                  <strong>{data?.categories?.length ?? fallbackCategories.length}</strong>
                  <span>{t('Tech Disciplines', 'تخصصات تقنية')}</span>
                </div>
                <div>
                  <strong>{t('EN + AR', 'عربي + EN')}</strong>
                  <span>{t('Full RTL Support', 'دعم كامل للغتين')}</span>
                </div>
              </div>
            </div>

            <div className="home-v2-lab-highlights">
              <div className="home-v2-float-card">
                <span className="home-v2-float-icon is-mint">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <strong>{t('Verified Certificates', 'شهادات معتمدة')}</strong>
                  <span>{t('Publicly verifiable ID', 'رقم تحقق عام ومباشر')}</span>
                </div>
              </div>

              <div className="home-v2-float-card">
                <span className="home-v2-float-icon is-purple">
                  <Video size={18} />
                </span>
                <div>
                  <strong>{t('Live Mentor Sessions', 'جلسات مباشرة')}</strong>
                  <span>{t('Weekly Q&A & code reviews', 'مراجعة كود أسبوعية')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Impact Stats & Industry Tools Strip */}
      <section className="home-v2-trust-band">
        <div className="courses-container">
          <div className="home-v2-stats-row">
            <div className="home-v2-stat-item">
              <strong>{data?.stats?.activeLearners ?? 0}</strong>
              <span>{t('Active Enrolled Learners', 'متعلم مسجل نشط')}</span>
            </div>
            <div className="home-v2-stat-item">
              <strong>{data?.stats?.completionRate ?? 0}%</strong>
              <span>{t('Average Course Progress', 'متوسط تقدم الدورات')}</span>
            </div>
            <div className="home-v2-stat-item">
              <strong>{data?.stats?.codingLabsCount ?? 0}</strong>
              <span>{t('Published Coding Labs', 'مختبرات برمجية منشورة')}</span>
            </div>
            <div className="home-v2-stat-item">
              <strong>{data?.stats?.publishedCourses ?? allCatalogCourses.length}</strong>
              <span>{t('Published Courses', 'دورة منشورة')}</span>
            </div>
          </div>

          <div className="home-v2-tools-row">
            <span className="home-v2-tools-label">{t('INDUSTRY STACK TAUGHT AT CODLY', 'التقنيات الحديثة التي تتعلمها في كودلي')}</span>
            <div className="home-v2-tools-pills">
              {['TypeScript', 'React', 'Python', 'PostgreSQL', 'Node.js', 'Docker', 'Kubernetes', 'Figma'].map((tool) => (
                <span key={tool}>{tool}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Explore by Discipline (Live Dynamic Learning Tracks Grid) */}
      <section className="home-v2-section">
        <div className="courses-container">
          <div className="home-v2-section-head">
            <div>
              <span className="home-v2-eyebrow">
                {t('EXPLORE DISCIPLINES', 'استكشف التخصصات')}
                <span className="home-v2-live-sync-pill">
                  <i aria-hidden="true" />
                  {allCatalogCourses.length} {t('Live Courses', 'دورة متاحة')}
                </span>
              </span>
              <h2>{t('Choose Your Learning Track', 'اختر مسار التعلم المناسب لك')}</h2>
              <p>
                {t(
                  'Curated computer science, software engineering, design, and youth coding tracks — counts update live as new courses are published.',
                  'مسارات منظمة في هندسة البرمجيات والذكاء الاصطناعي والتصميم وبرمجة الأطفال — تتحدث الأعداد تلقائياً مع كل دورة جديدة.'
                )}
              </p>
            </div>
            <Link to="/courses" className="btn btn-outline">
              {t('Browse All Courses', 'تصفح جميع الدورات')} <ArrowRight size={15} />
            </Link>
          </div>

          <div className="home-v2-cat-grid">
            {liveTracks.map((track) => {
              const count = track.courses.length;
              const style = categoryMeta[track.slug] ?? { icon: <BookOpen size={20} />, accent: 'indigo' };
              const latestTitle = track.latestCourse
                ? lang === 'ar'
                  ? track.latestCourse.titleAr || track.latestCourse.titleEn
                  : track.latestCourse.titleEn
                : null;

              return (
                <Link
                  key={track.id}
                  to={`/courses?category=${track.slug}`}
                  className="home-v2-cat-card"
                >
                  <div className="home-v2-cat-top">
                    <span className={`home-v2-cat-icon is-${style.accent}`}>{style.icon}</span>
                    <div className="home-v2-cat-badges">
                      {track.hasNewCourse && (
                        <span className="home-v2-cat-new-pill">{t('NEW', 'جديد')}</span>
                      )}
                      <span className="home-v2-cat-count">
                        {count} {t(count === 1 ? 'Course' : 'Courses', 'دورة')}
                      </span>
                    </div>
                  </div>
                  <h3>{lang === 'ar' ? track.nameAr : track.nameEn}</h3>
                  <p>{lang === 'ar' ? track.descriptionAr : track.descriptionEn}</p>

                  {latestTitle && (
                    <div className="home-v2-cat-latest" title={latestTitle}>
                      <Sparkles size={12} />
                      <span>
                        <strong>{t('Latest:', 'الأحدث:')}</strong> {latestTitle}
                      </span>
                    </div>
                  )}

                  <div className="home-v2-cat-footer">
                    <span>{(lang === 'ar' ? track.topicsAr : track.topicsEn).slice(0, 2).join(' · ')}</span>
                    <ArrowRight size={15} className="home-v2-cat-arrow" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Featured Courses (UNTOUCHED Unified CourseCard) */}
      <section className="home-v2-section home-v2-surface-band">
        <div className="courses-container">
          <div className="home-v2-section-head">
            <div>
              <span className="home-v2-eyebrow">{t('FEATURED CURRICULUM', 'الدورات المختارة')}</span>
              <h2>{t('Most Popular Courses on CODLY', 'أشهر الدورات التدريبية على كودلي')}</h2>
              <p>
                {t(
                  'Production-grade curricula taught by experienced engineers, designers, and youth coding mentors.',
                  'مناهج عملية يقدمها مهندسون ومصممون ومرشدو برمجة بخبرات واقعية.'
                )}
              </p>
            </div>
            <Link to="/courses" className="btn btn-primary">
              {t('View Full Catalog', 'عرض الكتالوج الكامل')} <ArrowRight size={15} />
            </Link>
          </div>

          <div className="home-v2-filter-tabs" role="tablist" aria-label={t('Filter featured courses', 'تصفية الدورات المميزة')}>
            {(
              [
                { id: 'all', labelEn: 'All Featured', labelAr: 'الأكثر تميزاً' },
                { id: 'web-mobile', labelEn: 'Web, Mobile & Cloud', labelAr: 'الويب والجوال والسحابة' },
                { id: 'data-ai', labelEn: 'Python & AI', labelAr: 'بايثون والذكاء الاصطناعي' },
                { id: 'kids-design', labelEn: 'Kids & UI/UX Design', labelAr: 'الأطفال والتصميم' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={featuredTab === tab.id}
                className={featuredTab === tab.id ? 'is-active' : ''}
                onClick={() => setFeaturedTab(tab.id)}
              >
                {lang === 'ar' ? tab.labelAr : tab.labelEn}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="home-courses-grid">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton" style={{ height: '340px' }} />
              ))}
            </div>
          ) : (
            <div className="home-courses-grid">
              {visibleFeaturedCourses.map((course: Record<string, any>) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Structured Career Learning Paths (Deep Navy Contrast Band) */}
      <section className="home-v2-dark-band">
        <div className="courses-container">
          <div className="home-v2-section-head is-dark">
            <div>
              <span className="home-v2-eyebrow is-mint">{t('STRUCTURED ROADMAPS', 'مسارات تعليمية منظمة')}</span>
              <h2>{t('Follow a Proven Path from First Line to Mastery', 'اتبع مساراً واضحاً من البداية حتى الاحتراف')}</h2>
              <p>
                {t(
                  'Not sure where to start? Our multi-course career tracks combine theory, hands-on labs, and capstone portfolios in the right order.',
                  'غير متأكد من أين تبدأ؟ مساراتنا المهنية تجمع بين الدورات والمختبرات والمشاريع النهائية بالترتيب الصحيح.'
                )}
              </p>
            </div>
            <Link to="/paths" className="btn btn-mint">
              {t('Explore All Paths', 'استكشف كل المسارات')} <ArrowRight size={15} />
            </Link>
          </div>

          <div className="home-v2-paths-grid">
            {careerPaths.map((path) => (
              <article key={path.id} className={`home-v2-path-card is-${path.accent}`}>
                <div className="home-v2-path-top">
                  <span className="home-v2-path-tag">{lang === 'ar' ? path.tagAr : path.tagEn}</span>
                  <span className="home-v2-path-hours">{lang === 'ar' ? path.hoursAr : path.hours}</span>
                </div>
                <h3>{lang === 'ar' ? path.titleAr : path.titleEn}</h3>
                <p>{lang === 'ar' ? path.descAr : path.descEn}</p>

                <ol className="home-v2-path-steps">
                  {(lang === 'ar' ? path.stepsAr : path.stepsEn).map((step, idx) => (
                    <li key={step}>
                      <span>0{idx + 1}</span>
                      <strong>{step}</strong>
                    </li>
                  ))}
                </ol>

                <div className="home-v2-path-bottom">
                  <span className="home-v2-path-level">{lang === 'ar' ? path.levelAr : path.levelEn}</span>
                  <Link to={path.href} className="home-v2-path-link">
                    {t('Start Track', 'ابدأ المسار')} <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. How CODLY Works + Platform Ecosystem */}
      <section className="home-v2-section">
        <div className="courses-container">
          <div className="home-v2-section-head is-centered">
            <span className="home-v2-eyebrow">{t('THE CODLY METHODOLOGY', 'منهجية كودلي التعليمية')}</span>
            <h2>{t('Designed for Real Skill Mastery, Not Passive Watching', 'صُممت لإتقان المهارات عملياً، لا للمشاهدة السلبية')}</h2>
            <p>
              {t(
                'Every course follows a structured learn-practice-build-verify loop that turns curiosity into a portfolio employers trust.',
                'كل دورة تتبع حلقة منظمة من التعلم والتطبيق والبناء والتحقق، لتحوّل شغفك إلى مشاريع وشهادات موثوقة.'
              )}
            </p>
          </div>

          <div className="home-v2-steps-grid">
            {learningSteps.map((step, index) => (
              <article className="home-v2-step-card" key={step.titleEn}>
                <div className="home-v2-step-top">
                  <span className="home-v2-step-icon">{step.icon}</span>
                  <span className="home-v2-step-num">{String(index + 1).padStart(2, '0')}</span>
                </div>
                <h3>{lang === 'ar' ? step.titleAr : step.titleEn}</h3>
                <p>{lang === 'ar' ? step.bodyAr : step.bodyEn}</p>
                <Link to={step.href} className="home-v2-step-link">
                  {lang === 'ar' ? step.actionAr : step.actionEn} <ArrowRight size={14} />
                </Link>
              </article>
            ))}
          </div>

          {/* Ecosystem Portals (Students / Parents / Mentors & Teams) */}
          <div className="home-v2-ecosystem-grid">
            {ecosystemPortals.map((portal) => (
              <article key={portal.titleEn} className="home-v2-portal-card">
                <div className="home-v2-portal-header">
                  <span className="home-v2-portal-icon">{portal.icon}</span>
                  <span className="home-v2-portal-badge">{lang === 'ar' ? portal.badgeAr : portal.badgeEn}</span>
                </div>
                <h3>{lang === 'ar' ? portal.titleAr : portal.titleEn}</h3>
                <p>{lang === 'ar' ? portal.bodyAr : portal.bodyEn}</p>
                <ul className="home-v2-portal-list">
                  {(lang === 'ar' ? portal.pointsAr : portal.pointsEn).map((point) => (
                    <li key={point}>
                      <CheckCircle2 size={15} />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <Link to={portal.href} className="home-v2-portal-link">
                  {lang === 'ar' ? portal.ctaAr : portal.ctaEn} <ArrowRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Meet Our Expert Instructors */}
      <section className="home-v2-section home-v2-surface-band">
        <div className="courses-container">
          <div className="home-v2-section-head">
            <div>
              <span className="home-v2-eyebrow">{t('OUR INSTRUCTORS', 'مدربونا المعتمدون')}</span>
              <h2>{t('Our Instructors & Mentors', 'نخبة المدربين والمحاضرين')}</h2>
              <p>
                {t(
                  'Industry engineers, researchers, and educators sharing real-world projects and mentoring every learner.',
                  'مهندسون وباحثون ومعلّمون متخصصون يشاركون مشاريع عملية حقيقية ويرافقون تطورك خطوة بخطوة.'
                )}
              </p>
            </div>
            <Link to="/courses" className="btn btn-outline">
              {t('See Their Courses', 'شاهد دوراتهم')} <ArrowRight size={15} />
            </Link>
          </div>

          <div className="home-v2-instructors-grid">
            {(() => {
              const gradients = [
                'linear-gradient(135deg, #4F46E5, #7657FF)',
                'linear-gradient(135deg, #0EA5E9, #25D9C3)',
                'linear-gradient(135deg, #7C3AED, #EC4899)',
                'linear-gradient(135deg, #10B981, #059669)',
              ];
              const liveInstructors: Record<string, any>[] = Array.isArray(data?.instructors)
                ? data.instructors
                : [];
              const displayList =
                liveInstructors.length > 0
                  ? liveInstructors.map((inst, idx) => {
                      const fullName =
                        inst.profile?.displayName ||
                        `${inst.profile?.firstName || ''} ${inst.profile?.lastName || ''}`.trim() ||
                        inst.email;
                      const initials = fullName
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p: string) => p[0] || '')
                        .join('')
                        .toUpperCase() || 'IN';
                      const headline =
                        inst.instructorProfile?.headline ||
                        inst.profile?.occupation ||
                        t('Certified CODLY Instructor', 'مدرب معتمد في كودلي');
                      const bio =
                        inst.profile?.bio ||
                        t(
                          'Sharing hands-on engineering workflows, code reviews, and career-ready projects on CODLY.',
                          'يقدّم مسارات تطبيقية ومراجعات عملية للأكواد ومشاريع جاهزة لسوق العمل على منصة كودلي.'
                        );
                      const courseCount = inst.stats?.publishedCourses ?? inst._count?.coursesCreated ?? 0;
                      const learnersCount = inst.stats?.totalLearners ?? 0;
                      const avgRating = inst.stats?.avgRating;
                      return {
                        id: inst.id,
                        initials,
                        avatarUrl: inst.profile?.avatarUrl || null,
                        gradient: gradients[idx % gradients.length],
                        name: fullName,
                        role: headline,
                        specialty:
                          courseCount > 0
                            ? `${courseCount} ${t(courseCount === 1 ? 'Course' : 'Courses', 'دورات')}`
                            : t('New Instructor', 'مدرب جديد'),
                        bio,
                        learnersLabel: `${learnersCount} ${t('learners', 'متعلم')}`,
                        ratingLabel: avgRating ? Number(avgRating).toFixed(1) : t('New', 'جديد'),
                      };
                    })
                  : instructors.map((inst, idx) => ({
                      id: `fallback-${idx}`,
                      initials: inst.initials,
                      avatarUrl: null,
                      gradient: inst.gradient,
                      name: inst.name,
                      role: lang === 'ar' ? inst.roleAr : inst.roleEn,
                      specialty: lang === 'ar' ? inst.specialtyAr : inst.specialtyEn,
                      bio: lang === 'ar' ? inst.bioAr : inst.bioEn,
                      learnersLabel: `${inst.students} ${t('learners', 'متعلم')}`,
                      ratingLabel: inst.rating,
                    }));

              return displayList.map((inst) => (
                <article key={inst.id} className="home-v2-instructor-card">
                  <div className="home-v2-instructor-head">
                    {inst.avatarUrl ? (
                      <img
                        src={inst.avatarUrl}
                        alt={inst.name}
                        className="home-v2-instructor-avatar"
                        style={{ objectFit: 'cover' }}
                      />
                    ) : (
                      <div className="home-v2-instructor-avatar" style={{ background: inst.gradient }}>
                        {inst.initials}
                      </div>
                    )}
                    <div>
                      <h3>{inst.name}</h3>
                      <span className="home-v2-instructor-role">{inst.role}</span>
                    </div>
                  </div>
                  <span className="home-v2-instructor-chip">{inst.specialty}</span>
                  <p>{inst.bio}</p>
                  <div className="home-v2-instructor-stats">
                    <span>
                      <Users size={13} /> {inst.learnersLabel}
                    </span>
                    <span>
                      <Star size={13} fill="#F59E0B" color="#F59E0B" /> {inst.ratingLabel}
                    </span>
                  </div>
                </article>
              ));
            })()}
          </div>
        </div>
      </section>

      {/* 8. Learner & Parent Success Stories */}
      <section className="home-v2-section">
        <div className="courses-container">
          <div className="home-v2-section-head is-centered">
            <span className="home-v2-eyebrow">{t('COMMUNITY OUTCOMES', 'قصص نجاح مجتمع كودلي')}</span>
            <h2>{t('Loved by Students, Career Switchers & Parents', 'آراء طلابنا وأولياء الأمور حول تجربتهم')}</h2>
            <p>
              {t(
                'Real progress from learners building portfolios, acing interviews, and discovering the joy of coding.',
                'نتائج حقيقية لمتعلمين يبنون ملفات أعمال قوية وينجحون في المقابلات ويكتشفون متعة البرمجة.'
              )}
            </p>
          </div>

          <div className="home-v2-testimonials-grid">
            {testimonials.map((item) => (
              <article key={item.name} className="home-v2-testimonial-card">
                <div className="home-v2-testimonial-top">
                  <div className="home-v2-stars" aria-label="5 out of 5 stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} size={14} fill="#F59E0B" color="#F59E0B" />
                    ))}
                  </div>
                  <Quote size={20} className="home-v2-quote-icon" aria-hidden="true" />
                </div>
                <p className="home-v2-testimonial-body">“{lang === 'ar' ? item.quoteAr : item.quoteEn}”</p>
                <div className="home-v2-testimonial-author">
                  <span className="home-v2-testimonial-avatar">{item.initials}</span>
                  <div>
                    <strong>{item.name}</strong>
                    <span>
                      {lang === 'ar' ? item.roleAr : item.roleEn} · {lang === 'ar' ? item.trackAr : item.trackEn}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Final Conversion CTA Banner */}
      <section className="home-v2-cta-wrap">
        <div className="courses-container">
          <div className="home-v2-cta-banner">
            <div className="home-v2-cta-copy">
              <span className="home-v2-eyebrow is-mint">{t('START TODAY — FREE ACCESS AVAILABLE', 'ابدأ اليوم — دورات مجانية متاحة')}</span>
              <h2>{t('Ready to Code Your Future with CODLY?', 'مستعد لبرمجة مستقبلك مع كودلي؟')}</h2>
              <p>
                {t(
                  'Create a free account to explore interactive coding lessons, join live sessions, or unlock unlimited access with CODLY Pro.',
                  'أنشئ حساباً مجانياً لتجربة الدروس البرمجية التفاعلية والانضمام للجلسات المباشرة، أو افتح الوصول الشامل بباقة كودلي برو.'
                )}
              </p>
            </div>
            <div className="home-v2-cta-actions">
              <Link to="/register" className="btn btn-mint home-v2-btn-lg">
                {t('Create Free Account', 'إنشاء حساب مجاني')} <ArrowRight size={16} />
              </Link>
              <Link to="/pricing" className="btn home-v2-btn-ghost home-v2-btn-lg">
                {t('View Membership Plans', 'عرض خطط الاشتراك')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
