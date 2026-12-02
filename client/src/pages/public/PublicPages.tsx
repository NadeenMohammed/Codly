import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import { fallbackCategories, fallbackCourses } from '../../data/catalogFallback';
import { CourseCard, getCourseMetadata } from '../../components/courses/CourseCard';
import { QrCodeSvg } from '../../components/common/QrCodeSvg';

const fallbackCourseContent: Record<string, {
  descriptionEn: string;
  descriptionAr: string;
  outcomesEn: string[];
  outcomesAr: string[];
  sections: Array<{
    id: string;
    titleEn: string;
    titleAr: string;
    lessons: Array<{ id: string; titleEn: string; titleAr: string; type: string }>;
  }>;
}> = {
  fullstack: {
    descriptionEn: 'Design and build a complete SaaS application from the first database table to a production-ready release. Work with TypeScript, React, Node.js, Express, Prisma, and PostgreSQL while learning how to structure secure, maintainable software.',
    descriptionAr: 'صمّم وابنِ تطبيق SaaS متكاملًا من أول جدول في قاعدة البيانات حتى الإطلاق. استخدم TypeScript وReact وNode.js وExpress وPrisma وPostgreSQL، وتعلم بناء برمجيات آمنة وسهلة الصيانة.',
    outcomesEn: ['Model relational data and write reliable database queries.', 'Build typed REST APIs and responsive React interfaces.', 'Add authentication, authorization, validation, and automated tests.', 'Deploy a complete full-stack project with production-minded practices.'],
    outcomesAr: ['نمذجة البيانات العلائقية وكتابة استعلامات موثوقة.', 'بناء واجهات REST typed وواجهات React متجاوبة.', 'إضافة المصادقة والصلاحيات والتحقق والاختبارات الآلية.', 'نشر مشروع متكامل بأساليب مناسبة لبيئة الإنتاج.'],
    sections: [
      { id: 'fullstack-1', titleEn: 'TypeScript & Application Foundations', titleAr: 'أساسيات TypeScript والتطبيقات', lessons: [{ id: 'fullstack-1-1', titleEn: 'Types, Functions & Project Structure', titleAr: 'الأنواع والدوال وهيكلة المشروع', type: 'VIDEO' }, { id: 'fullstack-1-2', titleEn: 'Build a Typed Validation Utility', titleAr: 'بناء أداة تحقق ذات أنواع آمنة', type: 'CODING' }] },
      { id: 'fullstack-2', titleEn: 'PostgreSQL, Prisma & API Design', titleAr: 'PostgreSQL وPrisma وتصميم الواجهات البرمجية', lessons: [{ id: 'fullstack-2-1', titleEn: 'Relational Modeling & Migrations', titleAr: 'نمذجة العلاقات وترحيل المخطط', type: 'VIDEO' }, { id: 'fullstack-2-2', titleEn: 'Create a Validated REST Endpoint', titleAr: 'إنشاء نقطة REST مع التحقق من البيانات', type: 'CODING' }] },
      { id: 'fullstack-3', titleEn: 'React, Security & Production Release', titleAr: 'React والأمان والإطلاق', lessons: [{ id: 'fullstack-3-1', titleEn: 'Connect the UI to Your API', titleAr: 'ربط الواجهة بواجهتك البرمجية', type: 'CODING' }, { id: 'fullstack-3-2', titleEn: 'Ship the SaaS Capstone', titleAr: 'إطلاق المشروع النهائي لتطبيق SaaS', type: 'PROJECT' }] },
    ],
  },
  python: {
    descriptionEn: 'A friendly, project-based introduction to Python for learners starting from zero. Practice with short coding challenges as you learn to turn ideas into clear, working programs.',
    descriptionAr: 'مقدمة مبسطة وعملية إلى بايثون للمبتدئين من الصفر. تدرب بتحديات قصيرة وتعلم تحويل الأفكار إلى برامج واضحة تعمل.',
    outcomesEn: ['Use variables, strings, numbers, and basic input/output.', 'Write conditions, loops, and reusable functions.', 'Work with lists and dictionaries to organize information.', 'Create a small interactive Python project.'],
    outcomesAr: ['استخدام المتغيرات والنصوص والأرقام والإدخال والإخراج.', 'كتابة الشروط والحلقات والدوال القابلة لإعادة الاستخدام.', 'تنظيم المعلومات باستخدام القوائم والقواميس.', 'إنشاء مشروع بايثون تفاعلي صغير.'],
    sections: [
      { id: 'python-1', titleEn: 'Meet Python & Write Your First Program', titleAr: 'تعرف على بايثون واكتب أول برنامج', lessons: [{ id: 'python-1-1', titleEn: 'Your First Python Program', titleAr: 'أول برنامج لك بلغة بايثون', type: 'CODING' }, { id: 'python-1-2', titleEn: 'Variables, Text & Numbers', titleAr: 'المتغيرات والنصوص والأرقام', type: 'VIDEO' }] },
      { id: 'python-2', titleEn: 'Make Decisions & Repeat Actions', titleAr: 'اتخاذ القرارات وتكرار الأوامر', lessons: [{ id: 'python-2-1', titleEn: 'If Statements and Comparisons', titleAr: 'الشروط والمقارنات', type: 'CODING' }, { id: 'python-2-2', titleEn: 'Loops, Patterns & Debugging', titleAr: 'الحلقات والأنماط وتصحيح الأخطاء', type: 'CODING' }] },
      { id: 'python-3', titleEn: 'Functions, Collections & Mini Project', titleAr: 'الدوال وهياكل البيانات والمشروع الصغير', lessons: [{ id: 'python-3-1', titleEn: 'Functions, Lists & Dictionaries', titleAr: 'الدوال والقوائم والقواميس', type: 'VIDEO' }, { id: 'python-3-2', titleEn: 'Build a Quiz Game', titleAr: 'بناء لعبة أسئلة', type: 'PROJECT' }] },
    ],
  },
  kids: {
    descriptionEn: 'A creative coding adventure for ages 8–14. Young learners use logic, simple algorithms, and coordinates to make games and interactive stories while building confidence through hands-on challenges.',
    descriptionAr: 'مغامرة برمجية إبداعية للأعمار من 8 إلى 14 سنة. يستخدم المتعلمون المنطق والخوارزميات والإحداثيات لصنع ألعاب وقصص تفاعلية وبناء الثقة عبر تحديات عملية.',
    outcomesEn: ['Explain how instructions help computers solve tasks.', 'Use sequences, loops, and conditions in simple programs.', 'Plan a game using characters, events, and coordinates.', 'Share a finished mini-game and explain how it works.'],
    outcomesAr: ['شرح كيف تساعد التعليمات الحاسوب على تنفيذ المهام.', 'استخدام التسلسل والحلقات والشروط في برامج بسيطة.', 'تخطيط لعبة باستخدام الشخصيات والأحداث والإحداثيات.', 'مشاركة لعبة صغيرة وشرح طريقة عملها.'],
    sections: [
      { id: 'kids-1', titleEn: 'Adventures in Logic', titleAr: 'مغامرات في المنطق البرمجي', lessons: [{ id: 'kids-1-1', titleEn: 'How Computers Follow Instructions', titleAr: 'كيف تتبع الحواسيب التعليمات؟', type: 'VIDEO' }, { id: 'kids-1-2', titleEn: 'Create a Step-by-Step Algorithm', titleAr: 'إنشاء خوارزمية خطوة بخطوة', type: 'CODING' }] },
      { id: 'kids-2', titleEn: 'Characters, Events & Game Rules', titleAr: 'الشخصيات والأحداث وقواعد اللعبة', lessons: [{ id: 'kids-2-1', titleEn: 'Make a Character Move', titleAr: 'تحريك شخصية في اللعبة', type: 'CODING' }, { id: 'kids-2-2', titleEn: 'Add Score, Loops & Challenges', titleAr: 'إضافة النقاط والحلقات والتحديات', type: 'CODING' }] },
      { id: 'kids-3', titleEn: 'Build & Present Your Mini-Game', titleAr: 'ابنِ لعبتك الصغيرة وقدمها', lessons: [{ id: 'kids-3-1', titleEn: 'Design Your Game Level', titleAr: 'تصميم مرحلة اللعبة', type: 'PROJECT' }, { id: 'kids-3-2', titleEn: 'Playtest and Show Your Creation', titleAr: 'اختبار اللعبة وعرض إبداعك', type: 'PROJECT' }] },
    ],
  },
  mobile: {
    descriptionEn: 'Build a cross-platform mobile app with React Native, Expo, and TypeScript. Learn navigation, accessible interface patterns, API integration, offline-friendly state, and the practical steps of preparing an app for release.',
    descriptionAr: 'ابنِ تطبيقًا متعدد المنصات باستخدام React Native وExpo وTypeScript. تعلم التنقل والواجهات الميسرة وربط APIs وإدارة البيانات دون اتصال وتجهيز التطبيق للنشر.',
    outcomesEn: ['Create reusable React Native screens and components.', 'Implement navigation, forms, and accessible interactions.', 'Connect an app to a REST API and handle loading and errors.', 'Prepare a polished app for testing and store delivery.'],
    outcomesAr: ['إنشاء شاشات ومكونات قابلة لإعادة الاستخدام في React Native.', 'تنفيذ التنقل والنماذج والتفاعلات الميسرة.', 'ربط التطبيق بواجهة REST ومعالجة التحميل والأخطاء.', 'تجهيز تطبيق متكامل للاختبار والنشر في المتاجر.'],
    sections: [
      { id: 'mobile-1', titleEn: 'React Native & Expo Essentials', titleAr: 'أساسيات React Native وExpo', lessons: [{ id: 'mobile-1-1', titleEn: 'From Web Components to Native Interfaces', titleAr: 'من مكونات الويب إلى الواجهات الأصلية', type: 'VIDEO' }, { id: 'mobile-1-2', titleEn: 'Style Responsive Mobile Screens', titleAr: 'تنسيق شاشات جوال متجاوبة', type: 'CODING' }] },
      { id: 'mobile-2', titleEn: 'Navigation, Forms & Device Features', titleAr: 'التنقل والنماذج وخصائص الجهاز', lessons: [{ id: 'mobile-2-1', titleEn: 'Navigation and App Structure', titleAr: 'التنقل وهيكلة التطبيق', type: 'CODING' }, { id: 'mobile-2-2', titleEn: 'Forms, Validation & Accessibility', titleAr: 'النماذج والتحقق وإمكانية الوصول', type: 'CODING' }] },
      { id: 'mobile-3', titleEn: 'APIs, Testing & Release', titleAr: 'واجهات APIs والاختبار والإطلاق', lessons: [{ id: 'mobile-3-1', titleEn: 'Connect to a Secure API', titleAr: 'الاتصال بواجهة API آمنة', type: 'CODING' }, { id: 'mobile-3-2', titleEn: 'Build and Prepare Your App', titleAr: 'بناء التطبيق وتجهيزه للنشر', type: 'PROJECT' }] },
    ],
  },
  cyber: {
    descriptionEn: 'Learn to assess and improve security responsibly in authorized lab environments. Explore threat modeling, defensive monitoring, secure configuration, and incident response with an emphasis on protecting systems and users.',
    descriptionAr: 'تعلم تقييم الأمن وتحسينه بمسؤولية داخل مختبرات مصرح بها. استكشف نمذجة التهديدات والمراقبة الدفاعية والإعداد الآمن والاستجابة للحوادث مع التركيز على حماية الأنظمة والمستخدمين.',
    outcomesEn: ['Map assets and identify security risks using threat models.', 'Recognize common application security weaknesses.', 'Apply secure configuration and defensive monitoring practices.', 'Document findings and recommend practical mitigations.'],
    outcomesAr: ['حصر الأصول وتحديد المخاطر باستخدام نماذج التهديدات.', 'التعرف على نقاط الضعف الشائعة في التطبيقات.', 'تطبيق الإعداد الآمن وممارسات المراقبة الدفاعية.', 'توثيق النتائج واقتراح إجراءات تخفيف عملية.'],
    sections: [
      { id: 'cyber-1', titleEn: 'Security Foundations & Threat Modeling', titleAr: 'أساسيات الأمن ونمذجة التهديدات', lessons: [{ id: 'cyber-1-1', titleEn: 'Assets, Trust Boundaries & Risk', titleAr: 'الأصول وحدود الثقة والمخاطر', type: 'VIDEO' }, { id: 'cyber-1-2', titleEn: 'Map an Application Attack Surface', titleAr: 'رسم سطح الهجوم لتطبيق', type: 'CODING' }] },
      { id: 'cyber-2', titleEn: 'Application Defense & Secure Configuration', titleAr: 'حماية التطبيقات والإعداد الآمن', lessons: [{ id: 'cyber-2-1', titleEn: 'Authentication, Access & Input Safety', titleAr: 'المصادقة والصلاحيات وسلامة المدخلات', type: 'VIDEO' }, { id: 'cyber-2-2', titleEn: 'Harden a Practice Application', titleAr: 'تعزيز أمان تطبيق تدريبي', type: 'CODING' }] },
      { id: 'cyber-3', titleEn: 'Monitoring, Response & Reporting', titleAr: 'المراقبة والاستجابة والتقارير', lessons: [{ id: 'cyber-3-1', titleEn: 'Read Security Events and Alerts', titleAr: 'قراءة الأحداث والتنبيهات الأمنية', type: 'VIDEO' }, { id: 'cyber-3-2', titleEn: 'Write a Defensive Assessment', titleAr: 'كتابة تقييم أمني دفاعي', type: 'PROJECT' }] },
    ],
  },
  cloud: {
    descriptionEn: 'Learn the practical workflow for shipping dependable services. Package applications with Docker, understand Kubernetes deployments, add health checks and observability, and automate repeatable delivery pipelines.',
    descriptionAr: 'تعلم خطوات إطلاق خدمات موثوقة. جهّز التطبيقات باستخدام Docker، وافهم نشر Kubernetes، وأضف فحوصات الصحة والمراقبة وأتمت مسارات التسليم المتكررة.',
    outcomesEn: ['Build smaller and safer Docker images for application services.', 'Explain Kubernetes workloads, services, and configuration.', 'Add health checks, logs, and basic observability.', 'Design a CI/CD workflow for repeatable application delivery.'],
    outcomesAr: ['بناء صور Docker أصغر وأكثر أمانًا لخدمات التطبيقات.', 'شرح أحمال Kubernetes والخدمات والإعدادات.', 'إضافة فحوصات الصحة والسجلات والمراقبة الأساسية.', 'تصميم مسار CI/CD لإطلاق التطبيقات بشكل متكرر.'],
    sections: [
      { id: 'cloud-1', titleEn: 'Containerize Applications with Docker', titleAr: 'تحويل التطبيقات إلى حاويات باستخدام Docker', lessons: [{ id: 'cloud-1-1', titleEn: 'Build Your First Secure Image', titleAr: 'بناء أول صورة حاوية آمنة', type: 'CODING' }, { id: 'cloud-1-2', titleEn: 'Networks, Volumes & Compose', titleAr: 'الشبكات والتخزين وCompose', type: 'VIDEO' }] },
      { id: 'cloud-2', titleEn: 'Kubernetes Workloads & Operations', titleAr: 'أحمال Kubernetes وعمليات التشغيل', lessons: [{ id: 'cloud-2-1', titleEn: 'Deployments, Services & Configuration', titleAr: 'النشر والخدمات والإعدادات', type: 'VIDEO' }, { id: 'cloud-2-2', titleEn: 'Health Checks and Safe Rollouts', titleAr: 'فحوصات الصحة والنشر التدريجي الآمن', type: 'CODING' }] },
      { id: 'cloud-3', titleEn: 'CI/CD, Observability & Capstone', titleAr: 'CI/CD والمراقبة والمشروع النهائي', lessons: [{ id: 'cloud-3-1', titleEn: 'Automate a Build and Release Pipeline', titleAr: 'أتمتة مسار البناء والإطلاق', type: 'CODING' }, { id: 'cloud-3-2', titleEn: 'Deploy a Service with a Runbook', titleAr: 'نشر خدمة مع دليل تشغيل', type: 'PROJECT' }] },
    ],
  },
  ml: {
    descriptionEn: 'Build a complete machine-learning workflow, from exploring a dataset to serving a useful model. Practice feature preparation, baseline models, evaluation, experiment tracking, and deployment with Python tools.',
    descriptionAr: 'ابنِ مسار تعلم آلي متكاملًا من استكشاف البيانات إلى تقديم نموذج مفيد. تدرب على تجهيز الخصائص والنماذج الأولية والتقييم وتتبع التجارب والنشر باستخدام أدوات بايثون.',
    outcomesEn: ['Prepare data and establish a reliable baseline.', 'Train models using reusable scikit-learn pipelines.', 'Choose evaluation metrics and identify overfitting.', 'Package a model behind a simple prediction API.'],
    outcomesAr: ['تجهيز البيانات وبناء نموذج أولي موثوق.', 'تدريب النماذج باستخدام مسارات scikit-learn قابلة لإعادة الاستخدام.', 'اختيار مقاييس التقييم واكتشاف فرط التعلّم.', 'تقديم النموذج عبر واجهة تنبؤ بسيطة.'],
    sections: [
      { id: 'ml-1', titleEn: 'Data Exploration & Baseline Models', titleAr: 'استكشاف البيانات والنماذج الأولية', lessons: [{ id: 'ml-1-1', titleEn: 'From Raw Data to a Baseline Model', titleAr: 'من البيانات الخام إلى نموذج أولي', type: 'CODING' }, { id: 'ml-1-2', titleEn: 'Features, Splits & Data Leakage', titleAr: 'الخصائص وتقسيم البيانات وتسرب البيانات', type: 'VIDEO' }] },
      { id: 'ml-2', titleEn: 'Pipelines, Training & Evaluation', titleAr: 'المسارات والتدريب والتقييم', lessons: [{ id: 'ml-2-1', titleEn: 'Build a Reproducible Training Pipeline', titleAr: 'بناء مسار تدريب قابل لإعادة الإنتاج', type: 'CODING' }, { id: 'ml-2-2', titleEn: 'Metrics, Validation & Error Analysis', titleAr: 'المقاييس والتحقق وتحليل الأخطاء', type: 'VIDEO' }] },
      { id: 'ml-3', titleEn: 'Experiment Tracking & Model Delivery', titleAr: 'تتبع التجارب وتقديم النموذج', lessons: [{ id: 'ml-3-1', titleEn: 'Compare Experiments and Save a Model', titleAr: 'مقارنة التجارب وحفظ النموذج', type: 'CODING' }, { id: 'ml-3-2', titleEn: 'Serve Predictions Through an API', titleAr: 'تقديم التنبؤات عبر واجهة API', type: 'PROJECT' }] },
    ],
  },
  design: {
    descriptionEn: 'Practice the end-to-end product design process: understand people, map their goals, prototype thoughtful interfaces, and test ideas before they become code. Build accessible, consistent experiences supported by a small design system.',
    descriptionAr: 'تدرب على عملية تصميم المنتجات من البداية للنهاية: افهم المستخدمين، وحدد أهدافهم، وصمم نماذج أولية مدروسة، واختبر الأفكار قبل تحويلها إلى كود. أنشئ تجارب متناسقة وميسرة.',
    outcomesEn: ['Turn interviews and observations into user needs and stories.', 'Create wireframes and clear task flows for a digital product.', 'Prototype accessible interfaces with reusable patterns.', 'Run a usability test and improve the design from evidence.'],
    outcomesAr: ['تحويل المقابلات والملاحظات إلى احتياجات وقصص مستخدم.', 'إنشاء مخططات أولية وتدفقات واضحة لمنتج رقمي.', 'تصميم نماذج أولية ميسرة بأنماط قابلة لإعادة الاستخدام.', 'إجراء اختبار قابلية استخدام وتحسين التصميم بناءً على النتائج.'],
    sections: [
      { id: 'design-1', titleEn: 'Research & Product Discovery', titleAr: 'البحث واكتشاف المنتج', lessons: [{ id: 'design-1-1', titleEn: 'Turn Interviews into User Stories', titleAr: 'تحويل المقابلات إلى قصص استخدام', type: 'VIDEO' }, { id: 'design-1-2', titleEn: 'Map a User Journey and Key Tasks', titleAr: 'رسم رحلة المستخدم والمهام الأساسية', type: 'PROJECT' }] },
      { id: 'design-2', titleEn: 'Wireframes, Visual Hierarchy & Prototypes', titleAr: 'المخططات والتدرج البصري والنماذج الأولية', lessons: [{ id: 'design-2-1', titleEn: 'Sketch and Structure an Interface', titleAr: 'رسم وهيكلة واجهة', type: 'VIDEO' }, { id: 'design-2-2', titleEn: 'Prototype a Responsive Flow', titleAr: 'تصميم تدفق تفاعلي متجاوب', type: 'PROJECT' }] },
      { id: 'design-3', titleEn: 'Design Systems & Usability Testing', titleAr: 'نظم التصميم واختبار سهولة الاستخدام', lessons: [{ id: 'design-3-1', titleEn: 'Create Accessible UI Components', titleAr: 'إنشاء مكونات واجهة ميسرة', type: 'CODING' }, { id: 'design-3-2', titleEn: 'Test, Learn and Refine the Product', titleAr: 'اختبار المنتج وتحسينه', type: 'PROJECT' }] },
    ],
  },
};

