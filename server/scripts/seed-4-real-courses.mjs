import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const COURSES_DATA = [
  {
    slug: 'python-data-science-ai-bootcamp',
    categorySlug: 'data-ai',
    titleEn: 'Python for Data Science & Applied AI',
    titleAr: 'بايثون لعلوم البيانات والذكاء الاصطناعي التطبيقي',
    subtitleEn: 'Master Python, NumPy, Pandas, data visualization, and scikit-learn pipelines from scratch.',
    subtitleAr: 'أتقن بايثون وNumPy وPandas وتحليل البيانات وبناء نماذج التعلم الآلي من الصفر.',
    descriptionEn:
      'Build real-world data pipelines, clean messy datasets, visualize KPIs, and train supervised machine learning models using Python, Pandas, and scikit-learn.',
    descriptionAr:
      'قم ببناء مسارات تحليل البيانات وتنظيف مجموعات البيانات وتدريب نماذج التعلم الآلي باستخدام بايثون وPandas وscikit-learn.',
    level: 'BEGINNER',
    price: 59,
    discountPrice: 45,
    promoVideoUrl: 'https://www.youtube.com/watch?v=LHBE6Q9XlzI',
    tags: ['Python', 'Data Science', 'Pandas', 'AI'],
    objectivesEn: [
      'Write clean Python functions, comprehensions, and modular data scripts',
      'Analyze and transform real datasets with NumPy and Pandas DataFrames',
      'Train and evaluate classification & regression models with scikit-learn',
    ],
    objectivesAr: [
      'كتابة دوال بايثون نظيفة ومعالجة البيانات بكفاءة',
      'تحليل وتنظيف البيانات باستخدام NumPy وPandas',
      'تدريب وتقييم نماذج التعلم الآلي باستخدام scikit-learn',
    ],
    sections: [
      {
        titleEn: 'Module 1: Python & Data Foundations',
        titleAr: 'الوحدة الأولى: أساسيات بايثون والبيانات',
        lessons: [
          {
            titleEn: 'Python Data Science Crash Course',
            titleAr: 'مقدمة شاملة لبايثون في علوم البيانات',
            type: 'VIDEO',
            durationSeconds: 1800,
            isFreePreview: true,
            videoUrl: 'https://www.youtube.com/watch?v=LHBE6Q9XlzI',
            contentMarkdown: 'Overview of Python data types, virtual environments, and Jupyter workflows.',
          },
          {
            titleEn: 'Python Variables, Lists & Functions Lab',
            titleAr: 'مختبر بايثون التفاعلي: القوائم والدوال',
            type: 'CODING',
            durationSeconds: 900,
            isFreePreview: false,
            codeLanguage: 'python',
            starterCode: 'scores = [88, 92, 95, 100]\navg = sum(scores) / len(scores)\nprint("Average Score:", avg)',
            contentMarkdown: 'Practice writing reusable Python aggregation helpers.',
          },
        ],
      },
      {
        titleEn: 'Module 2: Pandas & Machine Learning Pipelines',
        titleAr: 'الوحدة الثانية: تحليل البيانات بـ Pandas والتعلم الآلي',
        lessons: [
          {
            titleEn: 'Data Analysis with Pandas & NumPy',
            titleAr: 'تحليل البيانات باستخدام Pandas وNumPy',
            type: 'VIDEO',
            durationSeconds: 2100,
            isFreePreview: false,
            videoUrl: 'https://www.youtube.com/watch?v=r-uOLxNrNk8',
            contentMarkdown: 'Learn filtering, grouping, merging, and missing-value imputation.',
          },
          {
            titleEn: 'Building Your First ML Classifier',
            titleAr: 'بناء أول نموذج تصنيف بالذكاء الاصطناعي',
            type: 'VIDEO',
            durationSeconds: 1650,
            isFreePreview: false,
            videoUrl: 'https://www.youtube.com/watch?v=rfscVS0vtbw',
            contentMarkdown: 'Split train/test datasets and evaluate F1 score & accuracy.',
          },
        ],
      },
    ],
    quizzes: [
      {
        titleEn: 'Quiz 1: Python & Data Structures',
        titleAr: 'الاختبار الأول: أساسيات بايثون وهياكل البيانات',
        passingScorePct: 70,
        timeLimitMinutes: 15,
        questions: [
          {
            promptEn: 'Which Python library provides DataFrame structures for tabular data?',
            promptAr: 'أي مكتبة في بايثون توفر DataFrame للتعامل مع الجداول؟',
            options: [
              { textEn: 'Pandas', textAr: 'Pandas', isCorrect: true },
              { textEn: 'Flask', textAr: 'Flask', isCorrect: false },
              { textEn: 'Pygame', textAr: 'Pygame', isCorrect: false },
            ],
          },
          {
            promptEn: 'What does len([10, 20, 30]) return in Python?',
            promptAr: 'ماذا تُرجع الدالة len([10, 20, 30]) في بايثون؟',
            options: [
              { textEn: '3', textAr: '3', isCorrect: true },
              { textEn: '60', textAr: '60', isCorrect: false },
              { textEn: '2', textAr: '2', isCorrect: false },
            ],
          },
          {
            promptEn: 'Which scikit-learn function splits data into training and testing subsets?',
            promptAr: 'أي دالة في scikit-learn تقسم البيانات إلى تدريب واختبار؟',
            options: [
              { textEn: 'train_test_split', textAr: 'train_test_split', isCorrect: true },
              { textEn: 'split_model', textAr: 'split_model', isCorrect: false },
              { textEn: 'fit_predict', textAr: 'fit_predict', isCorrect: false },
            ],
          },
        ],
      },
      {
        titleEn: 'Quiz 2: Pandas & Model Evaluation',
        titleAr: 'الاختبار الثاني: Pandas وتقييم النماذج',
        passingScorePct: 70,
        timeLimitMinutes: 20,
        questions: [
          {
            promptEn: 'Which method removes rows with missing (NaN) values in Pandas?',
            promptAr: 'أي دالة تحذف الصفوف التي تحتوي على قيم مفقودة في Pandas؟',
            options: [
              { textEn: 'df.dropna()', textAr: 'df.dropna()', isCorrect: true },
              { textEn: 'df.clear()', textAr: 'df.clear()', isCorrect: false },
              { textEn: 'df.empty()', textAr: 'df.empty()', isCorrect: false },
            ],
          },
          {
            promptEn: 'Why do we evaluate a model on a held-out test set?',
            promptAr: 'لماذا نقيّم النموذج على مجموعة اختبار منفصلة؟',
            options: [
              { textEn: 'To measure generalization on unseen data', textAr: 'لقياس قدرة النموذج على التعميم على بيانات جديدة', isCorrect: true },
              { textEn: 'To increase training loss', textAr: 'لزيادة خطأ التدريب', isCorrect: false },
              { textEn: 'To skip feature scaling', textAr: 'لتجاوز تحجيم الخصائص', isCorrect: false },
            ],
          },
          {
            promptEn: 'Which metric balances precision and recall?',
            promptAr: 'أي مقياس يوازن بين الدقة (Precision) والاستدعاء (Recall)؟',
            options: [
              { textEn: 'F1 Score', textAr: 'F1 Score', isCorrect: true },
              { textEn: 'Mean Squared Error', textAr: 'متوسط مربع الخطأ', isCorrect: false },
              { textEn: 'R-Squared', textAr: 'معامل التحديد R²', isCorrect: false },
            ],
          },
        ],
      },
    ],
    assignments: [
      {
        titleEn: 'Assignment 1: Exploratory Data Analysis Notebook',
        titleAr: 'الواجب الأول: تحليل استكشافي لبيانات المبيعات',
        instructions: 'Clean a CSV dataset using Pandas, compute monthly revenue totals, and submit your GitHub repo or Colab link.',
        maxScore: 100,
      },
      {
        titleEn: 'Assignment 2: Customer Churn Prediction Pipeline',
        titleAr: 'الواجب الثاني: بناء نموذج توقع تسرب العملاء',
        instructions: 'Train a scikit-learn pipeline with StandardScaler + LogisticRegression and report test accuracy & F1 score.',
        maxScore: 100,
      },
    ],
  },
  {
    slug: 'react-nextjs-fullstack-apps',
    categorySlug: 'web-development',
    titleEn: 'React 19 & Next.js Full-Stack Web Apps',
    titleAr: 'تطوير تطبيقات الويب الكاملة بـ React 19 وNext.js',
    subtitleEn: 'Build lightning-fast web applications with React hooks, Server Components, and API routes.',
    subtitleAr: 'ابنِ تطبيقات ويب فائقة السرعة باستخدام React Hooks وServer Components وواجهات API.',
    descriptionEn:
      'Go from modern React component patterns to production Next.js App Router applications with dynamic routing, server actions, and clean state management.',
    descriptionAr:
      'انتقل من أساسيات React الحديثة إلى بناء تطبيقات Next.js متكاملة مع التوجيه الديناميكي وإدارة الحالة.',
    level: 'INTERMEDIATE',
    price: 69,
    discountPrice: 49,
    promoVideoUrl: 'https://www.youtube.com/watch?v=wm5gMKuwSYk',
    tags: ['React', 'Next.js', 'TypeScript', 'Web'],
    objectivesEn: [
      'Architect reusable React components with custom hooks and TypeScript',
      'Build full-stack Next.js App Router pages and API endpoints',
      'Optimize client caching, forms, and responsive layouts',
    ],
    objectivesAr: [
      'تصميم مكونات React قابلة لإعادة الاستخدام مع TypeScript',
      'بناء صفحات ومسارات API متكاملة باستخدام Next.js App Router',
      'تحسين الأداء وإدارة الحالة والنماذج التفاعلية',
    ],
    sections: [
      {
        titleEn: 'Module 1: Modern React Architecture',
        titleAr: 'الوحدة الأولى: معمارية React الحديثة',
        lessons: [
          {
            titleEn: 'React Complete Course & Hooks Deep Dive',
            titleAr: 'دورة React الشاملة وتعمق في Hooks',
            type: 'VIDEO',
            durationSeconds: 2400,
            isFreePreview: true,
            videoUrl: 'https://www.youtube.com/watch?v=bMknfKXIFA8',
            contentMarkdown: 'Master useState, useEffect, useMemo, and component composition.',
          },
          {
            titleEn: 'Interactive TypeScript Component Lab',
            titleAr: 'مختبر عملي: مكونات TypeScript التفاعلية',
            type: 'CODING',
            durationSeconds: 900,
            isFreePreview: false,
            codeLanguage: 'typescript',
            starterCode: 'interface CourseCardProps {\n  title: string;\n  price: number;\n}\nconst card: CourseCardProps = { title: "Next.js Pro", price: 49 };\nconsole.log(card);',
            contentMarkdown: 'Build strictly typed component props and helpers.',
          },
        ],
      },
      {
        titleEn: 'Module 2: Next.js App Router & Deployment',
        titleAr: 'الوحدة الثانية: Next.js App Router والنشر السحابي',
        lessons: [
          {
            titleEn: 'Next.js Full-Stack App Router Tutorial',
            titleAr: 'بناء تطبيق متكامل باستخدام Next.js App Router',
            type: 'VIDEO',
            durationSeconds: 2200,
            isFreePreview: false,
            videoUrl: 'https://www.youtube.com/watch?v=wm5gMKuwSYk',
            contentMarkdown: 'Server Components, dynamic segments, and API route handlers.',
          },
          {
            titleEn: 'React State & Performance Patterns',
            titleAr: 'أنماط إدارة الحالة وتحسين الأداء في React',
            type: 'VIDEO',
            durationSeconds: 1500,
            isFreePreview: false,
            videoUrl: 'https://www.youtube.com/watch?v=CgkZ7MvWUAA',
            contentMarkdown: 'Avoid unnecessary re-renders and structure async queries cleanly.',
          },
        ],
      },
    ],
    quizzes: [
      {
        titleEn: 'Quiz 1: React Hooks & Rendering',
        titleAr: 'الاختبار الأول: React Hooks والعرض',
        passingScorePct: 70,
        timeLimitMinutes: 15,
        questions: [
          {
            promptEn: 'Which hook is used to memoize an expensive computed value in React?',
            promptAr: 'أي Hook يُستخدم لحفظ نتيجة حسابية مكلفة في React؟',
            options: [
              { textEn: 'useMemo', textAr: 'useMemo', isCorrect: true },
              { textEn: 'useId', textAr: 'useId', isCorrect: false },
              { textEn: 'useDebugValue', textAr: 'useDebugValue', isCorrect: false },
            ],
          },
          {
            promptEn: 'What prop helps React track items efficiently in a .map() list?',
            promptAr: 'ما الخاصية التي تساعد React على تتبع عناصر القوائم بكفاءة؟',
            options: [
              { textEn: 'key', textAr: 'key', isCorrect: true },
              { textEn: 'indexName', textAr: 'indexName', isCorrect: false },
              { textEn: 'refId', textAr: 'refId', isCorrect: false },
            ],
          },
          {
            promptEn: 'When does a useEffect with an empty dependency array [] run?',
            promptAr: 'متى يعمل useEffect عندما تكون مصفوفة الاعتماديات فارغة []؟',
            options: [
              { textEn: 'Once after initial mount', textAr: 'مرة واحدة بعد تحميل المكون لأول مرة', isCorrect: true },
              { textEn: 'On every keystroke', textAr: 'مع كل ضغطة مفتاح', isCorrect: false },
              { textEn: 'Never', textAr: 'لا يعمل أبداً', isCorrect: false },
            ],
          },
        ],
      },
      {
        titleEn: 'Quiz 2: Next.js App Router & APIs',
        titleAr: 'الاختبار الثاني: Next.js App Router وواجهات API',
        passingScorePct: 70,
        timeLimitMinutes: 15,
        questions: [
          {
            promptEn: 'In Next.js App Router, components inside app/ are by default:',
            promptAr: 'في Next.js App Router، المكونات داخل مجلد app/ تكون افتراضياً:',
            options: [
              { textEn: 'React Server Components', textAr: 'مكونات خادم (Server Components)', isCorrect: true },
              { textEn: 'Web Workers', textAr: 'Web Workers', isCorrect: false },
              { textEn: 'Service Workers', textAr: 'Service Workers', isCorrect: false },
            ],
          },
          {
            promptEn: 'Which directive marks a component as a Client Component in Next.js?',
            promptAr: 'أي تعليمة تحدد المكون كمكون عميل (Client Component)؟',
            options: [
              { textEn: '"use client"', textAr: '"use client"', isCorrect: true },
              { textEn: '"use browser"', textAr: '"use browser"', isCorrect: false },
              { textEn: '"client only"', textAr: '"client only"', isCorrect: false },
            ],
          },
          {
            promptEn: 'Which file defines an HTTP API endpoint in App Router?',
            promptAr: 'أي ملف يُعرّف نقطة نهاية API في App Router؟',
            options: [
              { textEn: 'route.ts', textAr: 'route.ts', isCorrect: true },
              { textEn: 'controller.ts', textAr: 'controller.ts', isCorrect: false },
              { textEn: 'schema.ts', textAr: 'schema.ts', isCorrect: false },
            ],
          },
        ],
      },
    ],
    assignments: [
      {
        titleEn: 'Assignment 1: Responsive SaaS Dashboard UI',
        titleAr: 'الواجب الأول: بناء واجهة لوحة تحكم متجاوبة بـ React',
        instructions: 'Create a filterable dashboard with search, dark/light theme support, and TypeScript interfaces.',
        maxScore: 100,
      },
      {
        titleEn: 'Assignment 2: Full-Stack CRUD App with Next.js',
        titleAr: 'الواجب الثاني: تطبيق متكامل بـ Next.js App Router',
        instructions: 'Implement create/read/update/delete routes and deploy a live preview link.',
        maxScore: 100,
      },
    ],
  },
  {
    slug: 'docker-kubernetes-devops-lab',
    categorySlug: 'cloud-devops',
    titleEn: 'Docker, Kubernetes & Cloud DevOps',
    titleAr: 'Docker وKubernetes وهندسة السحابة DevOps',
    subtitleEn: 'Containerize applications, orchestrate clusters with Kubernetes, and automate CI/CD pipelines.',
    subtitleAr: 'تعلّم بناء الحاويات بـ Docker وإدارة العناقيد بـ Kubernetes وأتمتة مسارات CI/CD.',
    descriptionEn:
      'Learn practical DevOps engineering: multi-stage Dockerfiles, Docker Compose networking, Kubernetes Deployments & Services, and automated GitHub Actions pipelines.',
    descriptionAr:
      'تعلّم هندسة DevOps العملية: ملفات Dockerfile متعددة المراحل، شبكات Docker Compose، وخدمات Kubernetes وأتمتة النشر.',
    level: 'INTERMEDIATE',
    price: 79,
    discountPrice: 59,
    promoVideoUrl: 'https://www.youtube.com/watch?v=fqMOX6JJhGo',
    tags: ['Docker', 'Kubernetes', 'DevOps', 'Cloud'],
    objectivesEn: [
      'Write production multi-stage Dockerfiles and Docker Compose stacks',
      'Deploy stateless & stateful workloads to Kubernetes clusters',
      'Automate testing and zero-downtime deployments with CI/CD',
    ],
    objectivesAr: [
      'كتابة ملفات Dockerfile متعددة المراحل وDocker Compose للإنتاج',
      'نشر التطبيقات وإدارتها على Kubernetes',
      'أتمتة الاختبارات والنشر المستمر عبر CI/CD',
    ],
    sections: [
      {
        titleEn: 'Module 1: Containers & Docker Compose',
        titleAr: 'الوحدة الأولى: الحاويات وDocker Compose',
        lessons: [
          {
            titleEn: 'Docker Containers & Images Full Tutorial',
            titleAr: 'شرح شامل لحاويات وصور Docker',
            type: 'VIDEO',
            durationSeconds: 2700,
            isFreePreview: true,
            videoUrl: 'https://www.youtube.com/watch?v=fqMOX6JJhGo',
            contentMarkdown: 'Understand images, layers, volumes, and container port mapping.',
          },
          {
            titleEn: 'Docker & YAML Configuration Lab',
            titleAr: 'مختبر عملي: إعداد ملفات Docker Compose YAML',
            type: 'CODING',
            durationSeconds: 900,
            isFreePreview: false,
            codeLanguage: 'yaml',
            starterCode: 'services:\n  web:\n    image: node:22-alpine\n    ports:\n      - "3000:3000"',
            contentMarkdown: 'Validate multi-service YAML manifests.',
          },
        ],
      },
      {
        titleEn: 'Module 2: Kubernetes Orchestration',
        titleAr: 'الوحدة الثانية: إدارة العناقيد بـ Kubernetes',
        lessons: [
          {
            titleEn: 'Kubernetes Pods, Deployments & Services',
            titleAr: 'أساسيات Kubernetes: Pods وDeployments وServices',
            type: 'VIDEO',
            durationSeconds: 2400,
            isFreePreview: false,
            videoUrl: 'https://www.youtube.com/watch?v=X48VuDVv0do',
            contentMarkdown: 'Scale replicas, configure readiness probes, and expose services.',
          },
          {
            titleEn: 'Docker & Container Networking Deep Dive',
            titleAr: 'تعمق في شبكات الحاويات والأمان',
            type: 'VIDEO',
            durationSeconds: 1800,
            isFreePreview: false,
            videoUrl: 'https://www.youtube.com/watch?v=3c-iBn73dDE',
            contentMarkdown: 'Bridge networks, secrets management, and non-root containers.',
          },
        ],
      },
    ],
    quizzes: [
      {
        titleEn: 'Quiz 1: Docker & Containerization',
        titleAr: 'الاختبار الأول: Docker والحاويات',
        passingScorePct: 70,
        timeLimitMinutes: 15,
        questions: [
          {
            promptEn: 'Which Dockerfile instruction specifies the base image?',
            promptAr: 'أي تعليمة في Dockerfile تحدد الصورة الأساسية (Base Image)؟',
            options: [
              { textEn: 'FROM', textAr: 'FROM', isCorrect: true },
              { textEn: 'COPY', textAr: 'COPY', isCorrect: false },
              { textEn: 'EXPOSE', textAr: 'EXPOSE', isCorrect: false },
            ],
          },
          {
            promptEn: 'Which command starts services defined in docker-compose.yml?',
            promptAr: 'أي أمر يشغّل الخدمات المعرفة في docker-compose.yml؟',
            options: [
              { textEn: 'docker compose up', textAr: 'docker compose up', isCorrect: true },
              { textEn: 'docker pull all', textAr: 'docker pull all', isCorrect: false },
              { textEn: 'docker image ls', textAr: 'docker image ls', isCorrect: false },
            ],
          },
          {
            promptEn: 'Why use multi-stage builds in Docker?',
            promptAr: 'لماذا نستخدم البناء متعدد المراحل (Multi-stage builds) في Docker؟',
            options: [
              { textEn: 'To keep final production images small and secure', textAr: 'لتقليل حجم الصورة النهائية وزيادة الأمان', isCorrect: true },
              { textEn: 'To disable caching', textAr: 'لتعطيل الذاكرة المؤقتة', isCorrect: false },
              { textEn: 'To run multiple OS kernels', textAr: 'لتشغيل أكثر من نواة نظام', isCorrect: false },
            ],
          },
        ],
      },
      {
        titleEn: 'Quiz 2: Kubernetes & CI/CD',
        titleAr: 'الاختبار الثاني: Kubernetes ومسارات CI/CD',
        passingScorePct: 70,
        timeLimitMinutes: 15,
        questions: [
          {
            promptEn: 'What is the smallest deployable computing unit in Kubernetes?',
            promptAr: 'ما هي أصغر وحدة قابلة للنشر في Kubernetes؟',
            options: [
              { textEn: 'Pod', textAr: 'Pod', isCorrect: true },
              { textEn: 'Ingress', textAr: 'Ingress', isCorrect: false },
              { textEn: 'Namespace', textAr: 'Namespace', isCorrect: false },
            ],
          },
          {
            promptEn: 'Which Kubernetes object ensures a desired number of Pod replicas stay running?',
            promptAr: 'أي كائن في Kubernetes يضمن تشغيل عدد محدد من نسخ الـ Pod؟',
            options: [
              { textEn: 'Deployment', textAr: 'Deployment', isCorrect: true },
              { textEn: 'ConfigMap', textAr: 'ConfigMap', isCorrect: false },
              { textEn: 'Secret', textAr: 'Secret', isCorrect: false },
            ],
          },
          {
            promptEn: 'Which probe tells Kubernetes when a container is ready to accept traffic?',
            promptAr: 'أي فحص يخبر Kubernetes أن الحاوية جاهزة لاستقبال الطلبات؟',
            options: [
              { textEn: 'readinessProbe', textAr: 'readinessProbe', isCorrect: true },
              { textEn: 'cronProbe', textAr: 'cronProbe', isCorrect: false },
              { textEn: 'buildProbe', textAr: 'buildProbe', isCorrect: false },
            ],
          },
        ],
      },
    ],
    assignments: [
      {
        titleEn: 'Assignment 1: Multi-Stage Dockerfile & Compose Stack',
        titleAr: 'الواجب الأول: بناء Dockerfile متعدد المراحل وCompose',
        instructions: 'Containerize a Node.js + PostgreSQL app with healthchecks and submit your repository link.',
        maxScore: 100,
      },
      {
        titleEn: 'Assignment 2: Kubernetes Deployment & Service Manifests',
        titleAr: 'الواجب الثاني: كتابة ملفات نشر Kubernetes',
        instructions: 'Write deployment.yaml and service.yaml with 3 replicas and resource limits.',
        maxScore: 100,
      },
    ],
  },
  {
    slug: 'ui-ux-design-systems-figma',
    categorySlug: 'ui-ux-design',
    titleEn: 'UI/UX Design Systems & Figma Pro',
    titleAr: 'أنظمة تصميم واجهات المستخدم UI/UX باستخدام Figma',
    subtitleEn: 'Design accessible interfaces, reusable Figma component libraries, and developer-ready tokens.',
    subtitleAr: 'صمم واجهات احترافية سهلة الاستخدام ومكتبات مكونات قابلة لإعادة الاستخدام في Figma.',
    descriptionEn:
      'Master user flows, wireframing, typography, color contrast, Auto Layout in Figma, interactive prototyping, and exporting CSS design tokens for engineering teams.',
    descriptionAr:
      'أتقن تدفقات المستخدم، التخطيط الشبكي، التباين اللوني، Auto Layout في Figma، والنماذج الأولية التفاعلية.',
    level: 'BEGINNER',
    price: 54,
    discountPrice: 39,
    promoVideoUrl: 'https://www.youtube.com/watch?v=FTFaQWZBqQ8',
    tags: ['UI/UX', 'Figma', 'Design Systems', 'CSS'],
    objectivesEn: [
      'Design responsive grids, typography scales, and accessible color palettes',
      'Build scalable Figma component variants with Auto Layout',
      'Translate design tokens directly into clean HTML & CSS',
    ],
    objectivesAr: [
      'تصميم شبكات متجاوبة وتدرجات ألوان متوافقة مع معايير الوصول',
      'بناء مكونات Figma مرنة باستخدام Auto Layout',
      'تحويل رموز التصميم مباشرة إلى HTML وCSS نظيف',
    ],
    sections: [
      {
        titleEn: 'Module 1: UX Foundations & Figma Auto Layout',
        titleAr: 'الوحدة الأولى: أسس تجربة المستخدم وAuto Layout',
        lessons: [
          {
            titleEn: 'Figma UI Design Complete Walkthrough',
            titleAr: 'شرح متكامل لتصميم واجهات المستخدم في Figma',
            type: 'VIDEO',
            durationSeconds: 1950,
            isFreePreview: true,
            videoUrl: 'https://www.youtube.com/watch?v=FTFaQWZBqQ8',
            contentMarkdown: 'Frames, constraints, Auto Layout, and responsive breakpoints.',
          },
          {
            titleEn: 'UI/UX Principles & Visual Hierarchy',
            titleAr: 'مبادئ UI/UX والتسلسل البصري',
            type: 'VIDEO',
            durationSeconds: 1800,
            isFreePreview: false,
            videoUrl: 'https://www.youtube.com/watch?v=c9Wg6Cb_YlU',
            contentMarkdown: 'Spacing systems, typography pairing, and contrast ratios.',
          },
        ],
      },
      {
        titleEn: 'Module 2: Design Tokens & HTML/CSS Handoff',
        titleAr: 'الوحدة الثانية: رموز التصميم والتحويل إلى HTML/CSS',
        lessons: [
          {
            titleEn: 'Interactive HTML & CSS Design Token Lab',
            titleAr: 'مختبر عملي: تطبيق رموز التصميم بـ HTML وCSS',
            type: 'CODING',
            durationSeconds: 900,
            isFreePreview: false,
            codeLanguage: 'html',
            starterCode: '<style>\n  .token-card { font-family: system-ui; padding: 20px; border-radius: 16px; background: #10152B; color: #fff; }\n</style>\n<div class="token-card"><h3>Design System Card</h3><p>8px grid + WCAG AA contrast</p></div>',
            contentMarkdown: 'Preview your design system card live in the browser.',
          },
        ],
      },
    ],
    quizzes: [
      {
        titleEn: 'Quiz 1: Visual Hierarchy & Accessibility',
        titleAr: 'الاختبار الأول: التسلسل البصري وإمكانية الوصول',
        passingScorePct: 70,
        timeLimitMinutes: 15,
        questions: [
          {
            promptEn: 'What is the minimum WCAG AA contrast ratio for normal body text?',
            promptAr: 'ما هو الحد الأدنى لنسبة التباين حسب معيار WCAG AA للنص العادي؟',
            options: [
              { textEn: '4.5 : 1', textAr: '4.5 : 1', isCorrect: true },
              { textEn: '1.5 : 1', textAr: '1.5 : 1', isCorrect: false },
              { textEn: '2.0 : 1', textAr: '2.0 : 1', isCorrect: false },
            ],
          },
          {
            promptEn: 'Which Figma feature automatically adjusts spacing and resizing inside frames?',
            promptAr: 'أي ميزة في Figma تضبط المسافات وتغيير الحجم تلقائياً؟',
            options: [
              { textEn: 'Auto Layout', textAr: 'Auto Layout', isCorrect: true },
              { textEn: 'Flatten', textAr: 'Flatten', isCorrect: false },
              { textEn: 'Slice', textAr: 'Slice', isCorrect: false },
            ],
          },
          {
            promptEn: 'Why use an 8px spacing scale in UI design?',
            promptAr: 'لماذا نستخدم مقياس مسافات مضاعفات 8px في تصميم الواجهات؟',
            options: [
              { textEn: 'For consistent rhythm and clean scaling across devices', textAr: 'لتحقيق تناسق بصري وتجاوب منظم عبر مختلف الشاشات', isCorrect: true },
              { textEn: 'To disable mobile responsiveness', textAr: 'لتعطيل التجاوب على الجوال', isCorrect: false },
              { textEn: 'To remove font weights', textAr: 'لإلغاء أوزان الخطوط', isCorrect: false },
            ],
          },
        ],
      },
      {
        titleEn: 'Quiz 2: Components & Developer Handoff',
        titleAr: 'الاختبار الثاني: المكونات والتسليم للمطورين',
        passingScorePct: 70,
        timeLimitMinutes: 15,
        questions: [
          {
            promptEn: 'What are Figma Component Variants best used for?',
            promptAr: 'فيمَ تُستخدم Component Variants في Figma؟',
            options: [
              { textEn: 'Grouping states/sizes (e.g. primary, disabled, hover) of one component', textAr: 'تجميع حالات وأحجام المكون الواحد في مجموعة منظمة', isCorrect: true },
              { textEn: 'Exporting audio files', textAr: 'تصدير ملفات صوتية', isCorrect: false },
              { textEn: 'Running SQL queries', textAr: 'تشغيل استعلامات SQL', isCorrect: false },
            ],
          },
          {
            promptEn: 'What is a Design Token?',
            promptAr: 'ما هو Design Token؟',
            options: [
              { textEn: 'A named variable storing color, spacing, or typography values', textAr: 'متغير مسمى يحفظ قيم الألوان أو المسافات أو الخطوط', isCorrect: true },
              { textEn: 'A JWT login token', textAr: 'رمز تسجيل دخول JWT', isCorrect: false },
              { textEn: 'A browser cookie', textAr: 'ملف تعريف ارتباط', isCorrect: false },
            ],
          },
          {
            promptEn: 'Which CSS feature maps directly to reusable Design Tokens?',
            promptAr: 'أي ميزة في CSS ترتبط مباشرة برموز التصميم؟',
            options: [
              { textEn: 'CSS Custom Properties (--token-name)', textAr: 'متغيرات CSS المخصصة (--token-name)', isCorrect: true },
              { textEn: 'float: left', textAr: 'float: left', isCorrect: false },
              { textEn: 'marquee', textAr: 'marquee', isCorrect: false },
            ],
          },
        ],
      },
    ],
    assignments: [
      {
        titleEn: 'Assignment 1: Mobile & Desktop Wireframe Prototype',
        titleAr: 'الواجب الأول: تصميم نموذج أولي متجاوب في Figma',
        instructions: 'Design a 3-screen onboarding & course checkout flow in Figma with Auto Layout and share your Figma link.',
        maxScore: 100,
      },
      {
        titleEn: 'Assignment 2: Reusable Design System Kit',
        titleAr: 'الواجب الثاني: بناء مكتبة مكونات ونظام تصميم متكامل',
        instructions: 'Create button variants, form inputs, and light/dark color tokens, then submit your Figma link.',
        maxScore: 100,
      },
    ],
  },
];

