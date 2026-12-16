import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  BookOpen,
  GraduationCap,
  Award,
  Users,
  Cpu,
  ArrowUpRight,
  TrendingUp,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  X,
  Library,
  BadgeCheck,
  Heart,
} from 'lucide-react';
import { useApp, PageRoute } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';

interface AnnouncementSlide {
  id: number;
  title: string;
  bio: string;
  image: string;
  date: string;
  source: string;
  tag: string;
  liveStatus: 'live' | 'pending' | 'ended';
  route: PageRoute;
}

export const HomePage: React.FC = () => {
  const {
    user,
    token,
    language,
    t,
    navigate,
    accentColor,
  } = useApp();

  const [membersPreview, setMembersPreview] = useState<any[]>([]);
  const [membersStats, setMembersStats] = useState({ online_count: 0, offline_count: 0, total_count: 0 });

  useEffect(() => {
    let active = true;
    const loadMembers = () => {
      apiRequest<{
        students: any[];
        online_count?: number;
        offline_count?: number;
        total_count?: number;
      }>('/api/community/students', { token })
        .then((res) => {
          if (!active) return;
          const list = res.students || [];
          setMembersPreview(list.slice(0, 6));
          setMembersStats({
            online_count: Number(res.online_count || 0),
            offline_count: Number(res.offline_count || 0),
            total_count: Number(res.total_count || list.length),
          });
        })
        .catch(() => {});
    };
    loadMembers();
    const timer = setInterval(loadMembers, 20000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [token]);

  const [announcementSlides] = useState<AnnouncementSlide[]>([
    {
      id: 1,
      title: language === 'sw' ? 'Mashindano ya Taifa ya Sayansi & AI 2026' : 'National Science & AI Challenge 2026',
      bio:
        language === 'sw'
          ? 'Wanafunzi wote wa Sekondari na Vyuo wanakaribishwa kushiriki kwenye mchujo wa AI na roboti.'
          : 'All secondary and college students are invited to register for regional coding and robotics qualifiers.',
      image: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
      date: '2026-12-12',
      source: 'TAHOSSA & ELARA',
      tag: language === 'sw' ? 'Mashindano' : 'Competition',
      liveStatus: 'live',
      route: 'tech',
    },
    {
      id: 2,
      title: language === 'sw' ? 'Mitihani ya Mock ya Kanda Imewekwa' : 'Zonal Mock Examination Papers Published',
      bio:
        language === 'sw'
          ? 'Mitihani yote ya Mkoa na Kanda ya Kaskazini na Kusini sasa inapatikana kwenye maktaba ya PDF.'
          : 'Access newly uploaded regional mock examination papers with detailed marking schemes in PDF format.',
      image: '/src/assets/images/library_reading_hall_1796459656377.jpg',
      date: '2026-12-11',
      source: 'NECTA ZONE',
      tag: language === 'sw' ? 'Mitihani' : 'Exams',
      liveStatus: 'live',
      route: 'library',
    },
    {
      id: 3,
      title: language === 'sw' ? 'Elara Learn AI 2.0 Inapatikana kwa Sauti' : 'Elara Learn AI 2.0 Voice Tutor Released',
      bio:
        language === 'sw'
          ? 'Zungumza na mwalimu wako wa AI kwa Kiswahili fasaha au Kiingereza bila malipo.'
          : 'Experience real-time interactive voice tutoring in Swahili and English with Elara AI.',
      image: '/src/assets/images/course_ai_neural_1796459654493.jpg',
      date: '2026-12-10',
      source: 'ELARA LABS',
      tag: language === 'sw' ? 'Teknolojia' : 'AI Update',
      liveStatus: 'live',
      route: 'ai',
    },
    {
      id: 4,
      title: language === 'sw' ? 'Semina ya Walimu Wakuu wa Shule' : 'Headmasters & Academic Teachers Seminar',
      bio:
        language === 'sw'
          ? 'Mkutano mkuu wa kujadili mfumo mpya wa matokeo ya NECTA kupitia tovuti yetu.'
          : 'Annual digital portal orientation meeting for registered secondary and primary school headmasters.',
      image: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
      date: '2026-12-09',
      source: 'WIZARA YA ELIMU',
      tag: language === 'sw' ? 'Warsha' : 'Workshop',
      liveStatus: 'live',
      route: 'teacher',
    },
    {
      id: 5,
      title: language === 'sw' ? 'Nafasi za Ufadhili wa Coding 2027' : '2027 Full-Stack Coding Scholarship',
      bio:
        language === 'sw'
          ? 'Tuma maombi leo ujipatie mafunzo ya Python, Web Development na AI bure kabisa.'
          : 'Apply for the 2027 digital literacy and software engineering scholarship program for Tanzanian youth.',
      image: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
      date: '2026-12-08',
      source: 'TECH HUB',
      tag: language === 'sw' ? 'Ufadhili' : 'Scholarship',
      liveStatus: 'live',
      route: 'tech',
    },
  ]);

  const [heroSearch, setHeroSearch] = useState('');
  const [selectedSlide, setSelectedSlide] = useState<AnnouncementSlide | null>(null);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (carouselPaused) return;
    const interval = setInterval(() => {
      if (carouselRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
        if (scrollLeft + clientWidth >= scrollWidth - 10) {
          carouselRef.current.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          carouselRef.current.scrollBy({ left: 340, behavior: 'smooth' });
        }
      }
    }, 4500);
    return () => clearInterval(interval);
  }, [carouselPaused]);

  const scrollCarousel = (dir: number) => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
    }
  };

  const topTickerMessages = announcementSlides.map((s) => s.title);

  const LiveTickerBar: React.FC<{ messages: string[] }> = ({ messages }) => (
    <div className="w-full bg-[#0A0A0A] text-white rounded-xl overflow-hidden py-2 px-3 flex items-center gap-3 border border-neutral-800 shadow-xs">
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10px] font-mono font-bold tracking-wider shrink-0 animate-pulse">
        <span className="w-2 h-2 rounded-full bg-white animate-ping" />
        <span>LIVE UPDATES</span>
      </div>
      <div className="overflow-hidden whitespace-nowrap relative flex-1">
        <div className="inline-block animate-marquee text-xs font-medium text-slate-200">
          {messages.join('   ✦   ')}
        </div>
      </div>
    </div>
  );

  const StatusBlinkBadge: React.FC<{ status: 'live' | 'pending' | 'ended'; language: string }> = ({
    status,
    language,
  }) => {
    if (status === 'live') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-600/90 text-white text-[10px] font-mono font-bold uppercase tracking-wider backdrop-blur-xs">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          {language === 'sw' ? 'LIVE INASHEHERESHWA' : 'LIVE ON AIR'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/90 text-white text-[10px] font-mono font-bold uppercase tracking-wider">
        <Clock className="w-3 h-3" />
        {language === 'sw' ? 'INAYOFUATA' : 'UPCOMING'}
      </span>
    );
  };

  const studentDashboardSections: {
    categoryTitle: string;
    items: {
      title: string;
      desc: string;
      image: string;
      route: PageRoute;
      techCategory?: string;
      icon: any;
      accent: string;
    }[];
  }[] = [
    {
      categoryTitle: language === 'sw' ? 'Kusoma & Mitihani (Academics)' : 'Academics & Study Hub',
      items: [
        {
          title: t('academicSubjects'),
          desc:
            language === 'sw'
              ? 'Masomo ya Msingi, Sekondari, A-Level na Vyuo'
              : 'Primary, O-Level, A-Level & University Lessons',
          image: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
          route: 'learn',
          icon: BookOpen,
          accent: '#0284C7',
        },
        {
          title: t('navLibrary'),
          desc:
            language === 'sw'
              ? 'Vitabu, past papers na PDF za mitihani'
              : 'Textbooks, past exam papers & reading guides',
          image: '/src/assets/images/library_reading_hall_1796459656377.jpg',
          route: 'library',
          icon: Library,
          accent: '#0D9488',
        },
        {
          title: t('aiLearning'),
          desc:
            language === 'sw'
              ? 'Zungumza na Elara AI kwa sauti au maandishi'
              : 'Interactive Voice & Text AI Tutor in Swahili',
          image: '/src/assets/images/course_ai_neural_1796459654493.jpg',
          route: 'ai',
          icon: Sparkles,
          accent: '#D97706',
        },
        {
          title: t('myDashboard'),
          desc:
            language === 'sw'
              ? 'Tazama alama zako, ratiba ya masomo na vyeti'
              : 'Track progress, timetable & earned certificates',
          image: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
          route: 'profile',
          icon: Award,
          accent: '#10B981',
        },
      ],
    },
    {
      categoryTitle: language === 'sw' ? 'Teknolojia & Jamii (Tech & Community)' : 'Tech & Community Hub',
      items: [
        {
          title: t('techHub'),
          desc:
            language === 'sw'
              ? 'Kompyuta, Python, Web, mtandao na usalama mtandaoni'
              : 'Coding, IT networking, cybersecurity & web development',
          image: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
          route: 'tech',
          icon: Cpu,
          accent: '#7C3AED',
        },
        {
          title: t('skillsAcademy'),
          desc:
            language === 'sw'
              ? 'Ubunifu wa picha, ujasiriamali na ujuzi wa digitali'
              : 'Graphic design, freelancing & practical digital skills',
          image: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
          route: 'tech',
          techCategory: 'digital_skills',
          icon: Award,
          accent: '#0D9488',
        },
        {
          title: t('teachersPortal'),
          desc:
            language === 'sw'
              ? 'Walimu wanaandaa masomo, vitabu na mitihani'
              : 'Teachers create subjects, quizzes & learning guides',
          image: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
          route: 'teacher',
          icon: GraduationCap,
          accent: '#4F46E5',
        },
        {
          title: language === 'sw' ? 'Wanachama & Jamii' : 'Members & Community',
          desc:
            language === 'sw'
              ? 'Ona wanachama walio Online/Offline, fuata na tazama post na mitihani yao'
              : 'See online/offline members, follow accounts, and view posts & exams',
          image: '/src/assets/images/library_reading_hall_1796459656377.jpg',
          route: 'community',
          icon: Users,
          accent: '#E11D48',
        },
      ],
    },
  ];

  const studentFirstName = (user?.full_name || 'Student').split(' ')[0];

  return (
    <div className="space-y-9 pb-10">


      {/* 0. WEB UPDATES DASHBOARD (5 Trending Updates Banner at Top) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-4">
        {/* Live Ticker Bar */}
        <LiveTickerBar messages={topTickerMessages} />

        <div
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          className="relative"
        >
          <div className="flex items-center justify-end gap-1.5 mb-2">
            <button
              type="button"
              onClick={() => scrollCarousel(-1)}
              aria-label="Scroll left"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] flex items-center justify-center text-[#0A0A0A] dark:text-white hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel(1)}
              aria-label="Scroll right"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] flex items-center justify-center text-[#0A0A0A] dark:text-white hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div
            ref={carouselRef}
            className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth"
            style={{ scrollbarWidth: 'thin' }}
          >
            {announcementSlides.map((slide) => (
              <div
                key={slide.id}
                className="snap-start shrink-0 w-[86%] sm:w-[48%] lg:w-[32%] bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] bg-neutral-900 overflow-hidden relative">
                    <img
                      src={slide.image}
                      alt={slide.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                      <StatusBlinkBadge status={slide.liveStatus} language={language} />
                      <span className="px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-mono">
                        {slide.date}
                      </span>
                    </div>
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-semibold text-white/95">
                      <span>{slide.source}</span>
                      <span className="opacity-80">{slide.tag}</span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm sm:text-base font-bold text-[#0A0A0A] dark:text-white mb-1 line-clamp-1">
                      {slide.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {slide.bio}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSlide(slide)}
                    style={{ backgroundColor: accentColor }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t('viewBtn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(slide.route)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                  >
                    <span>{slide.tag}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 1. HERO BANNER & SEARCH */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
        <div
          style={{
            background: `linear-gradient(135deg, ${accentColor}18 0%, ${accentColor}08 100%)`,
          }}
          className="border border-slate-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-10 relative overflow-hidden shadow-xs"
        >
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-[#141414]/80 border border-slate-200 dark:border-neutral-700 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
              <span>{language === 'sw' ? 'Elimu Bora ya Kidijitali Tanzania' : 'Next-Gen Digital Learning & Schools'}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-[#0A0A0A] dark:text-white tracking-tight">
              {language === 'sw' ? `Karibu tena, ${studentFirstName}!` : `Welcome back, ${studentFirstName}!`}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {language === 'sw'
                ? 'Fuatilia masomo yako, pakua mitihani ya necta na mock kwenye maktaba, au zungumza na Elara AI kwa sauti kukujengea mpango wako wa mafanikio.'
                : 'Explore your lessons, download NECTA and mock exams in the library, or speak with Elara AI voice tutor to master any subject.'}
            </p>
          </div>
        </div>

        {/* 2. SEARCH BAR */}
        <div className="relative pt-1">
          <div className="flex items-center bg-white dark:bg-[#141414] border-2 border-slate-200 dark:border-neutral-800 focus-within:border-[var(--brand-accent)] rounded-xl px-4 py-3 shadow-xs transition-colors">
            <Search className="w-5 h-5 text-slate-400 shrink-0 mr-3" />
            <input
              type="text"
              value={heroSearch || ''}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full bg-transparent text-sm text-[#0A0A0A] dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
            {heroSearch && (
              <button
                type="button"
                onClick={() => setHeroSearch('')}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3. STUDENT & TECH DASHBOARD CARDS SECTIONS */}
      {studentDashboardSections.map((sec, idx) => (
        <section key={idx} className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-[#0A0A0A] dark:text-white">
              {sec.categoryTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {sec.items.map((item, iIdx) => {
              const IconComp = item.icon;
              return (
                <div
                  key={iIdx}
                  onClick={() =>
                    item.route === 'community'
                      ? navigate('community', { communityTab: 'students' })
                      : navigate(item.route, item.techCategory ? { techCategory: item.techCategory } : undefined)
                  }
                  className="group bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden hover:border-slate-400 dark:hover:border-neutral-600 transition-all cursor-pointer flex flex-col justify-between shadow-xs"
                >
                  <div className="aspect-[16/10] overflow-hidden relative">
                    <img
                      src={item.image}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <div
                      style={{ backgroundColor: item.accent }}
                      className="absolute top-3 left-3 w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md"
                    >
                      <IconComp className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[#0A0A0A] dark:text-white group-hover:text-[var(--brand-accent)] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>

                    <div className="pt-2 flex items-center justify-between text-xs font-semibold" style={{ color: item.accent }}>
                      <span>{language === 'sw' ? 'Fungua' : 'Explore'}</span>
                      <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {/* 4. LIVE MEMBERS ONLINE & OFFLINE SPOTLIGHT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 theme-accent-text" />
                <h2 className="text-base sm:text-lg font-bold text-[#0A0A0A] dark:text-white">
                  {language === 'sw' ? 'Wanachama wa Elara Learn' : 'Elara Learn Members'}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 font-medium">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-mono tabular-nums">{membersStats.online_count}</span>{' '}
                  {language === 'sw' ? 'Online sasa' : 'Online now'}
                </span>
                <span className="text-slate-300 dark:text-neutral-700">·</span>
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  <span className="font-mono tabular-nums">{membersStats.offline_count}</span>{' '}
                  {language === 'sw' ? 'Offline' : 'Offline'}
                </span>
                <span className="text-slate-300 dark:text-neutral-700">·</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {membersStats.total_count} {language === 'sw' ? 'Jumla' : 'Total'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('community', { communityTab: 'students' })}
              style={{ backgroundColor: accentColor }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold hover:opacity-95 cursor-pointer whitespace-nowrap"
            >
              <span>{language === 'sw' ? 'Tazama Wanachama Wote' : 'View All Members'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {membersPreview.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {membersPreview.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => navigate('community', { communityTab: 'students', memberId: m.id })}
                  className="text-left p-3.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 hover:border-[var(--brand-accent)] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-11 h-11 rounded-full p-0.5 bg-gradient-to-tr from-[var(--brand-accent)] to-amber-400 shrink-0">
                      {m.avatar_url ? (
                        <img
                          src={m.avatar_url}
                          alt={m.full_name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full rounded-full object-cover bg-white dark:bg-[#141414]"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-white dark:bg-[#141414] flex items-center justify-center font-bold text-sm text-[#0A0A0A] dark:text-white">
                          {String(m.full_name || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate">
                          {m.full_name}
                        </span>
                        {Number(m.is_verified) === 1 && (
                          <BadgeCheck className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 truncate">
                        <span>
                          @{m.nickname || String(m.full_name || 'member').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_')}
                        </span>
                        <span>·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            m.is_online ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              m.is_online ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {m.is_online ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <div className="text-[11px] font-mono font-bold tabular-nums text-[#0A0A0A] dark:text-white">
                      {m.posts_count || 0} {language === 'sw' ? 'Post' : 'Posts'}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-500">
                      <Heart className="w-3 h-3" />
                      <span className="tabular-nums">{m.account_likes_count || 0}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              {language === 'sw' ? 'Hakuna wanachama waliopo bado.' : 'No registered members yet.'}
            </p>
          )}
        </div>
      </section>

      {/* SELECTED SLIDE MODAL */}
      {selectedSlide && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="aspect-[16/9] relative bg-black">
              <img
                src={selectedSlide.image}
                alt={selectedSlide.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedSlide(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                <span className="text-xs font-mono">{selectedSlide.source} · {selectedSlide.date}</span>
                <StatusBlinkBadge status={selectedSlide.liveStatus} language={language} />
              </div>
            </div>

            <div className="p-6 space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-[#0A0A0A] dark:text-white">
                {selectedSlide.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedSlide.bio}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    const r = selectedSlide.route;
                    setSelectedSlide(null);
                    navigate(r);
                  }}
                  style={{ backgroundColor: accentColor }}
                  className="px-5 py-2.5 rounded-xl text-white text-xs font-semibold cursor-pointer"
                >
                  {language === 'sw' ? 'Nenda Kwenye Ukurasa' : 'Open Related Page'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSlide(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  {language === 'sw' ? 'Funga' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