export const HomePage: React.FC = () => {
  const { lang, t, showToast } = usePlatform();
  const navigate = useNavigate();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [homeQuery, setHomeQuery] = useState('');
  const [subjectTab, setSubjectTab] = useState<'subjects' | 'certifications'>('subjects');
  const [demoMode, setDemoMode] = useState<'web' | 'python' | 'data'>('web');
  const { data, isLoading } = useQuery({
    queryKey: ['public-home'],
    queryFn: async () => (await api.get('/public/home')).data,
    retry: false,
  });
  const featuredCourses =
    data?.featuredCourses?.length > 0
      ? data.featuredCourses
      : fallbackCourses.filter((course) =>
          ['fullstack', 'python', 'kids', 'mobile'].includes(course.id)
        );

  const subscribeMutation = useMutation({
    mutationFn: async () => api.post('/public/newsletter', { email: newsletterEmail, language: lang }),
    onSuccess: () => {
      showToast(t('Subscribed to CODLY newsletter!', 'تم الاشتراك في نشرة كودلي البريدية!'));
      setNewsletterEmail('');
    },
  });

  const subjectTiles = [
    { titleEn: 'Code foundations', titleAr: 'أساسيات البرمجة', category: 'kids-coding', mark: '{ }' },
    { titleEn: 'Python & AI', titleAr: 'بايثون والذكاء الاصطناعي', category: 'data-ai', mark: 'Py' },
    { titleEn: 'Web development', titleAr: 'تطوير الويب', category: 'web-development', mark: '</>' },
    { titleEn: 'Data science', titleAr: 'علوم البيانات', category: 'data-ai', mark: '01' },
    { titleEn: 'Mobile apps', titleAr: 'تطبيقات الجوال', category: 'mobile-development', mark: 'App' },
    { titleEn: 'Cloud & DevOps', titleAr: 'السحابة وDevOps', category: 'cloud-devops', mark: '↗' },
    { titleEn: 'Cybersecurity', titleAr: 'الأمن السيبراني', category: 'cybersecurity', mark: 'SEC' },
    { titleEn: 'UI/UX design', titleAr: 'تصميم واجهات وتجربة المستخدم', category: 'ui-ux-design', mark: '◫' },
  ];
  const certificateTiles = [
    { titleEn: 'Python foundations certificate', titleAr: 'شهادة أساسيات بايثون', category: 'data-ai', mark: '01' },
    { titleEn: 'Full-stack project certificate', titleAr: 'شهادة مشروع تطوير متكامل', category: 'web-development', mark: '</>' },
    { titleEn: 'Cloud delivery certificate', titleAr: 'شهادة التسليم السحابي', category: 'cloud-devops', mark: '↗' },
    { titleEn: 'Security practice certificate', titleAr: 'شهادة الممارسات الأمنية', category: 'cybersecurity', mark: 'SEC' },
  ];
  const visibleSubjectTiles = subjectTab === 'subjects' ? subjectTiles : certificateTiles;
  const demoSnippets = {
    web: `type Learner = { name: string; skills: string[] };\n\nconst nextSkill = (learner: Learner) => {\n  return { ...learner, skills: [...learner.skills, 'React'] };\n};`,
    python: `def build_learning_plan(goal, weeks=4):\n    return {\n        "goal": goal,\n        "weekly_projects": weeks,\n    }\n\nprint(build_learning_plan("Python"))`,
    data: `from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\n\nmodel = make_pipeline(StandardScaler(), LogisticRegression())`,
  };
  const learningSteps = [
    {
      icon: <BookOpen size={22} />,
      titleEn: 'Choose a clear starting point',
      titleAr: 'اختر نقطة بداية واضحة',
      bodyEn: 'Browse beginner-friendly courses and guided topics that match your goals.',
      bodyAr: 'استكشف دورات مناسبة للمبتدئين وموضوعات منظمة تناسب أهدافك.',
      href: '/courses',
      actionEn: 'Explore courses',
      actionAr: 'استكشف الدورات',
    },
    {
      icon: <Code2 size={22} />,
      titleEn: 'Practice as you learn',
      titleAr: 'تدرّب أثناء التعلم',
      bodyEn: 'Reinforce each concept with coding exercises, examples, and hands-on challenges.',
      bodyAr: 'عزّز كل مفهوم بتمارين برمجية وأمثلة وتحديات تطبيقية.',
      href: '/courses/python-foundations-for-everyone',
      actionEn: 'Preview a lesson',
      actionAr: 'استعرض درسًا',
    },
    {
      icon: <CheckCircle2 size={22} />,
      titleEn: 'Make something real',
      titleAr: 'أنشئ مشروعًا حقيقيًا',
      bodyEn: 'Bring your skills together in portfolio-ready projects and practical assignments.',
      bodyAr: 'اجمع مهاراتك في مشاريع عملية وواجبات تضيفها إلى ملف أعمالك.',
      href: '/courses/full-stack-typescript-mastery',
      actionEn: 'See a project course',
      actionAr: 'شاهد دورة المشاريع',
    },
    {
      icon: <Award size={22} />,
      titleEn: 'Show what you can do',
      titleAr: 'أظهر ما يمكنك إنجازه',
      bodyEn: 'Track your progress and earn a verifiable CODLY certificate as you complete learning.',
      bodyAr: 'تابع تقدمك واحصل على شهادة كودلي قابلة للتحقق عند إتمام التعلم.',
      href: '/verify',
      actionEn: 'Verify a certificate',
      actionAr: 'تحقق من شهادة',
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="home-hero">
        <div className="container grid-2" style={{ alignItems: 'center' }}>
          <div>
            <span className="badge badge-mint" style={{ marginBottom: '1rem' }}>
              <Sparkles size={14} /> {t('Code Your Future. Create Your Success.', 'برمج مستقبلك. اصنع نجاحك.')}
            </span>
            <h1 style={{ fontSize: '2.75rem', fontWeight: 800, lineHeight: 1.15, margin: '0 0 1.25rem' }}>
              {t(
                'Learn tech. Build things. Create what’s next.',
                'تعلّم التقنية، ابنِ مشاريع، واصنع خطوتك التالية.'
              )}
            </h1>
            <p style={{ color: '#B8C0E0', fontSize: '1.05rem', lineHeight: 1.65, marginBottom: '2rem' }}>
              {t(
                'Find a skill to grow, practice with real projects, and build proof of what you can do — from your first line of code to your next career move.',
                'اختر مهارة تطورها، وتدرّب بمشاريع عملية، وابنِ دليلًا على قدراتك — من أول سطر برمجي إلى خطوتك المهنية التالية.'
              )}
            </p>
            <form
              className="home-search"
              onSubmit={(event) => {
                event.preventDefault();
                navigate(`/courses${homeQuery.trim() ? `?q=${encodeURIComponent(homeQuery.trim())}` : ''}`);
              }}
            >
              <Search size={19} aria-hidden="true" />
              <input
                aria-label={t('Search skills and courses', 'ابحث عن المهارات والدورات')}
                placeholder={t('What do you want to learn?', 'ماذا تريد أن تتعلم؟')}
                value={homeQuery}
                onChange={(event) => setHomeQuery(event.target.value)}
              />
              <button type="submit">{t('Find a course', 'ابحث عن دورة')}</button>
            </form>
            <div className="home-quick-search">
              <span>{t('Popular:', 'الأكثر بحثًا:')}</span>
              {[
                { labelEn: 'Python', labelAr: 'بايثون', query: 'Python' },
                { labelEn: 'Web development', labelAr: 'تطوير الويب', query: 'web' },
                { labelEn: 'AI', labelAr: 'الذكاء الاصطناعي', query: 'machine learning' },
              ].map((item) => (
                <button key={item.query} type="button" onClick={() => navigate(`/courses?q=${encodeURIComponent(item.query)}`)}>
                  {lang === 'ar' ? item.labelAr : item.labelEn}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Link to="/courses" className="btn btn-primary" style={{ padding: '0.85rem 1.6rem' }}>
                {t('Explore All Courses', 'استكشف جميع الدورات')}
              </Link>
              <Link to="/courses?free=true" className="btn btn-mint" style={{ padding: '0.85rem 1.6rem' }}>
                {t('Start with Free Courses', 'ابدأ بالدورات المجانية')}
              </Link>
            </div>
          </div>

          <div className="card home-demo-card">
            <div className="home-demo-heading">
              <div>
                <span className="badge badge-purple">{t('LEARN BY DOING', 'تعلّم بالتطبيق')}</span>
                <h2>{t('A preview of your learning workspace', 'لمحة عن مساحة تعلمك')}</h2>
              </div>
              <span style={{ color: '#25D9C3', fontSize: '0.8rem', fontWeight: 700 }}>● CODLY LAB</span>
            </div>
            <div className="home-demo-tabs" role="tablist" aria-label={t('Choose a code example', 'اختر مثالًا برمجيًا')}>
              {(['web', 'python', 'data'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={demoMode === mode}
                  className={demoMode === mode ? 'active' : ''}
                  onClick={() => setDemoMode(mode)}
                >
                  {mode === 'web' ? 'TypeScript' : mode === 'python' ? 'Python' : t('Machine learning', 'التعلم الآلي')}
                </button>
              ))}
            </div>
            <pre
              style={{
                background: '#0D1226',
                padding: '1rem',
                borderRadius: '10px',
                fontSize: '0.85rem',
                overflowX: 'auto',
                color: '#E2E8F0',
              }}
            ><code>{demoSnippets[demoMode]}</code></pre>
            <div className="grid-3" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#25D9C3' }}>
                  {data?.stats?.courses ?? fallbackCourses.length}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#9BA3C2' }}>{t('Courses to explore', 'دورة لاستكشافها')}</div>
              </div>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#7657FF' }}>
                  {data?.categories?.length ?? fallbackCategories.length}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#9BA3C2' }}>{t('Learning categories', 'تصنيفات تعليمية')}</div>
              </div>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF' }}>
                  {t('EN + AR', 'عربي + EN')}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#9BA3C2' }}>{t('Learning languages', 'لغات التعلم')}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="container" style={{ padding: '4rem 1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.75rem' }}>{t('Featured Courses', 'الدورات المميزة')}</h2>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--muted)' }}>
              {t('Production-grade curricula taught by industry practitioners.', 'مناهج عملية يقدمها خبراء الصناعة.')}
            </p>
          </div>
          <Link to="/courses" className="btn btn-outline">
            {t('View Catalog', 'عرض الكل')}
          </Link>
        </div>

        {isLoading ? (
          <div className="home-courses-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: '330px' }} />
            ))}
          </div>
        ) : (
          <div className="home-courses-grid">
            {featuredCourses.map((course: Record<string, any>) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>

      <section className="home-showcase">
        <div className="container">
          <div className="home-tech-strip">
            <p className="home-eyebrow">{t('Learn with tools used to build modern software', 'تعلّم باستخدام أدوات بناء البرمجيات الحديثة')}</p>
            <div className="home-tech-list" aria-label={t('Technologies covered', 'التقنيات التي ستتعلمها')}>
              {['TypeScript', 'React', 'Python', 'PostgreSQL', 'Docker', 'Figma', 'Node.js', 'Kubernetes'].map((technology) => (
                <span key={technology}>{technology}</span>
              ))}
            </div>
          </div>

          <Link to="/contact" className="home-team-banner">
            <span className="home-team-mark" aria-hidden="true">»</span>
            <div>
              <span className="home-eyebrow">{t('For teams & organizations', 'للفرق والمؤسسات')}</span>
              <h2>{t('Bring practical tech training to your team', 'قدّم تدريبًا تقنيًا عمليًا لفريقك')}</h2>
              <p>{t('Build job-ready skills with flexible learning, shared progress tracking, and project-based courses.', 'طوّروا مهارات عملية من خلال تعلم مرن ومتابعة التقدم ومقررات قائمة على المشاريع.')}</p>
            </div>
            <span className="home-team-arrow" aria-hidden="true">→</span>
          </Link>

          <div className="home-offer-grid">
            <article className="home-offer-card home-offer-bootcamp">
              <div className="home-offer-art" aria-hidden="true">
                <span>LIVE</span><strong>BUILD<br />TOGETHER</strong><i>01 / 04</i>
              </div>
              <div className="home-offer-copy">
                <span className="home-eyebrow">{t('Learn by doing', 'تعلّم بالتطبيق')}</span>
                <h2>{t('Bootcamps & workshops', 'المعسكرات وورش العمل')}</h2>
                <p>{t('Turn new skills into real projects with focused learning, guided practice, and mentor-led sessions.', 'حوّل مهاراتك إلى مشاريع حقيقية عبر تعلم مركز وتطبيق عملي وجلسات إرشاد.')}</p>
                <Link to="/courses" className="btn btn-mint">
                  {t('Explore courses', 'استكشف الدورات')} <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
            <article className="home-offer-card home-offer-pass">
              <span className="home-eyebrow">{t('One membership', 'عضوية واحدة')}</span>
              <div className="home-pass-title">
                <h2>{t('CODLY All Access', 'وصول كودلي الشامل')}</h2>
                <span aria-hidden="true">✳</span>
              </div>
              <p>{t('Explore courses and learning paths with one plan. Learn at your pace and keep your progress in one place.', 'استكشف الدورات والمسارات باشتراك واحد، وتعلّم بإيقاعك مع متابعة تقدمك في مكان واحد.')}</p>
              <Link to="/pricing" className="btn btn-primary">
                {t('See membership plans', 'شاهد خطط العضوية')} <span aria-hidden="true">→</span>
              </Link>
            </article>
          </div>

          <section className="home-subjects">
            <div className="home-subject-heading">
              <span className="home-eyebrow">{t('Choose your next skill', 'اختر مهارتك التالية')}</span>
              <h2>{t('Build skills that stand out', 'طوّر مهارات تميّزك')}</h2>
            </div>
            <div className="home-subject-tabs" role="tablist" aria-label={t('Browse learning topics', 'تصفح مجالات التعلم')}>
              <button
                type="button"
                role="tab"
                aria-selected={subjectTab === 'subjects'}
                className={subjectTab === 'subjects' ? 'active' : ''}
                onClick={() => setSubjectTab('subjects')}
              >
                {t('Top subjects', 'أهم المجالات')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subjectTab === 'certifications'}
                className={subjectTab === 'certifications' ? 'active' : ''}
                onClick={() => setSubjectTab('certifications')}
              >
                {t('Certificate paths', 'مسارات الشهادات')}
              </button>
            </div>
            <div className="home-subject-grid" role="tabpanel">
              {visibleSubjectTiles.map((subject) => (
                <Link key={subject.titleEn} to={`/courses?category=${subject.category}`} className="home-subject-tile">
                  <span className="home-subject-mark" aria-hidden="true">{subject.mark}</span>
                  <span>{lang === 'ar' ? subject.titleAr : subject.titleEn}</span>
                  <span className="home-subject-arrow" aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </section>

      <section className="home-learning">
        <div className="container">
          <div className="home-learning-heading">
            <div>
              <span className="home-eyebrow">{t('The CODLY experience', 'تجربة كودلي')}</span>
              <h2>{t('Make progress you can point to', 'أنجز تقدمًا يمكنك إثباته')}</h2>
            </div>
            <p>{t('A simple loop turns curiosity into skills, projects, and credentials you can share.', 'خطوات بسيطة تحوّل الفضول إلى مهارات ومشاريع وشهادات يمكنك مشاركتها.')}</p>
          </div>
          <div className="home-learning-grid">
            {learningSteps.map((step, index) => (
              <article className="home-learning-step" key={step.titleEn}>
                <div className="home-learning-step-top">
                  <span className="home-learning-icon">{step.icon}</span>
                  <span className="home-learning-number">{String(index + 1).padStart(2, '0')}</span>
                </div>
                <h3>{lang === 'ar' ? step.titleAr : step.titleEn}</h3>
                <p>{lang === 'ar' ? step.bodyAr : step.bodyEn}</p>
                <Link to={step.href}>
                  {lang === 'ar' ? step.actionAr : step.actionEn} <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter & Footer */}
      <section className="home-newsletter" style={{ color: '#FFFFFF', padding: '3.5rem 0', marginTop: '2rem' }}>
        <div className="container grid-2" style={{ alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.5rem' }}>
              {t('Stay Ahead with Weekly Engineering Briefs', 'ابقَ في الصدارة مع نشرتنا التقنية الأسبوعية')}
            </h3>
            <p style={{ margin: 0, color: '#A5B0D6' }}>
              {t('New courses, free workshops, and career roadmaps delivered to your inbox.', 'دورات جديدة وورش عمل مجانية في بريدك.')}
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newsletterEmail) subscribeMutation.mutate();
            }}
            style={{ display: 'flex', gap: '0.75rem' }}
          >
            <input
              className="input"
              type="email"
              required
              placeholder={t('Enter your email address', 'أدخل بريدك الإلكتروني')}
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-mint" disabled={subscribeMutation.isPending}>
              {t('Subscribe', 'اشترك')}
            </button>
          </form>
        </div>
        <div
          className="container"
          style={{
            marginTop: '2.5rem',
            paddingTop: '1.5rem',
            borderTop: '1px solid #242E56',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            fontSize: '0.85rem',
            color: '#9BA3C2',
          }}
        >
          <span>© {new Date().getFullYear()} CODLY EdTech Platform. All rights reserved.</span>
          <div style={{ display: 'flex', gap: '1.25rem' }}>
            <Link to="/verify">{t('Verify Certificate', 'التحقق من الشهادة')}</Link>
            <Link to="/pricing">{t('Plans & Pricing', 'الخطط والأسعار')}</Link>
            <Link to="/contact">{t('Terms, Privacy & Help', 'الشروط والخصوصية والمساعدة')}</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

type CourseSortOption = 'popular' | 'rating' | 'price-asc' | 'price-desc' | 'duration';
type CourseTypeFilter = 'FREE' | 'PAID' | 'FEATURED';

const COURSES_PER_PAGE = 12;

export const CoursesCatalogPage: React.FC = () => {
  const { lang, t } = usePlatform();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [selectedLevels, setSelectedLevels] = useState<string[]>(() => {
    const initial = searchParams.get('level');
    return initial ? [initial] : [];
  });
  const [selectedTypes, setSelectedTypes] = useState<CourseTypeFilter[]>(() =>
    searchParams.get('free') === 'true' ? ['FREE'] : []
  );
  const [sortBy, setSortBy] = useState<CourseSortOption>('popular');
  const [currentPage, setCurrentPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFiltersOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
    setCategory(searchParams.get('category') || '');
    const levelParam = searchParams.get('level');
    setSelectedLevels(levelParam ? [levelParam] : []);
    setSelectedTypes(searchParams.get('free') === 'true' ? ['FREE'] : []);
    setCurrentPage(1);
  }, [searchParams]);

  const { data, isLoading } = useQuery({
    queryKey: ['public-courses-all'],
    queryFn: async () => (await api.get('/public/courses')).data,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    retry: false,
  });

  const allCourses: Record<string, any>[] = useMemo(
    () => (data?.courses && data.courses.length > 0 ? data.courses : fallbackCourses),
    [data]
  );

  const categories = useMemo(
    () => (data?.categories && data.categories.length > 0 ? data.categories : fallbackCategories),
    [data]
  );

  const toggleLevel = (lvl: string) => {
    setSelectedLevels((prev) => (prev.includes(lvl) ? prev.filter((item) => item !== lvl) : [...prev, lvl]));
    setCurrentPage(1);
  };

  const toggleType = (type: CourseTypeFilter) => {
    setSelectedTypes((prev) => (prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type]));
    setCurrentPage(1);
  };

  const resetAllFilters = () => {
    setSearch('');
    setCategory('');
    setSelectedLevels([]);
    setSelectedTypes([]);
    setSortBy('popular');
    setCurrentPage(1);
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const applyFilterParams = () => {
    const nextParams = new URLSearchParams();
    if (search.trim()) nextParams.set('q', search.trim());
    if (category) nextParams.set('category', category);
    if (selectedLevels.length === 1) nextParams.set('level', selectedLevels[0]);
    if (selectedTypes.length === 1 && selectedTypes[0] === 'FREE') nextParams.set('free', 'true');
    setSearchParams(nextParams);
    setCurrentPage(1);
  };

  const levelCounts = useMemo(() => {
    const counts: Record<string, number> = { BEGINNER: 0, INTERMEDIATE: 0, ADVANCED: 0, KIDS: 0 };
    allCourses.forEach((course) => {
      if (course.level && counts[course.level] !== undefined) {
        counts[course.level] += 1;
      }
    });
    return counts;
  }, [allCourses]);

  const typeCounts = useMemo(() => {
    let free = 0;
    let paid = 0;
    let featured = 0;
    allCourses.forEach((course) => {
      const effectivePrice = course.discountPrice ?? course.price ?? 0;
      const isFree = Boolean(course.isFree) || Number(effectivePrice) === 0;
      if (isFree) free += 1;
      else paid += 1;
      if (course.isFeatured) featured += 1;
    });
    return { free, paid, featured };
  }, [allCourses]);

  const filteredAndSortedCourses = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const filtered = allCourses.filter((course) => {
      const matchesSearch =
        !normalizedSearch ||
        `${course.titleEn || ''} ${course.titleAr || ''} ${course.subtitleEn || ''} ${course.subtitleAr || ''} ${
          course.category?.nameEn || ''
        } ${course.category?.nameAr || ''} ${course.instructor?.profile?.displayName || ''}`
          .toLowerCase()
          .includes(normalizedSearch);

      const matchesCategory = !category || course.category?.slug === category;
      const matchesLevel = selectedLevels.length === 0 || selectedLevels.includes(course.level);

      const effectivePrice = course.discountPrice ?? course.price ?? 0;
      const isFree = Boolean(course.isFree) || Number(effectivePrice) === 0;
      const matchesType =
        selectedTypes.length === 0 ||
        selectedTypes.some((type) => {
          if (type === 'FREE') return isFree;
          if (type === 'PAID') return !isFree;
          if (type === 'FEATURED') return Boolean(course.isFeatured);
          return true;
        });

      return matchesSearch && matchesCategory && matchesLevel && matchesType;
    });

    return [...filtered].sort((a, b) => {
      const metaA = getCourseMetadata(a);
      const metaB = getCourseMetadata(b);
      const priceA = a.isFree ? 0 : Number(a.discountPrice ?? a.price ?? 0);
      const priceB = b.isFree ? 0 : Number(b.discountPrice ?? b.price ?? 0);

      switch (sortBy) {
        case 'rating':
          return (metaB.rating ?? 0) - (metaA.rating ?? 0) || metaB.reviewCount - metaA.reviewCount;
        case 'price-asc':
          return priceA - priceB;
        case 'price-desc':
          return priceB - priceA;
        case 'duration':
          return metaB.durationHours - metaA.durationHours;
        case 'popular':
        default:
          return metaB.enrolledCount - metaA.enrolledCount;
      }
    });
  }, [allCourses, search, category, selectedLevels, selectedTypes, sortBy]);

  const totalResults = filteredAndSortedCourses.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / COURSES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * COURSES_PER_PAGE;
  const paginatedCourses = filteredAndSortedCourses.slice(startIndex, startIndex + COURSES_PER_PAGE);
  const showingFrom = totalResults === 0 ? 0 : startIndex + 1;
  const showingTo = Math.min(startIndex + COURSES_PER_PAGE, totalResults);

  const activeFilterCount =
    (search.trim() ? 1 : 0) + (category ? 1 : 0) + selectedLevels.length + selectedTypes.length;
  const hasActiveFilters = activeFilterCount > 0;

  return (
    <div className="courses-page">
      {/* Soft Gradient Header Banner */}
      <section className="courses-hero">
        <div className="courses-container courses-hero-inner">
          <div className="courses-hero-copy">
            <h1>
              {lang === 'ar' ? (
                <>
                  استكشف <span>دوراتنا</span> التدريبية
                </>
              ) : (
                <>
                  Explore Our <span>Courses</span>
                </>
              )}
            </h1>
            <p>
              {t(
                'Discover and enroll in practical tech courses to sharpen your skills and advance your career.',
                'اكتشف وسجّل في دورات تقنية عملية لتطوير مهاراتك والارتقاء بمسارك المهني.'
              )}
            </p>
          </div>

          <div className="courses-hero-art" aria-hidden="true">
            <svg viewBox="0 0 320 140" fill="none">
              <defs>
                <linearGradient id="heroMonitor" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#4F46E5" />
                </linearGradient>
                <linearGradient id="heroScreen" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#EEF2FF" />
                  <stop offset="100%" stopColor="#DDD6FE" />
                </linearGradient>
              </defs>
              <ellipse cx="165" cy="126" rx="110" ry="9" fill="#6366F1" opacity="0.14" />
              <rect x="86" y="18" width="154" height="92" rx="14" fill="url(#heroMonitor)" opacity="0.22" />
              <rect x="92" y="24" width="142" height="80" rx="10" fill="url(#heroScreen)" stroke="#818CF8" strokeWidth="2" />
              <rect x="106" y="38" width="52" height="10" rx="5" fill="#7657FF" opacity="0.85" />
              <rect x="106" y="54" width="114" height="8" rx="4" fill="#94A3B8" opacity="0.55" />
              <rect x="106" y="68" width="52" height="24" rx="6" fill="#FFFFFF" stroke="#C7D2FE" />
              <rect x="166" y="68" width="54" height="24" rx="6" fill="#FFFFFF" stroke="#C7D2FE" />
              <circle cx="118" cy="80" r="5" fill="#25D9C3" />
              <circle cx="178" cy="80" r="5" fill="#7657FF" />
              <path d="M148 110h30l6 14h-42l6-14z" fill="#A5B4FC" />
              <rect x="128" y="122" width="70" height="5" rx="2.5" fill="#818CF8" />
              <rect x="254" y="88" width="26" height="36" rx="6" fill="#4F46E5" />
              <path d="M267 88c-2-14-12-22-18-24 2 10 8 18 18 24z" fill="#10B981" />
              <path d="M267 88c2-16 12-24 19-26-2 10-8 19-19 26z" fill="#34D399" />
              <rect x="42" y="96" width="26" height="28" rx="6" fill="#C7D2FE" />
              <circle cx="55" cy="82" r="10" fill="#25D9C3" opacity="0.65" />
            </svg>
          </div>
        </div>
      </section>

      {/* Main Catalog: Full-Width Grid + Slide-In Left Filter Drawer */}
      {filtersOpen && (
        <div
          className="nav-drawer-backdrop"
          onClick={() => setFiltersOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        id="courses-filter-drawer"
        className={`nav-side-drawer is-left courses-filter-drawer${filtersOpen ? ' is-open' : ''}`}
        role="dialog"
        aria-modal={filtersOpen}
        aria-label={t('Course filters', 'فلاتر الدورات')}
        aria-hidden={!filtersOpen}
      >
        <div className="nav-drawer-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <SlidersHorizontal size={17} />
            <span className="nav-drawer-title">{t('Filters', 'تصفية الدورات')}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button type="button" className="courses-clear-btn" onClick={resetAllFilters} disabled={!hasActiveFilters}>
              {t('Clear All', 'مسح الكل')}
            </button>
            <button
              type="button"
              className="nav-drawer-close"
              aria-label={t('Close filters', 'إغلاق الفلاتر')}
              onClick={() => setFiltersOpen(false)}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="nav-drawer-scroll courses-filter-drawer-body">

          <div className="courses-filter-group">
            <label htmlFor="catalog-search-input" className="courses-filter-label">
              {t('Search', 'البحث')}
            </label>
            <div className="courses-search-field">
              <input
                id="catalog-search-input"
                type="text"
                placeholder={t('Search courses...', 'ابحث عن دورة...')}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
              <Search size={15} className="courses-search-icon" aria-hidden="true" />
            </div>
          </div>

          <div className="courses-filter-group">
            <label htmlFor="catalog-category-select" className="courses-filter-label">
              {t('Category', 'التصنيف')}
            </label>
            <select
              id="catalog-category-select"
              className="select courses-select"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">{t('All Categories', 'جميع التصنيفات')}</option>
              {categories.map((cat: Record<string, any>) => (
                <option key={cat.id} value={cat.slug}>
                  {lang === 'ar' ? cat.nameAr : cat.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="courses-filter-group">
            <div className="courses-filter-label">{t('Level', 'المستوى')}</div>
            <div className="courses-checkbox-list">
              <label className="courses-checkbox-item">
                <span className="courses-checkbox-left">
                  <input
                    type="checkbox"
                    checked={selectedLevels.length === 0}
                    onChange={() => {
                      setSelectedLevels([]);
                      setCurrentPage(1);
                    }}
                  />
                  <span>{t('All Levels', 'جميع المستويات')}</span>
                </span>
              </label>

              {(
                [
                  { value: 'BEGINNER', labelEn: 'Beginner', labelAr: 'مبتدئ' },
                  { value: 'INTERMEDIATE', labelEn: 'Intermediate', labelAr: 'متوسط' },
                  { value: 'ADVANCED', labelEn: 'Advanced', labelAr: 'متقدم' },
                  { value: 'KIDS', labelEn: 'Kids & Teens', labelAr: 'الأطفال والناشئين' },
                ] as const
              ).map((item) => (
                <label key={item.value} className="courses-checkbox-item">
                  <span className="courses-checkbox-left">
                    <input
                      type="checkbox"
                      checked={selectedLevels.includes(item.value)}
                      onChange={() => toggleLevel(item.value)}
                    />
                    <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                  </span>
                  <span className="courses-checkbox-count">({levelCounts[item.value] ?? 0})</span>
                </label>
              ))}
            </div>
          </div>

          <div className="courses-filter-group">
            <div className="courses-filter-label">{t('Type', 'النوع')}</div>
            <div className="courses-checkbox-list">
              <label className="courses-checkbox-item">
                <span className="courses-checkbox-left">
                  <input
                    type="checkbox"
                    checked={selectedTypes.length === 0}
                    onChange={() => {
                      setSelectedTypes([]);
                      setCurrentPage(1);
                    }}
                  />
                  <span>{t('All Types', 'جميع الأنواع')}</span>
                </span>
              </label>

              <label className="courses-checkbox-item">
                <span className="courses-checkbox-left">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes('FREE')}
                    onChange={() => toggleType('FREE')}
                  />
                  <span>{t('Free', 'مجاني')}</span>
                </span>
                <span className="courses-checkbox-count">({typeCounts.free})</span>
              </label>

              <label className="courses-checkbox-item">
                <span className="courses-checkbox-left">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes('PAID')}
                    onChange={() => toggleType('PAID')}
                  />
                  <span>{t('Paid', 'مدفوع')}</span>
                </span>
                <span className="courses-checkbox-count">({typeCounts.paid})</span>
              </label>

              <label className="courses-checkbox-item">
                <span className="courses-checkbox-left">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes('FEATURED')}
                    onChange={() => toggleType('FEATURED')}
                  />
                  <span>{t('Featured', 'مميز')}</span>
                </span>
                <span className="courses-checkbox-count">({typeCounts.featured})</span>
              </label>
            </div>
          </div>

          <div className="courses-sidebar-actions">
            <button
              type="button"
              className="btn btn-primary courses-apply-btn"
              onClick={() => {
                applyFilterParams();
                setFiltersOpen(false);
              }}
            >
              {t('Show Results', 'عرض النتائج')} ({totalResults})
            </button>
            <button type="button" className="courses-reset-btn" onClick={resetAllFilters}>
              <RotateCcw size={14} />
              <span>{t('Reset', 'إعادة ضبط')}</span>
            </button>
          </div>
        </div>
      </aside>

      <section className="courses-container courses-catalog-full">
        <div className="courses-main">
          <div className="courses-toolbar">
            <div className="courses-toolbar-left">
              <button
                type="button"
                className={`courses-filter-trigger${hasActiveFilters ? ' is-filtered' : ''}`}
                onClick={() => setFiltersOpen(true)}
                aria-expanded={filtersOpen}
                aria-controls="courses-filter-drawer"
              >
                <SlidersHorizontal size={16} />
                <span>{t('Filters', 'تصفية')}</span>
                {activeFilterCount > 0 && (
                  <em className="courses-filter-badge">{activeFilterCount}</em>
                )}
              </button>

              <div className="courses-results-count">
                {t(
                  `Showing ${showingFrom} to ${showingTo} of ${totalResults} results`,
                  `عرض ${showingFrom} إلى ${showingTo} من أصل ${totalResults} نتيجة`
                )}
              </div>
            </div>

            <div className="courses-sort-wrap">
              <label htmlFor="catalog-sort-select">{t('Sort by:', 'الترتيب حسب:')}</label>
              <select
                id="catalog-sort-select"
                className="select courses-sort-select"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as CourseSortOption);
                  setCurrentPage(1);
                }}
              >
                <option value="popular">{t('Most Popular', 'الأكثر شيوعاً')}</option>
                <option value="rating">{t('Highest Rated', 'الأعلى تقييماً')}</option>
                <option value="price-asc">{t('Price: Low to High', 'السعر: من الأقل للأعلى')}</option>
                <option value="price-desc">{t('Price: High to Low', 'السعر: من الأعلى للأقل')}</option>
                <option value="duration">{t('Duration: Longest', 'المدة: الأطول')}</option>
              </select>
            </div>
          </div>

          {isLoading ? (
            <div className="courses-grid">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="skeleton" style={{ height: '330px' }} />
              ))}
            </div>
          ) : paginatedCourses.length === 0 ? (
            <div className="card courses-empty-state">
              <h3>{t('No matching courses found', 'لا توجد دورات مطابقة لبحثك')}</h3>
              <p>{t('Try adjusting your search or clearing some filters to explore more courses.', 'جرّب تعديل كلمات البحث أو إزالة بعض الفلاتر لاستكشاف المزيد من الدورات.')}</p>
              <button type="button" className="btn btn-primary" onClick={resetAllFilters}>
                {t('Reset Filters', 'إعادة ضبط الفلاتر')}
              </button>
            </div>
          ) : (
            <>
              <div className="courses-grid">
                {paginatedCourses.map((course: Record<string, any>) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>

              <nav className="courses-pagination" aria-label={t('Courses pagination', 'ترقيم صفحات الدورات')}>
                <button
                  type="button"
                  className="courses-page-btn"
                  disabled={safePage <= 1}
                  aria-label={t('Previous page', 'الصفحة السابقة')}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={16} />
                </button>

                {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    className={`courses-page-btn${pageNum === safePage ? ' is-active' : ''}`}
                    aria-current={pageNum === safePage ? 'page' : undefined}
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  className="courses-page-btn"
                  disabled={safePage >= totalPages}
                  aria-label={t('Next page', 'الصفحة التالية')}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight size={16} />
                </button>
              </nav>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export const CourseDetailsPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, lang, t, showToast } = usePlatform();
  const [couponCode, setCouponCode] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['course-details', slug],
    queryFn: async () => (await api.get(`/public/courses/${slug}`)).data,
    retry: false,
  });
  const fallbackCourse = fallbackCourses.find((course) => course.slug === slug);
  const fallbackContent = fallbackCourse ? fallbackCourseContent[fallbackCourse.id] : undefined;
  const course = data?.course
    ? {
        ...fallbackContent,
        ...data.course,
        descriptionEn: data.course.descriptionEn || fallbackContent?.descriptionEn,
        descriptionAr: data.course.descriptionAr || fallbackContent?.descriptionAr,
        objectivesEn: data.course.objectivesEn?.length ? data.course.objectivesEn : fallbackContent?.outcomesEn,
        objectivesAr: data.course.objectivesAr?.length ? data.course.objectivesAr : fallbackContent?.outcomesAr,
        sections: fallbackContent
          ? (data.course.sections?.length ?? 0) >= fallbackContent.sections.length
            ? data.course.sections
            : fallbackContent.sections
          : data.course.sections,
      }
    : fallbackCourse && fallbackContent
    ? { ...fallbackCourse, ...fallbackContent }
    : undefined;
  const isPreviewOnly = Boolean(fallbackCourse && !data?.course);

  const enrollMutation = useMutation({
    mutationFn: async () => {
      if (!user) {
        navigate('/login');
        return;
      }
      if (!data?.course) {
        showToast(t('Enrollment is unavailable while the course service is offline.', 'التسجيل غير متاح أثناء توقف خدمة الدورات.'));
        return;
      }
      const course = data.course;
      if (course.isFree || Number(course.price) === 0) {
        await api.post(`/student/enroll/${course.id}`);
        showToast(t('Enrolled successfully!', 'تم التسجيل في الدورة بنجاح!'));
        navigate(`/student/learn/${course.slug}`);
      } else {
        const checkout = await api.post('/commerce/checkout', {
          courseId: course.id,
          couponCode: couponCode || undefined,
          provider: 'STRIPE',
        });
        await api.post('/commerce/webhooks/verify', {
          orderId: checkout.data.order.id,
          provider: 'STRIPE',
        });
        showToast(t('Payment verified & course unlocked!', 'تم تأكيد الدفع وتفعيل الدورة!'));
        navigate(`/student/learn/${course.slug}`);
      }
    },
  });

  if (isLoading) return <div className="container" style={{ padding: '3rem' }}><div className="skeleton" style={{ height: '320px' }} /></div>;
  if (!course) return <div className="container" style={{ padding: '3rem' }}>Course not found.</div>;
  const fallbackCategory = fallbackCategories.find((category) => category.slug === course.category?.slug);

  return (
    <div className="container" style={{ padding: '2.5rem 1.25rem' }}>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div>
          <span className="badge badge-purple">{lang === 'ar' ? course.category?.nameAr : course.category?.nameEn}</span>
          <h1 style={{ fontSize: '2.1rem', margin: '0.75rem 0' }}>{lang === 'ar' ? course.titleAr : course.titleEn}</h1>
          <p style={{ color: 'var(--muted)', fontSize: '1.05rem', lineHeight: 1.6 }}>
            {lang === 'ar' ? course.descriptionAr : course.descriptionEn}
          </p>

          {(course.objectivesEn || course.outcomesEn) && (
            <div className="card" style={{ marginTop: '1.5rem' }}>
              <h3 style={{ marginTop: 0 }}>{t('What you will learn', 'ماذا ستتعلم')}</h3>
              <ul style={{ margin: 0, paddingInlineStart: '1.25rem', color: 'var(--muted)', lineHeight: 1.8 }}>
                {(lang === 'ar' ? course.objectivesAr ?? course.outcomesAr : course.objectivesEn ?? course.outcomesEn).map((outcome: string) => (
                  <li key={outcome}>{outcome}</li>
                ))}
              </ul>
            </div>
          )}

          {fallbackCategory && (
            <div className="card" style={{ marginTop: '1rem', background: 'var(--surface-alt)' }}>
              <strong>{t('About this category', 'عن هذا التصنيف')}</strong>
              <p style={{ margin: '0.5rem 0', color: 'var(--muted)', lineHeight: 1.6 }}>
                {lang === 'ar' ? fallbackCategory.descriptionAr : fallbackCategory.descriptionEn}
              </p>
              <span style={{ color: 'var(--purple)', fontSize: '0.82rem', fontWeight: 700 }}>
                {(lang === 'ar' ? fallbackCategory.topicsAr : fallbackCategory.topicsEn).join(' · ')}
              </span>
            </div>
          )}

          <div className="card" style={{ marginTop: '1.5rem' }}>
            <h3>{t('Course Curriculum', 'محتوى الدورة التدريبية')}</h3>
            {(course.sections ?? []).map((sec: Record<string, any>) => (
              <div key={sec.id} style={{ marginBottom: '1rem', padding: '0.85rem', background: 'var(--surface-alt)', borderRadius: '10px' }}>
                <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>{lang === 'ar' ? sec.titleAr : sec.titleEn}</div>
                {(sec.lessons ?? []).map((les: Record<string, any>) => (
                  <div key={les.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', padding: '0.35rem 0' }}>
                    <span>
                      <Play size={13} style={{ verticalAlign: 'middle' }} /> {lang === 'ar' ? les.titleAr : les.titleEn}
                    </span>
                    <span className="badge badge-mint">{les.type}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.75rem' }}>
            {course.isFree ? t('Free Access', 'وصول مجاني') : `$${course.discountPrice ?? course.price}`}
          </div>
          {!course.isFree && (
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>{t('Promo Coupon (Try CODLY20)', 'كوبون خصم (جرّب CODLY20)')}</label>
              <input
                className="input"
                placeholder="CODLY20"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                style={{ marginTop: '0.35rem' }}
              />
            </div>
          )}
          <button
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.9rem' }}
            disabled={enrollMutation.isPending || isPreviewOnly}
            onClick={() => enrollMutation.mutate()}
          >
            {enrollMutation.isPending
              ? t('Processing...', 'جاري المعالجة...')
              : isPreviewOnly
              ? t('Enrollment temporarily unavailable', 'التسجيل غير متاح مؤقتًا')
              : course.isFree
              ? t('Enroll Now for Free', 'سجل الآن مجاناً')
              : t('Complete Verified Checkout', 'إتمام الدفع والتسجيل الفوري')}
          </button>
          {isPreviewOnly && (
            <p style={{ color: 'var(--muted)', fontSize: '0.82rem', lineHeight: 1.5 }}>
              {t('You can explore the course content now. Enrollment will be available when the course service is online.', 'يمكنك استكشاف محتوى الدورة الآن. سيتاح التسجيل عند تشغيل خدمة الدورات.')}
            </p>
          )}
          <ul style={{ marginTop: '1.25rem', paddingInlineStart: '1.2rem', color: 'var(--muted)', fontSize: '0.9rem', lineHeight: 1.8 }}>
            <li>{t('Full lifetime access & mobile support', 'وصول كامل مدى الحياة')}</li>
            <li>{t('Interactive coding sandbox & graded assignments', 'مختبر برمجة تفاعلي وواجبات مقيمة')}</li>
            <li>{t('Verified CODLY Completion Certificate', 'شهادة إتمام معتمدة من كودلي')}</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export const CertificateVerifyPage: React.FC = () => {
  const { code: paramCode } = useParams();
  const [code, setCode] = useState(paramCode || 'CODLY-2026-PY9001');
  const [submittedCode, setSubmittedCode] = useState(paramCode || 'CODLY-2026-PY9001');
  const { lang, t } = usePlatform();

  const { data, isError, isFetching } = useQuery({
    queryKey: ['verify-cert', submittedCode],
    queryFn: async () => (await api.get(`/public/verify/${submittedCode}`)).data,
    enabled: Boolean(submittedCode),
    retry: false,
  });

  return (
    <div className="container" style={{ padding: '3rem 1.25rem', maxWidth: '720px' }}>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
          <ShieldCheck size={24} color="#25D9C3" />
          <h2 style={{ margin: 0 }}>{t('CODLY Certificate Verification', 'التحقق من شهادات كودلي المعتمدة')}</h2>
        </div>
        <p style={{ color: 'var(--muted)' }}>
          {t('Enter any unique CODLY certificate ID to verify authenticity.', 'أدخل الرقم التعريفي للشهادة للتحقق من صحتها.')}
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmittedCode(code.trim());
          }}
          style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}
        >
          <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="CODLY-2026-PY9001" />
          <button type="submit" className="btn btn-primary">
            {t('Verify', 'تحقق')}
          </button>
        </form>

        {isFetching && <div className="skeleton" style={{ height: '120px' }} />}
        {isError && (
          <div className="badge badge-red" style={{ padding: '0.75rem 1rem', width: '100%' }}>
            {t('No certificate matches that ID.', 'لم يتم العثور على شهادة مطابقة لهذا الرقم.')}
          </div>
        )}
        {data?.certificate && (() => {
          const cert = data.certificate;
          const ps = data.platformSettings || {};
          const academyName = lang === 'ar' ? (ps.academyNameAr || 'أكاديمية كودلي') : (ps.academyNameEn || 'CODLY Academy');
          const typeLabel =
            cert.type === 'ATTENDANCE'
              ? t('Certificate of Attendance', 'شهادة حضور')
              : cert.type === 'EXAM_PASS'
                ? t('Certificate of Exam Excellence', 'شهادة اجتياز الاختبار')
                : t('Certificate of Completion', 'شهادة إتمام الدورة');
          return (
            <div style={{ padding: '1.75rem', borderRadius: '16px', border: '2px solid #25D9C3', background: 'var(--surface-alt)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  {ps.academyLogoUrl && (
                    <img src={ps.academyLogoUrl} alt={academyName} style={{ height: '38px', objectFit: 'contain', marginBottom: '0.5rem' }} />
                  )}
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--muted)', marginBottom: '0.35rem' }}>{academyName}</div>
                  <span className="badge badge-mint">
                    <CheckCircle2 size={14} /> {t('VERIFIED AUTHENTIC CREDENTIAL', 'شهادة معتمدة وموثقة')} · {typeLabel}
                  </span>
                </div>
                <div style={{ background: '#fff', padding: '6px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                  <QrCodeSvg value={`${window.location.origin}/verify/${cert.certificateCode}`} size={86} />
                </div>
              </div>
              <h3 style={{ margin: '1rem 0 0.35rem', fontSize: '1.35rem' }}>
                {lang === 'ar' ? cert.course.titleAr : cert.course.titleEn}
              </h3>
              <p style={{ margin: '0.25rem 0', fontWeight: 700, fontSize: '1.05rem' }}>
                {t('Awarded to:', 'ممنوحة إلى:')} {cert.user?.profile?.displayName}
              </p>
              <p style={{ margin: '0.25rem 0 1rem', fontSize: '0.86rem', color: 'var(--muted)' }}>
                {t('Serial:', 'الرقم التسلسلي:')} <strong>{cert.certificateCode}</strong> • {new Date(cert.issuedAt).toLocaleDateString()}
                {cert.scorePct ? ` • ${t('Score:', 'النتيجة:')} ${Math.round(cert.scorePct)}%` : ''}
              </p>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: '1rem' }}>
                {lang === 'ar' ? (ps.certFooterTextAr || 'شهادة إلكترونية موثقة — منصة كودلي التعليمية') : (ps.certFooterTextEn || 'Verified Electronic Certificate — CODLY Professional LMS')}
              </div>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                {t('Print / Save PDF Certificate', 'طباعة / تحميل الشهادة PDF')}
              </button>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
