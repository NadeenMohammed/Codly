import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  FileText,
  Loader2,
  MessageSquare,
  Minus,
  Paperclip,
  Search,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { usePlatform } from '../../context/PlatformContext';

type DmPeer = {
  id: string;
  email: string;
  role: string;
  isOnline?: boolean;
  profile?: {
    displayName?: string;
    fullName?: string;
    avatarUrl?: string;
  } | null;
};

type DmMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  attachmentUrl?: string | null;
  readAt?: string | null;
  createdAt: string;
  sender?: {
    id: string;
    role: string;
    profile?: { displayName?: string; fullName?: string; avatarUrl?: string | null } | null;
  };
};

type DmContact = {
  id: string;
  email: string;
  role: string;
  isOnline?: boolean;
  profile?: {
    displayName?: string;
    fullName?: string;
    avatarUrl?: string;
  } | null;
  courseId: string;
  course: { id: string; titleEn: string; titleAr: string };
};

type DmConversation = {
  id: string;
  instructorId: string;
  studentId: string;
  courseId?: string | null;
  subject?: string | null;
  lastMessageAt: string;
  course?: { id: string; titleEn: string; titleAr: string } | null;
  peer: DmPeer;
  lastMessage?: DmMessage | null;
  unreadCount: number;
};

const MAX_ATTACHMENT_BYTES = 100 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const getInitials = (name?: string, email?: string) => {
  const src = (name || email || 'U').trim();
  const parts = src.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return src.slice(0, 2).toUpperCase();
};

