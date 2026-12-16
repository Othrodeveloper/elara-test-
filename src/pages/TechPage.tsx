import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  PlayCircle,
  CheckCircle2,
  Award,
  Download,
  ArrowLeft,
  Terminal,
  Star,
  Megaphone,
  Rocket,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Eye,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, downloadTextAsFile } from '../lib/api.ts';
import { SocialPostCard, PostComposer } from '../components/SocialPostsHub.tsx';
import {
  ItServiceCategoryGrid,
  ItServiceWorkspace,
  ItServiceInnerHeader,
  ItServiceCategoryKey,
} from '../components/ItServiceCenter.tsx';

export const TechPage: React.FC = () => {
  const { language, t, navFocus, clearNavFocus, token, navigate, accentColor } = useApp();
  const [courses, setCourses] = useState<any[]>([]);
  const [activeService, setActiveService] = useState<ItServiceCategoryKey | null>(null);
  const [showTechComposer, setShowTechComposer] = useState(false);

  const openServicePage = (key: ItServiceCategoryKey | null) => {
    setActiveService(key);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  const [selectedCategory, setSelectedCategory] = useState(navFocus.techCategory || 'all');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [query, setQuery] = useState('');

  const [activeCourse, setActiveCourse] = useState<any | null>(null);
  const [lessons, setLessons] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<Set<number>>(new Set());
  const [certFeedback, setCertFeedback] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [itUpdates, setItUpdates] = useState<any[]>([]);
  const [techPosts, setTechPosts] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  const techShowcaseSlides = [
    {
      id: 'coding-lab',
      category: 'programming',
      tag: 'Software & Python',
      title: language === 'sw' ? 'Maabara ya Coding & Web Full-Stack' : 'Modern Coding & Web Dev Lab',
      desc:
        language === 'sw'
          ? 'Andika kodi za Python, TypeScript na React kwa mifano halisi ya miradi.'
          : 'Write Python, TypeScript, and React applications with guided practical labs.',
      image: '/src/assets/images/tech_coding_workspace_1797103057368.jpg',
    },
    {
      id: 'cyber-net',
      category: 'cybersecurity',
      tag: 'Cybersecurity & IT',
      title: language === 'sw' ? 'Usalama wa Mitandao & Seva' : 'Cybersecurity & Network Operations',
      desc:
        language === 'sw'
          ? 'Jifunze ulinzi wa mifumo, firewall na uchambuzi wa data za mtandao.'
          : 'Master ethical defense, network protocols, firewalls, and infrastructure security.',
      image: '/src/assets/images/tech_cyber_network_1797103060458.jpg',
    },
    {
      id: 'ai-neural',
      category: 'ai',
      tag: 'Artificial Intelligence',
      title: language === 'sw' ? 'Akili Mnemba (AI) & Mashine' : 'AI Engineering & Neural Systems',
      desc:
        language === 'sw'
          ? 'Jenga mifumo ya AI, prompt engineering na uchambuzi wa data.'
          : 'Explore machine learning models, prompt engineering, and applied AI tools.',
      image: '/src/assets/images/course_ai_neural_1796459654493.jpg',
    },
    {
      id: 'digital-skills',
      category: 'digital_skills',
      tag: 'Digital Academy',
      title: language === 'sw' ? 'Ujuzi wa Kidijitali & Ubunifu' : 'Creative Design & Digital Productivity',
      desc:
        language === 'sw'
          ? 'Pata ujuzi wa vitendo wa ofisi, ujasiriamali wa mtandaoni na ubunifu.'
          : 'Build practical digital skills for design, media, and online careers.',
      image: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
    },
    {
      id: 'algo-systems',
      category: 'computer_studies',
      tag: 'Computer Science',
      title: language === 'sw' ? 'Miundo ya Data & Algorithms' : 'Algorithms & Computer Systems',
      desc:
        language === 'sw'
          ? 'Elewa misingi ya sayansi ya kompyuta na utatuzi wa matatizo kwa haraka.'
          : 'Strengthen core computer science logic, data structures, and problem solving.',
      image: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
    },
    {
      id: 'gamez-hub',
      category: 'all',
      serviceKey: 'gamez_zone' as ItServiceCategoryKey,
      tag: 'ELARA STORE GAME',
      badge: 'New',
      title: language === 'sw' ? 'ELARA STORE GAME & Upakuaji wa Magemu' : 'ELARA STORE GAME & Downloads',
      desc:
        language === 'sw'
          ? 'Duka rasmi la magemu ya Android, PC na PPSSPP yenye picha na maelezo kamili.'
          : 'Official game store for Android, PC & PPSSPP downloads and web mini-games.',
      image: '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg',
    },
    {
      id: 'boost-hub',
      category: 'digital_skills',
      serviceKey: 'boost_follower' as ItServiceCategoryKey,
      tag: 'Social Growth',
      badge: 'New',
      title: language === 'sw' ? 'Boost Follower & Akaunti za Kijamii' : 'Boost Follower & Social Channels',
      desc:
        language === 'sw'
          ? 'Kuza akaunti zako za Instagram, TikTok, YouTube, Facebook na Telegram kwa haraka.'
          : 'Grow your Instagram, TikTok, YouTube, Facebook, and Telegram audiences safely.',
      image: '/src/assets/images/it_boost_social_hub_1797416867276.jpg',
    },
  ];

  const [showcasePaused, setShowcasePaused] = useState(false);
  const showcaseRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeCourse || activeService || showcasePaused) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = setInterval(() => {
      const container = showcaseRef.current;
      if (!container) return;
      const { scrollLeft, scrollWidth, clientWidth } = container;
      if (scrollLeft + clientWidth >= scrollWidth - 10) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: 340, behavior: 'smooth' });
      }
    }, 4500);
    return () => clearInterval(timer);
  }, [activeCourse, activeService, showcasePaused]);

  const scrollTechShowcase = (dir: number) => {
    if (showcaseRef.current) {
      showcaseRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
    }
  };

  const trackTabs = [
    { key: 'all', label: t('techTrackAll') },
    { key: 'computer_studies', label: t('techTrackComputer') },
    { key: 'it', label: t('techTrackIt') },
    { key: 'programming', label: t('techTrackProgramming') },
    { key: 'cybersecurity', label: t('techTrackCyber') },
    { key: 'ai', label: t('techTrackAi') },
    { key: 'digital_skills', label: t('techTrackDigital') },
    { key: 'advanced_tech', label: t('techTrackAdvanced') },
  ];

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (selectedLevel !== 'All') params.set('level', selectedLevel);
    if (query.trim()) params.set('q', query.trim());
    apiRequest<{ courses: any[] }>(`/api/courses?${params.toString()}`)
      .then((r) => setCourses(r.courses || []))
      .catch(() => {});
  }, [selectedCategory, selectedLevel, query]);

  useEffect(() => {
    apiRequest<{ news: any[] }>('/api/news')
      .then((r) => setItUpdates((r.news || []).slice(0, 6)))
      .catch(() => {});
    apiRequest<{ announcements: any[] }>('/api/announcements')
      .then((r) => setAnnouncements((r.announcements || []).slice(0, 4)))
      .catch(() => {});
    apiRequest<{ posts: any[] }>('/api/posts?type=tech_lesson')
      .then((r) => setTechPosts(r.posts || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (navFocus.courseId) {
      setActiveService('it_all');
      openCourse(navFocus.courseId);
      clearNavFocus();
    } else if (navFocus.techCategory) {
      setActiveService('it_all');
      setSelectedCategory(navFocus.techCategory);
      clearNavFocus();
    }
  }, [navFocus.courseId, navFocus.techCategory, clearNavFocus]);

  useEffect(() => {
    if (!token) return;
    apiRequest<{ progress: any[] }>('/api/progress', { token })
      .then((r) => {
        setCompletedLessons(
          new Set(
            (r.progress || []).filter((p) => p.item_type === 'lesson' && p.completed).map((p) => p.item_id)
          )
        );
      })
      .catch(() => {});
  }, [token]);

  const openCourse = async (courseId: number) => {
    try {
      const data = await apiRequest<{ course: any; lessons: any[]; reviews: any[] }>(
        `/api/courses/${courseId}`
      );
      setActiveCourse(data.course);
      setLessons(data.lessons || []);
      setReviews(data.reviews || []);
      setActiveLessonIndex(0);
      setCertFeedback('');
    } catch {
      // ignore
    }
  };

  const markLessonComplete = async (lessonId: number) => {
    if (!token) {
      navigate('login');
      return;
    }
    await apiRequest('/api/progress', {
      method: 'POST',
      token,
      body: { item_type: 'lesson', item_id: lessonId, progress_percent: 100, completed: true },
    });
    const nextCompleted = new Set(completedLessons).add(lessonId);
    setCompletedLessons(nextCompleted);

    // Update overall course progress percentage
    if (activeCourse && lessons.length > 0) {
      const doneCount = lessons.filter((l) => nextCompleted.has(l.id)).length;
      const pct = Math.round((doneCount / lessons.length) * 100);
      await apiRequest('/api/progress', {
        method: 'POST',
        token,
        body: {
          item_type: 'course',
          item_id: activeCourse.id,
          progress_percent: pct,
          completed: pct === 100,
        },
      }).catch(() => {});
    }
  };

  const claimCertificate = async () => {
    if (!token) {
      navigate('login');
      return;
    }
    if (!activeCourse) return;
    try {
      const res = await apiRequest<{ certificate: any }>('/api/certificates/issue', {
        method: 'POST',
        token,
        body: { course_id: activeCourse.id },
      });
      setCertFeedback(`Certificate issued: ${res.certificate.cert_code}`);
      navigate('verify', { verifyCode: res.certificate.cert_code });
    } catch (err: any) {
      setCertFeedback(err.message || 'Complete all lessons first.');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      navigate('login');
      return;
    }
    if (!activeCourse || !reviewText.trim()) return;
    await apiRequest('/api/reviews', {
      method: 'POST',
      token,
      body: {
        item_type: 'course',
        item_id: activeCourse.id,
        rating: reviewRating,
        comment: reviewText.trim(),
      },
    });
    setReviewText('');
    openCourse(activeCourse.id);
  };

  if (activeCourse) {
    const activeLesson = lessons[activeLessonIndex];
    const doneInCourse = lessons.filter((l) => completedLessons.has(l.id)).length;
    const progressPct = lessons.length > 0 ? Math.round((doneInCourse / lessons.length) * 100) : 0;

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <button
          type="button"
          onClick={() => setActiveCourse(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('techHub')}</span>
        </button>

        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 mb-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                {activeCourse.subcategory} · {activeCourse.level} · {lessons.length} lessons
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] dark:text-white mb-2">
                {language === 'sw' ? activeCourse.title_sw : activeCourse.title_en}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {language === 'sw' ? activeCourse.description_sw : activeCourse.description_en}
              </p>
            </div>

            <div className="min-w-[220px] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-500">Completion</span>
                <span className="font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                  {progressPct}%
                </span>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full theme-accent-bg" style={{ width: `${progressPct}%` }} />
              </div>
              <button
                type="button"
                onClick={claimCertificate}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>{t('claimCertificate')}</span>
              </button>
              {certFeedback && <p className="text-xs theme-accent-text">{certFeedback}</p>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Lesson Curriculum List */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-4">
              <h2 className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-3">Course Lessons</h2>
              <div className="space-y-1.5">
                {lessons.map((l, idx) => {
                  const isDone = completedLessons.has(l.id);
                  const isActive = idx === activeLessonIndex;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setActiveLessonIndex(idx)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                        isActive
                          ? 'theme-accent-soft'
                          : 'border-slate-100 dark:border-neutral-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
                          {idx + 1}. {language === 'sw' ? l.title_sw : l.title_en}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {l.duration_mins} mins
                        </div>
                      </div>
                      {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeCourse.project_brief_en && (
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5">
                <div className="text-xs font-semibold theme-accent-text mb-1">Capstone Project</div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === 'sw' ? activeCourse.project_brief_sw : activeCourse.project_brief_en}
                </p>
              </div>
            )}
          </div>

          {/* Active Lesson Workspace */}
          <div className="lg:col-span-8 space-y-6">
            {activeLesson ? (
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
                  <div>
                    <div className="text-xs text-slate-500 font-mono">
                      Lesson {activeLessonIndex + 1} · {activeLesson.duration_mins} mins
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#0A0A0A] dark:text-white mt-1">
                      {language === 'sw' ? activeLesson.title_sw : activeLesson.title_en}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => markLessonComplete(activeLesson.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      completedLessons.has(activeLesson.id)
                        ? 'bg-emerald-700 text-white'
                        : 'theme-accent-btn'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {completedLessons.has(activeLesson.id) ? t('completed') : t('markComplete')}
                    </span>
                  </button>
                </div>

                {/* Video Player Module */}
                <div className="aspect-video rounded-xl bg-[#0A0A0A] text-white flex flex-col items-center justify-center p-6 text-center">
                  <PlayCircle className="w-12 h-12 theme-accent-text mb-2" />
                  <p className="text-sm font-semibold">
                    {language === 'sw' ? activeLesson.title_sw : activeLesson.title_en}
                  </p>
                  <p className="text-xs text-sky-200 mt-1">Interactive Video & Lab Walkthrough</p>
                </div>

                {/* Tutorial Prose */}
                <div>
                  <h3 className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-2">
                    Step-by-Step Guide
                  </h3>
                  <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {language === 'sw' ? activeLesson.content_sw : activeLesson.content_en}
                  </p>
                </div>

                {/* Practical Code / Lab */}
                {activeLesson.practical_code && (
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0A0A0A] dark:text-sky-300 mb-2">
                      <Terminal className="w-4 h-4 theme-accent-text" />
                      <span>Practical Lab & Code Example</span>
                    </div>
                    <pre className="p-4 rounded-xl bg-[#0A0A0A] text-sky-100 text-xs font-mono overflow-x-auto leading-relaxed">
                      <code>{activeLesson.practical_code}</code>
                    </pre>
                  </div>
                )}

                {activeLesson.exercise_prompt && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
                    <div className="text-xs font-semibold theme-accent-text mb-1">Hands-On Exercise</div>
                    <p className="text-sm text-[#0A0A0A] dark:text-white">{activeLesson.exercise_prompt}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextAsFile(
                        `${activeCourse.slug}-lesson-${activeLessonIndex + 1}.txt`,
                        `${activeCourse.title_en}\n${activeLesson.title_en}\n\n${activeLesson.content_en}\n\nCode:\n${activeLesson.practical_code}\n\nExercise:\n${activeLesson.exercise_prompt}`
                      )
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-[#0A0A0A] dark:text-white cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{t('downloadNotes')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('ai')}
                    className="text-xs font-semibold theme-accent-text hover:underline cursor-pointer"
                  >
                    Need help with code or practice? Open AI Helper →
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                No lessons published for this course yet.
              </div>
            )}

            {/* Course Reviews */}
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white">Student Reviews</h3>
              <form onSubmit={submitReview} className="flex flex-col sm:flex-row gap-3">
                <select
                  value={reviewRating ?? 5}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={reviewText ?? ''}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share feedback on this course..."
                  className="flex-1 px-4 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
                >
                  Post Review
                </button>
              </form>

              <div className="space-y-3 pt-2">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-100 dark:border-neutral-800"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#0A0A0A] dark:text-white">{rev.full_name}</span>
                      <span className="inline-flex items-center gap-1 theme-accent-text font-mono">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeService !== null) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <ItServiceInnerHeader
          activeService={activeService}
          onBackToDashboard={() => openServicePage(null)}
          onSelectService={(key) => openServicePage(key)}
        />

        {activeService !== 'it_all' ? (
          <ItServiceWorkspace
            activeService={activeService}
            onSelectService={(key) => openServicePage(key)}
          />
        ) : (
          <div className="space-y-8 pt-2">
            {/* IT ALL INNER PAGE: Existing Categories, Courses, Updates & Posts */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-[#0A0A0A] dark:text-white">
                  {language === 'sw' ? 'Kategory, Kozi & Posti Zote za IT' : 'All IT Tracks, Courses & Posts'}
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {courses.length} {language === 'sw' ? 'kozi' : 'courses'} · {techPosts.length}{' '}
                  {language === 'sw' ? 'posti' : 'posts'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#141414] rounded-xl border border-slate-200 dark:border-neutral-800">
                {trackTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSelectedCategory(tab.key)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === tab.key
                        ? 'theme-accent-bg'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {['All', 'Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedLevel(lvl)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        selectedLevel === lvl
                          ? 'theme-accent-bg theme-accent-border'
                          : 'bg-white dark:bg-[#141414] border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query ?? ''}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('searchPlaceholder')}
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Course Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => openCourse(course.id)}
                  className="text-left bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden hover:border-[var(--brand-accent)] transition-colors flex flex-col cursor-pointer"
                >
                  <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                    {course.image_url ? (
                      <img
                        src={course.image_url}
                        alt={language === 'sw' ? course.title_sw : course.title_en}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#0A0A0A] text-white flex items-center justify-center p-4 font-display font-bold">
                        {course.subcategory}
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                        {course.subcategory} · {course.level} · {course.lesson_count || 1} lessons
                      </div>
                      <h2 className="text-lg font-bold text-[#0A0A0A] dark:text-white mb-2">
                        {language === 'sw' ? course.title_sw : course.title_en}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                        {language === 'sw' ? course.description_sw : course.description_en}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-neutral-800 text-xs font-semibold theme-accent-text">
                      Open Course & Labs →
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Live IT Updates, Announcements & Community Tech Lessons */}
            <section className="space-y-5 pt-4 border-t border-slate-200 dark:border-neutral-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Rocket className="w-5 h-5 theme-accent-text" />
                  <div>
                    <h2 className="text-xl font-bold text-[#0A0A0A] dark:text-white">
                      {language === 'sw' ? 'Updates Zote & Mafunzo ya IT' : 'All IT Updates & Community Trainings'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {language === 'sw'
                        ? 'Matangazo ya teknolojia, updates mpya, na masomo yaliyotumwa na wanafunzi na walimu.'
                        : 'Latest tech announcements, platform updates, and practical IT lessons shared by members.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTechComposer((p) => !p)}
                  className="px-4 py-2 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
                >
                  {showTechComposer
                    ? language === 'sw'
                      ? 'Funga Fomu ya Post'
                      : 'Close Post Form'
                    : language === 'sw'
                    ? '+ Posti Somo la IT'
                    : '+ Post Tech Lesson'}
                </button>
              </div>

              {showTechComposer && (
                <PostComposer
                  defaultType="tech_lesson"
                  onCreated={(post) => {
                    setTechPosts((prev) => [post, ...prev]);
                    setShowTechComposer(false);
                  }}
                />
              )}

              {(announcements.length > 0 || itUpdates.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {announcements.map((ann) => (
                    <div
                      key={`ann-${ann.id}`}
                      className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-2"
                    >
                      <div className="flex items-center gap-2 text-[11px] font-bold theme-accent-text">
                        <Megaphone className="w-3.5 h-3.5" />
                        <span>{ann.source_name || 'IT Update'}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                        {language === 'sw' ? ann.title_sw : ann.title_en}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                        {language === 'sw' ? ann.message_sw : ann.message_en}
                      </p>
                    </div>
                  ))}
                  {itUpdates.map((item) => (
                    <div
                      key={`news-${item.id}`}
                      onClick={() => navigate('news')}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && navigate('news')}
                      className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-2 hover:border-[var(--brand-accent)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold theme-accent-text">{item.category || 'IT Update'}</span>
                        <span className="font-mono text-slate-400">{String(item.published_at || '').slice(0, 10)}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0A0A0A] dark:text-white line-clamp-2">
                        {language === 'sw' ? item.title_sw : item.title_en}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                        {language === 'sw' ? item.summary_sw : item.summary_en}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {techPosts.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                    {language === 'sw' ? 'Masomo ya Tech / IT Kutoka kwa Jamii' : 'Community Tech & IT Lessons'}
                  </h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {techPosts.map((post) => (
                      <SocialPostCard
                        key={post.id}
                        post={post}
                        onUpdated={(upd) => setTechPosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)))}
                        onDeleted={(id) => setTechPosts((prev) => prev.filter((p) => Number(p.id) !== id))}
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* TOP AUTO-SCROLLING TECH DASHBOARD (HomePage Style) */}
      <section
        onMouseEnter={() => setShowcasePaused(true)}
        onMouseLeave={() => setShowcasePaused(false)}
        className="space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0A0A] dark:text-white">
              {t('techHub')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {language === 'sw'
                ? 'Kadi za huduma na teknolojia zinazosonga kulia zenye kozi, magemu na vifaa vya kidijitali.'
                : 'Auto-scrolling tech & service highlights featuring coding labs, games, and digital tools.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollTechShowcase(-1)}
              aria-label="Scroll left"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] flex items-center justify-center text-[#0A0A0A] dark:text-white hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTechShowcase(1)}
              aria-label="Scroll right"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] flex items-center justify-center text-[#0A0A0A] dark:text-white hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={showcaseRef}
          className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth"
          style={{ scrollbarWidth: 'thin' }}
        >
          {techShowcaseSlides.map((slide: any) => {
            const targetService: ItServiceCategoryKey = slide.serviceKey || 'it_all';
            return (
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
                      <span className="px-2.5 py-0.5 rounded-full bg-black/70 text-white text-xs font-medium backdrop-blur-xs">
                        {slide.tag}
                      </span>
                      {slide.badge ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-xs font-bold shadow-xs">
                          {slide.badge}
                        </span>
                      ) : null}
                    </div>
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white/95">
                      <span>Service Center Elara</span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm sm:text-base font-bold text-[#0A0A0A] dark:text-white mb-1 line-clamp-1">
                      {slide.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {slide.desc}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      openServicePage(targetService);
                      if (targetService === 'it_all') {
                        setSelectedCategory(slide.category);
                      }
                    }}
                    style={{ backgroundColor: accentColor }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{language === 'sw' ? 'Fungua' : 'Open'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      openServicePage(targetService);
                      if (targetService === 'it_all') {
                        setSelectedCategory(slide.category);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                  >
                    <span>{slide.tag}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SERVICE CENTER ELARA HERO BANNER (HomePage Style) */}
      <section
        style={{
          background: `linear-gradient(135deg, ${accentColor}18 0%, ${accentColor}08 100%)`,
        }}
        className="border border-slate-200 dark:border-neutral-800 rounded-3xl p-6 sm:p-9 relative overflow-hidden shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 dark:bg-[#141414]/85 border border-slate-200 dark:border-neutral-700 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
            <span>{language === 'sw' ? 'Kituo Kikuu cha Huduma na Teknolojia' : 'Central Digital Services & Technology Hub'}</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-[#0A0A0A] dark:text-white tracking-tight">
            SERVICE CENTER ELARA
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {language === 'sw'
              ? 'Chagua huduma unayohitaji hapa chini kufungua ukurasa wake kamili: IT All, ELARA STORE GAME, Boost Follower, Panel, Channel TV, Movies, Tips Betting, Payment Link, Bot Free Get, Gift Today, Tools na QDL.'
              : 'Pick any service card below to open its full page: IT All, ELARA STORE GAME, Boost Follower, Panel, Channel TV, Movies, Match Tips, Payment Link, Bot Free Get, Gift Today, Tools, and QDL.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openServicePage('it_all')}
            style={{ backgroundColor: accentColor }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-white text-xs sm:text-sm font-bold hover:opacity-95 cursor-pointer"
          >
            <span>{language === 'sw' ? 'Fungua IT All' : 'Open IT All'}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openServicePage('gamez_zone')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-xs sm:text-sm font-bold text-[#0A0A0A] dark:text-white hover:border-[var(--brand-accent)] cursor-pointer"
          >
            <span>ELARA STORE GAME</span>
          </button>
          <button
            type="button"
            onClick={() => openServicePage('gift_today')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-xs sm:text-sm font-bold text-[#0A0A0A] dark:text-white hover:border-[var(--brand-accent)] cursor-pointer"
          >
            <span>{language === 'sw' ? 'Gift Today' : 'Gift Today'}</span>
          </button>
        </div>
      </section>

      {/* MAIN IT SERVICE CENTER DASHBOARD CARDS (HomePage Style) */}
      <ItServiceCategoryGrid
        activeService={activeService}
        onSelectService={(key) => openServicePage(key)}
      />
    </div>
  );
};
