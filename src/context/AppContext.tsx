import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  Language,
  translateKey,
  TranslationKey,
  WORLD_LANGUAGES,
  WorldLanguageOption,
} from '../i18n/translations.ts';
import { apiRequest } from '../lib/api.ts';

export type PageRoute =
  | 'home'
  | 'learn'
  | 'library'
  | 'tech'
  | 'profile'
  | 'ai'
  | 'login'
  | 'register'
  | 'teacher'
  | 'admin'
  | 'verify'
  | 'about'
  | 'community'
  | 'news'
  | 'contact'
  | 'help'
  | 'settings'
  | 'privacy'
  | 'terms';

export interface WebsiteColorTheme {
  id: string;
  nameEn: string;
  nameSw: string;
  hex: string;
  hoverHex: string;
}

export const WEBSITE_COLOR_PALETTE: WebsiteColorTheme[] = [
  { id: 'red', nameEn: 'Crimson Red', nameSw: 'Nyekundu', hex: '#DC2626', hoverHex: '#B91C1C' },
  { id: 'blue', nameEn: 'Royal Blue', nameSw: 'Bluu', hex: '#2563EB', hoverHex: '#1D4ED8' },
  { id: 'emerald', nameEn: 'Emerald Green', nameSw: 'Kijani', hex: '#059669', hoverHex: '#047857' },
  { id: 'violet', nameEn: 'Deep Purple', nameSw: 'Zambarau', hex: '#7C3AED', hoverHex: '#6D28D9' },
  { id: 'orange', nameEn: 'Warm Orange', nameSw: 'Machungwa', hex: '#EA580C', hoverHex: '#C2410C' },
  { id: 'teal', nameEn: 'Ocean Teal', nameSw: 'Bluu Kijani', hex: '#0D9488', hoverHex: '#0F766E' },
  { id: 'rose', nameEn: 'Rose Pink', nameSw: 'Waridi', hex: '#E11D48', hoverHex: '#BE123C' },
  { id: 'indigo', nameEn: 'Indigo', nameSw: 'Nili', hex: '#4F46E5', hoverHex: '#4338CA' },
  { id: 'amber', nameEn: 'Gold Amber', nameSw: 'Dhahabu', hex: '#D97706', hoverHex: '#B45309' },
  { id: 'black', nameEn: 'Carbon Black', nameSw: 'Nyeusi', hex: '#171717', hoverHex: '#0A0A0A' },
];

export interface UserSession {
  id: number;
  full_name: string;
  nickname?: string;
  bio?: string;
  email: string;
  phone: string;
  education_level?: string;
  school_name?: string;
  combination?: string;
  teaching_subject?: string;
  qualification?: string;
  experience_years?: string;
  role: string;
  status: string;
  avatar_url: string;
  cover_url?: string;
  language_pref: string;
  theme_pref: string;
  teacher_approved: number;
  is_verified?: number;
  verification_status?: string;
  followers_count?: number;
  following_count?: number;
  posts_count?: number;
  exams_count?: number;
  likes_received?: number;
  account_likes_count?: number;
  is_online?: boolean;
  last_active_at?: string;
  is_premium?: number;
  ai_coins?: number;
  ai_voice_seconds?: number;
  ai_unlimited_until?: string;
  ai_package_expires_at?: string;
  ai_package_label?: string;
  ai_lifetime?: number;
  assigned_permissions: string[];
}

