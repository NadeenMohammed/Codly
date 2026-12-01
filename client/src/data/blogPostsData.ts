import { CourseCoverTheme } from '../components/courses/CourseCard';

export type BlogCategoryId =
  | 'engineering'
  | 'ai-data'
  | 'career'
  | 'parents-kids'
  | 'design'
  | 'security';

export interface BlogArticleData {
  id: string;
  slug: string;
  category: BlogCategoryId;
  categoryLabelEn: string;
  categoryLabelAr: string;
  featured?: boolean;
  coverTheme: CourseCoverTheme;
  readTimeMin: number;
  publishedAt: string;
  authorName: string;
  authorInitials: string;
  authorRoleEn: string;
  authorRoleAr: string;
  authorGradient: string;
  titleEn: string;
  titleAr: string;
  excerptEn: string;
  excerptAr: string;
  paragraphsEn: string[];
  paragraphsAr: string[];
  takeawaysEn: string[];
  takeawaysAr: string[];
  tagsEn: string[];
  tagsAr: string[];
  relatedCourseSlug: string;
  relatedCourseTitleEn: string;
  relatedCourseTitleAr: string;
}

export const blogCategories: Array<{ id: 'all' | BlogCategoryId; labelEn: string; labelAr: string }> = [
  { id: 'all', labelEn: 'All Articles', labelAr: 'كل المقالات' },
  { id: 'engineering', labelEn: 'Engineering', labelAr: 'هندسة البرمجيات' },
  { id: 'ai-data', labelEn: 'AI & Data', labelAr: 'الذكاء الاصطناعي والبيانات' },
  { id: 'career', labelEn: 'Career Guide', labelAr: 'دليل المسار المهني' },
  { id: 'parents-kids', labelEn: 'Parents & Kids', labelAr: 'أولياء الأمور والأطفال' },
  { id: 'design', labelEn: 'UI/UX Design', labelAr: 'تصميم UI/UX' },
  { id: 'security', labelEn: 'Cloud & Security', labelAr: 'السحابة والأمان' },
];

