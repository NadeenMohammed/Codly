import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export type RoleType =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'INSTRUCTOR'
  | 'TEACHING_ASSISTANT'
  | 'STUDENT'
  | 'PARENT'
  | 'SUPPORT_AGENT';

export interface UserSocialLinks {
  website?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  tiktok?: string;
  x?: string;
  youtube?: string;
}

export interface PlatformUser {
  id: string;
  email: string;
  role: RoleType;
  preferredLanguage: 'en' | 'ar';
  preferredTheme: 'light' | 'dark';
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  twoFactorEnabled?: boolean;
  phone?: string | null;
  whatsappOptIn?: boolean;
  profile?: {
    firstName: string;
    lastName: string;
    displayName?: string;
    headline?: string;
    avatarUrl?: string | null;
    bio?: string;
    occupation?: string;
    interests?: string[];
    links?: UserSocialLinks;
    privacy?: {
      showProfile: boolean;
      showCourses: boolean;
    };
    notificationPrefs?: {
      announcements: boolean;
      liveReminders: boolean;
      promotional: boolean;
    };
    phone?: string | null;
    learningHours?: number;
    streakDays?: number;
  };
}

export interface RegistrationResult {
  user: PlatformUser;
  pendingApproval: boolean;
}

interface PlatformContextValue {
  user: PlatformUser | null;
  loading: boolean;
  lang: 'en' | 'ar';
  theme: 'light' | 'dark';
  toastMessage: string | null;
  setLang: (l: 'en' | 'ar') => void;
  setTheme: (t: 'light' | 'dark') => void;
  t: (en: string, ar: string) => string;
  showToast: (msg: string) => void;
  login: (email: string, password: string, twoFactorCode?: string) => Promise<PlatformUser>;
  register: (payload: Record<string, string>) => Promise<RegistrationResult>;
  updateLocalProfile: (patch: Partial<NonNullable<PlatformUser['profile']>>) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  chatOpen: boolean;
  chatMinimized: boolean;
  activeChatId: string | null;
  chatSoundEnabled: boolean;
  typingConversations: Record<string, boolean>;
  setChatOpen: (open: boolean) => void;
  setChatMinimized: (min: boolean) => void;
  setActiveChatId: (id: string | null) => void;
  setChatSoundEnabled: (enabled: boolean) => void;
  openDirectChat: (opts?: { participantId?: string; courseId?: string; subject?: string; conversationId?: string }) => Promise<string | null>;
  emitTyping: (conversationId: string, isTyping: boolean) => void;
}

const DEMO_USER_STORAGE_KEY = 'codly_demo_user';
const PlatformContext = createContext<PlatformContextValue | null>(null);

function saveDemoUser(demoUser: PlatformUser) {
  try {
    sessionStorage.setItem('codly_access_token', 'codly-demo-access-token');
    sessionStorage.setItem('codly_refresh_token', 'codly-demo-refresh-token');
    sessionStorage.setItem('codly_demo_role', demoUser.role);
    sessionStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(demoUser));
  } catch {
    // ignore storage errors
  }
}

