import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Trophy,
  UserPlus,
  LogIn,
  BookOpen,
  Library,
  Cpu,
  Sparkles,
  CheckCircle2,
  Globe,
} from 'lucide-react';
import { AnimatedBrandName } from '../components/Logo.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';

export const WelcomeLandingPage: React.FC = () => {
  const { navigate, t, language, activeLanguageObj, openLanguagePicker, siteSettings, accentColor } =
    useApp();

  const [stats, setStats] = useState({
    totalStudents: 0,
    totalCourses: 0,
    totalSubjects: 0,
    totalBooks: 0,
    totalMaterials: 0,
    totalTeachers: 0,
  });

  useEffect(() => {
    apiRequest<any>('/api/stats').then(setStats).catch(() => {});
  }, []);

  const stepsGuide = [
    {
      step: '01',
      title: language === 'sw' ? 'Chagua Lugha' : 'Choose Your Language',
      desc:
        language === 'sw'
          ? `Umechagua ${activeLanguageObj.flag} ${activeLanguageObj.nativeName}. Unaweza kubadili lugha muda wowote juu.`
          : `Active language: ${activeLanguageObj.flag} ${activeLanguageObj.nativeName}. You can switch anytime at the top.`,
      done: true,
    },
    {
      step: '02',
      title: language === 'sw' ? 'Jisajili au Ingia' : 'Register or Sign In',
      desc:
        language === 'sw'
          ? 'Jaza jina, namba ya simu, ngazi ya elimu, shule na combi (kwa A-Level) au ingia kama una akaunti.'
          : 'Enter your name, phone, education level, school, and A-Level combination, or sign in to your account.',
      done: false,
    },
    {
      step: '03',
      title: language === 'sw' ? 'Fungua Dashibodi Kamili' : 'Unlock Full Dashboard',
      desc:
        language === 'sw'
          ? 'Mara baada ya kuingia utaona dashibodi ya matangazo, kategoria za picha, masomo, maktaba na mitihani.'
          : 'Once signed in, your Home dashboard opens with scrolling announcements, category cards, books, and exams.',
      done: false,
    },
  ];

  const visionCards = [
    {
      title: language === 'sw' ? 'Elimu kwa Kila Mtu' : 'Education for Everyone',
      text:
        language === 'sw'
          ? 'Kuwezesha kila mwanafunzi kupata masomo bora na vitabu popote alipo kwa urahisi.'
          : 'Giving every student easy access to clear notes, textbooks, and practice tests anywhere.',
      boxStyle: 'theme-accent-soft',
      accentText: 'theme-accent-text',
    },
    {
      title: language === 'sw' ? 'Ujuzi wa Teknolojia' : 'Practical Tech Skills',
      text:
        language === 'sw'
          ? 'Kuandaa vijana kwa kazi za kisasa kupitia masomo ya kompyuta, programu, na AI.'
          : 'Preparing learners for modern careers through hands-on coding, IT, and AI labs.',
      boxStyle: 'bg-blue-50/80 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/70',
      accentText: 'text-blue-700 dark:text-blue-400',
    },
    {
      title: language === 'sw' ? 'Lugha Rafiki' : 'Learn in Your Language',
      text:
        language === 'sw'
          ? 'Kufanya maarifa yaeleweke kwa haraka kwa Kiswahili, Kiingereza, na lugha nyingi.'
          : 'Making difficult ideas simple to grasp in Kiswahili, English, and global languages.',
      boxStyle: 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/70',
      accentText: 'text-emerald-700 dark:text-emerald-400',
    },
  ];

  const achievementBoxes = [
    {
      value: `${stats.totalSubjects}+`,
      label: language === 'sw' ? 'Masomo Kamili' : 'Complete Subjects',
      detail: language === 'sw' ? 'Msingi hadi Chuo Kikuu' : 'Primary to University',
      boxStyle: 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/70',
      numColor: 'text-amber-700 dark:text-amber-400',
    },
    {
      value: `${stats.totalCourses}+`,
      label: language === 'sw' ? 'Kozi za Teknolojia' : 'Tech Courses',
      detail: language === 'sw' ? 'Zenye mazoezi ya vitendo' : 'With hands-on labs',
      boxStyle: 'bg-violet-50/80 dark:bg-violet-950/30 border-violet-200 dark:border-violet-900/70',
      numColor: 'text-violet-700 dark:text-violet-400',
    },
    {
      value: `${stats.totalBooks}+`,
      label: language === 'sw' ? 'Vitabu vya Maktaba' : 'Library Books',
      detail: language === 'sw' ? 'Kusoma mtandaoni bure' : 'Free online reading',
      boxStyle: 'bg-teal-50/80 dark:bg-teal-950/30 border-teal-200 dark:border-teal-900/70',
      numColor: 'text-teal-700 dark:text-teal-400',
    },
    {
      value: `${stats.totalMaterials}+`,
      label: language === 'sw' ? 'Nyaraka na Mitihani' : 'Study Materials',
      detail: language === 'sw' ? 'Vyeti vyenye QR' : 'QR-verified certificates',
      boxStyle: 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/70',
      numColor: 'text-rose-700 dark:text-rose-400',
    },
  ];

  const photoHighlights = [
    {
      title: language === 'sw' ? 'Masomo ya Darasani' : 'School & College Notes',
      caption: language === 'sw' ? 'Msingi, Sekondari, A-Level & Vyuo' : 'Primary, O-Level, A-Level & Uni',
      image: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
      icon: BookOpen,
    },
    {
      title: language === 'sw' ? 'Maktaba ya Kidijitali' : 'Digital Library Hall',
      caption: language === 'sw' ? 'Vitabu, Hadithi na Mitihani' : 'Books, Stories & Timed Exams',
      image: '/src/assets/images/library_reading_hall_1796459656377.jpg',
      icon: Library,
    },
    {
      title: language === 'sw' ? 'Kituo cha Teknolojia' : 'Technology & Coding Hub',
      caption: language === 'sw' ? 'Kompyuta, Programu & Usalama' : 'Coding, IT & Cyber Safety',
      image: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
      icon: Cpu,
    },
    {
      title: language === 'sw' ? 'Msaidizi wa Masomo AI' : 'Smart AI Study Helper',
      caption: language === 'sw' ? 'Majibu ya haraka hatua kwa hatua' : 'Instant step-by-step guidance',
      image: '/src/assets/images/course_ai_neural_1796459654493.jpg',
      icon: Sparkles,
    },
  ];

  return (
    <div className="space-y-14 pb-16">
      {/* HERO WELCOME SECTION (BEFORE DASHBOARD) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
              <AnimatedBrandName className="text-base sm:text-lg" />
              <span aria-hidden="true">·</span>
              <span style={{ color: accentColor }}>{siteSettings.tagline || 'Jifunze Leo, Jenga Kesho.'}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#0A0A0A] dark:text-white tracking-tight leading-[1.12] mb-4 max-w-2xl">
              {language === 'sw'
                ? 'Karibu ELARA LEARN — Mtandao Wako wa Masomo, Vitabu na Teknolojia.'
                : 'Welcome to ELARA LEARN — Your Connected Hub for School, Books & Tech.'}
            </h1>

            <p className="text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed mb-6">
              {language === 'sw'
                ? 'SMART · BRAIN · STUDY · MONEY · LIFE — Jiunge sasa ili kufungua dashibodi yako, matangazo, kategoria za picha, masomo ya shule, vitabu na mitihani.'
                : 'SMART · BRAIN · STUDY · MONEY · LIFE — Register or sign in now to unlock your learning dashboard, category cards, books, and practice exams.'}
            </p>

            {/* Primary Account Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <button
                type="button"
                onClick={() => navigate('register')}
                style={{ backgroundColor: accentColor }}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-white text-sm sm:text-base font-bold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <UserPlus className="w-5 h-5" />
                <span>{language === 'sw' ? 'Jisajili Hapa' : 'Register Here'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('login')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border-2 border-[#0A0A0A] dark:border-white text-[#0A0A0A] dark:text-white text-sm sm:text-base font-bold hover:bg-slate-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <LogIn className="w-5 h-5" style={{ color: accentColor }} />
                <span>{language === 'sw' ? 'Ingia (Sign In)' : 'Sign In'}</span>
              </button>

              <button
                type="button"
                onClick={openLanguagePicker}
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span className="text-base leading-none">{activeLanguageObj.flag}</span>
                <Globe className="w-3.5 h-3.5" />
                <span>{activeLanguageObj.nativeName}</span>
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'sw'
                ? 'Kumbuka: Ni lazima ujisajili au uingie kwanza ili kufungua ukurasa wa ndani wa Home (Dashibodi na Kategoria zote).'
                : 'Note: Registration or sign-in is required to unlock the full Home dashboard and learning categories.'}
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-neutral-900 relative">
              <img
                src="/src/assets/images/hero_smartothro_campus_1796459654340.jpg"
                alt="Students learning together at ELARA LEARN"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <div className="text-xs font-semibold uppercase tracking-wider text-white/80 mb-1">
                  ELARA LEARN Network
                </div>
                <div className="text-lg font-bold">
                  {language === 'sw'
                    ? 'Ungana na wanafunzi na walimu kwa mafanikio ya kesho'
                    : 'Connect with learners, books, and future-ready skills'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* LIVE STATS STRIP (WANAFUNZI, NYARAKA, WALIMU & VYUO) */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5">
          {[
            { label: language === 'sw' ? 'Wanafunzi' : t('totalStudents'), value: stats.totalStudents },
            { label: language === 'sw' ? 'Nyaraka na Mitihani' : t('totalMaterials'), value: stats.totalMaterials },
            { label: language === 'sw' ? 'Walimu' : t('totalTeachers'), value: stats.totalTeachers },
            { label: language === 'sw' ? 'Masomo & Vyuo' : 'Subjects & Colleges', value: stats.totalSubjects },
            { label: language === 'sw' ? 'Vitabu & Kozi' : t('totalCourses'), value: stats.totalCourses + stats.totalBooks },
          ].map((stat, idx) => (
            <div
              key={stat.label}
              className={`px-2 ${idx > 0 ? 'sm:border-l sm:border-slate-200 dark:sm:border-neutral-800 sm:pl-5' : ''}`}
            >
              <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                {stat.value}
              </div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* STEP-BY-STEP GUIDE SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw' ? 'Muongozo wa Hatua kwa Hatua' : 'How to Get Started'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {language === 'sw'
              ? 'Fuata hatua hizi rahisi ili kufungua ukurasa wako kamili wa masomo'
              : 'Follow these 3 simple steps to unlock your full study dashboard'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {stepsGuide.map((item) => (
            <div
              key={item.step}
              className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg text-white"
                    style={{ backgroundColor: item.done ? '#059669' : accentColor }}
                  >
                    {language === 'sw' ? `Hatua ${item.step}` : `Step ${item.step}`}
                  </span>
                  {item.done && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                </div>
                <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* GALLERY SHOWCASE OF WHAT IS INSIDE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw' ? 'Picha na Sehemu Utakazokuta Ndani' : 'Inside ELARA LEARN'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {language === 'sw'
              ? 'Ukishajisajili au kuingia utapata sehemu hizi zote kwenye dashibodi yako'
              : 'Register or sign in to access every one of these learning hubs'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {photoHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden"
              >
                <div className="aspect-[4/3] bg-neutral-900 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-2 font-bold text-sm text-[#0A0A0A] dark:text-white mb-1">
                    <Icon className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                    <span>{item.title}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.caption}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* VISION & ACHIEVEMENTS COLORFUL BOXES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold mb-1" style={{ color: accentColor }}>
            <Compass className="w-4 h-4" />
            <span>{t('visionTitle')}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] dark:text-white mb-5">
            {language === 'sw' ? 'Dira Yetu na Malengo' : 'Our Vision & Mission'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {visionCards.map((v) => (
              <div key={v.title} className={`rounded-2xl border p-6 ${v.boxStyle}`}>
                <h3 className={`text-lg font-bold mb-2 ${v.accentText}`}>{v.title}</h3>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{v.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 text-xs font-semibold mb-1" style={{ color: accentColor }}>
            <Trophy className="w-4 h-4" />
            <span>{t('achievementsTitle')}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] dark:text-white mb-5">
            {language === 'sw' ? 'Mafanikio Katika Mtandao Wetu' : 'Network Achievements'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {achievementBoxes.map((ach) => (
              <div key={ach.label} className={`rounded-2xl border p-5 ${ach.boxStyle}`}>
                <div className={`text-3xl font-extrabold font-mono tabular-nums mb-1 ${ach.numColor}`}>
                  {ach.value}
                </div>
                <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">{ach.label}</div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">{ach.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BOTTOM ACCOUNT ENTRY CALLOUT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-[#0A0A0A] text-white rounded-2xl border border-neutral-800 p-7 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold mb-2">
              {language === 'sw'
                ? 'Uko Tayari Kuanza? Jisajili au Ingia Hapa'
                : 'Ready to Start? Register or Sign In'}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {language === 'sw'
                ? 'Unda akaunti yako ya mwanafunzi au mwalimu kwa sekunde chache ili kufungua ukurasa mkuu wenye dashibodi, kategoria za picha, masomo na maktaba.'
                : 'Create your free account or sign in to open the full Home dashboard, category cards, library books, and exams.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('register')}
              style={{ backgroundColor: accentColor }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-white text-sm font-bold hover:opacity-90 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t('register')}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('login')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#0A0A0A] text-sm font-bold hover:bg-slate-200 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{t('signIn')}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