async function main() {
  const categories = await prisma.category.findMany();
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const fallbackCategory = categories[0];

  const instructors = await prisma.user.findMany({
    where: { role: 'INSTRUCTOR', status: 'ACTIVE', approvalStatus: 'APPROVED' },
    orderBy: { createdAt: 'asc' },
  });
  if (instructors.length === 0 || !fallbackCategory) {
    throw new Error('Missing active instructor or category in TiDB.');
  }

  const summary = [];

  for (let idx = 0; idx < COURSES_DATA.length; idx++) {
    const spec = COURSES_DATA[idx];
    const existing = await prisma.course.findUnique({ where: { slug: spec.slug } });
    if (existing) {
      summary.push({ slug: spec.slug, id: existing.id, status: 'already_exists' });
      continue;
    }

    const category = catBySlug.get(spec.categorySlug) || fallbackCategory;
    const instructor = instructors[idx % instructors.length];

    const created = await prisma.course.create({
      data: {
        slug: spec.slug,
        titleEn: spec.titleEn,
        titleAr: spec.titleAr,
        subtitleEn: spec.subtitleEn,
        subtitleAr: spec.subtitleAr,
        descriptionEn: spec.descriptionEn,
        descriptionAr: spec.descriptionAr,
        categoryId: category.id,
        instructorId: instructor.id,
        level: spec.level,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        isFree: false,
        price: spec.price,
        discountPrice: spec.discountPrice,
        promoVideoUrl: spec.promoVideoUrl,
        objectivesEn: spec.objectivesEn,
        objectivesAr: spec.objectivesAr,
        tags: spec.tags,
        sections: {
          create: spec.sections.map((sec, sIdx) => ({
            titleEn: sec.titleEn,
            titleAr: sec.titleAr,
            position: sIdx + 1,
            lessons: {
              create: sec.lessons.map((les, lIdx) => ({
                titleEn: les.titleEn,
                titleAr: les.titleAr,
                type: les.type,
                position: lIdx + 1,
                durationSeconds: les.durationSeconds,
                isFreePreview: Boolean(les.isFreePreview),
                videoUrl: les.videoUrl || null,
                codeLanguage: les.codeLanguage || null,
                starterCode: les.starterCode || null,
                contentMarkdown: les.contentMarkdown || null,
              })),
            },
          })),
        },
        quizzes: {
          create: spec.quizzes.map((q) => ({
            titleEn: q.titleEn,
            titleAr: q.titleAr,
            passingScorePct: q.passingScorePct,
            timeLimitMinutes: q.timeLimitMinutes,
            questions: {
              create: q.questions.map((ques, qIdx) => ({
                type: 'MCQ',
                promptEn: ques.promptEn,
                promptAr: ques.promptAr,
                points: 1,
                position: qIdx + 1,
                options: {
                  create: ques.options.map((opt) => ({
                    textEn: opt.textEn,
                    textAr: opt.textAr,
                    isCorrect: opt.isCorrect,
                  })),
                },
              })),
            },
          })),
        },
        assignments: {
          create: spec.assignments.map((asg, aIdx) => ({
            titleEn: asg.titleEn,
            titleAr: asg.titleAr,
            instructions: asg.instructions,
            maxScore: asg.maxScore,
            dueDate: new Date(Date.now() + (14 + aIdx * 7) * 24 * 60 * 60 * 1000),
          })),
        },
      },
      include: {
        _count: { select: { sections: true, quizzes: true, assignments: true } },
      },
    });

    summary.push({
      slug: created.slug,
      id: created.id,
      status: 'created',
      counts: created._count,
    });
  }

  console.log(JSON.stringify({ createdCourses: summary }, null, 2));
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
