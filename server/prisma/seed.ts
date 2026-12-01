import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, RoleType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const seedPassword = process.env.SEED_PASSWORD;
  if (!seedPassword) {
    throw new Error('SEED_PASSWORD must be set in the server environment before seeding.');
  }
  const passwordHash = await bcrypt.hash(seedPassword, 12);

  const usersSpec: Array<{
    email: string;
    role: RoleType;
    firstName: string;
    lastName: string;
    lang?: string;
  }> = [
    { email: 'superadmin@codly.io', role: 'SUPER_ADMIN', firstName: 'Tariq', lastName: 'Al-Mansoor' },
    { email: 'admin@codly.io', role: 'ADMIN', firstName: 'Nadia', lastName: 'Hassan' },
    { email: 'instructor@codly.io', role: 'INSTRUCTOR', firstName: 'Omar', lastName: 'Khaled' },
    { email: 'ta@codly.io', role: 'TEACHING_ASSISTANT', firstName: 'Salma', lastName: 'Youssef' },
    { email: 'student@codly.io', role: 'STUDENT', firstName: 'Ziad', lastName: 'Mahmoud' },
    { email: 'parent@codly.io', role: 'PARENT', firstName: 'Mahmoud', lastName: 'Ibrahim' },
    { email: 'support@codly.io', role: 'SUPPORT_AGENT', firstName: 'Lina', lastName: 'Adel' },
  ];

  const users: Record<string, { id: string; email: string }> = {};

  for (const u of usersSpec) {
    const record = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        passwordHash,
        role: u.role,
        status: 'ACTIVE',
        approvalStatus: 'APPROVED',
        preferredLanguage: u.lang ?? 'en',
        emailVerifiedAt: new Date(),
        profile: {
          create: {
            firstName: u.firstName,
            lastName: u.lastName,
            displayName: `${u.firstName} ${u.lastName}`,
            learningHours: u.role === 'STUDENT' ? 28.5 : 0,
            streakDays: u.role === 'STUDENT' ? 9 : 0,
          },
        },
        notificationPref: { create: {} },
        ...(u.role === 'INSTRUCTOR'
          ? {
              instructorProfile: {
                create: {
                  headline: 'Principal Full-Stack & Cloud Architect',
                  headlineAr: 'مهندس برمجيات رئيسي ومعماري سحابي',
                  biography: '12+ years building distributed web platforms and mentoring 25,000+ developers.',
                  biographyAr: 'أكثر من ١٢ عاماً في بناء المنصات السحابية وتدريب أكثر من ٢٥ ألف مطور.',
                  expertise: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AI Engineering'],
                  isVerified: true,
                  applicationStatus: 'APPROVED',
                  revenueSharePct: 75,
                },
              },
            }
          : {}),
      },
    });
    users[u.role] = record;
  }

  // Link Parent <-> Student
  await prisma.parentStudent.upsert({
    where: {
      parentId_studentId: {
        parentId: users.PARENT.id,
        studentId: users.STUDENT.id,
      },
    },
    update: { isApproved: true },
    create: {
      parentId: users.PARENT.id,
      studentId: users.STUDENT.id,
      relationship: 'Father',
      isApproved: true,
      canPay: true,
    },
  });

  // Categories
  const catWeb = await prisma.category.upsert({
    where: { slug: 'web-development' },
    update: {},
    create: {
      slug: 'web-development',
      nameEn: 'Web Development',
      nameAr: 'تطوير الويب',
      description: 'Modern frontend, backend, and full-stack engineering.',
      icon: 'Code2',
    },
  });

  const catAI = await prisma.category.upsert({
    where: { slug: 'data-ai' },
    update: {},
    create: {
      slug: 'data-ai',
      nameEn: 'Data Science & AI',
      nameAr: 'علوم البيانات والذكاء الاصطناعي',
      description: 'Python, machine learning, and applied LLM engineering.',
      icon: 'BrainCircuit',
    },
  });

  const catKids = await prisma.category.upsert({
    where: { slug: 'kids-coding' },
    update: {},
    create: {
      slug: 'kids-coding',
      nameEn: 'Coding for Kids & Teens',
      nameAr: 'البرمجة للأطفال والناشئين',
      description: 'Interactive logic, games, and creative coding for young minds.',
      icon: 'Sparkles',
    },
  });

  const catMobile = await prisma.category.upsert({
    where: { slug: 'mobile-development' },
    update: {},
    create: {
      slug: 'mobile-development',
      nameEn: 'Mobile Development',
      nameAr: 'تطوير تطبيقات الجوال',
      description: 'Build polished iOS and Android apps with modern frameworks.',
      icon: 'Smartphone',
    },
  });

  const catCyber = await prisma.category.upsert({
    where: { slug: 'cybersecurity' },
    update: {},
    create: {
      slug: 'cybersecurity',
      nameEn: 'Cybersecurity',
      nameAr: 'الأمن السيبراني',
      description: 'Defensive security, ethical hacking, and secure system design.',
      icon: 'ShieldCheck',
    },
  });

  const catCloud = await prisma.category.upsert({
    where: { slug: 'cloud-devops' },
    update: {},
    create: {
      slug: 'cloud-devops',
      nameEn: 'Cloud & DevOps',
      nameAr: 'الحوسبة السحابية وDevOps',
      description: 'Cloud architecture, containers, CI/CD, and platform operations.',
      icon: 'CloudCog',
    },
  });

  const catDesign = await prisma.category.upsert({
    where: { slug: 'ui-ux-design' },
    update: {},
    create: {
      slug: 'ui-ux-design',
      nameEn: 'UI/UX Design',
      nameAr: 'تصميم واجهات وتجربة المستخدم',
      description: 'User research, interface design, prototyping, and design systems.',
      icon: 'Palette',
    },
  });

  // Courses
  const fullstackCourse = await prisma.course.upsert({
    where: { slug: 'full-stack-typescript-mastery' },
    update: {},
    create: {
      slug: 'full-stack-typescript-mastery',
      instructorId: users.INSTRUCTOR.id,
      categoryId: catWeb.id,
      titleEn: 'Full-Stack TypeScript & PostgreSQL Mastery',
      titleAr: 'احتراف تطوير الويب المتكامل باستخدام TypeScript و PostgreSQL',
      subtitleEn: 'Build scalable SaaS applications from database schema to production deployment.',
      subtitleAr: 'ابنِ تطبيقات SaaS قابلة للتوسع من تصميم قواعد البيانات حتى الإطلاق.',
      descriptionEn:
        'Master React, Node.js, Express, Prisma ORM, PostgreSQL transactions, authentication, and real-time WebSockets in one hands-on curriculum.',
      descriptionAr:
        'أتقن React و Node.js و Express و Prisma و PostgreSQL والمصادقة الآمنة والاتصال الفوري عبر WebSockets.',
      level: 'INTERMEDIATE',
      price: 79,
      discountPrice: 49,
      isFree: false,
      isFeatured: true,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      objectivesEn: [
        'Architect normalized relational schemas in PostgreSQL',
        'Build secure RBAC APIs with JWT & refresh token rotation',
        'Ship responsive bilingual React applications',
      ],
      objectivesAr: [
        'تصميم قواعد بيانات علائقية احترافية في PostgreSQL',
        'بناء واجهات برمجية آمنة مع نظام صلاحيات متكامل',
        'تطوير تطبيقات React متجاوبة ثنائية اللغة',
      ],
      sections: {
        create: [
          {
            titleEn: 'Module 1: System Architecture & TypeScript Foundations',
            titleAr: 'الوحدة الأولى: معمارية الأنظمة وأساسيات TypeScript',
            position: 1,
            lessons: {
              create: [
                {
                  titleEn: 'Welcome & Architecture Blueprint',
                  titleAr: 'مقدمة ومخطط المعمارية البرمجية',
                  type: 'VIDEO',
                  position: 1,
                  durationSeconds: 540,
                  isFreePreview: true,
                  contentMarkdown: 'Overview of monorepo structure, PostgreSQL indexing, and API security.',
                },
                {
                  titleEn: 'Interactive Coding Lab: Type-Safe Validators',
                  titleAr: 'مختبر برمجي تفاعلي: التحقق من البيانات',
                  type: 'CODING',
                  position: 2,
                  durationSeconds: 900,
                  codeLanguage: 'typescript',
                  starterCode: `export function validateEmail(email: string): boolean {
  // Implement validation
  return email.includes("@");
}`,
                },
              ],
            },
          },
          {
            titleEn: 'Module 2: PostgreSQL & Prisma Transactions',
            titleAr: 'الوحدة الثانية: قواعد بيانات PostgreSQL والمعاملات',
            position: 2,
            lessons: {
              create: [
                {
                  titleEn: 'Designing Normalized LMS Schemas',
                  titleAr: 'تصميم مخططات قواعد البيانات التعليمية',
                  type: 'TEXT',
                  position: 1,
                  durationSeconds: 720,
                  contentMarkdown: 'Learn foreign keys, composite unique constraints, and ACID transactions.',
                },
              ],
            },
          },
        ],
      },
      quizzes: {
        create: {
          titleEn: 'Architecture & TypeScript Checkpoint Quiz',
          titleAr: 'اختبار تقييم المعمارية و TypeScript',
          passingScorePct: 70,
          timeLimitMinutes: 15,
          questions: {
            create: [
              {
                type: 'MCQ',
                promptEn: 'Which PostgreSQL guarantee ensures all operations in a payment checkout succeed or fail together?',
                promptAr: 'أي مبدأ في قواعد البيانات يضمن نجاح أو فشل جميع عمليات الدفع معاً؟',
                points: 5,
                position: 1,
                options: {
                  create: [
                    { textEn: 'Atomicity (ACID Transactions)', textAr: 'الذرية (معاملات ACID)', isCorrect: true },
                    { textEn: 'Eventual Caching', textAr: 'التخزين المؤقت', isCorrect: false },
                  ],
                },
              },
            ],
          },
        },
      },
      assignments: {
        create: {
          titleEn: 'Build a Role-Based REST Endpoint',
          titleAr: 'بناء نقطة نهاية برمجية محمية بالصلاحيات',
          instructions: 'Submit a GitHub repository or code snippet demonstrating JWT verification and RBAC middleware.',
          maxScore: 100,
          dueDate: new Date(Date.now() + 5 * 86400000),
        },
      },
      liveSessions: {
        create: {
          titleEn: 'Live Architecture Q&A + Code Review',
          titleAr: 'جلسة مباشرة لمراجعة الكود والإجابة على الأسئلة',
          provider: 'ZOOM',
          meetingUrl: 'https://meet.jit.si/codly-typescript-live',
          startsAt: new Date(Date.now() + 2 * 86400000),
          durationMinutes: 60,
        },
      },
    },
  });

  const pythonFreeCourse = await prisma.course.upsert({
    where: { slug: 'python-foundations-for-everyone' },
    update: {},
    create: {
      slug: 'python-foundations-for-everyone',
      instructorId: users.INSTRUCTOR.id,
      categoryId: catAI.id,
      titleEn: 'Python Foundations for Everyone (Free)',
      titleAr: 'أساسيات بايثون للجميع (مجاني)',
      subtitleEn: 'Start your coding journey from zero with interactive Python exercises.',
      subtitleAr: 'ابدأ رحلتك البرمجية من الصفر مع تمارين بايثون التفاعلية.',
      descriptionEn: 'A beginner-friendly introduction to variables, loops, functions, and data structures in Python 3.',
      descriptionAr: 'مقدمة مبسطة للمتغيرات والحلقات والدوال وهياكل البيانات في لغة بايثون.',
      level: 'BEGINNER',
      price: 0,
      isFree: true,
      isFeatured: true,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      sections: {
        create: {
          titleEn: 'Python Basics',
          titleAr: 'أساسيات بايثون',
          position: 1,
          lessons: {
            create: {
              titleEn: 'Your First Python Program',
              titleAr: 'أول برنامج لك بلغة بايثون',
              type: 'CODING',
              position: 1,
              durationSeconds: 480,
              isFreePreview: true,
              codeLanguage: 'python',
              starterCode: `def greet(name):
    return f"Hello, {name}!"

print(greet("CODLY"))`,
            },
          },
        },
      },
    },
  });

  const kidsCourse = await prisma.course.upsert({
    where: { slug: 'creative-logic-for-young-coders' },
    update: {},
    create: {
      slug: 'creative-logic-for-young-coders',
      instructorId: users.INSTRUCTOR.id,
      categoryId: catKids.id,
      titleEn: 'Creative Logic & Game Building for Young Coders',
      titleAr: 'المنطق الإبداعي وبناء الألعاب للمبرمجين الصغار',
      subtitleEn: 'Fun visual algorithms and interactive storytelling for ages 8–14.',
      subtitleAr: 'خوارزميات بصرية ممتعة وبناء ألعاب تفاعلية للأعمار من 8 إلى 14 سنة.',
      descriptionEn: 'Designed for young learners to master loops, conditionals, and coordinates while building mini-games.',
      descriptionAr: 'مصممة للمتعلمين الصغار لإتقان الحلقات والشروط أثناء بناء ألعاب تفاعلية.',
      level: 'KIDS',
      price: 29,
      isFree: false,
      isFeatured: true,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      sections: {
        create: {
          titleEn: 'Adventures in Logic',
          titleAr: 'مغامرات في المنطق البرمجي',
          position: 1,
          lessons: {
            create: {
              titleEn: 'How Computers Think',
              titleAr: 'كيف تفكر الحواسيب؟',
              type: 'VIDEO',
              position: 1,
              durationSeconds: 360,
              isFreePreview: true,
            },
          },
        },
      },
    },
  });

  const mobileCourse = await prisma.course.upsert({
    where: { slug: 'react-native-mobile-apps' },
    update: {},
    create: {
      slug: 'react-native-mobile-apps',
      instructorId: users.INSTRUCTOR.id,
      categoryId: catMobile.id,
      titleEn: 'React Native Mobile App Development',
      titleAr: 'تطوير تطبيقات الجوال باستخدام React Native',
      subtitleEn: 'Ship cross-platform apps with navigation, APIs, offline data, and app-store releases.',
      subtitleAr: 'أطلق تطبيقات متعددة المنصات مع التنقل والواجهات البرمجية والتخزين دون اتصال.',
      descriptionEn: 'Build a production-quality mobile product using React Native, Expo, TypeScript, and secure REST integrations.',
      descriptionAr: 'ابنِ تطبيقًا جوالًا احترافيًا باستخدام React Native وExpo وTypeScript وواجهات برمجية آمنة.',
      level: 'INTERMEDIATE',
      price: 69,
      discountPrice: 55,
      isFeatured: true,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      sections: { create: { titleEn: 'Mobile Foundations', titleAr: 'أساسيات تطوير الجوال', position: 1, lessons: { create: { titleEn: 'From Web Components to Native Interfaces', titleAr: 'من مكونات الويب إلى واجهات الجوال', type: 'VIDEO', position: 1, durationSeconds: 660, isFreePreview: true } } } },
    },
  });

  const cyberCourse = await prisma.course.upsert({
    where: { slug: 'ethical-hacking-defense' },
    update: {},
    create: {
      slug: 'ethical-hacking-defense',
      instructorId: users.INSTRUCTOR.id,
      categoryId: catCyber.id,
      titleEn: 'Ethical Hacking & Defensive Security',
      titleAr: 'الاختبار الأخلاقي واختراق الأنظمة والدفاع السيبراني',
      subtitleEn: 'Find vulnerabilities, analyze threats, and secure real-world applications.',
      subtitleAr: 'اكتشف الثغرات وتحليل التهديدات وتأمين التطبيقات الواقعية.',
      descriptionEn: 'Practice reconnaissance, secure configuration, vulnerability assessment, incident response, and defensive hardening in labs.',
      descriptionAr: 'تدرب عمليًا على جمع المعلومات وتأمين التكوينات وتقييم الثغرات والاستجابة للحوادث.',
      level: 'ADVANCED',
      price: 89,
      discountPrice: 67,
      isFeatured: true,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      sections: { create: { titleEn: 'Threat Modeling', titleAr: 'نمذجة التهديدات', position: 1, lessons: { create: { titleEn: 'Mapping an Attack Surface', titleAr: 'رسم سطح الهجوم', type: 'TEXT', position: 1, durationSeconds: 780, isFreePreview: true } } } },
    },
  });

  const cloudCourse = await prisma.course.upsert({
    where: { slug: 'docker-kubernetes-delivery' },
    update: {},
    create: {
      slug: 'docker-kubernetes-delivery',
      instructorId: users.INSTRUCTOR.id,
      categoryId: catCloud.id,
      titleEn: 'Docker, Kubernetes & Cloud Delivery',
      titleAr: 'Docker وKubernetes والتسليم السحابي',
      subtitleEn: 'Containerize services and automate reliable deployments on Kubernetes.',
      subtitleAr: 'حَوّل الخدمات إلى حاويات وأتمت نشرها بشكل موثوق على Kubernetes.',
      descriptionEn: 'Learn container images, orchestration, observability, Helm, CI/CD pipelines, and cloud infrastructure fundamentals.',
      descriptionAr: 'تعلم صور الحاويات والتنظيم والمراقبة وHelm ومسارات CI/CD وأساسيات البنية السحابية.',
      level: 'ADVANCED',
      price: 99,
      discountPrice: 79,
      isFeatured: true,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      sections: { create: { titleEn: 'Containers in Production', titleAr: 'الحاويات في بيئة الإنتاج', position: 1, lessons: { create: { titleEn: 'Building Your First Secure Image', titleAr: 'بناء أول صورة حاوية آمنة', type: 'CODING', position: 1, durationSeconds: 840, isFreePreview: true, codeLanguage: 'dockerfile', starterCode: 'FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev\nCOPY . .\nCMD ["node", "dist/index.js"]' } } } },
    },
  });

  const mlCourse = await prisma.course.upsert({
    where: { slug: 'machine-learning-engineering' },
    update: {},
    create: {
      slug: 'machine-learning-engineering',
      instructorId: users.INSTRUCTOR.id,
      categoryId: catAI.id,
      titleEn: 'Applied Machine Learning Engineering',
      titleAr: 'هندسة التعلم الآلي التطبيقي',
      subtitleEn: 'Turn datasets into trained, evaluated, and deployed prediction systems.',
      subtitleAr: 'حوّل مجموعات البيانات إلى أنظمة تنبؤ مدربة ومقيمة ومنشورة.',
      descriptionEn: 'Cover Python workflows, model evaluation, scikit-learn pipelines, experiment tracking, and ML APIs.',
      descriptionAr: 'يغطي العمل بلغة بايثون وتقييم النماذج وpipelines وMLOps وواجهات برمجة الذكاء الاصطناعي.',
      level: 'INTERMEDIATE',
      price: 84,
      discountPrice: 63,
      isFeatured: true,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      sections: { create: { titleEn: 'ML Project Workflow', titleAr: 'مسار مشروع التعلم الآلي', position: 1, lessons: { create: { titleEn: 'From Raw Data to a Baseline Model', titleAr: 'من البيانات الخام إلى نموذج أولي', type: 'CODING', position: 1, durationSeconds: 900, isFreePreview: true, codeLanguage: 'python', starterCode: 'from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\n\nmodel = make_pipeline(StandardScaler(), LogisticRegression())' } } } },
    },
  });

  const designCourse = await prisma.course.upsert({
    where: { slug: 'ui-ux-product-design' },
    update: {},
    create: {
      slug: 'ui-ux-product-design',
      instructorId: users.INSTRUCTOR.id,
      categoryId: catDesign.id,
      titleEn: 'UI/UX Design for Digital Products',
      titleAr: 'تصميم تجربة وواجهات المنتجات الرقمية',
      subtitleEn: 'Research users, prototype flows, and create accessible design systems.',
      subtitleAr: 'ابحث عن احتياجات المستخدمين وصمم تدفقات ونظم تصميم قابلة للوصول.',
      descriptionEn: 'Learn discovery interviews, wireframes, visual hierarchy, Figma prototypes, usability testing, and accessible UI patterns.',
      descriptionAr: 'تعلم مقابلات اكتشاف المستخدم والأسلاك البصرية والتدرج البصري ونماذج Figma واختبارات سهولة الاستخدام.',
      level: 'BEGINNER',
      price: 59,
      discountPrice: 39,
      isFeatured: true,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      sections: { create: { titleEn: 'Research and Strategy', titleAr: 'البحث والاستراتيجية', position: 1, lessons: { create: { titleEn: 'Turning Interviews into User Stories', titleAr: 'تحويل المقابلات إلى قصص استخدام', type: 'TEXT', position: 1, durationSeconds: 600, isFreePreview: true } } } },
    },
  });

  // Assign TA to fullstackCourse
  await prisma.courseTA.upsert({
    where: { courseId_userId: { courseId: fullstackCourse.id, userId: users.TEACHING_ASSISTANT.id } },
    update: {},
    create: { courseId: fullstackCourse.id, userId: users.TEACHING_ASSISTANT.id, canGrade: true },
  });

  // Enroll Student in both courses
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: users.STUDENT.id, courseId: fullstackCourse.id } },
    update: {},
    create: { userId: users.STUDENT.id, courseId: fullstackCourse.id, progressPct: 66.7 },
  });
  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: users.STUDENT.id, courseId: pythonFreeCourse.id } },
    update: {},
    create: { userId: users.STUDENT.id, courseId: pythonFreeCourse.id, progressPct: 100, completedAt: new Date() },
  });

  // Issue Certificate for completed Python course
  await prisma.certificate.upsert({
    where: { certificateCode: 'CODLY-2026-PY9001' },
    update: {},
    create: {
      certificateCode: 'CODLY-2026-PY9001',
      userId: users.STUDENT.id,
      courseId: pythonFreeCourse.id,
    },
  });

  // Learning Paths
  const learningPathsSpec = [
    {
      slug: 'full-stack-software-engineer',
      titleEn: 'Full-Stack Software Engineer',
      titleAr: 'مهندس برمجيات متكامل (Full-Stack)',
      descriptionEn: 'Go from programming fundamentals to shipping containerized TypeScript & PostgreSQL SaaS applications.',
      descriptionAr: 'انتقل من أساسيات البرمجة إلى إطلاق تطبيقات SaaS سحابية متكاملة باستخدام TypeScript وPostgreSQL.',
      level: 'BEGINNER' as const,
      estimatedHrs: 90,
      courseIds: [pythonFreeCourse.id, fullstackCourse.id, cloudCourse.id],
    },
    {
      slug: 'python-applied-ai-engineer',
      titleEn: 'Python & Applied AI Engineer',
      titleAr: 'مهندس بايثون والذكاء الاصطناعي التطبيقي',
      descriptionEn: 'Master Python programming and turn real datasets into trained, evaluated, and deployed machine learning models.',
      descriptionAr: 'أتقن لغة بايثون وحوّل البيانات الحقيقية إلى نماذج تعلم آلي مدربة ومنشورة.',
      level: 'BEGINNER' as const,
      estimatedHrs: 63,
      courseIds: [pythonFreeCourse.id, mlCourse.id],
    },
    {
      slug: 'cross-platform-mobile-developer',
      titleEn: 'Cross-Platform Mobile App Developer',
      titleAr: 'مطور تطبيقات الجوال متعددة المنصات',
      descriptionEn: 'Design intuitive mobile experiences and ship production iOS & Android apps with React Native and TypeScript.',
      descriptionAr: 'صمّم تجارب جوال مميزة وأطلق تطبيقات iOS وAndroid احترافية باستخدام React Native وTypeScript.',
      level: 'INTERMEDIATE' as const,
      estimatedHrs: 59,
      courseIds: [designCourse.id, mobileCourse.id],
    },
    {
      slug: 'cloud-devops-security-specialist',
      titleEn: 'Cloud, DevOps & Defensive Security',
      titleAr: 'الحوسبة السحابية وDevOps والدفاع السيبراني',
      descriptionEn: 'Deploy resilient Kubernetes workloads and harden web applications against real-world security threats.',
      descriptionAr: 'انشر خدمات موثوقة على Kubernetes وعزّز أمان التطبيقات ضد التهديدات الواقعية.',
      level: 'ADVANCED' as const,
      estimatedHrs: 68,
      courseIds: [cloudCourse.id, cyberCourse.id],
    },
    {
      slug: 'product-designer-to-frontend',
      titleEn: 'UI/UX Product Designer & Frontend Builder',
      titleAr: 'مصمم منتجات UI/UX ومطور واجهات',
      descriptionEn: 'Bridge Figma design systems and production React & TypeScript web applications.',
      descriptionAr: 'اجمع بين أنظمة التصميم الاحترافية في Figma وتنفيذها فعلياً بتقنيات الويب الحديثة.',
      level: 'BEGINNER' as const,
      estimatedHrs: 64,
      courseIds: [designCourse.id, fullstackCourse.id],
    },
    {
      slug: 'young-coders-game-creators',
      titleEn: 'Young Coders & Game Creators Track',
      titleAr: 'مسار المبرمجين الصغار وصنّاع الألعاب',
      descriptionEn: 'A playful, safe introduction to algorithms, mini-game building, and real Python code for ages 8–14.',
      descriptionAr: 'بداية آمنة وممتعة في الخوارزميات وبناء الألعاب والانتقال السلس لكتابة كود بايثون الحقيقي.',
      level: 'KIDS' as const,
      estimatedHrs: 33,
      courseIds: [kidsCourse.id, pythonFreeCourse.id],
    },
  ];

  for (const lp of learningPathsSpec) {
    await prisma.learningPath.upsert({
      where: { slug: lp.slug },
      update: {},
      create: {
        slug: lp.slug,
        titleEn: lp.titleEn,
        titleAr: lp.titleAr,
        descriptionEn: lp.descriptionEn,
        descriptionAr: lp.descriptionAr,
        level: lp.level,
        estimatedHrs: lp.estimatedHrs,
        courses: {
          create: lp.courseIds.map((courseId, index) => ({
            courseId,
            position: index + 1,
          })),
        },
      },
    });
  }

  // Coupon
  await prisma.coupon.upsert({
    where: { code: 'CODLY20' },
    update: {},
    create: { code: 'CODLY20', discountType: 'PERCENT', discountValue: 20, maxUses: 500 },
  });

  // Blog Posts
  const blogPostsSpec = [
    {
      slug: 'how-to-learn-coding-effectively-in-2026',
      titleEn: 'How to Master Software Engineering Through Project-Based Learning',
      titleAr: 'كيف تتقن هندسة البرمجيات من خلال التعلم القائم على المشاريع',
      excerptEn: 'Why building real full-stack systems beats passive tutorial watching every single time.',
      excerptAr: 'لماذا يتفوق بناء الأنظمة الحقيقية على المشاهدة السلبية للدروس في كل مرة.',
      contentEn: 'True fluency in programming comes from designing schemas, debugging edge cases, and shipping complete features.',
      contentAr: 'الإتقان الحقيقي للبرمجة يأتي من تصميم قواعد البيانات، وحل المشكلات الواقعية، وبناء مشاريع متكاملة.',
    },
    {
      slug: 'python-vs-javascript-first-language-2026',
      titleEn: 'Python vs. TypeScript in 2026: Which First Language Should You Choose?',
      titleAr: 'بايثون أم TypeScript في 2026: أي لغة برمجة تبدأ بها أولاً؟',
      excerptEn: 'A practical decision framework comparing readability, AI tooling, and web/mobile demand.',
      excerptAr: 'دليل عملي للمقارنة بين سهولة التعلم وطلب سوق العمل وأدوات الذكاء الاصطناعي وتطوير الويب.',
      contentEn: 'Choose Python for AI, data, and automation; choose TypeScript for full-stack web and mobile products.',
      contentAr: 'اختر بايثون للبيانات والذكاء الاصطناعي، واختر TypeScript لتطبيقات الويب المتكاملة والجوال.',
    },
    {
      slug: 'from-dataset-to-prediction-api-ml-pipelines',
      titleEn: 'From Raw Dataset to Deployed Prediction API: A Guide to Clean ML Pipelines',
      titleAr: 'من البيانات الخام إلى واجهة تنبؤ منشورة: دليلك لبناء مسارات تعلم آلي نظيفة',
      excerptEn: 'How scikit-learn pipelines prevent data leakage and simplify ML model deployment.',
      excerptAr: 'كيف تمنع مسارات scikit-learn تسرب البيانات وتبسط نشر نماذج التعلم الآلي.',
      contentEn: 'Wrapping preprocessing steps and estimators in a Pipeline guarantees reproducible inference in production.',
      contentAr: 'جمع خطوات التجهيز والنموذج داخل Pipeline موحد يضمن دقة التنبؤ في بيئة الإنتاج.',
    },
    {
      slug: 'how-coding-builds-confidence-for-kids',
      titleEn: 'How Building Mini-Games Sparks Algorithmic Thinking for Ages 8–14',
      titleAr: 'كيف يُنمي بناء الألعاب الصغيرة التفكير الخوارزمي والثقة لدى الأطفال (8–14 سنة)',
      excerptEn: 'Why playful game loops and parent encouragement turn debugging into a superpower.',
      excerptAr: 'لماذا تساعد الألعاب التفاعلية ومتابعة ولي الأمر الأطفال على تنمية مهارة حل المشكلات.',
      contentEn: 'Building interactive games teaches loops, coordinates, and problem solving with visible joy and confidence.',
      contentAr: 'بناء الألعاب التفاعلية يعلّم الحلقات والإحداثيات وحل المشكلات بمتعة وثقة.',
    },
  ];

  for (const post of blogPostsSpec) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: {},
      create: {
        ...post,
        authorId: users.INSTRUCTOR.id,
        isPublished: true,
        publishedAt: new Date(),
      },
    });
  }

  // Support Ticket
  await prisma.supportTicket.upsert({
    where: { ticketCode: 'TKT-100421' },
    update: {},
    create: {
      ticketCode: 'TKT-100421',
      userId: users.STUDENT.id,
      assignedTo: users.SUPPORT_AGENT.id,
      subject: 'Certificate name capitalization update',
      category: 'ACCOUNT',
      priority: 'LOW',
      status: 'IN_PROGRESS',
      messages: {
        create: [
          { senderId: users.STUDENT.id, body: 'Hi team, can I verify how my display name appears on certificates?' },
          { senderId: users.SUPPORT_AGENT.id, body: 'Hello Ziad! Your certificate automatically uses your profile Display Name.' },
        ],
      },
    },
  });

  console.log('CODLY database seeded successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