export const fallbackBlogPosts: BlogArticleData[] = [
  {
    id: 'blog-1',
    slug: 'how-to-learn-coding-effectively-in-2026',
    category: 'engineering',
    categoryLabelEn: 'Engineering',
    categoryLabelAr: 'هندسة البرمجيات',
    featured: true,
    coverTheme: 'fullstack',
    readTimeMin: 6,
    publishedAt: '2026-11-18',
    authorName: 'Omar Khaled',
    authorInitials: 'OK',
    authorRoleEn: 'Principal Full-Stack Architect',
    authorRoleAr: 'مهندس برمجيات متكامل رئيسي',
    authorGradient: 'linear-gradient(135deg, #4F46E5, #7657FF)',
    titleEn: 'How to Master Software Engineering Through Project-Based Learning',
    titleAr: 'كيف تتقن هندسة البرمجيات من خلال التعلم القائم على المشاريع',
    excerptEn:
      'Why building real full-stack systems with typed APIs, relational schemas, and code reviews beats passive tutorial watching every single time.',
    excerptAr:
      'لماذا يتفوق بناء الأنظمة الحقيقية وتصميم قواعد البيانات ومراجعة الكود على المشاهدة السلبية للدروس في كل مرة.',
    paragraphsEn: [
      'Most aspiring developers get stuck in what engineers call "tutorial purgatory": watching hours of clean, pre-rehearsed videos where every command succeeds on the first try, yet freezing the moment they open a blank editor.',
      'Real engineering fluency happens when you confront real trade-offs — designing a normalized PostgreSQL schema, handling failed network states in React, validating untrusted API payloads with Zod, and debugging edge cases that tutorials rarely show.',
      'At CODLY, every course is structured around a short learn-practice-ship loop: learn a focused concept in 10 minutes, immediately run code inside an isolated lab, and connect it into a capstone project reviewed by an instructor.',
      'Start small, ship weekly milestones, and write short notes explaining why you chose an architecture. Within three months, you will not just recognize syntax — you will have verifiable software you can walk any interviewer through.',
    ],
    paragraphsAr: [
      'يقع معظم المتعلمين الجدد في فخ المشاهدة المستمرة للدروس المسجلة حيث ينجح كل سطر كود من المحاولة الأولى، لكن بمجرد فتح محرر فارغ لبناء مشروع خاص تتوقف الأفكار.',
      'الإتقان الحقيقي لهندسة البرمجيات يأتي عندما تواجه قرارات وتحديات واقعية: تصميم جداول PostgreSQL بعلاقات سليمة، ومعالجة حالات الخطأ والتحميل في React، والتحقق من مدخلات واجهات APIs، وتصحيح الأخطاء الفعلية.',
      'في كودلي، يعتمد كل منهج على دورة تطبيق سريعة: تعلّم مفهوماً مركزاً في دقائق، ثم طبّقه فوراً داخل مختبر الكود، ثم اربطه بمشروع نهائي يراجعه المدرب بملاحظات عملية.',
      'ابدأ بمشاريع صغيرة وأطلق إنجازاً أسبوعياً ودوّن أسباب قراراتك التقنية. خلال أشهر قليلة ستنتقل من مجرد قراءة الكود إلى امتلاك ملف أعمال حقيقي تفخر به في أي مقابلة.',
    ],
    takeawaysEn: [
      'Spend at least 65% of your study time writing and debugging your own code rather than re-watching lectures.',
      'Turn every new concept into a small, verifiable feature inside a living capstone repository.',
      'Seek structured code reviews early — catching architectural habits in week 2 saves months later.',
    ],
    takeawaysAr: [
      'خصص ما لا يقل عن 65% من وقت التعلم لكتابة الكود وحل المشكلات بيدك بدلاً من إعادة مشاهدة الفيديو.',
      'حوّل كل مفهوم جديد إلى ميزة فعلية داخل مشروع عملي متكامل.',
      'احرص على الحصول على مراجعة كود مبكرة من مدربين متخصصين لتجنب العادات البرمجية الخاطئة.',
    ],
    tagsEn: ['TypeScript', 'Project-Based', 'PostgreSQL', 'Career'],
    tagsAr: ['TypeScript', 'التعلم بالمشاريع', 'PostgreSQL', 'المسار المهني'],
    relatedCourseSlug: 'full-stack-typescript-mastery',
    relatedCourseTitleEn: 'Full-Stack TypeScript & PostgreSQL Mastery',
    relatedCourseTitleAr: 'احتراف تطوير الويب المتكامل باستخدام TypeScript و PostgreSQL',
  },
  {
    id: 'blog-2',
    slug: 'python-vs-javascript-first-language-2026',
    category: 'career',
    categoryLabelEn: 'Career Guide',
    categoryLabelAr: 'دليل المسار المهني',
    coverTheme: 'python',
    readTimeMin: 5,
    publishedAt: '2026-11-12',
    authorName: 'Nadia Mansour',
    authorInitials: 'NM',
    authorRoleEn: 'Lead Python & Data Educator',
    authorRoleAr: 'خبيرة تعليم بايثون والبيانات',
    authorGradient: 'linear-gradient(135deg, #0EA5E9, #25D9C3)',
    titleEn: 'Python vs. TypeScript in 2026: Which First Language Should You Choose?',
    titleAr: 'بايثون أم TypeScript في 2026: أي لغة برمجة تبدأ بها أولاً؟',
    excerptEn:
      'A practical decision framework comparing syntax readability, job demand, AI tooling, and web/mobile opportunities for beginners.',
    excerptAr:
      'دليل عملي للمقارنة بين سهولة التعلم وطلب سوق العمل وأدوات الذكاء الاصطناعي وتطوير الويب لاختيار لغتك الأولى بثقة.',
    paragraphsEn: [
      'Choosing your very first programming language can feel high-stakes, but the truth is that core concepts — variables, loops, functions, data structures, and decomposition — transfer smoothly across languages.',
      'Choose Python first if you want the gentlest syntax ramp or feel excited by data analysis, automation scripts, backend APIs, or Artificial Intelligence and Machine Learning.',
      'Choose TypeScript / JavaScript first if you are energized by visual feedback — building interactive websites, SaaS dashboards, and cross-platform mobile apps with React and React Native.',
      'Best of all: once you build two complete mini-projects in either language, picking up the second takes a fraction of the time.',
    ],
    paragraphsAr: [
      'قد يبدو اختيار أول لغة برمجة قراراً صعباً، لكن الحقيقة المطمئنة أن الأساسيات البرمجية — المتغيرات، الحلقات، الدوال، وهياكل البيانات — تنتقل بسهولة كبيرة بين اللغات.',
      'اختر بايثون أولاً إذا كنت تبحث عن أوضح صياغة للمبتدئين أو يستهويك تحليل البيانات والأتمتة والذكاء الاصطناعي والتعلم الآلي.',
      'اختر TypeScript وJavaScript إذا كنت تحب رؤية نتائج بصرية سريعة وبناء المواقع التفاعلية ولوحات التحكم وتطبيقات الجوال باستخدام React وReact Native.',
      'والأجمل أنك بمجرد إنجاز مشروعين عمليين بأي منهما، يصبح تعلم اللغة الثانية أسرع بكثير مما تتخيل.',
    ],
    takeawaysEn: [
      'Python wins for fastest beginner readability, Data Science, automation, and AI/ML tracks.',
      'TypeScript wins for full-stack web apps, interactive UIs, and React Native mobile development.',
      'Commit to one language for 6–8 weeks before switching so fundamentals truly stick.',
    ],
    takeawaysAr: [
      'بايثون تتفوق في بساطة البداية وعلوم البيانات والأتمتة والذكاء الاصطناعي.',
      'TypeScript تتفوق في تطوير الويب المتكامل والواجهات التفاعلية وتطبيقات الجوال.',
      'التزم بلغة واحدة لمدة 6 إلى 8 أسابيع قبل الانتقال لأخرى حتى تترسخ الأساسيات.',
    ],
    tagsEn: ['Python', 'TypeScript', 'Beginners'],
    tagsAr: ['بايثون', 'TypeScript', 'للمبتدئين'],
    relatedCourseSlug: 'python-foundations-for-everyone',
    relatedCourseTitleEn: 'Python Foundations for Everyone',
    relatedCourseTitleAr: 'أساسيات بايثون للجميع',
  },
  {
    id: 'blog-3',
    slug: 'from-dataset-to-prediction-api-ml-pipelines',
    category: 'ai-data',
    categoryLabelEn: 'AI & Data',
    categoryLabelAr: 'الذكاء الاصطناعي والبيانات',
    coverTheme: 'ml',
    readTimeMin: 7,
    publishedAt: '2026-11-05',
    authorName: 'Dr. Tarek Hassan',
    authorInitials: 'TH',
    authorRoleEn: 'AI & Machine Learning Researcher',
    authorRoleAr: 'باحث في الذكاء الاصطناعي والتعلم الآلي',
    authorGradient: 'linear-gradient(135deg, #7C3AED, #EC4899)',
    titleEn: 'From Raw Dataset to Deployed Prediction API: A Guide to Clean ML Pipelines',
    titleAr: 'من البيانات الخام إلى واجهة تنبؤ منشورة: دليلك لبناء مسارات تعلم آلي نظيفة',
    excerptEn:
      'Learn how scikit-learn pipelines eliminate subtle data leakage and make packaging machine learning models for production predictable.',
    excerptAr:
      'تعلّم كيف تمنع مسارات scikit-learn تسرب البيانات الخفي وتجعل تجهيز نماذج التعلم الآلي للإنتاج عملية موثوقة وسهلة.',
    paragraphsEn: [
      'Many beginner machine learning notebooks look impressive on paper — 96% accuracy! — yet fail dramatically on real user data because scaling or imputation was accidentally fitted before splitting train and test sets.',
      'Wrapping preprocessing steps and estimators inside a single scikit-learn Pipeline guarantees that every transformation is learned strictly from training folds and applied identically at inference time.',
      'Once your baseline pipeline passes cross-validation and error analysis, serializing the pipeline artifact behind a lightweight prediction endpoint turns an experiment into a product feature any web or mobile app can call.',
    ],
    paragraphsAr: [
      'تحقق كثير من دفاتر التعلم الآلي دقة مبهرة نظرياً، لكنها تتعثر عند تجربة بيانات حقيقية لأن خطوات المعالجة المسبقة طُبقت على كامل البيانات قبل التقسيم، ما يسبب تسرب البيانات.',
      'جمع خطوات التجهيز والنموذج داخل Pipeline موحد في scikit-learn يضمن تطبيق التحويلات بدقة وبنفس الترتيب أثناء التدريب وأثناء التنبؤ الفعلي.',
      'وبمجرد نجاح النموذج في التحقق المتقاطع وتحليل الأخطاء، يمكنك حفظه وتقديمه عبر واجهة API بسيطة ليتكامل مباشرة مع تطبيقات الويب والجوال.',
    ],
    takeawaysEn: [
      'Always split train/validation/test sets before running scalers, encoders, or feature selection.',
      'Start with an interpretable baseline model before tuning complex ensembles.',
      'Track experiment metrics and version saved pipeline artifacts for reproducible releases.',
    ],
    takeawaysAr: [
      'قسّم البيانات دائماً إلى تدريب وتحقق واختبار قبل أي عمليات تطبيع أو اختيار خصائص.',
      'ابدأ بنموذج أولي بسيط وواضح قبل الانتقال للنماذج المعقدة.',
      'سجّل مقاييس كل تجربة واحفظ إصدارات النماذج لضمان سهولة التتبع والنشر.',
    ],
    tagsEn: ['Machine Learning', 'scikit-learn', 'MLOps'],
    tagsAr: ['التعلم الآلي', 'scikit-learn', 'MLOps'],
    relatedCourseSlug: 'machine-learning-engineering',
    relatedCourseTitleEn: 'Applied Machine Learning Engineering',
    relatedCourseTitleAr: 'هندسة التعلم الآلي التطبيقي',
  },
  {
    id: 'blog-4',
    slug: 'how-coding-builds-confidence-for-kids',
    category: 'parents-kids',
    categoryLabelEn: 'Parents & Kids',
    categoryLabelAr: 'أولياء الأمور والأطفال',
    coverTheme: 'kids',
    readTimeMin: 4,
    publishedAt: '2026-10-28',
    authorName: 'Salma Youssef',
    authorInitials: 'SY',
    authorRoleEn: 'Youth Coding & Game Design Mentor',
    authorRoleAr: 'مرشدة برمجة الأطفال وتصميم الألعاب',
    authorGradient: 'linear-gradient(135deg, #10B981, #059669)',
    titleEn: 'How Building Mini-Games Sparks Algorithmic Thinking for Ages 8–14',
    titleAr: 'كيف يُنمي بناء الألعاب الصغيرة التفكير الخوارزمي والثقة لدى الأطفال (8–14 سنة)',
    excerptEn:
      'Why playful game loops, coordinates, and visible parent encouragement help young learners embrace debugging as a superpower.',
    excerptAr:
      'لماذا تساعد الألعاب التفاعلية والإحداثيات ومتابعة ولي الأمر الأطفال على تحويل الأخطاء البرمجية إلى مهارة إبداعية.',
    paragraphsEn: [
      'When a 10-year-old builds a character that jumps over obstacles and tracks points, they are practicing loops, conditionals, coordinate math, and decomposition without ever feeling like they are doing dry homework.',
      'Even more valuable than syntax is resilience: seeing a bug in a mini-game, testing a hypothesis, and watching the fix work immediately builds problem-solving confidence that carries into math, science, and school projects.',
      'Through CODLY’s dedicated Parent Portal, guardians can celebrate weekly study streaks, inspect completed projects, and encourage healthy, creative screen time.',
    ],
    paragraphsAr: [
      'عندما يصمم طفل في العاشرة شخصية تقفز فوق العقبات وتجمع النقاط، فهو يمارس عملياً الحلقات والشروط والإحداثيات وتقسيم المشكلات دون أن يشعر بملل الواجبات التقليدية.',
      'الأهم من حفظ الأوامر هو بناء المرونة الذهنية: اكتشاف خطأ في اللعبة وتجربة حل ورؤية النتيجة فوراً يمنح الطفل ثقة كبيرة تمتد للرياضيات والعلوم ومشاريع المدرسة.',
      'ومن خلال بوابة ولي الأمر في كودلي، يمكن للأهل متابعة سلسلة الالتزام الأسبوعي والاحتفاء بالمشاريع المكتملة وتشجيع وقت شاشة إبداعي ومفيد.',
    ],
    takeawaysEn: [
      'Game projects make abstract logic (loops, events, coordinates) tangible and joyful.',
      'Normalize debugging early — bugs are clues, not failures.',
      'Use the Parent Portal to celebrate weekly streaks and playtest your child’s finished games together.',
    ],
    takeawaysAr: [
      'بناء الألعاب يحوّل المفاهيم المجردة مثل الحلقات والأحداث إلى تجربة ممتعة وملموسة.',
      'علّم طفلك أن الأخطاء البرمجية أدلة للحل وليست فشلاً.',
      'شارك طفلك تجربة ألعابه المكتملة وتابع تقدمه عبر بوابة ولي الأمر.',
    ],
    tagsEn: ['Kids Coding', 'STEM', 'Parent Portal'],
    tagsAr: ['برمجة الأطفال', 'STEM', 'بوابة ولي الأمر'],
    relatedCourseSlug: 'creative-logic-for-young-coders',
    relatedCourseTitleEn: 'Creative Logic & Game Building for Young Coders',
    relatedCourseTitleAr: 'المنطق الإبداعي وبناء الألعاب للمبرمجين الصغار',
  },
  {
    id: 'blog-5',
    slug: 'designing-accessible-bilingual-rtl-interfaces',
    category: 'design',
    categoryLabelEn: 'UI/UX Design',
    categoryLabelAr: 'تصميم UI/UX',
    coverTheme: 'design',
    readTimeMin: 6,
    publishedAt: '2026-10-19',
    authorName: 'Laila Samir',
    authorInitials: 'LS',
    authorRoleEn: 'Product Design Lead',
    authorRoleAr: 'قائدة تصميم المنتجات الرقمية',
    authorGradient: 'linear-gradient(135deg, #D97706, #F59E0B)',
    titleEn: 'Designing Accessible Bilingual (EN + AR RTL) Interfaces Without Breaking Layouts',
    titleAr: 'تصميم واجهات ميسرة ثنائية اللغة (عربي RTL وإنجليزي) دون كسر التخطيط',
    excerptEn:
      'Practical CSS logical properties, typography pairing (Inter + Cairo), and contrast checklists we use across CODLY.',
    excerptAr:
      'خصائص CSS المنطقية، وتنسيق الخطوط (Inter وCairo)، وقائمة فحص التباين التي نعتمدها لبناء واجهات كودلي.',
    paragraphsEn: [
      'Great Arabic and English products should never treat Right-to-Left (RTL) support as an afterthought. When margins, padding, and borders rely on physical left/right rules, switching languages instantly breaks alignment.',
      'By adopting CSS logical properties (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`) and pairing crisp Latin typography (Inter) with geometric Arabic typography (Cairo), layouts mirror naturally with zero duplicate stylesheets.',
      'Always test both light and dark themes at WCAG AA/AAA contrast ratios — legible educational platforms reduce eye strain during long study sessions.',
    ],
    paragraphsAr: [
      'المنتجات الاحترافية ثنائية اللغة لا تتعامل مع دعم العربية (RTL) كإضافة لاحقة، لأن الاعتماد على الخصائص الفيزيائية مثل left وright يكسر التناسق بمجرد تبديل اللغة.',
      'باستخدام خصائص CSS المنطقية مثل `inset-inline-start` و`padding-inline-end` مع تناغم خط Inter للإنجليزية وCairo للعربية، ينعكس التصميم تلقائياً وبنظافة تامة.',
      'احرص دائماً على اختبار التباين في الوضعين الفاتح والداكن لضمان راحة العين أثناء جلسات التعلم الطويلة.',
    ],
    takeawaysEn: [
      'Use CSS logical properties (`inline-start` / `inline-end`) across all components.',
      'Pair harmonious English and Arabic font weights and line heights for balanced rhythm.',
      'Verify keyboard focus rings and color contrast in both light and dark modes.',
    ],
    takeawaysAr: [
      'استخدم خصائص CSS المنطقية في كل المكونات لضمان انعكاس سليم تلقائياً.',
      'اضبط أوزان الخطوط وارتفاع الأسطر بين العربية والإنجليزية لتوازن بصري مريح.',
      'اختبر تباين الألوان وحالات التركيز في الوضع الفاتح والوضع الداكن.',
    ],
    tagsEn: ['UI/UX', 'RTL Design', 'Accessibility'],
    tagsAr: ['UI/UX', 'تصميم RTL', 'إمكانية الوصول'],
    relatedCourseSlug: 'ui-ux-product-design',
    relatedCourseTitleEn: 'UI/UX Design for Digital Products',
    relatedCourseTitleAr: 'تصميم تجربة وواجهات المنتجات الرقمية',
  },
  {
    id: 'blog-6',
    slug: '5-production-security-checks-before-launch',
    category: 'security',
    categoryLabelEn: 'Cloud & Security',
    categoryLabelAr: 'السحابة والأمان',
    coverTheme: 'cyber',
    readTimeMin: 5,
    publishedAt: '2026-10-10',
    authorName: 'Youssef Nabil',
    authorInitials: 'YN',
    authorRoleEn: 'Application Security & Cloud Engineer',
    authorRoleAr: 'مهندس أمن التطبيقات والسحابة',
    authorGradient: 'linear-gradient(135deg, #2563EB, #0F172A)',
    titleEn: '5 Production Security Checks Every Engineer Should Automate Before Launch',
    titleAr: '5 فحوصات أمنية أساسية يجب على كل مهندس أتمتتها قبل إطلاق تطبيقه',
    excerptEn:
      'From strict RBAC guards and rate limiting to multi-stage Docker images and zero-secret repositories — your pre-release checklist.',
    excerptAr:
      'من حماية الصلاحيات وتحديد معدل الطلبات إلى صور Docker الآمنة وحماية المفاتيح السرية — قائمة الفحص الشاملة قبل الإطلاق.',
    paragraphsEn: [
      'Security is not a one-time audit at the end of a project — it is a set of calm, repeatable engineering habits built directly into your API middleware and CI/CD pipeline.',
      'Before shipping any web platform, verify five fundamentals: strict input validation with Zod on every route, short-lived JWT access tokens paired with rotating refresh tokens, server-side RBAC + ownership checks, API rate limiting with secure Helmet headers, and non-root multi-stage container builds.',
      'Automating these checks inside your release workflow protects both learners and organizations without slowing down product velocity.',
    ],
    paragraphsAr: [
      'الأمان ليس مراجعة لمرة واحدة قبل الإطلاق، بل هو مجموعة من العادات الهندسية المنظمة المدمجة داخل الخادم ومسار CI/CD.',
      'قبل نشر أي منصة ويب، تحقق من 5 أساسيات: التحقق الصارم من المدخلات بـ Zod، واستخدام رموز JWT قصيرة العمر مع تدوير Refresh Tokens، والتحقق من الصلاحيات وملكية الموارد في الخادم، وتطبيق Rate Limiting ورؤوس Helmet، وبناء حاويات Docker آمنة.',
      'أتمتة هذه الفحوصات تحمي بيانات المستخدمين والمؤسسات دون إبطاء وتيرة التطوير.',
    ],
    takeawaysEn: [
      'Validate every request body and parameter on the server using strict schemas.',
      'Never rely solely on frontend route guards — enforce RBAC and resource ownership in API middleware.',
      'Use minimal Alpine multi-stage Docker images and keep secrets strictly out of version control.',
    ],
    takeawaysAr: [
      'تحقق من جميع المدخلات والوسائط داخل الخادم باستخدام مخططات صارمة.',
      'لا تعتمد على حماية الواجهة الأمامية فقط؛ طبّق التحقق من الصلاحيات وملكية البيانات في الخادم.',
      'استخدم صور Docker خفيفة متعددة المراحل واحفظ المفاتيح السرية خارج مستودع الكود.',
    ],
    tagsEn: ['Security', 'Docker', 'DevSecOps'],
    tagsAr: ['الأمن السيبراني', 'Docker', 'DevSecOps'],
    relatedCourseSlug: 'ethical-hacking-defense',
    relatedCourseTitleEn: 'Ethical Hacking & Defensive Security',
    relatedCourseTitleAr: 'الاختبار الأخلاقي والدفاع السيبراني',
  },
];
