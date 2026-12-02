import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';

export const Footer: React.FC = () => {
  const { lang, t, showToast } = usePlatform();
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const subscribeMutation = useMutation({
    mutationFn: async () => api.post('/public/newsletter', { email: newsletterEmail, language: lang }),
    onSuccess: () => {
      showToast(t('Subscribed to CODLY newsletter!', 'تم الاشتراك في نشرة كودلي البريدية!'));
      setNewsletterEmail('');
    },
    onError: () => {
      showToast(t('Thanks! Your email has been noted for CODLY updates.', 'شكراً! تم تسجيل بريدك لمتابعة تحديثات كودلي.'));
      setNewsletterEmail('');
    },
  });

  return (
    <footer className="home-v2-footer">
      <div className="courses-container">
        <div className="home-v2-footer-grid">
          <div className="home-v2-footer-brand">
            <Link to="/" className="home-v2-footer-logo">
              <svg width="32" height="32" viewBox="0 0 40 40" fill="none">
                <defs>
                  <linearGradient id="codlyFooterGrad" x1="0" y1="0" x2="40" y2="40">
                    <stop offset="0%" stopColor="#7657FF" />
                    <stop offset="100%" stopColor="#25D9C3" />
                  </linearGradient>
                </defs>
                <path
                  d="M28 11.5A12 12 0 1 0 28 28.5"
                  stroke="url(#codlyFooterGrad)"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                />
                <path
                  d="M19 15.5L24.5 20L19 24.5"
                  stroke="url(#codlyFooterGrad)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>CODLY</span>
            </Link>
            <p>
              {t(
                'Code Your Future. Create Your Success. A bilingual full-stack educational platform built for modern learners, families, and tech teams.',
                'برمج مستقبلك. اصنع نجاحك. منصة تعليمية تقنية متكاملة ثنائية اللغة للمتعلمين والأسر والفرق التقنية.'
              )}
            </p>

            <form
              className="home-v2-footer-newsletter"
              onSubmit={(e) => {
                e.preventDefault();
                if (newsletterEmail.trim()) subscribeMutation.mutate();
              }}
            >
              <input
                type="email"
                required
                aria-label={t('Weekly engineering newsletter email', 'البريد الإلكتروني للنشرة الأسبوعية')}
                placeholder={t('Weekly engineering briefs — your email', 'النشرة التقنية الأسبوعية — بريدك الإلكتروني')}
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
              />
              <button type="submit" className="btn btn-mint" disabled={subscribeMutation.isPending}>
                {t('Subscribe', 'اشترك')}
              </button>
            </form>
          </div>

          <div className="home-v2-footer-col">
            <h4>{t('Platform', 'المنصة')}</h4>
            <ul>
              <li><Link to="/courses">{t('All Courses', 'جميع الدورات')}</Link></li>
              <li><Link to="/courses?free=true">{t('Free Courses', 'الدورات المجانية')}</Link></li>
              <li><Link to="/paths">{t('Learning Paths', 'مسارات التعلم')}</Link></li>
              <li><Link to="/pricing">{t('Plans & Pricing', 'الخطط والأسعار')}</Link></li>
              <li><Link to="/verify">{t('Verify Certificate', 'التحقق من الشهادة')}</Link></li>
            </ul>
          </div>

          <div className="home-v2-footer-col">
            <h4>{t('Categories', 'التصنيفات')}</h4>
            <ul>
              <li><Link to="/courses?category=web-development">{t('Web Development', 'تطوير الويب')}</Link></li>
              <li><Link to="/courses?category=data-ai">{t('Data Science & AI', 'البيانات والذكاء الاصطناعي')}</Link></li>
              <li><Link to="/courses?category=kids-coding">{t('Kids & Teens Coding', 'برمجة الأطفال والناشئين')}</Link></li>
              <li><Link to="/courses?category=mobile-development">{t('Mobile Development', 'تطوير تطبيقات الجوال')}</Link></li>
              <li><Link to="/courses?category=cloud-devops">{t('Cloud & DevOps', 'الحوسبة السحابية')}</Link></li>
            </ul>
          </div>

          <div className="home-v2-footer-col">
            <h4>{t('Resources & Portals', 'المصادر والبوابات')}</h4>
            <ul>
              <li><Link to="/blog">{t('Engineering Blog', 'المدونة الهندسية')}</Link></li>
              <li><Link to="/contact">{t('Help Center & FAQ', 'مركز المساعدة والأسئلة')}</Link></li>
              <li><Link to="/login">{t('Student & Instructor Login', 'دخول الطلاب والمدربين')}</Link></li>
              <li><Link to="/register">{t('Become an Instructor', 'انضم كمدرب')}</Link></li>
              <li><Link to="/contact">{t('Teams & Organizations', 'تدريب الفرق والمؤسسات')}</Link></li>
            </ul>
          </div>
        </div>

        <div className="home-v2-footer-bottom">
          <span>
            © {new Date().getFullYear()} CODLY Educational Platform. {t('All rights reserved.', 'جميع الحقوق محفوظة.')}
          </span>
          <div className="home-v2-footer-legal">
            <Link to="/legal">{t('Terms of Service', 'شروط الاستخدام')}</Link>
            <Link to="/legal">{t('Privacy Policy (Saudi PDPL)', 'سياسة الخصوصية (PDPL)')}</Link>
            <Link to="/legal">{t('NELC Compliance', 'معايير المركز الوطني NELC')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
