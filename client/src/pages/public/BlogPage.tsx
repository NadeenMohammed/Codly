import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Search,
  Share2,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';
import {
  BlogArticleData,
  BlogCategoryId,
  blogCategories,
  fallbackBlogPosts,
} from '../../data/blogPostsData';
import { CourseThumbnailArt } from '../../components/courses/CourseCard';

function formatBlogDate(isoDate: string, lang: 'en' | 'ar'): string {
  try {
    const parsed = new Date(isoDate);
    return parsed.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
}

export const BlogPage: React.FC = () => {
  const { lang, t, showToast } = usePlatform();
  const [selectedCategory, setSelectedCategory] = useState<'all' | BlogCategoryId>('all');
  const [search, setSearch] = useState('');
  const [activeArticle, setActiveArticle] = useState<BlogArticleData | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['public-home'],
    queryFn: async () => (await api.get('/public/home')).data,
    retry: false,
  });

  const articles: BlogArticleData[] = useMemo(() => {
    const apiPosts: Record<string, any>[] = data?.blogPosts ?? [];
    if (apiPosts.length >= 2) {
      return apiPosts.map((post, idx) => {
        const matched =
          fallbackBlogPosts.find((item) => item.slug === post.slug) ??
          fallbackBlogPosts[idx % fallbackBlogPosts.length];
        return {
          ...matched,
          id: post.id || matched.id,
          slug: post.slug || matched.slug,
          titleEn: post.titleEn || matched.titleEn,
          titleAr: post.titleAr || matched.titleAr,
          excerptEn: post.excerptEn || matched.excerptEn,
          excerptAr: post.excerptAr || matched.excerptAr,
          publishedAt: post.publishedAt || post.createdAt || matched.publishedAt,
        };
      });
    }
    return fallbackBlogPosts;
  }, [data]);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((art) => {
      const matchesCat = selectedCategory === 'all' || art.category === selectedCategory;
      const haystack = [
        art.titleEn,
        art.titleAr,
        art.excerptEn,
        art.excerptAr,
        art.authorName,
        art.categoryLabelEn,
        art.categoryLabelAr,
        ...art.tagsEn,
        ...art.tagsAr,
      ]
        .join(' ')
        .toLowerCase();
      const matchesSearch = !q || haystack.includes(q);
      return matchesCat && matchesSearch;
    });
  }, [articles, selectedCategory, search]);

  const showSpotlight = selectedCategory === 'all' && !search.trim() && filteredArticles.length > 0;
  const featuredArticle = showSpotlight
    ? filteredArticles.find((a) => a.featured) ?? filteredArticles[0]
    : null;
  const gridArticles = featuredArticle
    ? filteredArticles.filter((a) => a.id !== featuredArticle.id)
    : filteredArticles;

  const handleShareArticle = async (article: BlogArticleData) => {
    const shareUrl = `${window.location.origin}/blog#${article.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t('Article link copied to clipboard!', 'تم نسخ رابط المقال بنجاح!'));
    } catch {
      showToast(t('Article ready to share!', 'رابط المقال جاهز للمشاركة!'));
    }
  };

  return (
    <div className="blog-page">
      {/* 1. Editorial Hero Banner */}
      <section className="blog-hero">
        <div className="courses-container blog-hero-inner">
          <span className="home-v2-pill">
            <Sparkles size={14} />
            <span>{t('CODLY EDITORIAL · ENGINEERING & EDTECH', 'مدونة كودلي · الهندسة والتقنية والتعليم')}</span>
          </span>

          <h1>
            {lang === 'ar' ? (
              <>
                مقالات <span>هندسية وتعليمية</span> لصنّاع المستقبل
              </>
            ) : (
              <>
                Insights, Guides & <span>Engineering</span> Deep Dives
              </>
            )}
          </h1>

          <p>
            {t(
              'Practical articles from CODLY instructors covering software architecture, Python & AI, UI/UX craft, cloud security, and youth coding mentorship.',
              'مقالات عملية من مدربي كودلي حول هندسة البرمجيات وبايثون والذكاء الاصطناعي وتصميم UI/UX وأمن السحابة وتعليم البرمجة للأطفال.'
            )}
          </p>

          <div className="blog-hero-search">
            <Search size={17} className="blog-search-icon" aria-hidden="true" />
            <input
              type="text"
              aria-label={t('Search articles, topics, or authors', 'ابحث في المقالات أو المواضيع أو الكتّاب')}
              placeholder={t('Search articles, topics, or authors...', 'ابحث في المقالات أو المواضيع أو الكتّاب...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="blog-search-clear"
                aria-label={t('Clear search', 'مسح البحث')}
                onClick={() => setSearch('')}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. Topic Filter Tabs + Articles Feed */}
      <section className="courses-container blog-main">
        <div className="blog-filter-bar" role="tablist" aria-label={t('Filter articles by topic', 'تصفية المقالات حسب الموضوع')}>
          {blogCategories.map((cat) => {
            const count =
              cat.id === 'all'
                ? articles.length
                : articles.filter((a) => a.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.id}
                className={selectedCategory === cat.id ? 'is-active' : ''}
                onClick={() => setSelectedCategory(cat.id)}
              >
                <span>{lang === 'ar' ? cat.labelAr : cat.labelEn}</span>
                <em>{count}</em>
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="blog-grid">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton" style={{ height: '360px' }} />
            ))}
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="card courses-empty-state">
            <h3>{t('No matching articles found', 'لم يتم العثور على مقالات مطابقة')}</h3>
            <p>{t('Try another keyword or switch back to All Articles.', 'جرّب كلمة بحث أخرى أو استعرض جميع المقالات.')}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSelectedCategory('all');
                setSearch('');
              }}
            >
              {t('Show All Articles', 'عرض كل المقالات')}
            </button>
          </div>
        ) : (
          <>
            {/* 3. Featured Spotlight Card */}
            {featuredArticle && (
              <article
                className="blog-featured-card"
                onClick={() => setActiveArticle(featuredArticle)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setActiveArticle(featuredArticle)}
              >
                <div className="blog-featured-cover">
                  <CourseThumbnailArt theme={featuredArticle.coverTheme} />
                  <span className="blog-featured-badge">{t('FEATURED STORY', 'مقال مميز')}</span>
                </div>

                <div className="blog-featured-body">
                  <div className="blog-meta-row">
                    <span className="blog-cat-pill">
                      {lang === 'ar' ? featuredArticle.categoryLabelAr : featuredArticle.categoryLabelEn}
                    </span>
                    <span>
                      <Calendar size={13} /> {formatBlogDate(featuredArticle.publishedAt, lang)}
                    </span>
                    <span>
                      <Clock size={13} /> {featuredArticle.readTimeMin} {t('min read', 'دقائق قراءة')}
                    </span>
                  </div>

                  <h2>{lang === 'ar' ? featuredArticle.titleAr : featuredArticle.titleEn}</h2>
                  <p>{lang === 'ar' ? featuredArticle.excerptAr : featuredArticle.excerptEn}</p>

                  <div className="blog-tags-row">
                    {(lang === 'ar' ? featuredArticle.tagsAr : featuredArticle.tagsEn).map((tag) => (
                      <span key={tag}>#{tag}</span>
                    ))}
                  </div>

                  <div className="blog-featured-footer">
                    <div className="blog-author-row">
                      <span className="blog-author-avatar" style={{ background: featuredArticle.authorGradient }}>
                        {featuredArticle.authorInitials}
                      </span>
                      <div>
                        <strong>{featuredArticle.authorName}</strong>
                        <span>{lang === 'ar' ? featuredArticle.authorRoleAr : featuredArticle.authorRoleEn}</span>
                      </div>
                    </div>

                    <span className="btn btn-primary">
                      {t('Read Full Article', 'اقرأ المقال كاملاً')} <ArrowRight size={15} />
                    </span>
                  </div>
                </div>
              </article>
            )}

            {/* 4. 3-Column Editorial Article Grid */}
            {gridArticles.length > 0 && (
              <div className="blog-grid">
                {gridArticles.map((art) => (
                  <article
                    key={art.id}
                    className="blog-card"
                    onClick={() => setActiveArticle(art)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setActiveArticle(art)}
                  >
                    <div className="blog-card-cover">
                      <CourseThumbnailArt theme={art.coverTheme} />
                      <span className="blog-card-cat-badge">
                        {lang === 'ar' ? art.categoryLabelAr : art.categoryLabelEn}
                      </span>
                    </div>

                    <div className="blog-card-body">
                      <div className="blog-meta-row">
                        <span>
                          <Calendar size={12} /> {formatBlogDate(art.publishedAt, lang)}
                        </span>
                        <span>
                          <Clock size={12} /> {art.readTimeMin} {t('min read', 'دقائق')}
                        </span>
                      </div>

                      <h3>{lang === 'ar' ? art.titleAr : art.titleEn}</h3>
                      <p>{lang === 'ar' ? art.excerptAr : art.excerptEn}</p>

                      <div className="blog-tags-row">
                        {(lang === 'ar' ? art.tagsAr : art.tagsEn).slice(0, 3).map((tag) => (
                          <span key={tag}>#{tag}</span>
                        ))}
                      </div>

                      <div className="blog-card-footer">
                        <div className="blog-author-mini">
                          <span className="blog-author-avatar is-sm" style={{ background: art.authorGradient }}>
                            {art.authorInitials}
                          </span>
                          <strong>{art.authorName}</strong>
                        </div>

                        <span className="blog-read-link">
                          {t('Read', 'اقرأ')} <ArrowRight size={14} />
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* 5. Put Theory Into Practice CTA Strip */}
      <section className="courses-container blog-cta-section">
        <div className="blog-cta-card">
          <div>
            <span className="home-v2-eyebrow is-mint">{t('LEARN BY DOING', 'تعلّم بالتطبيق العملي')}</span>
            <h2>{t('Ready to Turn Reading Into Real Projects?', 'مستعد لتحويل القراءة إلى مشاريع حقيقية؟')}</h2>
            <p>
              {t(
                'Practice every topic from our engineering blog inside CODLY’s interactive courses, coding labs, and structured career paths.',
                'طبّق كل ما تقرؤه في مدونتنا عملياً داخل دورات كودلي التفاعلية ومختبرات البرمجة والمسارات المهنية.'
              )}
            </p>
          </div>
          <div className="blog-cta-actions">
            <Link to="/courses" className="btn btn-mint">
              <BookOpen size={15} /> {t('Explore Courses', 'استكشف الدورات')}
            </Link>
            <Link to="/paths" className="btn home-v2-btn-ghost">
              {t('View Learning Paths', 'تصفح المسارات')} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Full Interactive Article Reader Modal */}
      {activeArticle && (
        <div
          className="cd-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ar' ? activeArticle.titleAr : activeArticle.titleEn}
          onClick={() => setActiveArticle(null)}
        >
          <div className="cd-modal blog-reader-modal" onClick={(e) => e.stopPropagation()}>
            <div className="blog-reader-cover">
              <CourseThumbnailArt theme={activeArticle.coverTheme} />
              <button
                type="button"
                className="blog-reader-close"
                onClick={() => setActiveArticle(null)}
                aria-label={t('Close article', 'إغلاق المقال')}
              >
                <X size={18} />
              </button>
              <span className="blog-reader-cat">
                {lang === 'ar' ? activeArticle.categoryLabelAr : activeArticle.categoryLabelEn}
              </span>
            </div>

            <div className="blog-reader-scroll">
              <div className="blog-meta-row" style={{ marginBottom: '0.75rem' }}>
                <span>
                  <Calendar size={13} /> {formatBlogDate(activeArticle.publishedAt, lang)}
                </span>
                <span>
                  <Clock size={13} /> {activeArticle.readTimeMin} {t('min read', 'دقائق قراءة')}
                </span>
              </div>

              <h2 className="blog-reader-title">
                {lang === 'ar' ? activeArticle.titleAr : activeArticle.titleEn}
              </h2>

              <div className="blog-reader-author-bar">
                <div className="blog-author-row">
                  <span className="blog-author-avatar" style={{ background: activeArticle.authorGradient }}>
                    {activeArticle.authorInitials}
                  </span>
                  <div>
                    <strong>{activeArticle.authorName}</strong>
                    <span>{lang === 'ar' ? activeArticle.authorRoleAr : activeArticle.authorRoleEn}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-outline lp-btn-sm"
                  onClick={() => handleShareArticle(activeArticle)}
                >
                  <Share2 size={14} /> {t('Share', 'مشاركة')}
                </button>
              </div>

              <div className="blog-reader-content">
                {(lang === 'ar' ? activeArticle.paragraphsAr : activeArticle.paragraphsEn).map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="blog-reader-takeaways">
                <h4>
                  <Tag size={15} /> {t('Key Takeaways', 'أهم الخلاصات العملية')}
                </h4>
                <ul>
                  {(lang === 'ar' ? activeArticle.takeawaysAr : activeArticle.takeawaysEn).map((tip) => (
                    <li key={tip}>
                      <CheckCircle2 size={15} /> <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="blog-reader-course-cta">
                <div className="blog-reader-course-left">
                  <span className="blog-reader-course-icon">
                    <GraduationCap size={20} />
                  </span>
                  <div>
                    <span>{t('RECOMMENDED COURSE', 'دورة مقترحة لهذا الموضوع')}</span>
                    <strong>
                      {lang === 'ar' ? activeArticle.relatedCourseTitleAr : activeArticle.relatedCourseTitleEn}
                    </strong>
                  </div>
                </div>
                <Link
                  to={`/courses/${activeArticle.relatedCourseSlug}`}
                  className="btn btn-primary lp-btn-sm"
                  onClick={() => setActiveArticle(null)}
                >
                  {t('View Course', 'عرض الدورة')} <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
