import React, { useEffect, useState } from 'react';
import {
  Search,
  PlayCircle,
  CheckCircle2,
  Award,
  Download,
  ArrowLeft,
  Terminal,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, downloadTextAsFile } from '../lib/api.ts';

export const TechPage: React.FC = () => {
  const { language, t, navFocus, clearNavFocus, token, navigate } = useApp();
  const [courses, setCourses] = useState<any[]>([]);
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
    if (navFocus.courseId) {
      openCourse(navFocus.courseId);
      clearNavFocus();
    } else if (navFocus.techCategory) {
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
                  value={reviewRating}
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
                  value={reviewText}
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Tech Academy Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-neutral-800 min-h-[210px] flex items-end">
        <img
          src="/src/assets/images/tech_academy_banner_1796459654661.jpg"
          alt="ELARA LEARN Technology learning hub"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/95 via-[#0A0A0A]/65 to-transparent" />
        <div className="relative z-10 p-6 sm:p-8 text-white max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">{t('techHub')}</h1>
          <p className="text-sm text-slate-200">
            {language === 'sw'
              ? 'Jifunze kompyuta, mitandao, kutengeneza programu, usalama mtandaoni, AI, na ubunifu wa kidijitali.'
              : 'Learn computers, IT networking, coding, online safety, AI tools, and practical digital skills.'}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-4">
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
              value={query}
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
    </div>
  );
};