function readDemoUser(): PlatformUser | null {
  try {
    const raw = sessionStorage.getItem(DEMO_USER_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PlatformUser;
  } catch {
    // ignore parse errors
  }
  const role = (sessionStorage.getItem('codly_demo_role') as RoleType) || 'STUDENT';
  return {
    id: `demo-${role.toLowerCase()}`,
    email: role === 'INSTRUCTOR' ? 'instructor@codly.io' : 'student@codly.io',
    role,
    preferredLanguage: 'en',
    preferredTheme: 'light',
    profile: {
      firstName: role === 'INSTRUCTOR' ? 'Omar' : 'Ziad',
      lastName: role === 'INSTRUCTOR' ? 'Khaled' : 'Mahmoud',
      displayName: role === 'INSTRUCTOR' ? 'Omar Khaled' : 'Ziad Mahmoud',
      learningHours: 28.5,
      streakDays: 9,
    },
  };
}

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<PlatformUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLangState] = useState<'en' | 'ar'>('en');
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMinimized, setChatMinimized] = useState(false);
  const [activeChatId, setActiveChatIdState] = useState<string | null>(() => {
    try { return sessionStorage.getItem('codly_last_dm_id'); } catch { return null; }
  });
  const [chatSoundEnabled, setChatSoundEnabledState] = useState<boolean>(() => {
    try { return localStorage.getItem('codly_dm_sound') !== '0'; } catch { return true; }
  });
  const [typingConversations, setTypingConversations] = useState<Record<string, boolean>>({});
  const socketRef = useRef<Socket | null>(null);
  const typingTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const queryClient = useQueryClient();

  const setActiveChatId = (id: string | null) => {
    setActiveChatIdState(id);
    try {
      if (id) sessionStorage.setItem('codly_last_dm_id', id);
      else sessionStorage.removeItem('codly_last_dm_id');
    } catch {}
  };

  const setChatSoundEnabled = (enabled: boolean) => {
    setChatSoundEnabledState(enabled);
    try { localStorage.setItem('codly_dm_sound', enabled ? '1' : '0'); } catch {}
  };

  const playNotificationChime = () => {
    if (!chatSoundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.19);
    } catch {}
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4200);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const refreshUser = async () => {
    const token = sessionStorage.getItem('codly_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    if (token === 'codly-demo-access-token') {
      sessionStorage.removeItem('codly_access_token');
      sessionStorage.removeItem('codly_refresh_token');
      sessionStorage.removeItem(DEMO_USER_STORAGE_KEY);
      sessionStorage.removeItem('codly_demo_role');
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      if (data.user?.preferredLanguage) setLangState(data.user.preferredLanguage);
      if (data.user?.preferredTheme) setThemeState(data.user.preferredTheme);
    } catch {
      sessionStorage.removeItem('codly_access_token');
      sessionStorage.removeItem('codly_refresh_token');
      sessionStorage.removeItem(DEMO_USER_STORAGE_KEY);
      sessionStorage.removeItem('codly_demo_role');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  // Real-time Socket.IO cross-dashboard & public catalog sync
  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_URL;
    if (!apiBase && window.location.hostname.endsWith('.vercel.app')) {
      return;
    }

    const rawToken = sessionStorage.getItem('codly_access_token');
    const token = rawToken && rawToken !== 'codly-demo-access-token' ? rawToken : undefined;

    const socket = io(apiBase || window.location.origin, {
      path: '/socket.io',
      transports: ['websocket'],
      ...(token ? { auth: { token } } : {}),
    });
    socketRef.current = socket;

    if (user && token) {
      socket.on('notification:new', (notif) => {
        showToast(lang === 'ar' ? notif.titleAr : notif.titleEn);
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      });

      socket.on('dm:message', (payload: { conversationId: string; message: any }) => {
        queryClient.invalidateQueries({ queryKey: ['dm-conversations'] });
        queryClient.invalidateQueries({ queryKey: ['dm-unread-count'] });
        queryClient.invalidateQueries({ queryKey: ['dm-messages', payload.conversationId] });
        if (payload.message?.senderId !== user.id) {
          playNotificationChime();
        }
      });

      socket.on('dm:read', (payload: { conversationId: string }) => {
        queryClient.invalidateQueries({ queryKey: ['dm-messages', payload.conversationId] });
        queryClient.invalidateQueries({ queryKey: ['dm-conversations'] });
        queryClient.invalidateQueries({ queryKey: ['dm-unread-count'] });
      });

      socket.on('dm:typing', (payload: { conversationId: string; isTyping: boolean }) => {
        const cid = payload.conversationId;
        if (typingTimersRef.current[cid]) clearTimeout(typingTimersRef.current[cid]);
        setTypingConversations((prev) => ({ ...prev, [cid]: Boolean(payload.isTyping) }));
        if (payload.isTyping) {
          typingTimersRef.current[cid] = setTimeout(() => {
            setTypingConversations((prev) => ({ ...prev, [cid]: false }));
          }, 3000);
        }
      });
    }

    socket.on('catalog:updated', () => {
      queryClient.invalidateQueries({ queryKey: ['public-home'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses-all'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['instructor-dashboard'] });
    });

    socket.on('platform:accounts_updated', () => {
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['admin-accounts'] });
    });

    return () => {
      socketRef.current = null;
      socket.disconnect();
    };
  }, [user, lang, queryClient]);

  const setLang = (l: 'en' | 'ar') => {
    setLangState(l);
    if (user && sessionStorage.getItem('codly_access_token')) {
      api.patch('/auth/profile', { preferredLanguage: l }).catch(() => {});
    }
  };

  const setTheme = (th: 'light' | 'dark') => {
    setThemeState(th);
    if (user && sessionStorage.getItem('codly_access_token')) {
      api.patch('/auth/profile', { preferredTheme: th }).catch(() => {});
    }
  };

  const updateLocalProfile = (patch: Partial<NonNullable<PlatformUser['profile']>>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const nextFirst = patch.firstName ?? prev.profile?.firstName ?? '';
      const nextLast = patch.lastName ?? prev.profile?.lastName ?? '';
      const nextDisplay =
        patch.displayName ??
        (`${nextFirst} ${nextLast}`.trim() || prev.profile?.displayName || prev.email.split('@')[0]);
      return {
        ...prev,
        profile: {
          firstName: nextFirst,
          lastName: nextLast,
          ...prev.profile,
          ...patch,
          displayName: nextDisplay,
        },
      };
    });
  };

  const t = (en: string, ar: string) => (lang === 'ar' ? ar : en);

  const login = async (email: string, password: string, twoFactorCode?: string) => {
    sessionStorage.removeItem('codly_demo_role');
    sessionStorage.removeItem(DEMO_USER_STORAGE_KEY);
    const { data } = await api.post('/auth/login', {
      email,
      password,
      ...(twoFactorCode ? { twoFactorCode } : {}),
    });
    if (data?.requiresTwoFactor) {
      const err: any = new Error(data.message || 'Two-factor code required');
      err.requiresTwoFactor = true;
      throw err;
    }
    if (!data || typeof data !== 'object' || !data.accessToken || !data.user) {
      throw new Error('Authentication API is unavailable on this deployment. Please check API configuration.');
    }
    sessionStorage.setItem('codly_access_token', data.accessToken);
    sessionStorage.setItem('codly_refresh_token', data.refreshToken);
    setUser(data.user);
    if (data.user?.preferredLanguage) setLangState(data.user.preferredLanguage);
    if (data.user?.preferredTheme) setThemeState(data.user.preferredTheme);
    queryClient.invalidateQueries();
    return data.user;
  };

  const register = async (payload: Record<string, string>): Promise<RegistrationResult> => {
    sessionStorage.removeItem('codly_demo_role');
    sessionStorage.removeItem(DEMO_USER_STORAGE_KEY);
    const { data } = await api.post('/auth/register', { ...payload, preferredLanguage: lang });
    if (data.pendingApproval && !data.accessToken) {
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['admin-accounts'] });
      return { user: data.user, pendingApproval: true };
    }
    sessionStorage.setItem('codly_access_token', data.accessToken);
    sessionStorage.setItem('codly_refresh_token', data.refreshToken);
    setUser(data.user);
    queryClient.invalidateQueries();
    return { user: data.user, pendingApproval: false };
  };

  const logout = () => {
    sessionStorage.removeItem('codly_access_token');
    sessionStorage.removeItem('codly_refresh_token');
    sessionStorage.removeItem('codly_demo_role');
    sessionStorage.removeItem(DEMO_USER_STORAGE_KEY);
    setChatOpen(false);
    setChatMinimized(false);
    setActiveChatId(null);
    setUser(null);
    queryClient.clear();
  };

  useEffect(() => {
    if (!user) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const dmId = params.get('dm');
      if (dmId) {
        setActiveChatId(dmId);
        setChatOpen(true);
        setChatMinimized(false);
        params.delete('dm');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {}
  }, [user?.id]);

  // Keep user online presence updated (works on both Socket.IO and serverless Vercel)
  useEffect(() => {
    const rawToken = sessionStorage.getItem('codly_access_token');
    if (!user?.id || !rawToken || rawToken === 'codly-demo-access-token') return;
    const sendBeat = () => {
      if (document.visibilityState === 'visible') {
        api.post('/messages/heartbeat').catch(() => {});
      }
    };
    sendBeat();
    const timer = setInterval(sendBeat, 30000);
    document.addEventListener('visibilitychange', sendBeat);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sendBeat);
    };
  }, [user?.id]);

  const openDirectChat = async (opts?: {
    conversationId?: string;
    participantId?: string;
    courseId?: string;
    subject?: string;
  }): Promise<string | null> => {
    if (!user) return null;
    if (opts?.conversationId) {
      setActiveChatId(opts.conversationId);
      setChatOpen(true);
      setChatMinimized(false);
      return opts.conversationId;
    }
    if (opts?.participantId) {
      try {
        const { data } = await api.post('/messages/conversations', {
          participantId: opts.participantId,
          courseId: opts.courseId,
          subject: opts.subject,
        });
        const cid = data?.conversation?.id || null;
        if (cid) {
          setActiveChatId(cid);
          setChatOpen(true);
          setChatMinimized(false);
          queryClient.invalidateQueries({ queryKey: ['dm-conversations'] });
        }
        return cid;
      } catch (err: any) {
        showToast(
          err?.response?.data?.message ||
            t('Unable to open conversation', 'تعذر فتح المحادثة')
        );
        return null;
      }
    }
    setChatOpen(true);
    setChatMinimized(false);
    return activeChatId;
  };

  const emitTyping = (conversationId: string, isTyping: boolean) => {
    if (socketRef.current && conversationId) {
      socketRef.current.emit('dm:typing', { conversationId, isTyping });
    }
  };

  return (
    <PlatformContext.Provider
      value={{
        user,
        loading,
        lang,
        theme,
        toastMessage,
        setLang,
        setTheme,
        t,
        showToast,
        login,
        register,
        updateLocalProfile,
        logout,
        refreshUser,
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
      }}
    >
      {children}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '1.25rem',
            insetInlineEnd: '1.25rem',
            background: '#10152B',
            color: '#FFFFFF',
            padding: '0.85rem 1.25rem',
            borderRadius: '12px',
            borderInlineStart: '4px solid #25D9C3',
            boxShadow: '0 12px 30px rgba(0,0,0,0.25)',
            zIndex: 9999,
            fontWeight: 600,
          }}
        >
          {toastMessage}
        </div>
      )}
    </PlatformContext.Provider>
  );
};

export const usePlatform = () => {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
};

export function getDashboardPathForRole(role: RoleType): string {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'ADMIN':
      return '/admin';
    case 'INSTRUCTOR':
    case 'TEACHING_ASSISTANT':
      return '/instructor';
    case 'PARENT':
      return '/parent';
    case 'SUPPORT_AGENT':
      return '/support';
    default:
      return '/student';
  }
}
