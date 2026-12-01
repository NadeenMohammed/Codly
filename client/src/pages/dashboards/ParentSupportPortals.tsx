import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LifeBuoy, Send, UserCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';

export const ParentDashboardPage: React.FC = () => {
  const { lang, t, showToast } = usePlatform();
  const queryClient = useQueryClient();
  const [studentEmail, setStudentEmail] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['parent-children'],
    queryFn: async () => (await api.get('/parent/children')).data,
  });

  const linkMutation = useMutation({
    mutationFn: async () => api.post('/parent/link-student', { studentEmail }),
    onSuccess: () => {
      setStudentEmail('');
      queryClient.invalidateQueries({ queryKey: ['parent-children'] });
      showToast(t('Student account linked!', 'تم ربط حساب الطالب بنجاح!'));
    },
  });

  if (isLoading) return <div className="container" style={{ padding: '2rem' }}><div className="skeleton" style={{ height: '260px' }} /></div>;

  return (
    <div className="container" style={{ padding: '2rem 1.25rem' }}>
      <h1>{t('Parent & Guardian Monitoring Portal', 'بوابة متابعة ولي الأمر')}</h1>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginTop: 0 }}>
          <UserCheck size={18} style={{ verticalAlign: 'middle' }} /> {t('Link Student Account', 'ربط حساب طالب')}
        </h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (studentEmail) linkMutation.mutate();
          }}
          style={{ display: 'flex', gap: '0.75rem', maxWidth: '520px' }}
        >
          <input
            className="input"
            type="email"
            required
            placeholder="student@codly.io"
            value={studentEmail}
            onChange={(e) => setStudentEmail(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            {t('Link Student', 'ربط الحساب')}
          </button>
        </form>
      </div>

      {(data?.children ?? []).map((link: Record<string, any>) => (
        <div key={link.id} className="card" style={{ marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0 }}>{link.student?.profile?.displayName}</h3>
              <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>{link.student?.email}</span>
            </div>
            <span className="badge badge-mint">
              {t('Streak:', 'الالتزام:')} {link.student?.profile?.streakDays ?? 0} {t('days', 'أيام')}
            </span>
          </div>

          <div className="grid-2">
            {(link.student?.enrollments ?? []).map((enr: Record<string, any>) => (
              <div key={enr.id} style={{ padding: '0.9rem', borderRadius: '10px', background: 'var(--surface-alt)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <strong>{lang === 'ar' ? enr.course.titleAr : enr.course.titleEn}</strong>
                  <span>{Math.round(enr.progressPct)}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${enr.progressPct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export const SupportDashboardPage: React.FC = () => {
  const { t, showToast } = usePlatform();
  const queryClient = useQueryClient();
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [newTicket, setNewTicket] = useState({ subject: '', category: 'TECHNICAL', message: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['support-tickets'],
    queryFn: async () => (await api.get('/support/tickets')).data,
  });

  const createTicketMutation = useMutation({
    mutationFn: async () => api.post('/support/tickets', newTicket),
    onSuccess: () => {
      setNewTicket({ subject: '', category: 'TECHNICAL', message: '' });
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      showToast(t('Support ticket created!', 'تم فتح تذكرة الدعم بنجاح!'));
    },
  });

  const replyMutation = useMutation({
    mutationFn: async ({ ticketId, status }: { ticketId: string; status: string }) =>
      api.post(`/support/tickets/${ticketId}/reply`, {
        body: replyMap[ticketId] || 'Resolved by CODLY Support.',
        status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      showToast(t('Ticket updated & user notified!', 'تم تحديث التذكرة وإشعار المستخدم!'));
    },
  });

  if (isLoading) return <div className="container" style={{ padding: '2rem' }}><div className="skeleton" style={{ height: '260px' }} /></div>;

  return (
    <div className="container" style={{ padding: '2rem 1.25rem' }}>
      <h1>
        <LifeBuoy size={24} style={{ verticalAlign: 'middle' }} /> {t('CODLY Support Desk & Ticket Center', 'مركز الدعم الفني والتذاكر')}
      </h1>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>{t('Open New Support Ticket', 'فتح تذكرة دعم جديدة')}</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createTicketMutation.mutate();
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
          >
            <input
              className="input"
              required
              placeholder={t('Ticket Subject', 'عنوان المشكلة')}
              value={newTicket.subject}
              onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
            />
            <select
              className="select"
              value={newTicket.category}
              onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
            >
              <option value="TECHNICAL">Technical Issue</option>
              <option value="BILLING">Billing & Refunds</option>
              <option value="ACCOUNT">Account & Certificates</option>
            </select>
            <textarea
              className="textarea"
              rows={3}
              required
              placeholder={t('Describe your request...', 'اشرح تفاصيل طلبك...')}
              value={newTicket.message}
              onChange={(e) => setNewTicket({ ...newTicket, message: e.target.value })}
            />
            <button type="submit" className="btn btn-primary">
              {t('Submit Ticket', 'إرسال التذكرة')}
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {(data?.tickets ?? []).map((tkt: Record<string, any>) => (
            <div key={tkt.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <strong>
                  [{tkt.ticketCode}] {tkt.subject}
                </strong>
                <span className="badge badge-purple">{tkt.status}</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: '0.75rem' }}>
                {tkt.user?.profile?.displayName} ({tkt.user?.email})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '0.85rem' }}>
                {(tkt.messages ?? []).map((m: Record<string, any>) => (
                  <div key={m.id} style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', background: 'var(--surface-alt)', fontSize: '0.86rem' }}>
                    <strong>{m.sender?.profile?.displayName}:</strong> {m.body}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  className="input"
                  placeholder={t('Write reply...', 'اكتب رداً...')}
                  value={replyMap[tkt.id] ?? ''}
                  onChange={(e) => setReplyMap({ ...replyMap, [tkt.id]: e.target.value })}
                />
                <button className="btn btn-primary" onClick={() => replyMutation.mutate({ ticketId: tkt.id, status: 'IN_PROGRESS' })}>
                  <Send size={14} />
                </button>
                <button className="btn btn-mint" onClick={() => replyMutation.mutate({ ticketId: tkt.id, status: 'RESOLVED' })}>
                  {t('Resolve', 'إغلاق')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
