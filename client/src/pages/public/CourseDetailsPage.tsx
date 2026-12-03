import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  FileCode2,
  Globe,
  Heart,
  Infinity as InfinityIcon,
  Layers,
  Play,
  PlayCircle,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Terminal,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import { fallbackCategories, fallbackCourses } from '../../data/catalogFallback';
import {
  CourseCard,
  CourseThumbnailArt,
  formatEnrolledCount,
  getBadgeLabel,
  getCourseMetadata,
  getLevelLabel,
} from '../../components/courses/CourseCard';

const WISHLIST_STORAGE_KEY = 'codly_wishlist_courses';

function readWishlist(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface CourseDetailExtra {
  descriptionEn: string;
  descriptionAr: string;
  outcomesEn: string[];
  outcomesAr: string[];
  prerequisitesEn: string[];
  prerequisitesAr: string[];
  audienceEn: string[];
  audienceAr: string[];
  previewCode: string;
  previewOutput: string;
  sections: Array<{
    id: string;
    titleEn: string;
    titleAr: string;
    lessons: Array<{ id: string; titleEn: string; titleAr: string; type: string; durationMin?: number }>;
  }>;
}

const fallbackCourseContent: Record<string, CourseDetailExtra> = {
  fullstack: {
    descriptionEn:
      'Design and build a complete SaaS application from the first database table to a production-ready release. Work with TypeScript, React, Node.js, Express, Prisma, and PostgreSQL while learning how to structure secure, maintainable software.',
    descriptionAr:
      'صمّم وابنِ تطبيق SaaS متكاملًا من أول جدول في قاعدة البيانات حتى الإطلاق. استخدم TypeScript وReact وNode.js وExpress وPrisma وPostgreSQL، وتعلم بناء برمجيات آمنة وسهلة الصيانة.',
    outcomesEn: [
      'Model relational data and write reliable PostgreSQL queries with Prisma.',
      'Build strongly-typed REST APIs and responsive React interfaces.',
      'Implement JWT authentication, RBAC authorization, validation, and tests.',
      'Deploy a complete full-stack SaaS capstone with production best practices.',
    ],
    outcomesAr: [
      'نمذجة البيانات العلائقية وكتابة استعلامات PostgreSQL موثوقة باستخدام Prisma.',
      'بناء واجهات REST محكمة الأنواع وواجهات React متجاوبة.',
      'تنفيذ المصادقة بـ JWT والصلاحيات والتحقق من البيانات والاختبارات.',
      'نشر مشروع SaaS متكامل وفق أفضل ممارسات بيئة الإنتاج.',
    ],
    prerequisitesEn: [
      'Basic familiarity with JavaScript or any programming language',
      'HTML & CSS fundamentals (helpful, not mandatory)',
      'A computer with Node.js or use our built-in CODLY Coding Lab',
    ],
    prerequisitesAr: [
      'معرفة أساسية بلغة JavaScript أو أي لغة برمجة أخرى',
      'أساسيات HTML وCSS (مفيدة ولكن ليست شرطاً صارماً)',
      'حاسوب مع Node.js أو الاستخدام المباشر لمختبر كودلي السحابي',
    ],
    audienceEn: [
      'Frontend developers ready to become Full-Stack engineers',
      'CS students building a standout portfolio SaaS project',
      'Developers transitioning to TypeScript and relational databases',
    ],
    audienceAr: [
      'مطورو الواجهات الأمامية الراغبون في الانتقال لتطوير Full-Stack',
      'طلاب علوم الحاسب لبناء مشروع SaaS مميز لملف الأعمال',
      'المطورون الراغبون في إتقان TypeScript وقواعد البيانات العلائقية',
    ],
    previewCode: `interface CourseDTO {\n  id: string;\n  title: string;\n  price: number;\n}\n\nexport async function publishCourse(course: CourseDTO) {\n  return { ...course, status: 'PUBLISHED', publishedAt: new Date().toISOString() };\n}`,
    previewOutput: '✓ Type-checked with 0 errors • Status: PUBLISHED',
    sections: [
      {
        id: 'fullstack-1',
        titleEn: 'TypeScript & Application Foundations',
        titleAr: 'أساسيات TypeScript وهيكلة التطبيقات',
        lessons: [
          { id: 'fullstack-1-1', titleEn: 'Types, Interfaces & Project Architecture', titleAr: 'الأنواع والواجهات وهيكلة المشروع', type: 'VIDEO', durationMin: 18 },
          { id: 'fullstack-1-2', titleEn: 'Build a Typed Zod Validation Utility', titleAr: 'بناء أداة تحقق آمنة باستخدام Zod', type: 'CODING', durationMin: 28 },
          { id: 'fullstack-1-3', titleEn: 'Error Handling & Strict Config Patterns', titleAr: 'إدارة الأخطاء وأنماط الإعداد الصارم', type: 'VIDEO', durationMin: 15 },
        ],
      },
      {
        id: 'fullstack-2',
        titleEn: 'PostgreSQL, Prisma & REST API Design',
        titleAr: 'PostgreSQL وPrisma وتصميم واجهات API',
        lessons: [
          { id: 'fullstack-2-1', titleEn: 'Relational Schema Modeling & Migrations', titleAr: 'نمذجة العلاقات وترحيل المخطط', type: 'VIDEO', durationMin: 24 },
          { id: 'fullstack-2-2', titleEn: 'Create a Validated Express Endpoint', titleAr: 'إنشاء نقطة REST مع التحقق من البيانات', type: 'CODING', durationMin: 32 },
          { id: 'fullstack-2-3', titleEn: 'JWT Refresh Tokens & Role Guards', titleAr: 'مصادقة JWT وحماية الصلاحيات', type: 'CODING', durationMin: 35 },
        ],
      },
      {
        id: 'fullstack-3',
        titleEn: 'React Integration, Security & Production Release',
        titleAr: 'تكامل React والأمان والإطلاق الإنتاجي',
        lessons: [
          { id: 'fullstack-3-1', titleEn: 'Connect React Query to Your Typed API', titleAr: 'ربط React Query بالواجهة البرمجية', type: 'CODING', durationMin: 30 },
          { id: 'fullstack-3-2', titleEn: 'Ship the Complete SaaS Capstone', titleAr: 'إطلاق المشروع النهائي لتطبيق SaaS', type: 'PROJECT', durationMin: 45 },
        ],
      },
    ],
  },
  python: {
    descriptionEn:
      'A friendly, project-based introduction to Python for learners starting from zero. Practice with short coding challenges as you learn to turn ideas into clear, working programs.',
    descriptionAr:
      'مقدمة مبسطة وعملية إلى بايثون للمبتدئين من الصفر. تدرب بتحديات قصيرة وتعلم تحويل الأفكار إلى برامج واضحة تعمل بكفاءة.',
    outcomesEn: [
      'Use variables, strings, numbers, and clean input/output.',
      'Write conditions, loops, and reusable modular functions.',
      'Organize real data using lists, tuples, and dictionaries.',
      'Create and present an interactive Python capstone game.',
    ],
    outcomesAr: [
      'استخدام المتغيرات والنصوص والأرقام والإدخال والإخراج بوضوح.',
      'كتابة الشروط والحلقات والدوال القابلة لإعادة الاستخدام.',
      'تنظيم البيانات باستخدام القوائم والقواميس وهياكل البيانات.',
      'إنشاء وتقديم مشروع بايثون تفاعلي متكامل.',
    ],
    prerequisitesEn: [
      'No prior coding experience required — starts from zero!',
      'Curiosity and willingness to solve short coding exercises',
    ],
    prerequisitesAr: [
      'لا يشترط أي خبرة برمجية سابقة — نبدأ من الصفر تماماً',
      'شغف بالتعلم وحل التمارين البرمجية القصيرة',
    ],
    audienceEn: [
      'Absolute beginners writing their very first program',
      'Students preparing for Data Science, AI, or Backend tracks',
      'Professionals looking to automate repetitive daily tasks',
    ],
    audienceAr: [
      'المبتدئون تماماً في كتابة أول برنامج لهم',
      'الطلاب المستعدون لمسارات علوم البيانات والذكاء الاصطناعي',
      'المهنيون الراغبون في أتمتة المهام اليومية باستخدام بايثون',
    ],
    previewCode: `scores = [92, 88, 96, 100]\naverage = sum(scores) / len(scores)\nprint(f"CODLY Learner Average: {average:.1f}%")`,
    previewOutput: 'CODLY Learner Average: 94.0%',
    sections: [
      {
        id: 'python-1',
        titleEn: 'Meet Python & Write Your First Program',
        titleAr: 'تعرف على بايثون واكتب أول برنامج',
        lessons: [
          { id: 'python-1-1', titleEn: 'Your First Python Program in CODLY Lab', titleAr: 'أول برنامج لك بلغة بايثون', type: 'CODING', durationMin: 14 },
          { id: 'python-1-2', titleEn: 'Variables, Text Formatting & Numbers', titleAr: 'المتغيرات وتنسيق النصوص والأرقام', type: 'VIDEO', durationMin: 18 },
        ],
      },
      {
        id: 'python-2',
        titleEn: 'Make Decisions & Repeat Actions',
        titleAr: 'اتخاذ القرارات وتكرار الأوامر',
        lessons: [
          { id: 'python-2-1', titleEn: 'If Statements and Logical Comparisons', titleAr: 'الشروط والمقارنات المنطقية', type: 'CODING', durationMin: 22 },
          { id: 'python-2-2', titleEn: 'Loops, Patterns & Debugging Mistakes', titleAr: 'الحلقات والأنماط وتصحيح الأخطاء', type: 'CODING', durationMin: 25 },
        ],
      },
      {
        id: 'python-3',
        titleEn: 'Functions, Collections & Mini Project',
        titleAr: 'الدوال وهياكل البيانات والمشروع الصغير',
        lessons: [
          { id: 'python-3-1', titleEn: 'Functions, Lists & Dictionaries', titleAr: 'الدوال والقوائم والقواميس', type: 'VIDEO', durationMin: 24 },
          { id: 'python-3-2', titleEn: 'Build an Interactive Quiz Game', titleAr: 'بناء لعبة أسئلة تفاعلية', type: 'PROJECT', durationMin: 35 },
        ],
      },
    ],
  },
  kids: {
    descriptionEn:
      'A creative coding adventure for ages 8–14. Young learners use logic, simple algorithms, and coordinates to make games and interactive stories while building confidence through hands-on challenges.',
    descriptionAr:
      'مغامرة برمجية إبداعية للأعمار من 8 إلى 14 سنة. يستخدم المتعلمون المنطق والخوارزميات والإحداثيات لصنع ألعاب وقصص تفاعلية وبناء الثقة عبر تحديات عملية.',
    outcomesEn: [
      'Explain how step-by-step instructions help computers solve problems.',
      'Use sequences, loops, and conditions inside playful challenges.',
      'Design a game using characters, events, scoring, and coordinates.',
      'Share a finished mini-game with family via the Parent Portal.',
    ],
    outcomesAr: [
      'شرح كيف تساعد التعليمات المتسلسلة الحاسوب على حل المشكلات.',
      'استخدام التسلسل والحلقات والشروط داخل تحديات ممتعة.',
      'تصميم لعبة باستخدام الشخصيات والأحداث والنقاط والإحداثيات.',
      'مشاركة لعبة صغيرة مكتملة مع الأسرة عبر بوابة ولي الأمر.',
    ],
    prerequisitesEn: [
      'Designed specifically for ages 8–14 with zero coding experience',
      'Basic reading and mouse/keyboard skills',
    ],
    prerequisitesAr: [
      'مصمم خصيصاً للأعمار من 8 إلى 14 سنة دون خبرة سابقة',
      'مهارات قراءة واستخدام أساسي للوحة المفاتيح والفأرة',
    ],
    audienceEn: [
      'Young creators who love games, puzzles, and storytelling',
      'Parents seeking a safe, structured STEM curriculum with live progress tracking',
    ],
    audienceAr: [
      'المبدعون الصغار المحبون للألعاب والألغاز والقصص',
      'أولياء الأمور الباحثون عن منهج تقني آمن ومنظم بمتابعة مباشرة',
    ],
    previewCode: `player_x = 0\nfor step in range(3):\n    player_x += 10\n    print(f"Hero moved to position {player_x} ⭐")`,
    previewOutput: 'Hero moved to position 30 ⭐',
    sections: [
      {
        id: 'kids-1',
        titleEn: 'Adventures in Logic',
        titleAr: 'مغامرات في المنطق البرمجي',
        lessons: [
          { id: 'kids-1-1', titleEn: 'How Computers Follow Instructions', titleAr: 'كيف تتبع الحواسيب التعليمات؟', type: 'VIDEO', durationMin: 12 },
          { id: 'kids-1-2', titleEn: 'Create a Step-by-Step Algorithm', titleAr: 'إنشاء خوارزمية خطوة بخطوة', type: 'CODING', durationMin: 18 },
        ],
      },
      {
        id: 'kids-2',
        titleEn: 'Characters, Events & Game Rules',
        titleAr: 'الشخصيات والأحداث وقواعد اللعبة',
        lessons: [
          { id: 'kids-2-1', titleEn: 'Make a Character Move & Jump', titleAr: 'تحريك شخصية وقفزها في اللعبة', type: 'CODING', durationMin: 20 },
          { id: 'kids-2-2', titleEn: 'Add Score, Loops & Challenges', titleAr: 'إضافة النقاط والحلقات والتحديات', type: 'CODING', durationMin: 22 },
        ],
      },
      {
        id: 'kids-3',
        titleEn: 'Build & Present Your Mini-Game',
        titleAr: 'ابنِ لعبتك الصغيرة وقدمها',
        lessons: [
          { id: 'kids-3-1', titleEn: 'Design Your Game Level', titleAr: 'تصميم مرحلة اللعبة', type: 'PROJECT', durationMin: 25 },
          { id: 'kids-3-2', titleEn: 'Playtest and Show Your Creation', titleAr: 'اختبار اللعبة وعرض إبداعك', type: 'PROJECT', durationMin: 20 },
        ],
      },
    ],
  },
  mobile: {
    descriptionEn:
      'Build a cross-platform mobile app with React Native, Expo, and TypeScript. Learn navigation, accessible interface patterns, API integration, offline-friendly state, and preparing an app for release.',
    descriptionAr:
      'ابنِ تطبيقًا متعدد المنصات باستخدام React Native وExpo وTypeScript. تعلم التنقل والواجهات الميسرة وربط APIs وإدارة البيانات دون اتصال وتجهيز التطبيق للنشر.',
    outcomesEn: [
      'Create reusable React Native screens and native-feeling components.',
      'Implement stack/tab navigation, forms, and accessible interactions.',
      'Connect your mobile app to a REST API with clean loading/error states.',
      'Prepare a polished iOS & Android build ready for store delivery.',
    ],
    outcomesAr: [
      'إنشاء شاشات ومكونات قابلة لإعادة الاستخدام في React Native.',
      'تنفيذ التنقل والنماذج والتفاعلات الميسرة.',
      'ربط التطبيق بواجهة REST ومعالجة التحميل والأخطاء.',
      'تجهيز تطبيق متكامل للاختبار والنشر في المتاجر.',
    ],
    prerequisitesEn: ['Familiarity with React fundamentals and TypeScript basics'],
    prerequisitesAr: ['إلمام بأساسيات React وTypeScript'],
    audienceEn: [
      'React web developers expanding into iOS & Android apps',
      'Entrepreneurs & engineers shipping cross-platform MVPs',
    ],
    audienceAr: [
      'مطورو React الراغبون في بناء تطبيقات iOS وAndroid',
      'المهندسون ورواد الأعمال لإطلاق تطبيقات متعددة المنصات',
    ],
    previewCode: `export function CourseBanner({ title }: { title: string }) {\n  return { screen: 'MobileHome', badge: 'iOS + Android', title };\n}`,
    previewOutput: '✓ Metro bundler ready • iOS & Android preview active',
    sections: [
      {
        id: 'mobile-1',
        titleEn: 'React Native & Expo Essentials',
        titleAr: 'أساسيات React Native وExpo',
        lessons: [
          { id: 'mobile-1-1', titleEn: 'From Web Components to Native Interfaces', titleAr: 'من مكونات الويب إلى الواجهات الأصلية', type: 'VIDEO', durationMin: 18 },
          { id: 'mobile-1-2', titleEn: 'Style Responsive Mobile Screens', titleAr: 'تنسيق شاشات جوال متجاوبة', type: 'CODING', durationMin: 26 },
        ],
      },
      {
        id: 'mobile-2',
        titleEn: 'Navigation, Forms & Device Features',
        titleAr: 'التنقل والنماذج وخصائص الجهاز',
        lessons: [
          { id: 'mobile-2-1', titleEn: 'Navigation and App Structure', titleAr: 'التنقل وهيكلة التطبيق', type: 'CODING', durationMin: 28 },
          { id: 'mobile-2-2', titleEn: 'Forms, Validation & Accessibility', titleAr: 'النماذج والتحقق وإمكانية الوصول', type: 'CODING', durationMin: 24 },
        ],
      },
      {
        id: 'mobile-3',
        titleEn: 'APIs, Testing & Store Release',
        titleAr: 'واجهات APIs والاختبار والإطلاق',
        lessons: [
          { id: 'mobile-3-1', titleEn: 'Connect to a Secure API', titleAr: 'الاتصال بواجهة API آمنة', type: 'CODING', durationMin: 30 },
          { id: 'mobile-3-2', titleEn: 'Build and Prepare Your App', titleAr: 'بناء التطبيق وتجهيزه للنشر', type: 'PROJECT', durationMin: 40 },
        ],
      },
    ],
  },
  cyber: {
    descriptionEn:
      'Learn to assess and improve security responsibly in authorized lab environments. Explore threat modeling, defensive monitoring, secure configuration, and incident response with an emphasis on protecting systems and users.',
    descriptionAr:
      'تعلم تقييم الأمن وتحسينه بمسؤولية داخل مختبرات مصرح بها. استكشف نمذجة التهديدات والمراقبة الدفاعية والإعداد الآمن والاستجابة للحوادث مع التركيز على حماية الأنظمة والمستخدمين.',
    outcomesEn: [
      'Map assets and identify security risks using structured threat models.',
      'Recognize and remediate OWASP Top 10 application weaknesses.',
      'Apply secure configuration, rate limiting, and defensive monitoring.',
      'Document security findings and deliver actionable mitigation reports.',
    ],
    outcomesAr: [
      'حصر الأصول وتحديد المخاطر باستخدام نماذج التهديدات.',
      'التعرف على أبرز نقاط ضعف تطبيقات الويب ومعالجتها.',
      'تطبيق الإعداد الآمن وممارسات المراقبة الدفاعية.',
      'توثيق النتائج واقتراح إجراءات تخفيف عملية.',
    ],
    prerequisitesEn: ['Understanding of HTTP, web apps, and basic command line usage'],
    prerequisitesAr: ['فهم أساسي لبروتوكول HTTP وتطبيقات الويب وسطر الأوامر'],
    audienceEn: [
      'Software engineers strengthening application security',
      'Aspiring blue-team analysts and security engineers',
    ],
    audienceAr: [
      'مهندسو البرمجيات الراغبون في تعزيز أمان التطبيقات',
      'المتخصصون الطامحون في مجال الدفاع السيبراني وتحليل المخاطر',
    ],
    previewCode: `const headers = {\n  'Content-Security-Policy': "default-src 'self'",\n  'X-Frame-Options': 'DENY',\n};\nconsole.log('Hardened headers applied:', Object.keys(headers).length);`,
    previewOutput: 'Hardened headers applied: 2 • Zero critical exposures',
    sections: [
      {
        id: 'cyber-1',
        titleEn: 'Security Foundations & Threat Modeling',
        titleAr: 'أساسيات الأمن ونمذجة التهديدات',
        lessons: [
          { id: 'cyber-1-1', titleEn: 'Assets, Trust Boundaries & Risk', titleAr: 'الأصول وحدود الثقة والمخاطر', type: 'VIDEO', durationMin: 20 },
          { id: 'cyber-1-2', titleEn: 'Map an Application Attack Surface', titleAr: 'رسم سطح الهجوم لتطبيق', type: 'CODING', durationMin: 28 },
        ],
      },
      {
        id: 'cyber-2',
        titleEn: 'Application Defense & Secure Configuration',
        titleAr: 'حماية التطبيقات والإعداد الآمن',
        lessons: [
          { id: 'cyber-2-1', titleEn: 'Authentication, Access & Input Safety', titleAr: 'المصادقة والصلاحيات وسلامة المدخلات', type: 'VIDEO', durationMin: 26 },
          { id: 'cyber-2-2', titleEn: 'Harden a Practice Application', titleAr: 'تعزيز أمان تطبيق تدريبي', type: 'CODING', durationMin: 34 },
        ],
      },
      {
        id: 'cyber-3',
        titleEn: 'Monitoring, Response & Reporting',
        titleAr: 'المراقبة والاستجابة والتقارير',
        lessons: [
          { id: 'cyber-3-1', titleEn: 'Read Security Events and Alerts', titleAr: 'قراءة الأحداث والتنبيهات الأمنية', type: 'VIDEO', durationMin: 22 },
          { id: 'cyber-3-2', titleEn: 'Write a Defensive Assessment', titleAr: 'كتابة تقييم أمني دفاعي', type: 'PROJECT', durationMin: 40 },
        ],
      },
    ],
  },
  cloud: {
    descriptionEn:
      'Learn the practical workflow for shipping dependable services. Package applications with Docker, understand Kubernetes deployments, add health checks and observability, and automate repeatable delivery pipelines.',
    descriptionAr:
      'تعلم خطوات إطلاق خدمات موثوقة. جهّز التطبيقات باستخدام Docker، وافهم نشر Kubernetes، وأضف فحوصات الصحة والمراقبة وأتمت مسارات التسليم المتكررة.',
    outcomesEn: [
      'Build smaller, multi-stage, and safer Docker container images.',
      'Configure Kubernetes Deployments, Services, and readiness probes.',
      'Add structured logging, health checks, and observability dashboards.',
      'Design automated CI/CD workflows for reliable zero-downtime releases.',
    ],
    outcomesAr: [
      'بناء صور Docker أصغر وأكثر أمانًا لخدمات التطبيقات.',
      'إعداد أحمال Kubernetes والخدمات وفحوصات الجاهزية.',
      'إضافة السجلات المهيكلة والمراقبة الأساسية.',
      'تصميم مسار CI/CD لإطلاق التطبيقات بثقة ودون توقف.',
    ],
    prerequisitesEn: ['Basic familiarity with Linux terminal and web server concepts'],
    prerequisitesAr: ['معرفة أساسية بسطر أوامر Linux ومفاهيم الخوادم'],
    audienceEn: [
      'Backend engineers deploying scalable cloud services',
      'Aspiring DevOps and Site Reliability Engineers (SRE)',
    ],
    audienceAr: [
      'مهندسو الخلفية الراغبون في نشر خدمات سحابية قابلة للتوسع',
      'المتخصصون الطامحون في مجالات DevOps وهندسة الاعتمادية',
    ],
    previewCode: `FROM node:22-alpine AS builder\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci --omit=dev`,
    previewOutput: '✓ Multi-stage image built: 84MB (62% smaller)',
    sections: [
      {
        id: 'cloud-1',
        titleEn: 'Containerize Applications with Docker',
        titleAr: 'تحويل التطبيقات إلى حاويات باستخدام Docker',
        lessons: [
          { id: 'cloud-1-1', titleEn: 'Build Your First Secure Image', titleAr: 'بناء أول صورة حاوية آمنة', type: 'CODING', durationMin: 22 },
          { id: 'cloud-1-2', titleEn: 'Networks, Volumes & Compose', titleAr: 'الشبكات والتخزين وCompose', type: 'VIDEO', durationMin: 24 },
        ],
      },
      {
        id: 'cloud-2',
        titleEn: 'Kubernetes Workloads & Operations',
        titleAr: 'أحمال Kubernetes وعمليات التشغيل',
        lessons: [
          { id: 'cloud-2-1', titleEn: 'Deployments, Services & Configuration', titleAr: 'النشر والخدمات والإعدادات', type: 'VIDEO', durationMin: 28 },
          { id: 'cloud-2-2', titleEn: 'Health Checks and Safe Rollouts', titleAr: 'فحوصات الصحة والنشر التدريجي الآمن', type: 'CODING', durationMin: 30 },
        ],
      },
      {
        id: 'cloud-3',
        titleEn: 'CI/CD, Observability & Capstone',
        titleAr: 'CI/CD والمراقبة والمشروع النهائي',
        lessons: [
          { id: 'cloud-3-1', titleEn: 'Automate a Build and Release Pipeline', titleAr: 'أتمتة مسار البناء والإطلاق', type: 'CODING', durationMin: 32 },
          { id: 'cloud-3-2', titleEn: 'Deploy a Service with a Runbook', titleAr: 'نشر خدمة مع دليل تشغيل', type: 'PROJECT', durationMin: 42 },
        ],
      },
    ],
  },
  ml: {
    descriptionEn:
      'Build a complete machine-learning workflow, from exploring a dataset to serving a useful model. Practice feature preparation, baseline models, evaluation, experiment tracking, and deployment with Python tools.',
    descriptionAr:
      'ابنِ مسار تعلم آلي متكاملًا من استكشاف البيانات إلى تقديم نموذج مفيد. تدرب على تجهيز الخصائص والنماذج الأولية والتقييم وتتبع التجارب والنشر باستخدام أدوات بايثون.',
    outcomesEn: [
      'Explore messy datasets and build dependable baseline models.',
      'Train reproducible models using scikit-learn pipelines.',
      'Select evaluation metrics and diagnose overfitting or data leakage.',
      'Package and serve real-time predictions behind a clean API.',
    ],
    outcomesAr: [
      'استكشاف البيانات الخام وبناء نموذج أولي موثوق.',
      'تدريب النماذج باستخدام مسارات scikit-learn قابلة لإعادة الإنتاج.',
      'اختيار مقاييس التقييم واكتشاف فرط التعلّم وتسرب البيانات.',
      'تقديم التنبؤات عبر واجهة API عملية.',
    ],
    prerequisitesEn: ['Python foundations (variables, functions, lists) and high-school math'],
    prerequisitesAr: ['أساسيات بايثون (المتغيرات والدوال والقوائم) ومبادئ الرياضيات'],
    audienceEn: [
      'Python learners stepping into Machine Learning & AI engineering',
      'Data analysts building predictive models for production',
    ],
    audienceAr: [
      'متعلمو بايثون الراغبون في دخول مجال التعلم الآلي والذكاء الاصطناعي',
      'محللو البيانات لبناء ونشر نماذج تنبؤية عملية',
    ],
    previewCode: `from sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\n\npipe = make_pipeline(StandardScaler(), LogisticRegression())`,
    previewOutput: '✓ Cross-val F1 Score: 0.946 • Ready to export',
    sections: [
      {
        id: 'ml-1',
        titleEn: 'Data Exploration & Baseline Models',
        titleAr: 'استكشاف البيانات والنماذج الأولية',
        lessons: [
          { id: 'ml-1-1', titleEn: 'From Raw Data to a Baseline Model', titleAr: 'من البيانات الخام إلى نموذج أولي', type: 'CODING', durationMin: 24 },
          { id: 'ml-1-2', titleEn: 'Features, Splits & Preventing Leakage', titleAr: 'الخصائص وتقسيم البيانات ومنع التسرب', type: 'VIDEO', durationMin: 22 },
        ],
      },
      {
        id: 'ml-2',
        titleEn: 'Pipelines, Training & Evaluation',
        titleAr: 'المسارات والتدريب والتقييم',
        lessons: [
          { id: 'ml-2-1', titleEn: 'Build a Reproducible Training Pipeline', titleAr: 'بناء مسار تدريب قابل لإعادة الإنتاج', type: 'CODING', durationMin: 32 },
          { id: 'ml-2-2', titleEn: 'Metrics, Validation & Error Analysis', titleAr: 'المقاييس والتحقق وتحليل الأخطاء', type: 'VIDEO', durationMin: 26 },
        ],
      },
      {
        id: 'ml-3',
        titleEn: 'Experiment Tracking & Model Delivery',
        titleAr: 'تتبع التجارب وتقديم النموذج',
        lessons: [
          { id: 'ml-3-1', titleEn: 'Compare Experiments and Save a Model', titleAr: 'مقارنة التجارب وحفظ النموذج', type: 'CODING', durationMin: 28 },
          { id: 'ml-3-2', titleEn: 'Serve Predictions Through an API', titleAr: 'تقديم التنبؤات عبر واجهة API', type: 'PROJECT', durationMin: 45 },
        ],
      },
    ],
  },
  design: {
    descriptionEn:
      'Practice the end-to-end product design process: understand people, map their goals, prototype thoughtful interfaces, and test ideas before they become code. Build accessible, consistent experiences supported by a design system.',
    descriptionAr:
      'تدرب على عملية تصميم المنتجات من البداية للنهاية: افهم المستخدمين، وحدد أهدافهم، وصمم نماذج أولية مدروسة، واختبر الأفكار قبل تحويلها إلى كود. أنشئ تجارب متناسقة وميسرة.',
    outcomesEn: [
      'Turn user interviews and research into clear product stories.',
      'Create wireframes, user journeys, and clean visual hierarchies.',
      'Prototype responsive, WCAG-accessible interfaces with design tokens.',
      'Run structured usability tests and iterate from real evidence.',
    ],
    outcomesAr: [
      'تحويل مقابلات المستخدمين إلى قصص استخدام واضحة.',
      'إنشاء المخططات الأولية ورحلات المستخدم والتدرج البصري.',
      'تصميم نماذج أولية ميسرة ومتجاوبة بنظام تصميم متكامل.',
      'إجراء اختبارات قابلية الاستخدام وتحسين التصميم بناءً على النتائج.',
    ],
    prerequisitesEn: ['No prior design or coding tools required — Figma basics taught inside'],
    prerequisitesAr: ['لا يشترط خبرة سابقة في التصميم أو البرمجة — نشرح أساسيات Figma بالكامل'],
    audienceEn: [
      'Aspiring UI/UX designers building their first case studies',
      'Frontend engineers wanting stronger visual & UX craftsmanship',
    ],
    audienceAr: [
      'المصممون الطامحون لبناء أول دراسات حالة في ملف أعمالهم',
      'مطورو الواجهات الأمامية لتعزيز حس التصميم وتجربة المستخدم',
    ],
    previewCode: `:root {\n  --brand-primary: #4F46E5;\n  --radius-card: 16px;\n  --contrast-ratio: 7.4; /* AAA Accessible */\n}`,
    previewOutput: '✓ Design Tokens Validated • WCAG AAA Contrast Pass',
    sections: [
      {
        id: 'design-1',
        titleEn: 'Research & Product Discovery',
        titleAr: 'البحث واكتشاف المنتج',
        lessons: [
          { id: 'design-1-1', titleEn: 'Turn Interviews into User Stories', titleAr: 'تحويل المقابلات إلى قصص استخدام', type: 'VIDEO', durationMin: 18 },
          { id: 'design-1-2', titleEn: 'Map a User Journey and Key Tasks', titleAr: 'رسم رحلة المستخدم والمهام الأساسية', type: 'PROJECT', durationMin: 26 },
        ],
      },
      {
        id: 'design-2',
        titleEn: 'Wireframes, Visual Hierarchy & Prototypes',
        titleAr: 'المخططات والتدرج البصري والنماذج الأولية',
        lessons: [
          { id: 'design-2-1', titleEn: 'Sketch and Structure an Interface', titleAr: 'رسم وهيكلة واجهة مستخدم', type: 'VIDEO', durationMin: 22 },
          { id: 'design-2-2', titleEn: 'Prototype a Responsive Flow', titleAr: 'تصميم تدفق تفاعلي متجاوب', type: 'PROJECT', durationMin: 30 },
        ],
      },
      {
        id: 'design-3',
        titleEn: 'Design Systems & Usability Testing',
        titleAr: 'نظم التصميم واختبار سهولة الاستخدام',
        lessons: [
          { id: 'design-3-1', titleEn: 'Create Accessible UI Components', titleAr: 'إنشاء مكونات واجهة ميسرة', type: 'CODING', durationMin: 28 },
          { id: 'design-3-2', titleEn: 'Test, Learn and Refine the Product', titleAr: 'اختبار المنتج وتحسينه', type: 'PROJECT', durationMin: 36 },
        ],
      },
    ],
  },
};

const instructorBios: Record<string, { roleEn: string; roleAr: string; bioEn: string; bioAr: string; gradient: string }> = {
  'Omar Khaled': {
    roleEn: 'Principal Full-Stack & Mobile Architect',
    roleAr: 'مهندس برمجيات متكامل وتطبيقات جوال رئيسي',
    bioEn: 'Over 10 years architecting production TypeScript web and React Native applications. Passionate about clean system design and hands-on mentorship.',
    bioAr: 'خبرة تتجاوز 10 سنوات في تصميم وتطوير تطبيقات الويب بـ TypeScript وتطبيقات React Native الإنتاجية.',
    gradient: 'linear-gradient(135deg, #4F46E5, #7657FF)',
  },
  'Nadia Mansour': {
    roleEn: 'Lead Python & Data Educator',
    roleAr: 'خبيرة تعليم بايثون وعلوم البيانات',
    bioEn: 'Educator and curriculum author helping thousands of learners write their first lines of Python with clarity, confidence, and practical mini-projects.',
    bioAr: 'مدربة ومصممة مناهج ساعدت آلاف المتعلمين على إتقان بايثون من الصفر عبر مشاريع وتمارين تطبيقية واضحة.',
    gradient: 'linear-gradient(135deg, #0EA5E9, #25D9C3)',
  },
  'Dr. Tarek Hassan': {
    roleEn: 'AI & Machine Learning Researcher',
    roleAr: 'باحث في الذكاء الاصطناعي والتعلم الآلي',
    bioEn: 'Former applied ML lead focused on bridging statistics, scikit-learn engineering pipelines, and real-world model deployment.',
    bioAr: 'قائد سابق لفرق التعلم الآلي التطبيقي، يركز على الربط بين الإحصاء وبناء ونشر نماذج الذكاء الاصطناعي.',
    gradient: 'linear-gradient(135deg, #7C3AED, #EC4899)',
  },
  'Salma Youssef': {
    roleEn: 'Youth Coding & Game Design Mentor',
    roleAr: 'مرشدة برمجة الأطفال وتصميم الألعاب',
    bioEn: 'Specializes in playful STEM education for ages 8–14, helping young coders turn imagination into interactive games and logical thinking.',
    bioAr: 'متخصصة في تعليم البرمجة الإبداعية للأعمار من 8 إلى 14 سنة وتحويل الأفكار إلى ألعاب تفاعلية.',
    gradient: 'linear-gradient(135deg, #10B981, #059669)',
  },
};

const sampleReviews = [
  {
    id: 'rev-1',
    name: 'Heba Mansour',
    initials: 'HM',
    rating: 5,
    dateEn: '2 weeks ago',
    dateAr: 'منذ أسبوعين',
    commentEn: 'Hands-down the clearest explanation and best hands-on exercises I have taken. Building the capstone project gave me real confidence for interviews.',
    commentAr: 'أوضح شرح وأفضل تمارين تطبيقية جربتها. بناء المشروع النهائي أعطاني ثقة حقيقية في المقابلات التقنية.',
  },
  {
    id: 'rev-2',
    name: 'Kareem Tarek',
    initials: 'KT',
    rating: 5,
    dateEn: '1 month ago',
    dateAr: 'منذ شهر',
    commentEn: 'Being able to switch between Arabic and English explanations while practicing directly in the coding sandbox makes learning effortless.',
    commentAr: 'إمكانية التبديل بين العربية والإنجليزية مع التطبيق المباشر في مختبر البرمجة جعلت التعلم سهلاً وممتعاً جداً.',
  },
  {
    id: 'rev-3',
    name: 'Nourhan Adel',
    initials: 'NA',
    rating: 4,
    dateEn: '1 month ago',
    dateAr: 'منذ شهر',
    commentEn: 'Well-structured curriculum with practical milestones. The instructor feedback on assignments was detailed and super encouraging.',
    commentAr: 'منهج منظم جداً ومقسم لمراحل عملية واضحة، وملاحظات المدرب على الواجبات كانت دقيقة ومشجعة للغاية.',
  },
];

export const CourseDetailsPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, lang, t, showToast } = usePlatform();

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [wishlisted, setWishlisted] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLesson, setPreviewLesson] = useState<Record<string, any> | null>(null);
  const [previewRan, setPreviewRan] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState<'overview' | 'curriculum' | 'instructor' | 'reviews'>('overview');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['course-details', slug],
    queryFn: async () => (await api.get(`/public/courses/${slug}`)).data,
    retry: false,
  });

  const fallbackCourse = fallbackCourses.find((c) => c.slug === slug);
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
  const courseKey = String(course?.slug || course?.id || '');
  const realReviews: Record<string, any>[] = Array.isArray(data?.course?.reviews) ? data.course.reviews : [];

  const reviewMutation = useMutation({
    mutationFn: async (payload: { rating: number; comment: string }) => {
      const res = await api.post(`/student/courses/${course.id}/reviews`, payload);
      return res.data;
    },
    onSuccess: (resData) => {
      setReviewComment('');
      if (resData?.review) {
        queryClient.setQueryData(['course-details', slug], (old: any) => {
          if (!old?.course) return old;
          const existing = Array.isArray(old.course.reviews) ? old.course.reviews : [];
          const filtered = existing.filter((r: any) => r.userId !== resData.review.userId && r.id !== resData.review.id);
          const nextReviews = [resData.review, ...filtered];
          const avg = nextReviews.reduce((s: number, r: any) => s + Number(r.rating || 0), 0) / nextReviews.length;
          return {
            ...old,
            course: {
              ...old.course,
              reviews: nextReviews,
              rating: Number(avg.toFixed(1)),
              reviewCount: nextReviews.length,
            },
          };
        });
      }
      queryClient.invalidateQueries({ queryKey: ['course-details', slug] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
      queryClient.invalidateQueries({ queryKey: ['public-home'] });
      showToast(t('Your review has been published!', 'تم نشر تقييمك بنجاح!'));
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.error || err?.response?.data?.message || t('Could not submit review', 'تعذر إرسال التقييم'));
    },
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setAppliedCoupon(null);
    setCouponCode('');
    setPreviewOpen(false);
    setPreviewRan(false);
  }, [slug]);

  useEffect(() => {
    if (course?.sections?.length) {
      setExpandedSections({ [course.sections[0].id]: true });
    }
  }, [course?.id]);

  useEffect(() => {
    if (courseKey) {
      setWishlisted(readWishlist().includes(courseKey));
    }
  }, [courseKey]);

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
      const liveCourse = data.course;
      if (liveCourse.isFree || Number(liveCourse.price) === 0) {
        await api.post(`/student/enroll/${liveCourse.id}`);
        showToast(t('Enrolled successfully!', 'تم التسجيل في الدورة بنجاح!'));
        navigate(`/student/learn/${liveCourse.slug}`);
      } else {
        const checkout = await api.post('/commerce/checkout', {
          courseId: liveCourse.id,
          couponCode: (appliedCoupon || couponCode.trim()) || undefined,
          provider: 'STRIPE',
        });
        await api.post('/commerce/webhooks/verify', {
          orderId: checkout.data.order.id,
          provider: 'STRIPE',
        });
        showToast(t('Payment verified & course unlocked!', 'تم تأكيد الدفع وتفعيل الدورة!'));
        navigate(`/student/learn/${liveCourse.slug}`);
      }
    },
  });

  const relatedCourses = useMemo(() => {
    if (!course) return [];
    const others = fallbackCourses.filter((item) => item.slug !== course.slug);
    const sameCategory = others.filter((item) => item.category.slug === course.category?.slug);
    const rest = others.filter((item) => item.category.slug !== course.category?.slug);
    return [...sameCategory, ...rest].slice(0, 4);
  }, [course]);

  if (isLoading) {
    return (
      <div className="courses-container" style={{ padding: '3rem 1.25rem' }}>
        <div className="skeleton" style={{ height: '260px', marginBottom: '1.5rem' }} />
        <div className="skeleton" style={{ height: '320px' }} />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="courses-container" style={{ padding: '4rem 1.25rem', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '520px', margin: '0 auto', padding: '2.5rem' }}>
          <h2 style={{ marginTop: 0 }}>{t('Course Not Found', 'لم يتم العثور على الدورة')}</h2>
          <p style={{ color: 'var(--muted)' }}>
            {t('The course you are looking for may have moved or is no longer listed.', 'ربما تم نقل الدورة التي تبحث عنها أو لم تعد متوفرة.')}
          </p>
          <Link to="/courses" className="btn btn-primary">
            {t('Back to Course Catalog', 'العودة إلى كتالوج الدورات')}
          </Link>
        </div>
      </div>
    );
  }

  const meta = getCourseMetadata(course);
  const badgeInfo = getBadgeLabel(meta.badge, lang);
  const fallbackCategory = fallbackCategories.find((cat) => cat.slug === course.category?.slug);
  const title = lang === 'ar' ? course.titleAr || course.titleEn : course.titleEn || course.titleAr;
  const subtitle = lang === 'ar' ? course.subtitleAr || course.subtitleEn : course.subtitleEn || course.subtitleAr;
  const description = lang === 'ar' ? course.descriptionAr || course.descriptionEn : course.descriptionEn || course.descriptionAr;
  const rawOutcomes =
    lang === 'ar'
      ? (Array.isArray(course.objectivesAr) && course.objectivesAr.length > 0 ? course.objectivesAr : course.objectivesEn) ?? course.outcomesAr
      : (Array.isArray(course.objectivesEn) && course.objectivesEn.length > 0 ? course.objectivesEn : course.objectivesAr) ?? course.outcomesEn;
  const outcomes: string[] = Array.isArray(rawOutcomes) ? rawOutcomes : [];
  const sections: Record<string, any>[] = course.sections ?? [];
  const totalLessons = sections.reduce((sum, sec) => sum + (sec.lessons?.length ?? 0), 0);

  const basePrice = Number(course.discountPrice ?? course.price ?? 0);
  const originalPrice = Number(course.price ?? 0);
  const isFree = Boolean(course.isFree) || basePrice === 0;
  const couponDiscount = appliedCoupon === 'CODLY20' && !isFree ? Math.round(basePrice * 0.2) : 0;
  const finalPrice = Math.max(0, basePrice - couponDiscount);
  const pctSaved =
    !isFree && originalPrice > finalPrice ? Math.round(((originalPrice - finalPrice) / originalPrice) * 100) : 0;

  const instructorName =
    course.instructor?.profile?.displayName ||
    `${course.instructor?.profile?.firstName || ''} ${course.instructor?.profile?.lastName || ''}`.trim() ||
    'CODLY Instructor';
  const instructorInitials = instructorName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0])
    .join('')
    .toUpperCase();
  const instructorInfo = instructorBios[instructorName] ?? {
    roleEn: course.instructor?.instructorProfile?.headline || 'Senior CODLY Instructor & Practitioner',
    roleAr: course.instructor?.instructorProfile?.headline || 'مدرب وخبير تقني في كودلي',
    bioEn:
      course.instructor?.profile?.bio ||
      'Experienced software practitioner dedicated to practical, project-based engineering education.',
    bioAr:
      course.instructor?.profile?.bio ||
      'خبير تقني متخصص في التعليم الهندسي العملي القائم على المشاريع الحقيقية.',
    gradient: 'linear-gradient(135deg, #4F46E5, #25D9C3)',
  };

  const allExpanded = sections.length > 0 && sections.every((sec) => expandedSections[sec.id]);

  const toggleAllSections = () => {
    const next: Record<string, boolean> = {};
    sections.forEach((sec) => {
      next[sec.id] = !allExpanded;
    });
    setExpandedSections(next);
  };

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = couponCode.trim().toUpperCase();
    if (!cleaned) return;
    if (cleaned === 'CODLY20') {
      setAppliedCoupon('CODLY20');
      showToast(t('Coupon CODLY20 applied — 20% off!', 'تم تفعيل كوبون CODLY20 بخصم 20%!'));
    } else {
      setAppliedCoupon(null);
      showToast(t('Try coupon code CODLY20 for 20% off.', 'جرّب الكوبون CODLY20 للحصول على خصم 20%.'));
    }
  };

  const handleWishlist = () => {
    const list = readWishlist();
    const next = list.includes(courseKey) ? list.filter((i) => i !== courseKey) : [...list, courseKey];
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
    const saved = next.includes(courseKey);
    setWishlisted(saved);
    showToast(saved ? t('Saved to your course wishlist!', 'تم حفظ الدورة في قائمتك!') : t('Removed from saved courses.', 'تمت الإزالة من المحفوظات.'));
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast(t('Course link copied to clipboard!', 'تم نسخ رابط الدورة بنجاح!'));
    } catch {
      showToast(t('Share link ready in your address bar.', 'رابط الدورة جاهز للمشاركة من شريط العنوان.'));
    }
  };

  const scrollToSection = (id: 'overview' | 'curriculum' | 'instructor' | 'reviews') => {
    setActiveAnchor(id);
    const el = document.getElementById(`cd-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getLessonIcon = (type: string) => {
    if (type === 'CODING') return <Code2 size={15} />;
    if (type === 'PROJECT') return <Layers size={15} />;
    return <PlayCircle size={15} />;
  };

  return (
    <div className="cd-page">
      {/* 1. Deep Navy Course Hero Banner */}
      <section className="cd-hero">
        <div className="courses-container cd-hero-grid">
          <div className="cd-hero-content">
            <nav className="cd-breadcrumbs" aria-label={t('Breadcrumb', 'مسار التصفح')}>
              <Link to="/">{t('Home', 'الرئيسية')}</Link>
              <ChevronRight size={14} aria-hidden="true" />
              <Link to="/courses">{t('Courses', 'الدورات')}</Link>
              {course.category && (
                <>
                  <ChevronRight size={14} aria-hidden="true" />
                  <Link to={`/courses?category=${course.category.slug}`}>
                    {lang === 'ar' ? course.category.nameAr : course.category.nameEn}
                  </Link>
                </>
              )}
            </nav>

            <div className="cd-hero-badges">
              {badgeInfo && <span className={`cd-hero-badge ${badgeInfo.variant}`}>{badgeInfo.text}</span>}
              <span className="cd-hero-pill">{lang === 'ar' ? course.category?.nameAr : course.category?.nameEn}</span>
              <span className="cd-hero-pill is-mint">{getLevelLabel(course.level, lang)}</span>
            </div>

            <h1>{title}</h1>
            <p className="cd-hero-subtitle">{subtitle || description}</p>

            <div className="cd-hero-stats">
              <span className="cd-hero-rating">
                {meta.reviewCount > 0 && meta.rating !== null ? (
                  <>
                    <Star size={15} fill="#F59E0B" color="#F59E0B" />
                    <strong>{meta.rating.toFixed(1)}</strong>
                    <em>({meta.reviewCount} {t('reviews', 'تقييم')})</em>
                  </>
                ) : (
                  <span className="badge badge-mint">{t('New', 'جديد')}</span>
                )}
              </span>
              <span>
                <Users size={15} /> {formatEnrolledCount(meta.enrolledCount, lang)} {t('students enrolled', 'طالب مسجل')}
              </span>
              <span>
                <Clock size={15} /> {meta.durationMinutes > 0 ? `${Math.floor(meta.durationMinutes / 60)}h ${meta.durationMinutes % 60}m` : '0m'}
              </span>
              <span>
                <Globe size={15} /> {t('English & Arabic', 'العربية والإنجليزية')}
              </span>
            </div>

            <div className="cd-hero-instructor">
              <span className="cd-mini-avatar" style={{ background: instructorInfo.gradient }}>
                {instructorInitials}
              </span>
              <div>
                <div className="cd-hero-inst-name">
                  {t('Instructor:', 'المدرب:')} <strong>{instructorName}</strong>
                </div>
                <div className="cd-hero-inst-meta">
                  <span><ShieldCheck size={13} /> {t('Verified CODLY Mentor', 'مدرب معتمد لدى كودلي')}</span>
                  <span>•</span>
                  <span>{t('Updated 2026', 'محدّث 2026')}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="cd-hero-spacer" aria-hidden="true" />
        </div>
      </section>

      {/* 2. Main 2-Column Content + Overlapping Sticky Enrollment Sidebar */}
      <section className="courses-container cd-main-grid">
        <div className="cd-left-col">
          {/* Quick Section Navigation Tabs */}
          <div className="cd-anchor-tabs" role="tablist">
            {(
              [
                { id: 'overview', labelEn: 'Overview', labelAr: 'نظرة عامة' },
                { id: 'curriculum', labelEn: `Curriculum (${totalLessons})`, labelAr: `المنهج (${totalLessons})` },
                { id: 'instructor', labelEn: 'Instructor', labelAr: 'المدرب' },
                { id: 'reviews', labelEn: `Reviews (${meta.reviewCount})`, labelAr: `التقييمات (${meta.reviewCount})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activeAnchor === item.id}
                className={activeAnchor === item.id ? 'is-active' : ''}
                onClick={() => scrollToSection(item.id)}
              >
                {lang === 'ar' ? item.labelAr : item.labelEn}
              </button>
            ))}
          </div>

          {/* Overview & Learning Outcomes */}
          <div id="cd-overview" className="cd-section-anchor">
            {outcomes.length > 0 && (
              <div className="cd-card cd-learn-box">
                <div className="cd-card-header">
                  <h2>{t("What you'll learn", 'ماذا ستتعلم في هذه الدورة')}</h2>
                </div>
                <div className="cd-outcomes-grid">
                  {outcomes.map((outcome) => (
                    <div key={outcome} className="cd-outcome-item">
                      <CheckCircle2 size={17} className="cd-outcome-icon" />
                      <span>{outcome}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Skills & Topics You Will Gain */}
            {fallbackCategory && (
              <div className="cd-card">
                <h3 className="cd-subheading">{t('Skills & Tools Covered', 'المهارات والأدوات المغطاة')}</h3>
                <div className="cd-skills-list">
                  {(lang === 'ar' ? fallbackCategory.topicsAr : fallbackCategory.topicsEn).map((topic) => (
                    <span key={topic} className="cd-skill-chip">
                      <Sparkles size={13} /> {topic}
                    </span>
                  ))}
                  <span className="cd-skill-chip">
                    <Terminal size={13} /> {t('CODLY Lab Projects', 'مشاريع مختبر كودلي')}
                  </span>
                </div>
              </div>
            )}

            {/* About This Course + Prerequisites & Ideal Audience */}
            <div className="cd-card">
              <h2 className="cd-card-title">{t('About this course', 'عن هذه الدورة')}</h2>
              <p className="cd-description">{description}</p>

              {(fallbackContent?.prerequisitesEn || fallbackContent?.audienceEn) && (
                <div className="cd-info-split">
                  {fallbackContent?.prerequisitesEn && (
                    <div className="cd-info-subbox">
                      <h4>{t('Prerequisites', 'المتطلبات المسبقة')}</h4>
                      <ul>
                        {(lang === 'ar' ? fallbackContent.prerequisitesAr : fallbackContent.prerequisitesEn).map((item) => (
                          <li key={item}>
                            <Check size={14} /> <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {fallbackContent?.audienceEn && (
                    <div className="cd-info-subbox">
                      <h4>{t('Who this course is for', 'لمن هذه الدورة؟')}</h4>
                      <ul>
                        {(lang === 'ar' ? fallbackContent.audienceAr : fallbackContent.audienceEn).map((item) => (
                          <li key={item}>
                            <Check size={14} /> <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Collapsible Curriculum Accordion */}
          <div id="cd-curriculum" className="cd-card cd-section-anchor">
            <div className="cd-curriculum-head">
              <div>
                <h2 className="cd-card-title" style={{ marginBottom: '0.25rem' }}>
                  {t('Course Curriculum', 'محتوى الدورة التدريبية')}
                </h2>
                <p className="cd-curriculum-meta">
                  {sections.length} {t('modules', 'وحدات')} • {totalLessons} {t('lessons', 'درس')} • {meta.durationHours}{' '}
                  {t('hours total length', 'ساعة إجمالاً')}
                </p>
              </div>
              <button type="button" className="cd-expand-btn" onClick={toggleAllSections}>
                {allExpanded ? t('Collapse all', 'طي الكل') : t('Expand all', 'توسيع الكل')}
              </button>
            </div>

            <div className="cd-accordion-list">
              {sections.map((sec, secIdx) => {
                const isOpen = Boolean(expandedSections[sec.id]);
                const lessons = sec.lessons ?? [];
                const sectionMinutes = lessons.reduce((sum: number, l: Record<string, any>) => {
                  const mins =
                    typeof l.durationMin === 'number'
                      ? l.durationMin
                      : typeof l.durationSeconds === 'number' && l.durationSeconds > 0
                      ? Math.max(1, Math.round(l.durationSeconds / 60))
                      : 20;
                  return sum + mins;
                }, 0);

                return (
                  <div key={sec.id} className={`cd-module${isOpen ? ' is-open' : ''}`}>
                    <button
                      type="button"
                      className="cd-module-trigger"
                      aria-expanded={isOpen}
                      onClick={() => toggleSection(sec.id)}
                    >
                      <span className="cd-module-left">
                        <ChevronDown size={17} className="cd-module-chevron" />
                        <span className="cd-module-num">0{secIdx + 1}</span>
                        <strong>{lang === 'ar' ? sec.titleAr || sec.titleEn : sec.titleEn || sec.titleAr}</strong>
                      </span>
                      <span className="cd-module-meta">
                        {lessons.length} {t('lessons', 'دروس')} · {sectionMinutes} {t('min', 'دقيقة')}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="cd-lesson-list">
                        {lessons.map((les: Record<string, any>, lesIdx: number) => {
                          const canPreview = Boolean(les.isFreePreview) || (secIdx === 0 && lesIdx === 0);
                          const lessonMins =
                            typeof les.durationMin === 'number'
                              ? les.durationMin
                              : typeof les.durationSeconds === 'number' && les.durationSeconds > 0
                              ? Math.max(1, Math.round(les.durationSeconds / 60))
                              : 20;
                          return (
                            <div key={les.id} className="cd-lesson-row">
                              <span className="cd-lesson-left">
                                <span className={`cd-lesson-icon is-${String(les.type || 'VIDEO').toLowerCase()}`}>
                                  {getLessonIcon(les.type)}
                                </span>
                                <span className="cd-lesson-title">
                                  {lang === 'ar' ? les.titleAr || les.titleEn : les.titleEn || les.titleAr}
                                </span>
                              </span>
                              <span className="cd-lesson-right">
                                {canPreview && (
                                  <button
                                    type="button"
                                    className="cd-preview-pill"
                                    onClick={() => {
                                      setPreviewLesson(les);
                                      setPreviewOpen(true);
                                    }}
                                  >
                                    {les.videoUrl ? t('Watch Video', 'مشاهدة الفيديو') : t('Preview', 'معاينة')}
                                  </button>
                                )}
                                <span className="cd-lesson-type">{les.type}</span>
                                <span className="cd-lesson-dur">{lessonMins} {t('min', 'د')}</span>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Instructor Profile Card */}
          <div id="cd-instructor" className="cd-card cd-section-anchor">
            <h2 className="cd-card-title">{t('Your Instructor', 'مدرب الدورة')}</h2>
            <div className="cd-instructor-box">
              <div className="cd-instructor-avatar-lg" style={{ background: instructorInfo.gradient }}>
                {instructorInitials}
              </div>
              <div className="cd-instructor-details">
                <h3>{instructorName}</h3>
                <div className="cd-instructor-headline">
                  {lang === 'ar' ? instructorInfo.roleAr : instructorInfo.roleEn}
                </div>
                <div className="cd-instructor-metrics">
                  <span>
                    <Star size={14} fill="#F59E0B" color="#F59E0B" />{' '}
                    {meta.reviewCount > 0 && meta.rating !== null ? meta.rating.toFixed(1) : t('New', 'جديد')} {t('Course Rating', 'تقييم الدورة')}
                  </span>
                  <span><Users size={14} /> {formatEnrolledCount(meta.enrolledCount, lang)} {t('Enrolled', 'مسجل')}</span>
                </div>
                <p>{lang === 'ar' ? instructorInfo.bioAr : instructorInfo.bioEn}</p>
              </div>
            </div>
          </div>

          {/* Student Reviews & Rating Breakdown */}
          <div id="cd-reviews" className="cd-card cd-section-anchor">
            <h2 className="cd-card-title">{t('Learner Reviews', 'تقييمات المتعلمين')}</h2>
            <div className="cd-reviews-summary">
              <div className="cd-rating-big">
                <strong>{meta.reviewCount > 0 && meta.rating !== null ? meta.rating.toFixed(1) : t('New', 'جديد')}</strong>
                {meta.reviewCount > 0 && (
                  <div className="cd-stars-row">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={15} fill="#F59E0B" color="#F59E0B" />
                    ))}
                  </div>
                )}
                <span>{meta.reviewCount} {t('verified ratings', 'تقييم موثق')}</span>
              </div>

              <div className="cd-rating-bars">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const total = isPreviewOnly ? 100 : realReviews.length;
                  const count = isPreviewOnly
                    ? { 5: 82, 4: 13, 3: 4, 2: 1, 1: 0 }[stars] || 0
                    : realReviews.filter((r: any) => Math.round(Number(r.rating)) === stars).length;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={stars} className="cd-bar-row">
                      <span>{stars} ★</span>
                      <div className="cd-bar-track">
                        <div className="cd-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <em>{pct}%</em>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Add a Review Form */}
            {!isPreviewOnly && (
              <div
                style={{
                  marginTop: '1.25rem',
                  marginBottom: '1.25rem',
                  padding: '1rem',
                  borderRadius: '14px',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-alt)',
                }}
              >
                <h3 style={{ margin: '0 0 0.6rem', fontSize: '1rem' }}>
                  {t('Write a Review', 'أضف تقييمك للدورة')}
                </h3>
                {!user ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                      {t('Sign in as an enrolled learner to leave a review.', 'سجّل الدخول كمتعلم مسجل لإضافة تقييمك.')}
                    </span>
                    <Link to="/login" className="btn btn-outline lp-btn-sm">
                      {t('Sign In', 'تسجيل الدخول')}
                    </Link>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!reviewComment.trim() || reviewMutation.isPending) return;
                      reviewMutation.mutate({ rating: reviewRating, comment: reviewComment.trim() });
                    }}
                    style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, marginInlineEnd: '0.35rem' }}>
                        {t('Your Rating:', 'تقييمك:')}
                      </span>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-label={`${star} stars`}
                          onClick={() => setReviewRating(star)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            padding: '0.15rem',
                            display: 'inline-flex',
                          }}
                        >
                          <Star
                            size={20}
                            fill={star <= reviewRating ? '#F59E0B' : 'none'}
                            color={star <= reviewRating ? '#F59E0B' : '#94A3B8'}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      className="textarea"
                      rows={3}
                      maxLength={1000}
                      required
                      placeholder={t('Share your experience with this course...', 'شارك تجربتك مع هذه الدورة...')}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="submit"
                        className="btn btn-primary lp-btn-sm"
                        disabled={reviewMutation.isPending || !reviewComment.trim()}
                      >
                        {reviewMutation.isPending
                          ? t('Submitting...', 'جاري الإرسال...')
                          : t('Submit Review', 'نشر التقييم')}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            <div className="cd-reviews-list">
              {isPreviewOnly ? (
                sampleReviews.map((rev) => (
                  <article key={rev.id} className="cd-review-item">
                    <div className="cd-review-top">
                      <div className="cd-review-author">
                        <span className="cd-review-avatar">{rev.initials}</span>
                        <div>
                          <strong>{rev.name}</strong>
                          <span>{lang === 'ar' ? rev.dateAr : rev.dateEn}</span>
                        </div>
                      </div>
                      <div className="cd-stars-row">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} size={13} fill="#F59E0B" color="#F59E0B" />
                        ))}
                      </div>
                    </div>
                    <p>{lang === 'ar' ? rev.commentAr : rev.commentEn}</p>
                  </article>
                ))
              ) : realReviews.length === 0 ? (
                <p style={{ color: 'var(--muted)', margin: '0.5rem 0 0', fontSize: '0.9rem' }}>
                  {t('No reviews yet. Be the first enrolled learner to review this course!', 'لا توجد تقييمات بعد. كن أول متعلم يقيّم هذه الدورة!')}
                </p>
              ) : (
                realReviews.map((rev: any) => {
                  const reviewerName =
                    rev.user?.profile?.displayName ||
                    `${rev.user?.profile?.firstName || ''} ${rev.user?.profile?.lastName || ''}`.trim() ||
                    rev.user?.email ||
                    t('Learner', 'متعلم');
                  const initials = reviewerName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p: string) => p[0] || '')
                    .join('')
                    .toUpperCase() || 'U';
                  return (
                    <article key={rev.id} className="cd-review-item">
                      <div className="cd-review-top">
                        <div className="cd-review-author">
                          <span className="cd-review-avatar">{initials}</span>
                          <div>
                            <strong>{reviewerName}</strong>
                            <span>
                              {new Date(rev.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>
                        <div className="cd-stars-row">
                          {Array.from({ length: Math.max(1, Math.min(5, Number(rev.rating || 5))) }).map((_, idx) => (
                            <Star key={idx} size={13} fill="#F59E0B" color="#F59E0B" />
                          ))}
                        </div>
                      </div>
                      {rev.comment && <p>{rev.comment}</p>}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Sticky Enrollment Sidebar Card */}
        <aside className="cd-sidebar" aria-label={t('Course enrollment', 'التسجيل في الدورة')}>
          <div className="cd-enroll-card">
            {(() => {
              const firstVideoLesson =
                sections.flatMap((s: any) => s.lessons || []).find((l: any) => l.videoUrl) ||
                sections[0]?.lessons?.[0] ||
                null;
              const openCoverPreview = () => {
                setPreviewLesson(course.promoVideoUrl ? null : firstVideoLesson);
                setPreviewOpen(true);
              };
              return (
                <div
                  className="cd-enroll-cover"
                  onClick={openCoverPreview}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') openCoverPreview();
                  }}
                >
                  {course.thumbnailUrl ? (
                    <img
                      src={course.thumbnailUrl}
                      alt={title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <CourseThumbnailArt theme={meta.coverTheme} />
                  )}
                  <div className="cd-cover-overlay">
                    <span className="cd-play-btn">
                      <Play size={20} fill="currentColor" />
                    </span>
                    <span className="cd-play-label">
                      {course.promoVideoUrl || firstVideoLesson?.videoUrl
                        ? t('Play Course Video', 'تشغيل فيديو الدورة')
                        : t('Preview this course', 'معاينة الدورة مجاناً')}
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="cd-enroll-body">
              <div className="cd-price-row">
                {isFree ? (
                  <span className="cd-price-main is-free">{t('Free', 'مجاني')}</span>
                ) : (
                  <>
                    <span className="cd-price-main">${finalPrice}</span>
                    {originalPrice > finalPrice && <del className="cd-price-old">${originalPrice}</del>}
                    {pctSaved > 0 && (
                      <span className="cd-price-discount">
                        {pctSaved}% {t('OFF', 'خصم')}
                      </span>
                    )}
                  </>
                )}
              </div>

              {appliedCoupon && (
                <div className="cd-coupon-applied">
                  <Tag size={13} />
                  <span>
                    {t(`Coupon ${appliedCoupon} applied`, `تم تفعيل الكوبون ${appliedCoupon}`)}
                  </span>
                  <button type="button" onClick={() => setAppliedCoupon(null)} aria-label={t('Remove coupon', 'إزالة الكوبون')}>
                    <X size={13} />
                  </button>
                </div>
              )}

              <button
                type="button"
                className="btn btn-primary cd-enroll-cta"
                disabled={enrollMutation.isPending || isPreviewOnly}
                onClick={() => enrollMutation.mutate()}
              >
                {enrollMutation.isPending
                  ? t('Processing...', 'جاري المعالجة...')
                  : isPreviewOnly
                  ? t('Enrollment Opens When Server Online', 'التسجيل يُفتح عند اتصال الخادم')
                  : isFree
                  ? t('Enroll Now — Free', 'سجّل الآن مجاناً')
                  : t('Enroll Now & Unlock Course', 'سجّل الآن وافتح الدورة')}
              </button>

              {(() => {
                const videoLes = sections.flatMap((s: any) => s.lessons || []).find((l: any) => l.videoUrl);
                if (!course.promoVideoUrl && !videoLes) return null;
                return (
                  <button
                    type="button"
                    className="btn btn-outline cd-preview-cta"
                    style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                    onClick={() => {
                      setPreviewLesson(course.promoVideoUrl ? null : videoLes);
                      setPreviewOpen(true);
                    }}
                  >
                    <Play size={15} fill="currentColor" /> {t('Watch Course Video', 'مشاهدة فيديو الدورة')}
                  </button>
                );
              })()}

              {isPreviewOnly && (
                <button type="button" className="btn btn-mint cd-preview-cta" onClick={() => setPreviewOpen(true)}>
                  <Terminal size={15} /> {t('Try Interactive Lesson Preview', 'جرّب معاينة الدرس التفاعلية')}
                </button>
              )}

              <div className="cd-quick-actions">
                <button type="button" className={`cd-action-btn${wishlisted ? ' is-saved' : ''}`} onClick={handleWishlist}>
                  <Heart size={15} fill={wishlisted ? 'currentColor' : 'none'} />
                  <span>{wishlisted ? t('Saved', 'محفوظة') : t('Save Course', 'حفظ الدورة')}</span>
                </button>
                <button type="button" className="cd-action-btn" onClick={handleShare}>
                  <Share2 size={15} />
                  <span>{t('Share', 'مشاركة')}</span>
                </button>
              </div>

              {!isFree && (
                <form className="cd-coupon-form" onSubmit={handleApplyCoupon}>
                  <input
                    className="input"
                    placeholder={t('Promo code (try CODLY20)', 'كود خصم (جرّب CODLY20)')}
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                  />
                  <button type="submit" className="btn btn-outline">
                    {t('Apply', 'تطبيق')}
                  </button>
                </form>
              )}

              <div className="cd-includes">
                <h4>{t('This course includes:', 'تشمل هذه الدورة:')}</h4>
                <ul>
                  <li>
                    <Clock size={15} />
                    <span>{meta.durationHours} {t('hours of structured lessons', 'ساعة من الدروس المنظمة')}</span>
                  </li>
                  <li>
                    <FileCode2 size={15} />
                    <span>{t('Interactive CODLY Coding Sandbox', 'مختبر كودلي البرمجي التفاعلي')}</span>
                  </li>
                  <li>
                    <Layers size={15} />
                    <span>{t('Graded assignments & capstone project', 'واجبات مقيمة ومشروع تطبيقي')}</span>
                  </li>
                  <li>
                    <InfinityIcon size={15} />
                    <span>{t('Full lifetime access (Desktop & Mobile)', 'وصول كامل مدى الحياة على جميع الأجهزة')}</span>
                  </li>
                  <li>
                    <Award size={15} />
                    <span>{t('Verified CODLY Completion Certificate', 'شهادة إتمام معتمدة وقابلة للتحقق')}</span>
                  </li>
                </ul>
              </div>

              <div className="cd-guarantee">
                <ShieldCheck size={16} />
                <span>{t('14-day hassle-free refund guarantee', 'ضمان استرداد كامل خلال 14 يوماً')}</span>
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* 3. Related Courses (Uses Untouched Unified CourseCard) */}
      <section className="cd-related-section">
        <div className="courses-container">
          <div className="home-v2-section-head">
            <div>
              <span className="home-v2-eyebrow">{t('KEEP EXPLORING', 'واصل الاستكشاف')}</span>
              <h2>{t('Related Courses You Might Like', 'دورات ذات صلة قد تهمك')}</h2>
            </div>
            <Link to="/courses" className="btn btn-outline">
              {t('Browse All Courses', 'عرض جميع الدورات')} <ArrowRight size={15} />
            </Link>
          </div>

          <div className="home-courses-grid">
            {relatedCourses.map((rel) => (
              <CourseCard key={rel.id} course={rel} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Interactive Free Lesson Preview Modal */}
      {previewOpen && (() => {
        const activePreviewLesson =
          previewLesson ||
          (course.promoVideoUrl ? null : sections.flatMap((s: any) => s.lessons || []).find((l: any) => l.videoUrl) || sections[0]?.lessons?.[0]) ||
          null;
        const videoSrc: string = previewLesson?.videoUrl || course.promoVideoUrl || activePreviewLesson?.videoUrl || '';
        const ytMatch = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(videoSrc);
        return (
        <div className="cd-modal-backdrop" role="dialog" aria-modal="true" aria-label={t('Course Lesson Preview', 'معاينة درس من الدورة')} onClick={() => { setPreviewOpen(false); setPreviewLesson(null); }}>
          <div className="cd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cd-modal-head">
              <div>
                <span className="badge badge-mint">{t('FREE LESSON PREVIEW', 'معاينة مجانية للدرس')}</span>
                <h3>{title}</h3>
              </div>
              <button type="button" className="cd-modal-close" onClick={() => { setPreviewOpen(false); setPreviewLesson(null); }} aria-label={t('Close preview', 'إغلاق المعاينة')}>
                <X size={18} />
              </button>
            </div>

            <div className="cd-modal-body">
              <p className="cd-modal-desc">
                {activePreviewLesson
                  ? `${t('Lesson:', 'الدرس:')} ${lang === 'ar' ? activePreviewLesson.titleAr || activePreviewLesson.titleEn : activePreviewLesson.titleEn || activePreviewLesson.titleAr}`
                  : subtitle}
              </p>

              {videoSrc && (
                <div style={{ marginBottom: '1rem', borderRadius: '12px', overflow: 'hidden', background: '#050814' }}>
                  {ytMatch ? (
                    <iframe
                      title={activePreviewLesson?.titleEn || 'Course Preview Video'}
                      src={`https://www.youtube.com/embed/${ytMatch[1]}`}
                      style={{ width: '100%', height: '320px', border: 'none', display: 'block' }}
                      allowFullScreen
                    />
                  ) : (
                    <video
                      controls
                      controlsList="nodownload"
                      style={{ width: '100%', maxHeight: '340px', display: 'block' }}
                      src={videoSrc}
                    />
                  )}
                </div>
              )}

              {!videoSrc && (
                <div className="cd-modal-lab">
                  <div className="cd-modal-lab-bar">
                    <span>● CODLY LAB SANDBOX</span>
                    <button type="button" className="home-v2-lab-run" onClick={() => setPreviewRan(true)}>
                      <Play size={12} fill="currentColor" /> {t('Run Preview', 'تشغيل المعاينة')}
                    </button>
                  </div>
                  <pre>
                    <code>{fallbackContent?.previewCode || `console.log("Welcome to ${course.titleEn} on CODLY!");`}</code>
                  </pre>
                  <div className={`home-v2-lab-console${previewRan ? ' is-fresh' : ''}`}>
                    <span className="home-v2-console-label">{t('OUTPUT', 'النتيجة')}</span>
                    <code>{fallbackContent?.previewOutput || '✓ Ready to start learning on CODLY'}</code>
                  </div>
                </div>
              )}
            </div>

            <div className="cd-modal-foot">
              <Link to="/courses" className="btn btn-outline" onClick={() => { setPreviewOpen(false); setPreviewLesson(null); }}>
                {t('Explore More Courses', 'استكشف المزيد من الدورات')}
              </Link>
              <button type="button" className="btn btn-primary" onClick={() => { setPreviewOpen(false); setPreviewLesson(null); }}>
                {t('Done Previewing', 'إغلاق المعاينة')}
              </button>
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
};
