import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Compass,
  FolderGit2,
  Layers,
  Search,
  Sparkles,
  Star,
  Target,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import { fallbackLearningPaths, LearningPathData } from '../../data/learningPathsData';
import {
  CourseCard,
  CourseThumbnailArt,
  formatEnrolledCount,
  getCourseMetadata,
  getLevelLabel,
} from '../../components/courses/CourseCard';

type LevelFilter = 'ALL' | 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'KIDS';
type GoalOption = 'web' | 'ai' | 'mobile-design' | 'cloud-sec' | 'kids';

export const LearningPathsPage: React.FC = () => {
  const { lang, t } = usePlatform();
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('ALL');
  const [search, setSearch] = useState('');
  const [selectedGoal, setSelectedGoal] = useState<GoalOption>('web');
  const [activePath, setActivePath] = useState<LearningPathData | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['public-home'],
    queryFn: async () => (await api.get('/public/home')).data,
    retry: false,
  });

  // Merge API learning paths with rich local metadata when available; fall back seamlessly when offline
  const learningPaths: LearningPathData[] = useMemo(() => {
    const apiPaths: Record<string, any>[] = data?.learningPaths ?? [];
    if (apiPaths.length >= 2) {
      return apiPaths.map((apiPath, idx) => {
        const matched = fallbackLearningPaths.find((fp) => fp.slug === apiPath.slug) ?? fallbackLearningPaths[idx % fallbackLearningPaths.length];
        return {
          ...matched,
          id: apiPath.id || matched.id,
          slug: apiPath.slug || matched.slug,
          titleEn: apiPath.titleEn || matched.titleEn,
          titleAr: apiPath.titleAr || matched.titleAr,
          descriptionEn: apiPath.descriptionEn || matched.descriptionEn,
          descriptionAr: apiPath.descriptionAr || matched.descriptionAr,
          estimatedHrs: apiPath.estimatedHrs || matched.estimatedHrs,
          level: apiPath.level || matched.level,
          courses:
            apiPath.courses?.length > 0
              ? apiPath.courses.map((item: Record<string, any>, cIdx: number) => {
                  const matchedStep = matched.courses[cIdx];
                  return {
                    position: item.position ?? cIdx + 1,
                    courseId: item.courseId ?? item.course?.id ?? matchedStep?.courseId,
                    milestoneEn: matchedStep?.milestoneEn ?? `Step ${cIdx + 1}`,
                    milestoneAr: matchedStep?.milestoneAr ?? `المرحلة ${cIdx + 1}`,
                    course: { ...(matchedStep?.course ?? {}), ...(item.course ?? {}) },
                  };
                })
              : matched.courses,
        };
      });
    }
    return fallbackLearningPaths;
  }, [data]);

  const filteredPaths = useMemo(() => {
    const q = search.trim().toLowerCase();
    return learningPaths.filter((path) => {
      const matchesLevel = levelFilter === 'ALL' || path.level === levelFilter;
      const haystack = [
        path.titleEn,
        path.titleAr,
        path.subtitleEn,
        path.subtitleAr,
        ...path.skillsEn,
        ...path.skillsAr,
        ...path.targetRolesEn,
        ...path.targetRolesAr,
      ]
        .join(' ')
        .toLowerCase();
      const matchesSearch = !q || haystack.includes(q);
      return matchesLevel && matchesSearch;
    });
  }, [learningPaths, levelFilter, search]);

  const totalHours = useMemo(
    () => learningPaths.reduce((acc, item) => acc + item.estimatedHrs, 0),
    [learningPaths]
  );

  const recommendedPath = useMemo(
    () => learningPaths.find((p) => p.goalKey === selectedGoal) ?? learningPaths[0],
    [learningPaths, selectedGoal]
  );

  const goalOptions: Array<{ id: GoalOption; labelEn: string; labelAr: string; descEn: string; descAr: string }> = [
    {
      id: 'web',
      labelEn: 'Build Web & SaaS Apps',
      labelAr: 'بناء تطبيقات الويب وSaaS',
      descEn: 'Frontend, backend APIs & databases',
      descAr: 'واجهات أمامية وخلفية وقواعد بيانات',
    },
    {
      id: 'ai',
      labelEn: 'Python, Data & AI',
      labelAr: 'بايثون والبيانات والذكاء الاصطناعي',
      descEn: 'Python foundations & ML models',
      descAr: 'أساسيات بايثون ونماذج التعلم الآلي',
    },
    {
      id: 'mobile-design',
      labelEn: 'Mobile Apps & UI/UX',
      labelAr: 'تطبيقات الجوال وتصميم UI/UX',
      descEn: 'Product design & React Native',
      descAr: 'تصميم المنتجات وتطبيقات React Native',
    },
    {
      id: 'cloud-sec',
      labelEn: 'Cloud, DevOps & Security',
      labelAr: 'السحابة وDevOps والأمن السيبراني',
      descEn: 'Docker, Kubernetes & hardening',
      descAr: 'Docker وKubernetes وحماية الأنظمة',
    },
    {
      id: 'kids',
      labelEn: 'Coding for Kids (8–14)',
      labelAr: 'برمجة الأطفال (8–14 سنة)',
      descEn: 'Games, logic & Parent Portal',
      descAr: 'ألعاب ومنطق ومتابعة ولي الأمر',
    },
  ];

  return (
    <div className="lp-page">
      {/* 1. Editorial Hero Banner */}
      <section className="lp-hero">
        <div className="courses-container lp-hero-grid">
          <div className="lp-hero-copy">
            <span className="home-v2-pill">
              <Compass size={14} />
              <span>{t('STRUCTURED CAREER ROADMAPS · EN & AR', 'مسارات مهنية منظمة · عربي وEN')}</span>
            </span>

            <h1>
              {lang === 'ar' ? (
                <>
                  مسارات <span>تعلم منظمة</span> تنقلك من البداية حتى الاحتراف
                </>
              ) : (
                <>
                  Structured <span>Learning Paths</span> Built for Real Careers
                </>
              )}
            </h1>

            <p>
              {t(
                'Stop guessing which course to take next. Follow curated, step-by-step roadmaps combining foundational courses, coding labs, capstone projects, and verifiable certificates.',
                'توقف عن الحيرة في اختيار دورتك القادمة. اتبع خرائط طريق متكاملة تجمع بين الدورات والمختبرات البرمجية والمشاريع التطبيقية والشهادات المعتمدة بالترتيب الصحيح.'
              )}
            </p>

            <div className="lp-hero-actions">
              <a href="#lp-catalog" className="btn btn-primary home-v2-btn-lg">
                {t('Explore All Paths', 'استكشف جميع المسارات')} <ArrowRight size={16} />
              </a>
              <a href="#lp-finder" className="btn btn-outline home-v2-btn-lg">
                <Target size={16} /> {t('Find My Track', 'ساعدني أختار مساري')}
              </a>
            </div>
          </div>

          <div className="lp-hero-stats-card">
            <div className="lp-hero-stats-head">
              <span className="badge badge-purple">{t('CODLY ROADMAPS', 'خرائط طريق كودلي')}</span>
              <span className="lp-hero-stats-live">● {t('2026 Curricula', 'مناهج 2026')}</span>
            </div>

            <div className="lp-hero-metrics-grid">
              <div className="lp-metric-tile">
                <strong>{learningPaths.length}</strong>
                <span>{t('Career & Skill Paths', 'مسارات مهنية ومهارية')}</span>
              </div>
              <div className="lp-metric-tile">
                <strong>{totalHours}+ hrs</strong>
                <span>{t('Guided Curriculum', 'ساعة تدريبية منظمة')}</span>
              </div>
              <div className="lp-metric-tile">
                <strong>19+</strong>
                <span>{t('Portfolio Capstones', 'مشروع لملف الأعمال')}</span>
              </div>
              <div className="lp-metric-tile">
                <strong>100%</strong>
                <span>{t('Verified Certificates', 'شهادات قابلة للتحقق')}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Filter & Search Controls */}
      <section id="lp-catalog" className="courses-container lp-controls-wrap">
        <div className="lp-controls-bar">
          <div className="lp-filter-pills" role="tablist" aria-label={t('Filter learning paths by level', 'تصفية المسارات حسب المستوى')}>
            {(
              [
                { id: 'ALL', labelEn: `All Paths (${learningPaths.length})`, labelAr: `كل المسارات (${learningPaths.length})` },
                { id: 'BEGINNER', labelEn: 'Beginner Friendly', labelAr: 'مناسب للمبتدئين' },
                { id: 'INTERMEDIATE', labelEn: 'Intermediate', labelAr: 'متوسط' },
                { id: 'ADVANCED', labelEn: 'Advanced', labelAr: 'متقدم' },
                { id: 'KIDS', labelEn: 'Kids & Teens', labelAr: 'الأطفال والناشئين' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={levelFilter === tab.id}
                className={levelFilter === tab.id ? 'is-active' : ''}
                onClick={() => setLevelFilter(tab.id)}
              >
                {lang === 'ar' ? tab.labelAr : tab.labelEn}
              </button>
            ))}
          </div>

          <div className="lp-search-box">
            <Search size={15} className="lp-search-icon" aria-hidden="true" />
            <input
              type="text"
              placeholder={t('Search paths, skills, or roles...', 'ابحث عن مسار أو مهارة أو وظيفة...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* 3. Structured Learning Path Roadmap Cards */}
        {isLoading ? (
          <div className="lp-grid">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ height: '420px' }} />
            ))}
          </div>
        ) : filteredPaths.length === 0 ? (
          <div className="card courses-empty-state">
            <h3>{t('No learning paths match your filter', 'لا توجد مسارات مطابقة للبحث')}</h3>
            <p>{t('Try another skill keyword or view all paths.', 'جرّب كلمة بحث أخرى أو استعرض جميع المسارات.')}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setLevelFilter('ALL');
                setSearch('');
              }}
            >
              {t('Show All Paths', 'عرض كل المسارات')}
            </button>
          </div>
        ) : (
          <div className="lp-grid">
            {filteredPaths.map((path) => {
              const firstCourseSlug = path.courses[0]?.course?.slug || '';
              return (
                <article key={path.id} className={`lp-card is-${path.accent}`}>
                  <div className="lp-card-accent-bar" />

                  <div className="lp-card-body">
                    <div className="lp-card-top">
                      <div className="lp-card-badges">
                        <span className="lp-track-badge">{lang === 'ar' ? path.badgeAr : path.badgeEn}</span>
                        <span className="lp-level-pill">{getLevelLabel(path.level, lang)}</span>
                      </div>
                      <div className="lp-card-quickstats">
                        <span>
                          <BookOpen size={13} /> {path.courses.length} {t('Courses', 'دورات')}
                        </span>
                        <span>
                          <Clock size={13} /> {path.estimatedHrs} {t('hrs', 'ساعة')}
                        </span>
                      </div>
                    </div>

                    <h2 className="lp-card-title">{lang === 'ar' ? path.titleAr : path.titleEn}</h2>
                    <p className="lp-card-desc">{lang === 'ar' ? path.subtitleAr : path.subtitleEn}</p>

                    {/* Target Roles */}
                    <div className="lp-roles-row">
                      <Briefcase size={14} />
                      <span>
                        <strong>{t('Target roles:', 'المسارات الوظيفية:')}</strong>{' '}
                        {(lang === 'ar' ? path.targetRolesAr : path.targetRolesEn).join(' · ')}
                      </span>
                    </div>

                    {/* Connected Step-by-Step Course Timeline */}
                    <div className="lp-timeline">
                      {path.courses.map((step, idx) => {
                        const meta = getCourseMetadata(step.course);
                        const isFree = Boolean(step.course.isFree) || Number(step.course.discountPrice ?? step.course.price ?? 0) === 0;
                        return (
                          <Link
                            key={`${path.id}-${step.courseId}-${idx}`}
                            to={`/courses/${step.course.slug}`}
                            className="lp-step-row"
                          >
                            <div className="lp-step-node-col">
                              <span className="lp-step-num">{String(idx + 1).padStart(2, '0')}</span>
                              {idx < path.courses.length - 1 && <span className="lp-step-line" aria-hidden="true" />}
                            </div>

                            <span className="lp-step-thumb">
                              <CourseThumbnailArt theme={meta.coverTheme} compact />
                            </span>

                            <div className="lp-step-info">
                              <span className="lp-step-milestone">
                                {lang === 'ar' ? step.milestoneAr : step.milestoneEn}
                              </span>
                              <strong>{lang === 'ar' ? step.course.titleAr : step.course.titleEn}</strong>
                              <span className="lp-step-submeta">
                                {meta.durationHours} {t('hrs', 'ساعة')} · {getLevelLabel(step.course.level, lang)} ·{' '}
                                <em className={isFree ? 'is-free' : ''}>
                                  {isFree ? t('Free', 'مجاني') : `$${step.course.discountPrice ?? step.course.price}`}
                                </em>
                              </span>
                            </div>

                            <ArrowRight size={15} className="lp-step-arrow" />
                          </Link>
                        );
                      })}
                    </div>

                    {/* Skills Tags */}
                    <div className="lp-skills-strip">
                      {(lang === 'ar' ? path.skillsAr : path.skillsEn).slice(0, 5).map((skill) => (
                        <span key={skill}>{skill}</span>
                      ))}
                    </div>

                    {/* Footer Meta + Dual Actions */}
                    <div className="lp-card-footer">
                      <div className="lp-card-meta">
                        <span>
                          <Star size={14} fill="#F59E0B" color="#F59E0B" />
                          <strong>{path.rating.toFixed(1)}</strong>
                        </span>
                        <span>
                          <Users size={13} /> {formatEnrolledCount(path.enrolledCount, lang)}
                        </span>
                        <span>
                          <FolderGit2 size={13} /> {path.projectsCount} {t('projects', 'مشاريع')}
                        </span>
                      </div>

                      <div className="lp-card-actions">
                        <button type="button" className="btn btn-outline lp-btn-sm" onClick={() => setActivePath(path)}>
                          {t('View Roadmap', 'عرض التفاصيل')}
                        </button>
                        <Link to={`/courses/${firstCourseSlug}`} className="btn btn-primary lp-btn-sm">
                          {t('Start Track', 'ابدأ المسار')} <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Interactive 1-Click Path Finder */}
      <section id="lp-finder" className="lp-finder-section">
        <div className="courses-container">
          <div className="lp-finder-box">
            <div className="lp-finder-left">
              <span className="home-v2-eyebrow">{t('INTERACTIVE PATH FINDER', 'مختار المسار الذكي')}</span>
              <h2>{t('Not Sure Which Path Fits You?', 'غير متأكد أي مسار يناسبك؟')}</h2>
              <p>
                {t(
                  'Pick your primary goal below and we will recommend the best CODLY learning track to start today.',
                  'اختر هدفك الأساسي بالأسفل وسنرشح لك أفضل مسار تعليمي تبدأ به اليوم على كودلي.'
                )}
              </p>

              <div className="lp-goal-grid">
                {goalOptions.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    className={`lp-goal-btn${selectedGoal === goal.id ? ' is-active' : ''}`}
                    onClick={() => setSelectedGoal(goal.id)}
                  >
                    <strong>{lang === 'ar' ? goal.labelAr : goal.labelEn}</strong>
                    <span>{lang === 'ar' ? goal.descAr : goal.descEn}</span>
                  </button>
                ))}
              </div>
            </div>

            {recommendedPath && (
              <div className="lp-finder-result">
                <span className="badge badge-mint">
                  <Sparkles size={13} /> {t('RECOMMENDED FOR YOU', 'المسار الأنسب لك')}
                </span>
                <h3>{lang === 'ar' ? recommendedPath.titleAr : recommendedPath.titleEn}</h3>
                <p>{lang === 'ar' ? recommendedPath.descriptionAr : recommendedPath.descriptionEn}</p>

                <div className="lp-finder-metrics">
                  <span><BookOpen size={14} /> {recommendedPath.courses.length} {t('Courses', 'دورات')}</span>
                  <span><Clock size={14} /> {recommendedPath.estimatedHrs} {t('hrs', 'ساعة')}</span>
                  <span><Award size={14} /> {t('Track Certificate', 'شهادة مسار معتمدة')}</span>
                </div>

                <ul className="lp-finder-outcomes">
                  {(lang === 'ar' ? recommendedPath.outcomesAr : recommendedPath.outcomesEn).map((out) => (
                    <li key={out}>
                      <CheckCircle2 size={15} /> <span>{out}</span>
                    </li>
                  ))}
                </ul>

                <div className="lp-finder-cta-row">
                  <Link
                    to={`/courses/${recommendedPath.courses[0]?.course?.slug || ''}`}
                    className="btn btn-mint"
                  >
                    {t('Start Step 1 Now', 'ابدأ المرحلة الأولى الآن')} <ArrowRight size={15} />
                  </Link>
                  <button
                    type="button"
                    className="btn home-v2-btn-ghost"
                    onClick={() => setActivePath(recommendedPath)}
                  >
                    {t('Inspect Courses', 'عرض دورات المسار')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Why Follow a CODLY Learning Path + All Access CTA */}
      <section className="lp-benefits-section">
        <div className="courses-container">
          <div className="lp-benefits-grid">
            <div className="lp-benefit-card">
              <span className="lp-benefit-icon"><Layers size={20} /></span>
              <h3>{t('Zero-Guesswork Progression', 'تدرج تعليمي بلا حيرة')}</h3>
              <p>
                {t(
                  'Every course builds directly on the previous module so prerequisites are always covered in the right sequence.',
                  'كل دورة تبني مباشرة على ما قبلها لضمان تغطية المتطلبات المسبقة بالترتيب المثالي.'
                )}
              </p>
            </div>
            <div className="lp-benefit-card">
              <span className="lp-benefit-icon"><FolderGit2 size={20} /></span>
              <h3>{t('Portfolio-Ready Capstones', 'مشاريع جاهزة لملف الأعمال')}</h3>
              <p>
                {t(
                  'Graduate with graded full-stack apps, ML pipelines, mobile builds, or mini-games you can demo to recruiters and families.',
                  'تخرّج بمشاريع وتطبيقات حقيقية مقيّمة من المدربين يمكنك عرضها في سيرتك الذاتية ومقابلات العمل.'
                )}
              </p>
            </div>
            <div className="lp-benefit-card">
              <span className="lp-benefit-icon"><Award size={20} /></span>
              <h3>{t('Unlock Every Path with CODLY Pro', 'افتح كل المسارات مع كودلي برو')}</h3>
              <p>
                {t(
                  'Enroll course-by-course or unlock unlimited access to all 6 learning paths and certificates with one membership.',
                  'سجّل دورة بدورة أو افتح الوصول غير المحدود لجميع المسارات الـ 6 والشهادات باشتراك واحد.'
                )}
              </p>
              <Link to="/pricing" className="lp-benefit-link">
                {t('See CODLY Pro Plans', 'شاهد خطط كودلي برو')} <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Interactive Roadmap Detail Modal (Shows Included Courses with UNTOUCHED Unified CourseCard!) */}
      {activePath && (
        <div
          className="cd-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ar' ? activePath.titleAr : activePath.titleEn}
          onClick={() => setActivePath(null)}
        >
          <div className="cd-modal lp-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cd-modal-head">
              <div>
                <div className="lp-card-badges" style={{ marginBottom: '0.45rem' }}>
                  <span className="badge badge-purple">{lang === 'ar' ? activePath.badgeAr : activePath.badgeEn}</span>
                  <span className="badge badge-mint">{getLevelLabel(activePath.level, lang)}</span>
                </div>
                <h3 style={{ margin: 0, fontSize: '1.35rem' }}>
                  {lang === 'ar' ? activePath.titleAr : activePath.titleEn}
                </h3>
              </div>
              <button
                type="button"
                className="cd-modal-close"
                onClick={() => setActivePath(null)}
                aria-label={t('Close roadmap details', 'إغلاق تفاصيل المسار')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="cd-modal-body lp-modal-scroll">
              <p className="lp-modal-lead">{lang === 'ar' ? activePath.descriptionAr : activePath.descriptionEn}</p>

              <div className="lp-modal-stats">
                <span><BookOpen size={15} /> {activePath.courses.length} {t('Courses in order', 'دورات بالترتيب')}</span>
                <span><Clock size={15} /> {activePath.estimatedHrs} {t('hours', 'ساعة')} (~{activePath.weeksEstimate} {t('weeks', 'أسابيع')})</span>
                <span><FolderGit2 size={15} /> {activePath.projectsCount} {t('Capstone Projects', 'مشاريع عملية')}</span>
                <span><Award size={15} /> {t('Verified Certificate', 'شهادة معتمدة')}</span>
              </div>

              <div className="lp-modal-outcomes">
                <h4>{t('What you will achieve in this path', 'ماذا ستنجز في هذا المسار')}</h4>
                <ul>
                  {(lang === 'ar' ? activePath.outcomesAr : activePath.outcomesEn).map((out) => (
                    <li key={out}>
                      <CheckCircle2 size={16} /> <span>{out}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <h4 className="lp-modal-courses-heading">
                {t('Included Courses (in recommended sequence)', 'الدورات المشمولة (بالترتيب الموصى به)')}
              </h4>
              <div className="lp-modal-courses-grid">
                {activePath.courses.map((step, idx) => (
                  <div key={step.courseId} className="lp-modal-course-wrap" onClick={() => setActivePath(null)}>
                    <span className="lp-modal-step-tag">
                      {t(`Step ${idx + 1}`, `المرحلة ${idx + 1}`)} · {lang === 'ar' ? step.milestoneAr : step.milestoneEn}
                    </span>
                    <CourseCard course={step.course} />
                  </div>
                ))}
              </div>
            </div>

            <div className="cd-modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setActivePath(null)}>
                {t('Close', 'إغلاق')}
              </button>
              <Link
                to={`/courses/${activePath.courses[0]?.course?.slug || ''}`}
                className="btn btn-primary"
                onClick={() => setActivePath(null)}
              >
                {t('Start Step 1', 'ابدأ المرحلة الأولى')} <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