const formatRelativeTime = (iso: string, lang: 'en' | 'ar') => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return lang === 'ar' ? 'الآن' : 'Now';
  if (diffMin < 60) return lang === 'ar' ? `${diffMin} د` : `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === 'ar' ? `${diffHr} س` : `${diffHr}h`;
  return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
};

const getDayLabel = (iso: string, lang: 'en' | 'ar') => {
  const d = new Date(iso);
  const now = new Date();
  const todayKey = now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === todayKey) return lang === 'ar' ? 'اليوم' : 'Today';
  if (d.toDateString() === yesterday.toDateString()) return lang === 'ar' ? 'أمس' : 'Yesterday';
  return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
};

export const DirectChatWidget: React.FC = () => {
  const {
    user,
    lang,
    t,
    showToast,
    chatOpen,
    chatMinimized,
    activeChatId,
    chatSoundEnabled,
    typingConversations,
    setChatOpen,
    setChatMinimized,
    setActiveChatId,
    setChatSoundEnabled,
    openDirectChat,
    emitTyping,
  } = usePlatform();

  const queryClient = useQueryClient();
  const isAllowedRole =
    user?.role === 'STUDENT' || user?.role === 'INSTRUCTOR' || user?.role === 'TEACHING_ASSISTANT';

  const [searchTerm, setSearchTerm] = useState('');
  const [composerText, setComposerText] = useState('');
  const [subjectText, setSubjectText] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<string | null>(null);
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [olderMessages, setOlderMessages] = useState<DmMessage[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Unread badge query
  const { data: unreadData } = useQuery<{ unreadCount: number }>({
    queryKey: ['dm-unread-count'],
    queryFn: async () => (await api.get('/messages/unread-count')).data,
    enabled: Boolean(user && isAllowedRole),
    refetchInterval: 30000,
  });

  // Conversation list & eligible contacts query
  const { data: convData, isLoading: convLoading } = useQuery<{
    conversations: DmConversation[];
    contacts?: DmContact[];
  }>({
    queryKey: ['dm-conversations', searchTerm],
    queryFn: async () =>
      (await api.get('/messages/conversations', { params: searchTerm ? { q: searchTerm } : undefined })).data,
    enabled: Boolean(user && isAllowedRole && chatOpen),
    refetchInterval: chatOpen ? 10000 : false,
  });

  const conversations = convData?.conversations ?? [];
  const contacts = convData?.contacts ?? [];
  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeChatId) || null,
    [conversations, activeChatId]
  );

  // Latest messages for active conversation
  const { data: msgData, isLoading: msgLoading } = useQuery<{
    messages: DmMessage[];
    nextCursor: string | null;
    hasMore: boolean;
  }>({
    queryKey: ['dm-messages', activeChatId],
    queryFn: async () =>
      (await api.get(`/messages/conversations/${activeChatId}/messages`, { params: { limit: 30 } })).data,
    enabled: Boolean(user && isAllowedRole && chatOpen && !chatMinimized && activeChatId),
    refetchInterval: chatOpen && !chatMinimized && activeChatId ? 8000 : false,
  });

  useEffect(() => {
    setOlderMessages([]);
    setNextCursor(msgData?.nextCursor ?? null);
    setHasMore(Boolean(msgData?.hasMore));
  }, [activeChatId, msgData?.nextCursor, msgData?.hasMore]);

  const combinedMessages = useMemo(() => {
    const latest = msgData?.messages ?? [];
    const map = new Map<string, DmMessage>();
    for (const m of [...olderMessages, ...latest]) {
      map.set(m.id, m);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [olderMessages, msgData?.messages]);

  // Mark conversation as read when active and visible
  useEffect(() => {
    if (!chatOpen || chatMinimized || !activeChatId || !user) return;
    const hasUnreadFromPeer = combinedMessages.some(
      (m) => m.senderId !== user.id && !m.readAt
    );
    const convUnread = (activeConversation?.unreadCount ?? 0) > 0;
    if (hasUnreadFromPeer || convUnread) {
      api
        .patch(`/messages/conversations/${activeChatId}/read`)
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ['dm-unread-count'] });
          queryClient.invalidateQueries({ queryKey: ['dm-conversations'] });
          queryClient.invalidateQueries({ queryKey: ['dm-messages', activeChatId] });
        })
        .catch(() => {});
    }
  }, [chatOpen, chatMinimized, activeChatId, combinedMessages.length, activeConversation?.unreadCount, user?.id]);

  // Auto-scroll to bottom when latest messages update
  useEffect(() => {
    if (chatOpen && !chatMinimized && activeChatId) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatOpen, chatMinimized, activeChatId, combinedMessages.length]);

  const sendMutation = useMutation({
    mutationFn: async (payload: { body: string; attachmentUrl?: string | null }) => {
      if (!activeChatId) throw new Error('No active conversation');
      const { data } = await api.post(`/messages/conversations/${activeChatId}/messages`, payload);
      return data;
    },
    onMutate: async (payload) => {
      if (!activeChatId || !user) return;
      const cid = activeChatId;
      await queryClient.cancelQueries({ queryKey: ['dm-messages', cid] });
      const prevMessages = queryClient.getQueryData(['dm-messages', cid]);
      const optimisticMsg: DmMessage = {
        id: `temp-${Date.now()}`,
        conversationId: cid,
        senderId: user.id,
        body: payload.body,
        attachmentUrl: payload.attachmentUrl ?? null,
        readAt: null,
        createdAt: new Date().toISOString(),
        sender: {
          id: user.id,
          role: user.role,
          profile: user.profile ? { displayName: user.profile.displayName, avatarUrl: user.profile.avatarUrl } : null,
        },
      };
      queryClient.setQueryData(['dm-messages', cid], (old: any) => ({
        ...(old || { nextCursor: null, hasMore: false }),
        messages: [...(old?.messages || []), optimisticMsg],
      }));
      setComposerText('');
      setAttachmentDataUrl(null);
      setAttachmentName(null);
      emitTyping(cid, false);
      return { prevMessages, cid, payload };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dm-messages', activeChatId] });
      queryClient.invalidateQueries({ queryKey: ['dm-conversations'] });
    },
    onError: (err: any, _vars, ctx) => {
      if (ctx?.prevMessages && ctx?.cid) {
        queryClient.setQueryData(['dm-messages', ctx.cid], ctx.prevMessages);
      }
      if (ctx?.payload?.body) setComposerText(ctx.payload.body);
      showToast(err?.response?.data?.message || t('Failed to send message', 'فشل إرسال الرسالة'));
    },
  });

  if (!user || !isAllowedRole) return null;

  const totalUnread = unreadData?.unreadCount ?? 0;

  const handleLoadOlder = async () => {
    if (!activeChatId || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const { data } = await api.get(`/messages/conversations/${activeChatId}/messages`, {
        params: { cursor: nextCursor, limit: 30 },
      });
      setOlderMessages((prev) => [...(data.messages || []), ...prev]);
      setNextCursor(data.nextCursor ?? null);
      setHasMore(Boolean(data.hasMore));
    } catch {
      showToast(t('Could not load older messages', 'تعذر تحميل الرسائل الأقدم'));
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!ALLOWED_MIME.has(file.type)) {
      showToast(t('Only JPG, PNG, WebP, or PDF files are allowed.', 'يُسمح فقط بملفات JPG أو PNG أو WebP أو PDF.'));
      return;
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      showToast(t('Attachment must be 100 MB or smaller.', 'يجب ألا يتجاوز حجم المرفق 100 ميجابايت.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentDataUrl(reader.result);
        setAttachmentName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSend = () => {
    const trimmed = composerText.trim();
    if ((!trimmed && !attachmentDataUrl) || sendMutation.isPending) return;
    const bodyToSend =
      trimmed ||
      (attachmentName ? `[${t('Attachment', 'مرفق')}: ${attachmentName}]` : t('Attachment', 'مرفق'));
    const fullBody =
      combinedMessages.length === 0 && subjectText.trim()
        ? `${subjectText.trim()}\n\n${bodyToSend}`
        : bodyToSend;
    sendMutation.mutate({
      body: fullBody.slice(0, 2000),
      ...(attachmentDataUrl ? { attachmentUrl: attachmentDataUrl } : {}),
    });
    setSubjectText('');
  };

  const handleComposerChange = (value: string) => {
    setComposerText(value);
    if (!activeChatId) return;
    emitTyping(activeChatId, value.trim().length > 0);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitTyping(activeChatId, false);
    }, 2000);
  };

  return (
    <>
      <style>{`
        @media (max-width: 639px) {
          .codly-dm-panel {
            inset: 0 !important;
            width: 100vw !important;
            height: 100dvh !important;
            max-height: 100dvh !important;
            border-radius: 0 !important;
          }
        }
      `}</style>

      {/* Floating Messenger Button */}
      {(!chatOpen || chatMinimized) && (
        <button
          type="button"
          aria-label={t('Direct Messages', 'الرسائل المباشرة')}
          onClick={() => {
            setChatOpen(true);
            setChatMinimized(false);
          }}
          style={{
            position: 'fixed',
            bottom: '76px',
            insetInlineEnd: '20px',
            zIndex: 910,
            width: '52px',
            height: '52px',
            borderRadius: '999px',
            border: 'none',
            background: 'linear-gradient(135deg, #7657FF 0%, #25D9C3 100%)',
            color: '#FFFFFF',
            boxShadow: '0 10px 26px rgba(118, 87, 255, 0.36)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <MessageSquare size={22} />
          {totalUnread > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-4px',
                insetInlineEnd: '-4px',
                minWidth: '20px',
                height: '20px',
                padding: '0 5px',
                borderRadius: '999px',
                background: '#EF4444',
                color: '#FFFFFF',
                fontSize: '0.72rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid var(--surface)',
              }}
            >
              {totalUnread > 9 ? '9+' : totalUnread}
            </span>
          )}
        </button>
      )}

      {/* Floating Messenger Panel */}
      {chatOpen && !chatMinimized && (
        <div
          className="codly-dm-panel"
          style={{
            position: 'fixed',
            bottom: '76px',
            insetInlineEnd: '20px',
            zIndex: 920,
            width: '370px',
            height: '540px',
            maxHeight: 'calc(100vh - 96px)',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '18px',
            boxShadow: '0 20px 48px rgba(15, 23, 42, 0.24)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '0.75rem 0.9rem',
              borderBottom: '1px solid var(--border)',
              background: 'linear-gradient(135deg, rgba(118,87,255,0.12), rgba(37,217,195,0.10))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            {activeChatId ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', minWidth: 0, flex: 1 }}>
                <button
                  type="button"
                  aria-label={t('Back to conversations', 'العودة إلى المحادثات')}
                  onClick={() => setActiveChatId(null)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text)',
                    cursor: 'pointer',
                    padding: '0.2rem',
                    display: 'flex',
                  }}
                >
                  {lang === 'ar' ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}
                </button>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  {activeConversation?.peer?.profile?.avatarUrl ? (
                    <img
                      src={activeConversation.peer.profile.avatarUrl}
                      alt={activeConversation.peer.profile?.displayName || activeConversation.peer.profile?.fullName || 'Peer'}
                      style={{ width: '34px', height: '34px', borderRadius: '999px', objectFit: 'cover' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '999px',
                        background: 'var(--brand)',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                      }}
                    >
                      {getInitials(
                        activeConversation?.peer?.profile?.displayName || activeConversation?.peer?.profile?.fullName,
                        activeConversation?.peer?.email
                      )}
                    </div>
                  )}
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      insetInlineEnd: 0,
                      width: '10px',
                      height: '10px',
                      borderRadius: '999px',
                      background: activeConversation?.peer?.isOnline ? '#22C55E' : '#94A3B8',
                      border: '2px solid var(--surface)',
                    }}
                  />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {activeConversation?.peer?.profile?.displayName ||
                      activeConversation?.peer?.profile?.fullName ||
                      activeConversation?.peer?.email ||
                      t('Direct Chat', 'محادثة مباشرة')}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                    {typingConversations[activeChatId]
                      ? t('Typing...', 'يكتب الآن...')
                      : activeConversation?.peer?.isOnline
                      ? t('Online', 'متصل الآن')
                      : t('Offline', 'غير متصل')}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MessageSquare size={18} color="#7657FF" />
                <strong style={{ fontSize: '0.95rem' }}>{t('Messages', 'الرسائل')}</strong>
                {totalUnread > 0 && (
                  <span className="pill" style={{ fontSize: '0.72rem', padding: '0.1rem 0.45rem' }}>
                    {totalUnread}
                  </span>
                )}
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <button
                type="button"
                title={chatSoundEnabled ? t('Mute notification sound', 'كتم صوت التنبيه') : t('Enable sound', 'تفعيل الصوت')}
                onClick={() => setChatSoundEnabled(!chatSoundEnabled)}
                style={{ border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', padding: '0.25rem' }}
              >
                {chatSoundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button
                type="button"
                title={t('Minimize', 'تصغير')}
                onClick={() => setChatMinimized(true)}
                style={{ border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', padding: '0.25rem' }}
              >
                <Minus size={16} />
              </button>
              <button
                type="button"
                title={t('Close', 'إغلاق')}
                onClick={() => setChatOpen(false)}
                style={{ border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', padding: '0.25rem' }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Conversation List View */}
          {!activeChatId && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <div style={{ padding: '0.65rem 0.85rem', borderBottom: '1px solid var(--border)' }}>
                <div style={{ position: 'relative' }}>
                  <Search
                    size={15}
                    style={{
                      position: 'absolute',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      insetInlineStart: '0.7rem',
                      color: 'var(--muted)',
                    }}
                  />
                  <input
                    className="input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('Search conversations...', 'ابحث في المحادثات...')}
                    style={{ paddingInlineStart: '2.1rem', fontSize: '0.85rem', width: '100%' }}
                  />
                </div>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '0.45rem' }}>
                {convLoading ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted)' }}>
                    <Loader2 size={20} className="spin" />
                  </div>
                ) : conversations.length === 0 && contacts.length === 0 ? (
                  <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.88rem' }}>
                    {searchTerm.trim()
                      ? t('No matching students or instructors found', 'لم يتم العثور على طلاب أو مدرسين مطابقين')
                      : t('No messages yet', 'لا توجد رسائل بعد')}
                  </div>
                ) : (
                  <>
                    {conversations.map((conv) => {
                      const peerName = conv.peer?.profile?.displayName || conv.peer?.profile?.fullName || conv.peer?.email;
                      const courseTitle = conv.course ? (lang === 'ar' ? conv.course.titleAr : conv.course.titleEn) : null;
                      return (
                        <button
                          key={conv.id}
                          type="button"
                          onClick={() => setActiveChatId(conv.id)}
                          style={{
                            width: '100%',
                            textAlign: 'start',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.65rem',
                            padding: '0.65rem 0.7rem',
                            borderRadius: '12px',
                            border: 'none',
                            background: conv.unreadCount > 0 ? 'rgba(118, 87, 255, 0.08)' : 'transparent',
                            color: 'var(--text)',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ position: 'relative', flexShrink: 0 }}>
                            {conv.peer?.profile?.avatarUrl ? (
                              <img
                                src={conv.peer.profile.avatarUrl}
                                alt={peerName}
                                style={{ width: '40px', height: '40px', borderRadius: '999px', objectFit: 'cover' }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: '40px',
                                  height: '40px',
                                  borderRadius: '999px',
                                  background: 'var(--brand)',
                                  color: '#fff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '0.82rem',
                                  fontWeight: 700,
                                }}
                              >
                                {getInitials(conv.peer?.profile?.displayName || conv.peer?.profile?.fullName, conv.peer?.email)}
                              </div>
                            )}
                            <span
                              style={{
                                position: 'absolute',
                                bottom: 0,
                                insetInlineEnd: 0,
                                width: '10px',
                                height: '10px',
                                borderRadius: '999px',
                                background: conv.peer?.isOnline ? '#22C55E' : '#94A3B8',
                                border: '2px solid var(--surface)',
                              }}
                            />
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                              <span
                                style={{
                                  fontWeight: conv.unreadCount > 0 ? 800 : 600,
                                  fontSize: '0.88rem',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {peerName}
                              </span>
                              <span style={{ fontSize: '0.72rem', color: 'var(--muted)', flexShrink: 0 }}>
                                {formatRelativeTime(conv.lastMessageAt, lang)}
                              </span>
                            </div>
                            {courseTitle && (
                              <div
                                style={{
                                  fontSize: '0.72rem',
                                  color: 'var(--muted)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {courseTitle}
                              </div>
                            )}
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '0.4rem',
                                marginTop: '0.12rem',
                              }}
                            >
                              <span
                                style={{
                                  fontSize: '0.78rem',
                                  color: conv.unreadCount > 0 ? 'var(--text)' : 'var(--muted)',
                                  fontWeight: conv.unreadCount > 0 ? 600 : 400,
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {conv.lastMessage?.body || t('No messages yet', 'لا توجد رسائل بعد')}
                              </span>
                              {conv.unreadCount > 0 && (
                                <span
                                  style={{
                                    minWidth: '18px',
                                    height: '18px',
                                    padding: '0 5px',
                                    borderRadius: '999px',
                                    background: '#7657FF',
                                    color: '#fff',
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  {conv.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    {contacts.length > 0 && (
                      <div style={{ marginTop: conversations.length > 0 ? '0.6rem' : 0 }}>
                        <div
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: 'var(--muted)',
                            textTransform: 'uppercase',
                            padding: '0.35rem 0.65rem',
                          }}
                        >
                          {t('Available Contacts', 'جهات الاتصال المتاحة')}
                        </div>
                        {contacts.map((contact) => {
                          const contactName =
                            contact.profile?.displayName || contact.profile?.fullName || contact.email;
                          const courseTitle = lang === 'ar' ? contact.course?.titleAr : contact.course?.titleEn;
                          return (
                            <button
                              key={contact.id}
                              type="button"
                              onClick={() =>
                                openDirectChat({
                                  participantId: contact.id,
                                  courseId: contact.courseId,
                                })
                              }
                              style={{
                                width: '100%',
                                textAlign: 'start',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.65rem',
                                padding: '0.58rem 0.7rem',
                                borderRadius: '12px',
                                border: 'none',
                                background: 'transparent',
                                color: 'var(--text)',
                                cursor: 'pointer',
                              }}
                            >
                              <div style={{ position: 'relative', flexShrink: 0 }}>
                                {contact.profile?.avatarUrl ? (
                                  <img
                                    src={contact.profile.avatarUrl}
                                    alt={contactName}
                                    style={{ width: '36px', height: '36px', borderRadius: '999px', objectFit: 'cover' }}
                                  />
                                ) : (
                                  <div
                                    style={{
                                      width: '36px',
                                      height: '36px',
                                      borderRadius: '999px',
                                      background: 'rgba(118,87,255,0.18)',
                                      color: 'var(--brand)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '0.78rem',
                                      fontWeight: 700,
                                    }}
                                  >
                                    {getInitials(contact.profile?.displayName || contact.profile?.fullName, contact.email)}
                                  </div>
                                )}
                                <span
                                  style={{
                                    position: 'absolute',
                                    bottom: 0,
                                    insetInlineEnd: 0,
                                    width: '9px',
                                    height: '9px',
                                    borderRadius: '999px',
                                    background: contact.isOnline ? '#22C55E' : '#94A3B8',
                                    border: '2px solid var(--surface)',
                                  }}
                                />
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div
                                  style={{
                                    fontWeight: 600,
                                    fontSize: '0.86rem',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {contactName}
                                </div>
                                <div
                                  style={{
                                    fontSize: '0.72rem',
                                    color: 'var(--muted)',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {courseTitle || t('Start private chat', 'بدء محادثة خاصة')}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* Active Thread View */}
          {activeChatId && (
            <>
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '0.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                {hasMore && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleLoadOlder}
                    disabled={loadingOlder}
                    style={{ alignSelf: 'center', fontSize: '0.76rem' }}
                  >
                    {loadingOlder ? t('Loading...', 'جاري التحميل...') : t('Load older messages', 'تحميل رسائل أقدم')}
                  </button>
                )}

                {msgLoading ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted)' }}>
                    <Loader2 size={20} className="spin" />
                  </div>
                ) : combinedMessages.length === 0 ? (
                  <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.86rem' }}>
                    {t('Start your private conversation below.', 'ابدأ محادثتك الخاصة أدناه.')}
                  </div>
                ) : (
                  combinedMessages.map((m, idx) => {
                    const prev = idx > 0 ? combinedMessages[idx - 1] : null;
                    const dayLabel = getDayLabel(m.createdAt, lang);
                    const prevDayLabel = prev ? getDayLabel(prev.createdAt, lang) : null;
                    const showDay = dayLabel !== prevDayLabel;

                    const senderRole = m.sender?.role;
                    const isInstructorMsg =
                      senderRole === 'INSTRUCTOR' ||
                      senderRole === 'TEACHING_ASSISTANT' ||
                      m.senderId === activeConversation?.instructorId;
                    const isOwn = m.senderId === user.id;
                    const isImageAttachment = Boolean(
                      m.attachmentUrl &&
                        (m.attachmentUrl.startsWith('data:image/') ||
                          /\.(png|jpe?g|webp|gif)(\?|$)/i.test(m.attachmentUrl))
                    );

                    return (
                      <React.Fragment key={m.id}>
                        {showDay && (
                          <div
                            style={{
                              alignSelf: 'center',
                              fontSize: '0.72rem',
                              color: 'var(--muted)',
                              background: 'var(--surface-alt)',
                              padding: '0.18rem 0.65rem',
                              borderRadius: '999px',
                              margin: '0.25rem 0',
                            }}
                          >
                            {dayLabel}
                          </div>
                        )}
                        <div
                          style={{
                            alignSelf: isInstructorMsg ? 'flex-end' : 'flex-start',
                            maxWidth: '82%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: isInstructorMsg ? 'flex-end' : 'flex-start',
                          }}
                        >
                          <div
                            style={{
                              padding: '0.55rem 0.78rem',
                              borderRadius: isInstructorMsg
                                ? '14px 14px 4px 14px'
                                : '14px 14px 14px 4px',
                              background: isOwn
                                ? 'linear-gradient(135deg, #7657FF, #5B3DF5)'
                                : 'var(--surface-alt)',
                              color: isOwn ? '#FFFFFF' : 'var(--text)',
                              border: isOwn ? 'none' : '1px solid var(--border)',
                              fontSize: '0.86rem',
                              lineHeight: 1.45,
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                            }}
                          >
                            {m.body}
                            {m.attachmentUrl && (
                              <div style={{ marginTop: '0.45rem' }}>
                                {isImageAttachment ? (
                                  <a href={m.attachmentUrl} target="_blank" rel="noreferrer">
                                    <img
                                      src={m.attachmentUrl}
                                      alt={t('Attachment', 'مرفق')}
                                      style={{
                                        maxWidth: '100%',
                                        maxHeight: '160px',
                                        borderRadius: '8px',
                                        display: 'block',
                                      }}
                                    />
                                  </a>
                                ) : (
                                  <a
                                    href={m.attachmentUrl}
                                    download="attachment.pdf"
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.35rem',
                                      color: isOwn ? '#FFFFFF' : 'var(--brand)',
                                      fontSize: '0.78rem',
                                      textDecoration: 'underline',
                                    }}
                                  >
                                    <FileText size={14} /> {t('View attachment', 'عرض المرفق')}
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontSize: '0.68rem',
                              color: 'var(--muted)',
                              marginTop: '0.15rem',
                              paddingInline: '0.2rem',
                            }}
                          >
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isOwn && (
                              <span title={m.readAt ? t('Seen', 'تمت القراءة') : t('Sent', 'تم الإرسال')}>
                                {m.readAt ? (
                                  <CheckCheck size={13} color="#25D9C3" />
                                ) : (
                                  <Check size={13} />
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <div
                style={{
                  borderTop: '1px solid var(--border)',
                  padding: '0.6rem 0.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                  background: 'var(--surface)',
                }}
              >
                {combinedMessages.length === 0 && (
                  <input
                    className="input"
                    value={subjectText}
                    onChange={(e) => setSubjectText(e.target.value)}
                    placeholder={t('Optional subject...', 'الموضوع (اختياري)...')}
                    maxLength={120}
                    style={{ fontSize: '0.8rem', padding: '0.38rem 0.6rem' }}
                  />
                )}

                {attachmentName && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.3rem 0.55rem',
                      borderRadius: '8px',
                      background: 'var(--surface-alt)',
                      fontSize: '0.76rem',
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {attachmentName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachmentDataUrl(null);
                        setAttachmentName(null);
                      }}
                      style={{ border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer' }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.45rem' }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                  <button
                    type="button"
                    title={t('Attach JPG, PNG, WebP, or PDF (max 100MB)', 'إرفاق صورة أو PDF (بحد أقصى 100 ميجابايت)')}
                    onClick={() => fileInputRef.current?.click()}
                    className="btn btn-outline btn-sm"
                    style={{ padding: '0.45rem', flexShrink: 0 }}
                  >
                    <Paperclip size={16} />
                  </button>
                  <textarea
                    className="input"
                    rows={1}
                    value={composerText}
                    maxLength={2000}
                    onChange={(e) => handleComposerChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={t('Write a message...', 'اكتب رسالة...')}
                    style={{
                      flex: 1,
                      resize: 'none',
                      minHeight: '38px',
                      maxHeight: '96px',
                      fontSize: '0.86rem',
                      padding: '0.48rem 0.65rem',
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={sendMutation.isPending || (!composerText.trim() && !attachmentDataUrl)}
                    onClick={handleSend}
                    style={{ padding: '0.5rem 0.7rem', flexShrink: 0 }}
                  >
                    {sendMutation.isPending ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
                  </button>
                </div>

                {composerText.length > 1600 && (
                  <div style={{ fontSize: '0.7rem', color: 'var(--muted)', textAlign: 'end' }}>
                    {composerText.length}/2000
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};
