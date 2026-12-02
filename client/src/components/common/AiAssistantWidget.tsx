import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  courses?: Array<{ slug: string; titleEn: string; titleAr: string }>;
}

export const AiAssistantWidget: React.FC = () => {
  const { lang, t } = usePlatform();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text:
        lang === 'ar'
          ? 'مرحباً! أنا مساعد كودلي الذكي. كيف يمكنني مساعدتك اليوم في الدورات أو الشهادات أو خطة التعلم؟'
          : 'Hi! I am the CODLY AI Learning Assistant. Ask me about courses, QR certificates, pricing, or Saudi PDPL/NELC compliance!',
    },
  ]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const { data } = await api.post('/public/ai-assistant', { message: trimmed, language: lang });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply || t('How else can I assist you?', 'كيف يمكنني مساعدتك أيضاً؟'),
          courses: data.suggestedCourses || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: t(
            'I am currently offline, please browse our /courses catalog or contact support.',
            'المساعد غير متصل حالياً، يمكنك تصفح الدورات أو التواصل مع الدعم.'
          ),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', bottom: '20px', insetInlineEnd: '20px', zIndex: 900 }}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('Open AI Learning Assistant', 'افتح المساعد الذكي')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.15rem',
            borderRadius: '999px',
            border: 'none',
            background: 'linear-gradient(135deg, #7657FF, #25D9C3)',
            color: '#fff',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 10px 28px rgba(118,87,255,0.35)',
          }}
        >
          <Bot size={18} />
          <span>{t('AI Assistant', 'المساعد الذكي')}</span>
        </button>
      ) : (
        <div
          className="card"
          style={{
            width: 'min(360px, calc(100vw - 32px))',
            padding: '0',
            overflow: 'hidden',
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            border: '1px solid var(--border)',
          }}
        >
          <div
            style={{
              padding: '0.85rem 1rem',
              background: 'linear-gradient(135deg, #7657FF, #4338CA)',
              color: '#fff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={17} />
              <strong>{t('CODLY AI Assistant', 'مساعد كودلي الذكي')}</strong>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>

          <div style={{ padding: '0.85rem', maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '12px',
                  fontSize: '0.84rem',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-line',
                  background: m.role === 'user' ? '#7657FF' : 'var(--surface-2)',
                  color: m.role === 'user' ? '#fff' : 'var(--text)',
                }}
              >
                {m.text}
                {m.courses && m.courses.length > 0 && (
                  <div style={{ marginTop: '0.45rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    {m.courses.map((c) => (
                      <Link
                        key={c.slug}
                        to={`/courses/${c.slug}`}
                        onClick={() => setOpen(false)}
                        style={{ fontSize: '0.78rem', fontWeight: 700, color: '#25D9C3', textDecoration: 'underline' }}
                      >
                        {lang === 'ar' ? c.titleAr : c.titleEn} →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{t('Thinking...', 'جاري التفكير...')}</div>}
          </div>

          <div style={{ padding: '0 0.85rem 0.6rem', display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {[
              { en: 'Certificates QR', ar: 'الشهادات' },
              { en: 'Saudi PDPL & NELC', ar: 'حماية البيانات PDPL' },
              { en: 'Pricing', ar: 'الأسعار' },
            ].map((chip) => (
              <button
                key={chip.en}
                type="button"
                className="btn btn-outline"
                style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }}
                onClick={() => sendPrompt(lang === 'ar' ? chip.ar : chip.en)}
              >
                {lang === 'ar' ? chip.ar : chip.en}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            style={{ display: 'flex', gap: '0.45rem', padding: '0.7rem 0.85rem', borderTop: '1px solid var(--border)' }}
          >
            <input
              className="input"
              placeholder={t('Ask anything...', 'اسأل أي شيء...')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
