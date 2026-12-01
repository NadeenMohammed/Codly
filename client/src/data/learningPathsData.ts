import { fallbackCourses, FallbackCourse } from './catalogFallback';

export interface LearningPathCourseItem {
  position: number;
  courseId: string;
  milestoneEn: string;
  milestoneAr: string;
  course: FallbackCourse;
}

export interface LearningPathData {
  id: string;
  slug: string;
  badgeEn: string;
  badgeAr: string;
  accent: 'indigo' | 'mint' | 'violet' | 'sky' | 'amber' | 'emerald';
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'KIDS';
  estimatedHrs: number;
  weeksEstimate: number;
  projectsCount: number;
  enrolledCount: number;
  rating: number;
  targetRolesEn: string[];
  targetRolesAr: string[];
  skillsEn: string[];
  skillsAr: string[];
  outcomesEn: string[];
  outcomesAr: string[];
  goalKey: 'web' | 'ai' | 'mobile-design' | 'cloud-sec' | 'kids';
  courses: LearningPathCourseItem[];
}

function getCourse(id: string): FallbackCourse {
  const found = fallbackCourses.find((c) => c.id === id);
  if (!found) return fallbackCourses[0];
  return found;
}

export const fallbackLearningPaths: LearningPathData[] = [
  {
    id: 'lp-fullstack',
    slug: 'full-stack-software-engineer',
    badgeEn: 'CAREER TRACK',
    badgeAr: 'مسار مهني شامل',
    accent: 'indigo',
    titleEn: 'Full-Stack Software Engineer',
    titleAr: 'مهندس برمجيات متكامل (Full-Stack)',
    subtitleEn: 'From programming basics to shipping containerized TypeScript & PostgreSQL SaaS apps.',
    subtitleAr: 'من أساسيات البرمجة حتى بناء ونشر تطبيقات SaaS متكاملة بـ TypeScript وPostgreSQL.',
    descriptionEn:
      'Build the end-to-end engineering skills hiring teams look for: clean logic in Python, strongly-typed React & Node.js applications, relational PostgreSQL design, and automated Docker/Kubernetes delivery.',
    descriptionAr:
      'اكتسب مهارات الهندسة البرمجية المتكاملة التي تطلبها الشركات: التفكير المنطقي، وبناء تطبيقات React وNode.js بـ TypeScript، وتصميم قواعد بيانات PostgreSQL، والنشر السحابي.',
    level: 'BEGINNER',
    estimatedHrs: 90,
    weeksEstimate: 12,
    projectsCount: 4,
    enrolledCount: 2140,
    rating: 4.9,
    targetRolesEn: ['Full-Stack Developer', 'TypeScript Engineer', 'Backend API Developer'],
    targetRolesAr: ['مطور ويب متكامل', 'مهندس TypeScript', 'مطور واجهات برمجية خلفية'],
    skillsEn: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Prisma ORM', 'Docker & CI/CD'],
    skillsAr: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Prisma ORM', 'Docker وCI/CD'],
    outcomesEn: [
      'Architect relational databases, REST APIs, and role-based JWT authentication',
      'Build responsive bilingual React interfaces with real-time state sync',
      'Containerize and ship dependable services with Docker and CI/CD pipelines',
    ],
    outcomesAr: [
      'تصميم قواعد بيانات علائقية وواجهات REST مع مصادقة JWT ونظام صلاحيات',
      'بناء واجهات React متجاوبة ثنائية اللغة مع مزامنة فورية للبيانات',
      'تحويل الخدمات إلى حاويات Docker ونشرها بمسارات CI/CD موثوقة',
    ],
    goalKey: 'web',
    courses: [
      {
        position: 1,
        courseId: 'python',
        milestoneEn: 'Core Programming Foundations',
        milestoneAr: 'أساسيات البرمجة والمنطق',
        course: getCourse('python'),
      },
      {
        position: 2,
        courseId: 'fullstack',
        milestoneEn: 'Full-Stack Web & Database Engineering',
        milestoneAr: 'هندسة الويب وقواعد البيانات المتكاملة',
        course: getCourse('fullstack'),
      },
      {
        position: 3,
        courseId: 'cloud',
        milestoneEn: 'Cloud Containers & Automated Delivery',
        milestoneAr: 'الحاويات السحابية والنشر الآلي',
        course: getCourse('cloud'),
      },
    ],
  },
  {
    id: 'lp-ai',
    slug: 'python-applied-ai-engineer',
    badgeEn: 'HIGH DEMAND',
    badgeAr: 'الأكثر طلباً',
    accent: 'violet',
    titleEn: 'Python & Applied AI Engineer',
    titleAr: 'مهندس بايثون والذكاء الاصطناعي التطبيقي',
    subtitleEn: 'Master Python programming and turn real datasets into deployed machine learning models.',
    subtitleAr: 'أتقن لغة بايثون وحوّل البيانات الحقيقية إلى نماذج تعلم آلي منشورة وعملية.',
    descriptionEn:
      'Designed for aspiring AI and data practitioners. Start from zero with interactive Python labs, then advance into feature engineering, scikit-learn pipelines, evaluation metrics, and serving live prediction APIs.',
    descriptionAr:
      'مصمم للطامحين في مجالات البيانات والذكاء الاصطناعي. ابدأ من الصفر بمختبرات بايثون التفاعلية ثم انتقل إلى هندسة الخصائص وبناء وتقييم ونشر نماذج التعلم الآلي.',
    level: 'BEGINNER',
    estimatedHrs: 63,
    weeksEstimate: 9,
    projectsCount: 3,
    enrolledCount: 1860,
    rating: 4.9,
    targetRolesEn: ['Junior ML Engineer', 'Python Data Analyst', 'Applied AI Developer'],
    targetRolesAr: ['مهندس تعلم آلي', 'محلل بيانات ببايثون', 'مطور ذكاء اصطناعي تطبيقي'],
    skillsEn: ['Python 3', 'Data Structures', 'scikit-learn', 'Model Evaluation', 'Prediction APIs'],
    skillsAr: ['بايثون 3', 'هياكل البيانات', 'scikit-learn', 'تقييم النماذج', 'واجهات التنبؤ API'],
    outcomesEn: [
      'Write clean, modular Python code for data cleaning and automation',
      'Train and validate reproducible machine learning pipelines without data leakage',
      'Package and serve trained models behind a clean REST prediction service',
    ],
    outcomesAr: [
      'كتابة كود بايثون نظيف ومنظم لمعالجة البيانات وأتمتتها',
      'تدريب والتحقق من مسارات تعلم آلي قابلة لإعادة الإنتاج بدقة عالية',
      'تقديم النماذج المدربة عبر واجهة API جاهزة للتطبيقات الواقعية',
    ],
    goalKey: 'ai',
    courses: [
      {
        position: 1,
        courseId: 'python',
        milestoneEn: 'Python Syntax, Logic & Problem Solving',
        milestoneAr: 'قواعد بايثون وحل المشكلات',
        course: getCourse('python'),
      },
      {
        position: 2,
        courseId: 'ml',
        milestoneEn: 'Applied Machine Learning & Deployment',
        milestoneAr: 'التعلم الآلي التطبيقي ونشر النماذج',
        course: getCourse('ml'),
      },
    ],
  },
  {
    id: 'lp-mobile',
    slug: 'cross-platform-mobile-developer',
    badgeEn: 'MOBILE STUDIO',
    badgeAr: 'مسار تطبيقات الجوال',
    accent: 'sky',
    titleEn: 'Cross-Platform Mobile App Developer',
    titleAr: 'مطور تطبيقات الجوال متعددة المنصات',
    subtitleEn: 'Design intuitive mobile experiences and ship production iOS & Android apps with React Native.',
    subtitleAr: 'صمّم تجارب جوال مميزة وأطلق تطبيقات iOS وAndroid احترافية باستخدام React Native.',
    descriptionEn:
      'Combine product design fundamentals with React Native & TypeScript engineering. Learn to prototype accessible mobile flows, connect secure APIs, and prepare polished apps for store release.',
    descriptionAr:
      'ادمج أساسيات تصميم تجربة المستخدم مع هندسة React Native وTypeScript لبناء تطبيقات سريعة وميسرة ومتصلة بالواجهات البرمجية.',
    level: 'INTERMEDIATE',
    estimatedHrs: 59,
    weeksEstimate: 8,
    projectsCount: 3,
    enrolledCount: 1320,
    rating: 4.8,
    targetRolesEn: ['React Native Developer', 'Mobile UI Engineer', 'Cross-Platform App Builder'],
    targetRolesAr: ['مطور React Native', 'مهندس واجهات الجوال', 'مطور تطبيقات متعددة المنصات'],
    skillsEn: ['UI/UX Prototyping', 'React Native', 'Expo', 'TypeScript', 'Mobile Navigation', 'REST APIs'],
    skillsAr: ['تصميم النماذج التفاعلية', 'React Native', 'Expo', 'TypeScript', 'التنقل بالجوال', 'واجهات APIs'],
    outcomesEn: [
      'Conduct user research and wireframe crisp mobile task flows',
      'Build reusable cross-platform screens with smooth navigation and accessibility',
      'Integrate live REST APIs and package store-ready mobile builds',
    ],
    outcomesAr: [
      'تنفيذ بحث المستخدم ورسم تدفقات شاشات جوال واضحة ومريحة',
      'بناء مكونات وشاشات متعددة المنصات مع تنقل سلس وإمكانية وصول عالية',
      'ربط التطبيق بواجهات APIs وتجهيزه للنشر في المتاجر',
    ],
    goalKey: 'mobile-design',
    courses: [
      {
        position: 1,
        courseId: 'design',
        milestoneEn: 'Mobile UX Research & Interface Design',
        milestoneAr: 'تصميم تجربة وواجهات التطبيق',
        course: getCourse('design'),
      },
      {
        position: 2,
        courseId: 'mobile',
        milestoneEn: 'React Native & TypeScript Engineering',
        milestoneAr: 'تطوير التطبيق بـ React Native وTypeScript',
        course: getCourse('mobile'),
      },
    ],
  },
  {
    id: 'lp-cloud-sec',
    slug: 'cloud-devops-security-specialist',
    badgeEn: 'ADVANCED INFRASTRUCTURE',
    badgeAr: 'مسار متقدم للبنية والأمان',
    accent: 'mint',
    titleEn: 'Cloud, DevOps & Defensive Security',
    titleAr: 'الحوسبة السحابية وDevOps والدفاع السيبراني',
    subtitleEn: 'Deploy resilient Kubernetes workloads and harden applications against real-world threats.',
    subtitleAr: 'انشر خدمات موثوقة على Kubernetes وعزّز أمان التطبيقات ضد التهديدات الواقعية.',
    descriptionEn:
      'Built for developers and IT engineers advancing into DevSecOps. Master Docker multi-stage builds, Kubernetes rollouts, threat modeling, OWASP hardening, and security monitoring.',
    descriptionAr:
      'مصمم للمطورين ومهندسي النظم للانتقال إلى DevSecOps: إتقان Docker وKubernetes ونمذجة التهديدات وتأمين التطبيقات والمراقبة الدفاعية.',
    level: 'ADVANCED',
    estimatedHrs: 68,
    weeksEstimate: 10,
    projectsCount: 4,
    enrolledCount: 940,
    rating: 4.8,
    targetRolesEn: ['DevOps Engineer', 'DevSecOps Specialist', 'Cloud Infrastructure Engineer'],
    targetRolesAr: ['مهندس DevOps', 'أخصائي DevSecOps', 'مهندس بنية سحابية'],
    skillsEn: ['Docker', 'Kubernetes', 'CI/CD Pipelines', 'Threat Modeling', 'App Hardening', 'Observability'],
    skillsAr: ['Docker', 'Kubernetes', 'مسارات CI/CD', 'نمذجة التهديدات', 'تعزيز أمان التطبيقات', 'المراقبة'],
    outcomesEn: [
      'Containerize services safely and orchestrate scalable Kubernetes deployments',
      'Assess application attack surfaces and mitigate top security vulnerabilities',
      'Combine automated delivery pipelines with defensive monitoring and runbooks',
    ],
    outcomesAr: [
      'بناء حاويات آمنة وإدارة نشر التطبيقات القابلة للتوسع على Kubernetes',
      'تقييم سطح الهجوم ومعالجة أبرز الثغرات الأمنية في التطبيقات',
      'الجمع بين أتمتة التسليم والمراقبة الدفاعية وأدلة التشغيل',
    ],
    goalKey: 'cloud-sec',
    courses: [
      {
        position: 1,
        courseId: 'cloud',
        milestoneEn: 'Containers, Kubernetes & CI/CD Delivery',
        milestoneAr: 'الحاويات وKubernetes وأتمتة النشر',
        course: getCourse('cloud'),
      },
      {
        position: 2,
        courseId: 'cyber',
        milestoneEn: 'Threat Modeling & Defensive Security',
        milestoneAr: 'نمذجة التهديدات والدفاع السيبراني',
        course: getCourse('cyber'),
      },
    ],
  },
  {
    id: 'lp-design-eng',
    slug: 'product-designer-to-frontend',
    badgeEn: 'DESIGN & CODE',
    badgeAr: 'التصميم والبرمجة معاً',
    accent: 'amber',
    titleEn: 'UI/UX Product Designer & Frontend Builder',
    titleAr: 'مصمم منتجات UI/UX ومطور واجهات',
    subtitleEn: 'Bridge the gap between Figma design systems and production TypeScript web apps.',
    subtitleAr: 'اجمع بين أنظمة التصميم الاحترافية في Figma وتنفيذها فعلياً بتقنيات الويب الحديثة.',
    descriptionEn:
      'Learn how top product teams ship cohesive interfaces. Start with user discovery, wireframing, and accessible design systems, then bring your prototypes to life with React and TypeScript.',
    descriptionAr:
      'تعلّم كيف تطلق فرق المنتجات الكبرى واجهات متناسقة: من بحث المستخدم وبناء نظم التصميم حتى تحويل النماذج الأولية إلى تطبيقات React حقيقية.',
    level: 'BEGINNER',
    estimatedHrs: 64,
    weeksEstimate: 9,
    projectsCount: 3,
    enrolledCount: 1180,
    rating: 4.8,
    targetRolesEn: ['UI/UX Product Designer', 'Design Engineer', 'Frontend Developer'],
    targetRolesAr: ['مصمم منتجات UI/UX', 'مهندس تصميم واجهات', 'مطور واجهات أمامية'],
    skillsEn: ['User Research', 'Wireframing', 'Design Systems', 'WCAG Accessibility', 'React', 'TypeScript'],
    skillsAr: ['بحث المستخدم', 'المخططات الأولية', 'نظم التصميم', 'إمكانية الوصول', 'React', 'TypeScript'],
    outcomesEn: [
      'Design accessible, consistent multi-screen product systems in Figma',
      'Run usability testing and turn user feedback into measurable UX improvements',
      'Translate visual systems directly into clean, typed React components',
    ],
    outcomesAr: [
      'تصميم أنظمة منتجات رقمية متناسقة وميسرة باستخدام Figma',
      'إجراء اختبارات قابلية الاستخدام وتحسين التجربة بناءً على بيانات حقيقية',
      'تحويل التصميمات مباشرة إلى مكونات React نظيفة وقابلة لإعادة الاستخدام',
    ],
    goalKey: 'mobile-design',
    courses: [
      {
        position: 1,
        courseId: 'design',
        milestoneEn: 'Product Discovery, UX & Design Systems',
        milestoneAr: 'اكتشاف المنتج وتجربة المستخدم ونظم التصميم',
        course: getCourse('design'),
      },
      {
        position: 2,
        courseId: 'fullstack',
        milestoneEn: 'Interactive Frontend & Full-Stack Implementation',
        milestoneAr: 'التنفيذ التفاعلي للواجهات والتطبيق المتكامل',
        course: getCourse('fullstack'),
      },
    ],
  },
  {
    id: 'lp-kids',
    slug: 'young-coders-game-creators',
    badgeEn: 'AGES 8–14 + PARENT PORTAL',
    badgeAr: '8–14 سنة + بوابة ولي الأمر',
    accent: 'emerald',
    titleEn: 'Young Coders & Game Creators Track',
    titleAr: 'مسار المبرمجين الصغار وصنّاع الألعاب',
    subtitleEn: 'A playful, safe introduction to algorithms, mini-game building, and real Python code.',
    subtitleAr: 'بداية آمنة وممتعة في الخوارزميات وبناء الألعاب والانتقال السلس لكتابة كود بايثون الحقيقي.',
    descriptionEn:
      'Crafted specifically for kids and teens ages 8–14. Young learners start with visual logic and mini-games, then graduate to their first real Python projects — with live streak & progress updates for parents.',
    descriptionAr:
      'مسار مصمم خصيصاً للأطفال والناشئين (8–14 سنة): يبدأ بالمنطق البصري وبناء الألعاب، ثم ينتقل لكتابة مشاريع بايثون حقيقية مع متابعة لحظية لولي الأمر.',
    level: 'KIDS',
    estimatedHrs: 33,
    weeksEstimate: 6,
    projectsCount: 3,
    enrolledCount: 1490,
    rating: 4.9,
    targetRolesEn: ['Young Game Creator', 'Junior Python Coder', 'STEM Problem Solver'],
    targetRolesAr: ['صانع ألعاب صغير', 'مبرمج بايثون ناشئ', 'مبدع حل المشكلات البرمجية'],
    skillsEn: ['Creative Logic', 'Algorithms', 'Game Design', 'Python Basics', 'Parent Progress Tracking'],
    skillsAr: ['المنطق الإبداعي', 'الخوارزميات', 'تصميم الألعاب', 'أساسيات بايثون', 'متابعة ولي الأمر'],
    outcomesEn: [
      'Build logical thinking, sequences, loops, and creative problem-solving confidence',
      'Design, playtest, and present an original interactive mini-game',
      'Transition smoothly into writing real Python programs in CODLY Lab',
    ],
    outcomesAr: [
      'تنمية التفكير المنطقي واستخدام الحلقات والشروط بثقة وإبداع',
      'تصميم واختبار وتقديم لعبة صغيرة تفاعلية بالكامل',
      'الانتقال السلس لكتابة برامج بايثون حقيقية داخل مختبر كودلي',
    ],
    goalKey: 'kids',
    courses: [
      {
        position: 1,
        courseId: 'kids',
        milestoneEn: 'Visual Logic & Mini-Game Creation',
        milestoneAr: 'المنطق البصري وبناء الألعاب الصغيرة',
        course: getCourse('kids'),
      },
      {
        position: 2,
        courseId: 'python',
        milestoneEn: 'First Real-World Python Coding Projects',
        milestoneAr: 'أول مشاريع برمجة حقيقية بلغة بايثون',
        course: getCourse('python'),
      },
    ],
  },
];
