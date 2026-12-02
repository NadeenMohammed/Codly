import React from 'react';
import { ShieldCheck, Lock, FileCheck2, Globe } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';

export const LegalCompliancePage: React.FC = () => {
  const { t } = usePlatform();

  return (
    <div className="container" style={{ padding: '3rem 1.25rem', maxWidth: '920px' }}>
      <div className="card" style={{ padding: '2rem', marginBottom: '1.5rem' }}>
        <span className="badge badge-mint" style={{ marginBottom: '0.75rem' }}>
          <ShieldCheck size={14} /> {t('SAUDI PDPL & NELC COMPLIANCE', 'الامتثال لنظام PDPL السعودي ومعايير NELC')}
        </span>
        <h1 style={{ margin: '0.35rem 0 0.75rem' }}>
          {t('Privacy Policy, Terms of Use & Security Compliance', 'سياسة الخصوصية، شروط الاستخدام، والأمان والامتثال')}
        </h1>
        <p style={{ color: 'var(--muted)', lineHeight: 1.7 }}>
          {t(
            'CODLY Professional LMS is engineered for Saudi and regional academies, training centers, and universities with full alignment to Saudi Personal Data Protection Law (PDPL) and National eLearning Center (NELC) standards.',
            'تم تصميم منصة كودلي التعليمية الاحترافية للأكاديميات ومراكز التدريب والجامعات في المملكة العربية السعودية والمنطقة وفق متطلبات نظام حماية البيانات الشخصية السعودي (PDPL) ومعايير المركز الوطني للتعليم الإلكتروني (NELC).'
          )}
        </p>
      </div>

      <div className="grid-2" style={{ gap: '1.25rem' }}>
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={18} color="#7657FF" /> {t('Saudi PDPL Data Protection', 'حماية البيانات الشخصية (PDPL)')}
          </h3>
          <ul style={{ color: 'var(--muted)', lineHeight: 1.8, paddingInlineStart: '1.2rem' }}>
            <li>{t('Passwords hashed with bcrypt (12 rounds) and tokens hashed with SHA-256.', 'تشفير كلمات المرور ورموز الجلسات بأعلى معايير الأمان.')}</li>
            <li>{t('Data portability: learners can export their full personal record as JSON anytime.', 'إتاحة تصدير البيانات الشخصية للمستخدمين بصيغة JSON في أي وقت.')}</li>
            <li>{t('Explicit consent for WhatsApp and promotional communications.', 'موافقة صريحة لتلقي إشعارات الواتساب والرسائل الترويجية.')}</li>
            <li>{t('Full Audit Logs tracking every sensitive action across the academy.', 'سجل عمليات (Activity Logs) شامل لكافة الإجراءات الحساسة.')}</li>
          </ul>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileCheck2 size={18} color="#25D9C3" /> {t('NELC & Content Protection', 'معايير المركز الوطني وحماية المحتوى')}
          </h3>
          <ul style={{ color: 'var(--muted)', lineHeight: 1.8, paddingInlineStart: '1.2rem' }}>
            <li>{t('Two-Factor Authentication (TOTP 2FA) & active device session revocation.', 'المصادقة الثنائية (2FA) وإدارة الأجهزة والجلسات النشطة.')}</li>
            <li>{t('Attendance tracking, proctored quiz scores, and QR-verified certificates.', 'تتبع الحضور والاختبارات وإصدار شهادات موثقة برمز QR.')}</li>
            <li>{t('Video stream protection: download disabled, context-menu blocked, and learner watermark.', 'حماية الفيديوهات من التحميل غير المصرح به مع علامة مائية باسم المتعلم.')}</li>
            <li>{t('Automated encrypted-ready database backups & retention controls.', 'نسخ احتياطي تلقائي وقابل للتصدير الفوري من لوحة الإدارة.')}</li>
          </ul>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.25rem' }}>
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Globe size={18} /> {t('Terms of Use', 'شروط الاستخدام')}
        </h3>
        <p style={{ color: 'var(--muted)', lineHeight: 1.7, marginBottom: 0 }}>
          {t(
            'Course videos, PDFs, assessments, and certificates issued on CODLY are licensed strictly for the enrolled learner. Unauthorized redistribution, screen-scraping, or credential sharing is prohibited and monitored through active session & audit controls.',
            'جميع الفيديوهات والملفات والاختبارات والشهادات الصادرة عبر منصة كودلي مرخصة حصرياً للطالب المسجل، ويُمنع إعادة توزيعها أو مشاركة الحسابات، ويتم رصد الجلسات والأنشطة لضمان الجودة والامتثال.'
          )}
        </p>
      </div>
    </div>
  );
};
