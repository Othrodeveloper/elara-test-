import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Bell,
  Menu,
  X,
  Home,
  BookOpen,
  Library,
  Cpu,
  User,
  Sparkles,
  Sun,
  Moon,
  LogOut,
  Shield,
  GraduationCap,
  Award,
  Newspaper,
  Users,
  HelpCircle,
  Phone,
  Settings,
  Info,
  Layers,
  Globe,
  Palette,
  Check,
  School,
  Rocket,
} from 'lucide-react';
import { SmartOthroLogo, AnimatedBrandName } from './Logo.tsx';
import { useApp, PageRoute, WEBSITE_COLOR_PALETTE } from '../context/AppContext.tsx';
import { WORLD_LANGUAGES } from '../i18n/translations.ts';
import { apiRequest } from '../lib/api.ts';

export const Navigation: React.FC = () => {
  const {
    route,
    navigate,
    t,
    language,
    activeLanguageObj,
    setLanguage,
    openLanguagePicker,
    theme,
    toggleTheme,
    accentColor,
    setAccentColor,
    user,
    token,
    logoutUser,
    adminUser,
  } = useApp();

  const [submenuOpen, setSubmenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [langSearch, setLangSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    schools?: any[];
    subjects: any[];
    courses: any[];
    books: any[];
    exams: any[];
    news: any[];
  } | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    apiRequest<{ notifications: any[] }>('/api/notifications', { token })
      .then((res) => setNotifications(res.notifications || []))
      .catch(() => {});
  }, [token, route]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiRequest<any>(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`)
        .then(setSearchResults)
        .catch(() => {});
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const filteredTopLangs = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return WORLD_LANGUAGES;
    return WORLD_LANGUAGES.filter(
      (l) =>
        l.nativeName.toLowerCase().includes(q) ||
        l.englishName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [langSearch]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const submenuItems: {
    label: string;
    route: PageRoute;
    icon: React.ReactNode;
    techCat?: string;
    communityTab?: 'students' | 'feed' | 'forum' | 'trending';
  }[] = [
    { label: t('navHome'), route: 'home', icon: <Home className="w-4 h-4" /> },
    { label: t('aboutUs'), route: 'about', icon: <Info className="w-4 h-4" /> },
    { label: t('allCategories'), route: 'learn', icon: <Layers className="w-4 h-4" /> },
    { label: t('academicSubjects'), route: 'learn', icon: <School className="w-4 h-4" /> },
    { label: t('smartLibrary'), route: 'library', icon: <Library className="w-4 h-4" /> },
    { label: t('techHub'), route: 'tech', icon: <Cpu className="w-4 h-4" /> },
    { label: t('aiLearning'), route: 'ai', icon: <Sparkles className="w-4 h-4" /> },
    {
      label: t('skillsAcademy'),
      route: 'tech',
      techCat: 'digital_skills',
      icon: <Award className="w-4 h-4" />,
    },
    { label: t('teachersPortal'), route: 'teacher', icon: <GraduationCap className="w-4 h-4" /> },
    {
      label: language === 'sw' ? 'Wanachama (Online / Offline)' : 'Members Directory',
      route: 'community',
      communityTab: 'students',
      icon: <Users className="w-4 h-4" />,
    },
    { label: t('studentCommunity'), route: 'community', communityTab: 'feed', icon: <Users className="w-4 h-4" /> },
    { label: t('educationalNews'), route: 'news', icon: <Newspaper className="w-4 h-4" /> },
    { label: t('contactUs'), route: 'contact', icon: <Phone className="w-4 h-4" /> },
    { label: t('helpCenter'), route: 'help', icon: <HelpCircle className="w-4 h-4" /> },
    { label: t('settings'), route: 'settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleSubmenuNav = (item: (typeof submenuItems)[number]) => {
    setSubmenuOpen(false);
    if (item.techCat) {
      navigate(item.route, { techCategory: item.techCat });
    } else if (item.communityTab) {
      navigate(item.route, { communityTab: item.communityTab });
    } else {
      navigate(item.route);
    }
  };

  const bottomTabs: {
    key: PageRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    bgTint: string;
    featured?: boolean;
  }[] = [
    {
      key: 'home',
      label: t('navHome'),
      icon: Home,
      color: accentColor,
      bgTint: 'var(--brand-accent-soft)',
    },
    {
      key: 'learn',
      label: t('navLearn'),
      icon: School,
      color: '#2563EB',
      bgTint: 'rgba(37, 99, 235, 0.14)',
    },
    {
      key: 'ai',
      label: language === 'sw' ? 'Elara AI' : 'Elara AI',
      icon: Sparkles,
      color: '#FFFFFF',
      bgTint: accentColor,
      featured: true,
    },
    {
      key: 'library',
      label: t('navLibrary'),
      icon: Library,
      color: '#059669',
      bgTint: 'rgba(5, 150, 105, 0.14)',
    },
    {
      key: 'tech',
      label: 'IT',
      icon: Rocket,
      color: '#7C3AED',
      bgTint: 'rgba(124, 58, 237, 0.14)',
    },
    {
      key: 'profile',
      label: t('navProfile'),
      icon: User,
      color: '#EA580C',
      bgTint: 'rgba(234, 88, 12, 0.14)',
    },
  ];

  return (
    <>
      {/* TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-40 h-14 bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md border-b border-slate-200 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SmartOthroLogo size={32} />
            <AnimatedBrandName className="text-base sm:text-xl" />
          </button>

          {/* Zone 2: Desktop Single-Line Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {(user
              ? ([
                  ['home', t('navHome')],
                  ['learn', t('navLearn')],
                  ['library', t('navLibrary')],
                  ['tech', t('navTech')],
                  ['community', language === 'sw' ? 'Wanachama' : 'Members'],
                ] as [PageRoute, string][])
              : ([
                  ['home', t('navHome')],
                  ['about', t('aboutUs')],
                  ['help', t('helpCenter')],
                  ['contact', t('contactUs')],
                ] as [PageRoute, string][])
            ).map(([key, label]) => {
              const active = route === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    key === 'community' ? navigate(key, { communityTab: 'students' }) : navigate(key)
                  }
                  style={active ? { borderColor: accentColor } : undefined}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0A0A0A] dark:text-white font-semibold'
                      : 'border-transparent hover:text-[#0A0A0A] dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Top Controls (Search, Color Picker, Flag Language Switcher, Bell, Menu, Auth) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            {/* Website Color Palette Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setColorOpen((p) => !p);
                  setLangOpen(false);
                  setNotifOpen(false);
                }}
                aria-label={t('websiteColor')}
                title={t('websiteColor')}
                className="h-9 sm:h-10 px-2 flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <Palette className="w-4 h-4 text-slate-700 dark:text-slate-200" />
                <span
                  className="w-3.5 h-3.5 rounded-full border border-white dark:border-neutral-900 shadow-xs"
                  style={{ backgroundColor: accentColor }}
                />
              </button>

              {colorOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl shadow-xl p-3.5 z-50">
                  <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-100 dark:border-neutral-800">
                    <span className="text-xs font-bold text-[#0A0A0A] dark:text-white">
                      {t('websiteColor')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setColorOpen(false)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-5 gap-2 mb-3">
                    {WEBSITE_COLOR_PALETTE.map((col) => {
                      const active = accentColor.toLowerCase() === col.hex.toLowerCase();
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setAccentColor(col.hex)}
                          title={language === 'sw' ? col.nameSw : col.nameEn}
                          className={`h-8 rounded-lg flex items-center justify-center border-2 transition-transform hover:scale-105 cursor-pointer ${
                            active
                              ? 'border-[#0A0A0A] dark:border-white scale-105'
                              : 'border-transparent'
                          }`}
                          style={{ backgroundColor: col.hex }}
                        >
                          {active && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-[#0A0A0A] dark:text-white hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{theme === 'dark' ? t('lightLabel') : t('darkLabel')}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Flag Language Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setLangOpen((p) => !p);
                  setColorOpen(false);
                  setNotifOpen(false);
                }}
                aria-label={t('languagePref')}
                title={`${activeLanguageObj.nativeName} (${activeLanguageObj.englishName})`}
                className="h-9 sm:h-10 px-2 sm:px-2.5 flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-neutral-800 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <span className="text-lg leading-none" role="img" aria-label={activeLanguageObj.englishName}>
                  {activeLanguageObj.flag}
                </span>
                <span className="hidden sm:inline text-xs font-bold uppercase text-[#0A0A0A] dark:text-white">
                  {activeLanguageObj.code}
                </span>
              </button>

              {langOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[#0A0A0A] dark:text-white">
                      {t('chooseLanguage')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLangOpen(false)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={langSearch ?? ''}
                    onChange={(e) => setLangSearch(e.target.value)}
                    placeholder={t('searchLanguagePlaceholder')}
                    className="w-full px-3 py-1.5 mb-2 rounded-lg bg-slate-50 dark:bg-[#0A0A0A] border border-slate-200 dark:border-neutral-700 text-xs text-[#0A0A0A] dark:text-white focus:outline-none"
                  />

                  <div className="max-h-56 overflow-y-auto space-y-1">
                    {filteredTopLangs.map((opt) => {
                      const active = language === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => {
                            setLanguage(opt.code);
                            setLangOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-100 dark:bg-neutral-800 font-bold'
                              : 'hover:bg-slate-50 dark:hover:bg-neutral-800/60'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <span className="text-lg leading-none">{opt.flag}</span>
                            <span className="text-[#0A0A0A] dark:text-white truncate">
                              {opt.nativeName}
                            </span>
                            <span className="text-slate-400 text-[11px] truncate">
                              ({opt.englishName})
                            </span>
                          </span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setLangOpen(false);
                      openLanguagePicker();
                    }}
                    style={{ color: accentColor }}
                    className="w-full mt-2 pt-2 border-t border-slate-100 dark:border-neutral-800 text-center text-xs font-semibold hover:underline cursor-pointer"
                  >
                    {language === 'sw' ? 'Fungua Ukurasa wa Lugha Zote' : 'Open Full Language Screen'}
                  </button>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setColorOpen(false);
                  setLangOpen(false);
                }}
                aria-label={t('notifications')}
                className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors relative cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span
                    className="absolute top-1.5 right-1.5 text-[10px] font-mono font-bold"
                    style={{ color: accentColor }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-neutral-800">
                    <span className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
                      {t('notifications')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">No updates yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0A0A0A] border border-slate-100 dark:border-neutral-800"
                        >
                          <div className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
                            {language === 'sw' ? n.title_sw : n.title_en}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                            {language === 'sw' ? n.message_sw : n.message_en}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Menu Toggle */}
            <button
              type="button"
              onClick={() => setSubmenuOpen((prev) => !prev)}
              aria-label={t('menu')}
              className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              {submenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Auth CTA Cluster */}
            {user ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => navigate('profile')}
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-lg text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {user.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user.full_name}
                      className="w-5 h-5 rounded-md object-cover border border-white/40"
                    />
                  ) : (
                    <User className="w-3.5 h-3.5 ml-1" />
                  )}
                  <span className="max-w-[100px] truncate">{user.full_name}</span>
                </button>
                <button
                  type="button"
                  onClick={logoutUser}
                  title={t('logout')}
                  aria-label={t('logout')}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-slate-300 hover:text-red-600 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate('register')}
                style={{ backgroundColor: accentColor }}
                className="inline-flex items-center px-3.5 py-2 rounded-lg text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 cursor-pointer"
              >
                {t('register')}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* EXPANDABLE TOP SUBMENU */}
      {submenuOpen && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-40 bg-black/45 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#141414] border-b border-slate-200 dark:border-neutral-800 shadow-xl max-h-[82vh] overflow-y-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {submenuItems.map((item, idx) => (
                  <button
                    key={`${item.label}-${idx}`}
                    type="button"
                    onClick={() => handleSubmenuNav(item)}
                    className="flex items-center gap-3 px-3.5 py-3 rounded-xl text-left text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    <span style={{ color: accentColor }}>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmenuOpen(false);
                      openLanguagePicker();
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-[#0A0A0A] dark:text-white hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <span className="text-base">{activeLanguageObj.flag}</span>
                    <span>{t('chooseLanguage')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmenuOpen(false);
                      navigate('verify');
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-[#0A0A0A] dark:text-white hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5" style={{ color: accentColor }} />
                    <span>{t('verifyCert')}</span>
                  </button>
                  {adminUser && (
                    <button
                      type="button"
                      onClick={() => {
                        setSubmenuOpen(false);
                        navigate('admin');
                      }}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5" style={{ color: accentColor }} />
                      <span>{t('adminPortal')}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{theme === 'dark' ? t('lightLabel') : t('darkLabel')}</span>
                  </button>

                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSubmenuOpen(false);
                        logoutUser();
                      }}
                      style={{ backgroundColor: accentColor }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t('logout')}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSubmenuOpen(false);
                        navigate('register');
                      }}
                      style={{ backgroundColor: accentColor }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer"
                    >
                      <span>{t('signIn')} / {t('register')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GLOBAL SEARCH MODAL */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-start justify-center pt-16 px-4">
          <div className="w-full max-w-2xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-neutral-800">
              <Search className="w-5 h-5 text-slate-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery ?? ''}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full bg-transparent text-sm text-[#0A0A0A] dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-4">
              {!searchQuery.trim() && (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">
                  {t('searchPlaceholder')}
                </p>
              )}

              {searchResults && (
                <>
                  {searchResults.schools && searchResults.schools.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-slate-500 mb-2">
                        {t('navLearn')}
                      </div>
                      <div className="space-y-1">
                        {searchResults.schools.map((sc) => (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigate('learn', { schoolId: sc.id });
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                          >
                            <span className="text-sm font-medium text-[#0A0A0A] dark:text-white">
                              {sc.name}
                            </span>
                            <span className="text-xs font-mono text-slate-500">
                              {sc.school_number} · {sc.region}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.subjects.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-slate-500 mb-2">
                        {t('academicSubjects')}
                      </div>
                      <div className="space-y-1">
                        {searchResults.subjects.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigate('learn', { subjectId: s.id });
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                          >
                            <span className="text-sm font-medium text-[#0A0A0A] dark:text-white">
                              {language === 'sw' ? s.title_sw : s.title_en}
                            </span>
                            <span className="text-xs text-slate-500">{s.level}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.courses.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-slate-500 mb-2">{t('techHub')}</div>
                      <div className="space-y-1">
                        {searchResults.courses.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigate('tech', { courseId: c.id });
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                          >
                            <span className="text-sm font-medium text-[#0A0A0A] dark:text-white">
                              {language === 'sw' ? c.title_sw : c.title_en}
                            </span>
                            <span className="text-xs text-slate-500">{c.level}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.books.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-slate-500 mb-2">{t('smartLibrary')}</div>
                      <div className="space-y-1">
                        {searchResults.books.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigate('library', { bookId: b.id });
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                          >
                            <span className="text-sm font-medium text-[#0A0A0A] dark:text-white">
                              {b.title}
                            </span>
                            <span className="text-xs text-slate-500">{b.author}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.exams.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-slate-500 mb-2">
                        {t('libraryExamsTab')}
                      </div>
                      <div className="space-y-1">
                        {searchResults.exams.map((ex) => (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigate('library', { examId: ex.id });
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                          >
                            <span className="text-sm font-medium text-[#0A0A0A] dark:text-white">
                              {language === 'sw' ? ex.title_sw : ex.title_en}
                            </span>
                            <span className="text-xs text-slate-500">{ex.duration_minutes}m</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FIXED WEB-WIDE BOTTOM AI NAVIGATION MENU */}
      <nav
        aria-label="Primary Web Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md border-t border-slate-200 dark:border-neutral-800 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
      >
        <div className="grid grid-cols-6 h-full max-w-3xl mx-auto px-1">
          {bottomTabs.map((item) => {
            const Icon = item.icon;
            const active = route === item.key;

            if (item.featured) {
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate('ai', { elaraAction: 'stage' })}
                  className="relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] active:scale-95 transition-transform cursor-pointer"
                >
                  <span
                    className="w-11 h-8 rounded-xl flex items-center justify-center shadow-md transition-transform"
                    style={{
                      backgroundColor: accentColor,
                      color: '#FFFFFF',
                      transform: active ? 'scale(1.06)' : undefined,
                    }}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span
                    className="text-[10px] leading-none tracking-tight font-extrabold"
                    style={{ color: accentColor }}
                  >
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigate(item.key)}
                className="relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] active:scale-95 transition-transform cursor-pointer"
              >
                {active && (
                  <span
                    className="absolute top-0 left-3 right-3 h-[3px] rounded-b-full"
                    style={{ backgroundColor: item.color }}
                  />
                )}
                <span
                  className="w-8 h-7 rounded-lg flex items-center justify-center transition-colors"
                  style={{
                    backgroundColor: active ? item.bgTint : 'transparent',
                    color: item.color,
                  }}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <span
                  className="text-[10px] leading-none tracking-tight font-semibold"
                  style={{ color: active ? item.color : undefined }}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