interface AppContextValue {
  route: PageRoute;
  navigate: (
    r: PageRoute,
    detail?: {
      schoolId?: number;
      subjectId?: number;
      courseId?: number;
      bookId?: number;
      examId?: number;
      verifyCode?: string;
      techCategory?: string;
      elaraAction?: 'stage' | 'voice' | 'onboarding' | 'plan' | 'history' | 'settings';
      elaraTopic?: string;
      communityTab?: 'students' | 'feed' | 'trending' | 'forum';
      memberId?: number;
    }
  ) => void;
  navFocus: {
    schoolId?: number;
    subjectId?: number;
    courseId?: number;
    bookId?: number;
    examId?: number;
    verifyCode?: string;
    techCategory?: string;
    elaraAction?: 'stage' | 'voice' | 'onboarding' | 'plan' | 'history' | 'settings';
    elaraTopic?: string;
    communityTab?: 'students' | 'feed' | 'trending' | 'forum';
    memberId?: number;
  };
  clearNavFocus: () => void;
  language: Language;
  activeLanguageObj: WorldLanguageOption;
  hasChosenLanguage: boolean;
  openLanguagePicker: () => void;
  setLanguage: (lang: Language) => void;
  confirmLanguageChoice: (lang: Language) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  accentColor: string;
  setAccentColor: (hex: string) => void;
  t: (key: TranslationKey) => string;
  user: UserSession | null;
  token: string | null;
  sessionChecked: boolean;
  setUserAuth: (user: UserSession | null, token: string | null) => void;
  refreshUserSession: () => Promise<void>;
  logoutUser: () => Promise<void>;
  adminUser: UserSession | null;
  adminToken: string | null;
  setAdminAuth: (user: UserSession | null, token: string | null) => void;
  logoutAdmin: () => Promise<void>;
  siteSettings: Record<string, string>;
  refreshSettings: () => Promise<void>;
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(220, 38, 38, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<PageRoute>(() => {
    const path = window.location.pathname.toLowerCase();
    if (path.startsWith('/admin-portal')) return 'admin';
    if (path.startsWith('/verify')) return 'verify';
    if (path.startsWith('/teacher')) return 'teacher';
    if (path.startsWith('/learn')) return 'learn';
    if (path.startsWith('/library')) return 'library';
    if (path.startsWith('/tech')) return 'tech';
    if (path.startsWith('/ai')) return 'ai';
    if (path.startsWith('/settings')) return 'settings';
    if (path.startsWith('/community')) return 'community';
    if (path.startsWith('/profile')) return 'profile';
    if (path.startsWith('/login')) return 'login';
    if (path.startsWith('/register')) return 'register';
    return 'home';
  });

  const [navFocus, setNavFocus] = useState<AppContextValue['navFocus']>(() => {
    const path = window.location.pathname;
    if (path.startsWith('/verify/')) {
      return { verifyCode: path.replace('/verify/', '').trim() };
    }
    return {};
  });

  const [language, setLanguageState] = useState<Language>(() => {
    return localStorage.getItem('othronekam_lang') || 'sw';
  });

  const [hasChosenLanguage, setHasChosenLanguage] = useState<boolean>(() => {
    return Boolean(localStorage.getItem('othronekam_lang'));
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return localStorage.getItem('othronekam_theme') === 'dark' ? 'dark' : 'light';
  });

  const [accentColor, setAccentColorState] = useState<string>(() => {
    return localStorage.getItem('othronekam_accent') || '#DC2626';
  });

  const [user, setUser] = useState<UserSession | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [adminUser, setAdminUser] = useState<UserSession | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('othronekam_admin_token');
    } catch {
      return null;
    }
  });

  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('othronekam_theme', theme);
  }, [theme]);

  useEffect(() => {
    const found = WEBSITE_COLOR_PALETTE.find((c) => c.hex.toLowerCase() === accentColor.toLowerCase());
    const hover = found?.hoverHex || accentColor;
    document.documentElement.style.setProperty('--brand-accent', accentColor);
    document.documentElement.style.setProperty('--brand-accent-hover', hover);
    document.documentElement.style.setProperty('--brand-accent-soft', hexToRgba(accentColor, 0.12));
    document.documentElement.style.setProperty('--brand-accent-border', hexToRgba(accentColor, 0.35));
    localStorage.setItem('othronekam_accent', accentColor);
  }, [accentColor]);

  const setAccentColor = useCallback((hex: string) => {
    setAccentColorState(hex);
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await apiRequest<Record<string, string>>('/api/settings/public');
      setSiteSettings(data);
    } catch {
      // Fallback gracefully
    }
  }, []);

  useEffect(() => {
    refreshSettings();
    apiRequest('/api/visit', { method: 'POST', body: { path: window.location.pathname } }).catch(() => {});

    apiRequest<{ authenticated: boolean; user: UserSession | null }>('/api/auth/session')
      .then((res) => {
        if (res.authenticated && res.user) {
          setUser(res.user);
          setToken('cookie');
          const p = window.location.pathname.toLowerCase();
          if (p.startsWith('/login') || p.startsWith('/register')) {
            setRoute('home');
            window.history.replaceState({}, '', '/');
          }
        }
      })
      .catch(() => {})
      .finally(() => setSessionChecked(true));

    try {
      const savedAdminToken = sessionStorage.getItem('othronekam_admin_token');
      if (savedAdminToken) {
        apiRequest<{ user: UserSession }>('/api/admin/auth/me', { token: savedAdminToken })
          .then((res) => {
            if (res.user) {
              setAdminUser(res.user);
              setAdminToken(savedAdminToken);
            }
          })
          .catch(() => {
            try {
              sessionStorage.removeItem('othronekam_admin_token');
            } catch {
              // ignore
            }
            setAdminUser(null);
            setAdminToken(null);
          });
      }
    } catch {
      // ignore storage errors
    }
  }, [refreshSettings]);

  const navigate = useCallback(
    (
      r: PageRoute,
      detail?: {
        schoolId?: number;
        subjectId?: number;
        courseId?: number;
        bookId?: number;
        examId?: number;
        verifyCode?: string;
        techCategory?: string;
        elaraAction?: 'stage' | 'voice' | 'onboarding' | 'plan' | 'history' | 'settings';
        elaraTopic?: string;
        communityTab?: 'students' | 'feed' | 'trending' | 'forum';
        memberId?: number;
      }
    ) => {
      const nextRoute: PageRoute = user && (r === 'login' || r === 'register') ? 'home' : r;
      setRoute(nextRoute);
      setNavFocus(detail || {});
      const pathMap: Record<PageRoute, string> = {
        home: '/',
        learn: '/learn',
        library: '/library',
        tech: '/tech',
        profile: '/profile',
        ai: '/ai',
        login: '/login',
        register: '/register',
        teacher: '/teacher',
        admin: '/admin-portal',
        verify: detail?.verifyCode ? `/verify/${detail.verifyCode}` : '/verify',
        about: '/about',
        community: '/community',
        news: '/news',
        contact: '/contact',
        help: '/help',
        settings: '/settings',
        privacy: '/privacy',
        terms: '/terms',
      };
      window.history.pushState({}, '', pathMap[nextRoute] || '/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      apiRequest('/api/visit', { method: 'POST', body: { path: pathMap[nextRoute] || '/' } }).catch(() => {});
    },
    [user]
  );

  const clearNavFocus = useCallback(() => setNavFocus({}), []);

  // Real-time online/offline presence heartbeat for signed-in users
  useEffect(() => {
    if (!user || !token) return;
    const sendBeat = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      apiRequest('/api/auth/heartbeat', { method: 'POST', token }).catch(() => {});
    };
    const sendOffline = () => {
      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/auth/offline');
        }
      } catch {
        // ignore
      }
    };
    sendBeat();
    const timer = setInterval(sendBeat, 25000);
    window.addEventListener('online', sendBeat);
    window.addEventListener('offline', sendOffline);
    window.addEventListener('pagehide', sendOffline);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', sendBeat);
      window.removeEventListener('offline', sendOffline);
      window.removeEventListener('pagehide', sendOffline);
    };
  }, [user?.id, token]);

  const openLanguagePicker = useCallback(() => {
    setHasChosenLanguage(false);
  }, []);

  const setLanguage = useCallback(
    (lang: Language) => {
      setLanguageState(lang);
      localStorage.setItem('othronekam_lang', lang);
      if (token) {
        apiRequest('/api/auth/profile', {
          method: 'PATCH',
          token,
          body: { language_pref: lang === 'sw' ? 'sw' : 'en' },
        }).catch(() => {});
      }
    },
    [token]
  );

  const confirmLanguageChoice = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('othronekam_lang', lang);
    setHasChosenLanguage(true);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (token) {
        apiRequest('/api/auth/profile', {
          method: 'PATCH',
          token,
          body: { theme_pref: next },
        }).catch(() => {});
      }
      return next;
    });
  }, [token]);

  const setUserAuth = useCallback((u: UserSession | null, tok: string | null) => {
    setUser(u);
    setToken(tok);
    if (u?.language_pref === 'sw' || u?.language_pref === 'en') {
      setLanguageState(u.language_pref);
      localStorage.setItem('othronekam_lang', u.language_pref);
      setHasChosenLanguage(true);
    }
  }, []);

  const refreshUserSession = useCallback(async () => {
    try {
      const res = await apiRequest<{ authenticated: boolean; user: UserSession | null }>('/api/auth/session');
      if (res.authenticated && res.user) {
        setUser(res.user);
        setToken((prev) => prev || 'cookie');
      }
    } catch {
      // Ignore refresh failure
    }
  }, []);

  const logoutUser = useCallback(async () => {
    await apiRequest('/api/auth/logout', { method: 'POST', token }).catch(() => {});
    setUser(null);
    setToken(null);
    navigate('home');
  }, [token, navigate]);

  const setAdminAuth = useCallback((u: UserSession | null, tok: string | null) => {
    setAdminUser(u);
    setAdminToken(tok);
    try {
      if (u && tok) {
        sessionStorage.setItem('othronekam_admin_token', tok);
      } else {
        sessionStorage.removeItem('othronekam_admin_token');
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const logoutAdmin = useCallback(async () => {
    if (adminToken) {
      await apiRequest('/api/auth/logout', { method: 'POST', token: adminToken }).catch(() => {});
    }
    try {
      sessionStorage.removeItem('othronekam_admin_token');
    } catch {
      // ignore
    }
    setAdminUser(null);
    setAdminToken(null);
    navigate('home');
  }, [adminToken, navigate]);

  const t = useCallback(
    (key: TranslationKey): string => {
      return translateKey(language, key);
    },
    [language]
  );

  const activeLanguageObj = useMemo(() => {
    return WORLD_LANGUAGES.find((l) => l.code === language) || WORLD_LANGUAGES[0];
  }, [language]);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        navFocus,
        clearNavFocus,
        language,
        activeLanguageObj,
        hasChosenLanguage,
        openLanguagePicker,
        setLanguage,
        confirmLanguageChoice,
        theme,
        toggleTheme,
        accentColor,
        setAccentColor,
        t,
        user,
        token,
        sessionChecked,
        setUserAuth,
        refreshUserSession,
        logoutUser,
        adminUser,
        adminToken,
        setAdminAuth,
        logoutAdmin,
        siteSettings,
        refreshSettings,
        globalSearchQuery,
        setGlobalSearchQuery,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
