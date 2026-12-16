import React, { useEffect, useState } from 'react';
import {
  Search,
  BookOpen,
  Download,
  Bookmark,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Award,
  Crown,
  Lock,
  Printer,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Megaphone,
  X,
  Eye,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { SocialPostCard } from '../components/SocialPostsHub.tsx';

const LANDSCAPE_BOOK_COVERS = [
  '/src/assets/images/library_reading_hall_1796459656377.jpg',
  '/src/assets/images/course_ai_neural_1796459654493.jpg',
  '/src/assets/images/tech_academy_banner_1796459654661.jpg',
  '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
  '/src/assets/images/book_cover_sciences_1796459655634.jpg',
  '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
];

function getBookLandscapeImage(book: any): string {
  if (book?.cover_url && typeof book.cover_url === 'string' && book.cover_url.trim()) {
    return book.cover_url;
  }
  const idx = Math.abs(Number(book?.id || 0)) % LANDSCAPE_BOOK_COVERS.length;
  return LANDSCAPE_BOOK_COVERS[idx];
}

export const LibraryPage: React.FC = () => {
  const { language, t, navFocus, clearNavFocus, token, user, setUserAuth, navigate, accentColor } = useApp();
  const [mainTab, setMainTab] = useState<'books' | 'exams' | 'saved'>('books');
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [books, setBooks] = useState<any[]>([]);
  const [activeBook, setActiveBook] = useState<any | null>(null);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [savedBookIds, setSavedBookIds] = useState<Set<number>>(new Set());
  const [recentBookIds, setRecentBookIds] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('othronekam_recent_books') || '[]');
    } catch {
      return [];
    }
  });

  // Examination System State
  const [examZoneFilter, setExamZoneFilter] = useState('All');
  const [examTypeFilter, setExamTypeFilter] = useState('all');
  const [examLevelFilter, setExamLevelFilter] = useState('All');
  const [examSubjectFilter, setExamSubjectFilter] = useState('All');
  const [exams, setExams] = useState<any[]>([]);
  const [activeExam, setActiveExam] = useState<any | null>(null);
  const [examQuestions, setExamQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [examResult, setExamResult] = useState<any | null>(null);
  const [examHistory, setExamHistory] = useState<any[]>([]);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [pdfPreviewExam, setPdfPreviewExam] = useState<any | null>(null);
  const [vipModalOpen, setVipModalOpen] = useState(false);
  const [vipPhone, setVipPhone] = useState('');
  const [vipProvider, setVipProvider] = useState('M-Pesa');
  const [vipProcessing, setVipProcessing] = useState(false);
  const [vipSuccessMsg, setVipSuccessMsg] = useState('');
  const [isPremiumLocal, setIsPremiumLocal] = useState(false);
  const [examNavStep, setExamNavStep] = useState<'levels' | 'categories' | 'years_exams'>('levels');
  const [selectedLevelCard, setSelectedLevelCard] = useState<string | null>(null);
  const [selectedCategoryCard, setSelectedCategoryCard] = useState<string | null>(null);
  const pdfFrameRef = React.useRef<HTMLIFrameElement | null>(null);
  const libCarouselRef = React.useRef<HTMLDivElement | null>(null);
  const [libShowcasePaused, setLibShowcasePaused] = useState(false);
  const [libraryUpdatePosts, setLibraryUpdatePosts] = useState<any[]>([]);

  const libraryShowcaseSlides = [
    {
      id: 'digital-study',
      tab: 'books' as const,
      tag: 'Smart Bookshelf',
      title: language === 'sw' ? 'Vitabu vya Kidijitali & PDF' : 'Digital Textbooks & Reading Studio',
      desc:
        language === 'sw'
          ? 'Pakua na usome vitabu vyote vya sayansi, hisabati, hadithi na uhandisi.'
          : 'Download and read curated academic textbooks, guides, and literature online.',
      image: '/src/assets/images/library_digital_study_1797103059228.jpg',
    },
    {
      id: 'exam-archive',
      tab: 'exams' as const,
      tag: 'Past Papers',
      title: language === 'sw' ? 'Kumbukumbu ya Mitihani ya NECTA & Mock' : 'NECTA, TAHOSSA & Regional Exam Papers',
      desc:
        language === 'sw'
          ? 'Mitihani ya miaka iliyopita pamoja na miongozo ya usahihishaji.'
          : 'Verified national and regional examination papers organized by level and year.',
      image: '/src/assets/images/library_exam_papers_1797103058948.jpg',
    },
    {
      id: 'reading-hall',
      tab: 'books' as const,
      tag: 'Study Hall',
      title: language === 'sw' ? 'Ukumbi wa Kujisomea Mtandaoni' : 'Quiet Reading & Research Archive',
      desc:
        language === 'sw'
          ? 'Hifadhi vitabu unavyopenda na fuatilia maendeleo ya usomaji wako.'
          : 'Bookmark your favorite study resources and resume chapters anytime.',
      image: '/src/assets/images/library_reading_hall_1796459656377.jpg',
    },
    {
      id: 'science-series',
      tab: 'books' as const,
      tag: 'STEM Series',
      title: language === 'sw' ? 'Mfululizo wa Vitabu vya Sayansi' : 'Physics, Chemistry & Biology Series',
      desc:
        language === 'sw'
          ? 'Majaribio ya maabara, kanuni za sayansi na mazoezi ya mitihani.'
          : 'Comprehensive STEM reference books for O-Level, A-Level, and college students.',
      image: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
    },
    {
      id: 'algo-books',
      tab: 'books' as const,
      tag: 'Algorithms',
      title: language === 'sw' ? 'Vitabu vya Teknolojia & Hisabati' : 'Mathematics & Computing Reference Shelf',
      desc:
        language === 'sw'
          ? 'Misingi ya hisabati na kompyuta kwa wanafunzi wa vyuo na sekondari.'
          : 'Essential mathematics, logic, and computational problem-solving books.',
      image: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
    },
    {
      id: 'campus-hub',
      tab: 'exams' as const,
      tag: 'Timed Practice',
      title: language === 'sw' ? 'Majaribio ya Muda & Alama Papo Hapo' : 'Timed Exam Simulator & Instant Grading',
      desc:
        language === 'sw'
          ? 'Fanya mitihani kwa kipima muda na upate matokeo na majibu sahihi mara moja.'
          : 'Take timed practice exams with automated scoring and detailed explanations.',
      image: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
    },
  ];

  useEffect(() => {
    if (activeBook || activeExam || libShowcasePaused) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = setInterval(() => {
      const container = libCarouselRef.current;
      if (!container) return;
      const { scrollLeft, scrollWidth, clientWidth } = container;
      if (scrollLeft + clientWidth >= scrollWidth - 10) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: 340, behavior: 'smooth' });
      }
    }, 4500);
    return () => clearInterval(timer);
  }, [activeBook, activeExam, libShowcasePaused]);

  const scrollLibShowcase = (dir: number) => {
    if (libCarouselRef.current) {
      libCarouselRef.current.scrollBy({ left: dir * 340, behavior: 'smooth' });
    }
  };

  const hasPremium = Boolean(user?.is_premium === 1 || isPremiumLocal);

  const levelCardsData = [
    {
      id: 'Primary',
      title: 'PRIMARY SCHOOL',
      titleSw: 'SHULE YA MSINGI',
      desc: 'Standard I - VII, PSLE Past Papers, Mid-term & Terminal Examinations',
      count: exams.filter((e) => String(e.level).toLowerCase().includes('primary')).length || 14,
      gradient: 'from-blue-600 to-indigo-700',
    },
    {
      id: 'Secondary',
      title: 'SECONDARY (O-LEVEL)',
      titleSw: 'SEKONDARI (KIDATO CHA 1 - 4)',
      desc: 'Form I - IV, CSEE Past Papers, Physics, Chem, Math, Bio & Arts',
      count: exams.filter((e) => String(e.level).toLowerCase().includes('secondary') || String(e.level).toLowerCase().includes('form four')).length || 42,
      gradient: 'from-purple-600 to-indigo-800',
    },
    {
      id: 'Advanced',
      title: 'A-LEVEL (HIGH SCHOOL)',
      titleSw: 'KIDATO CHA TANO NA SITA (A-LEVEL)',
      desc: 'ACSEE Past Papers, PCM, PCB, PGM, EGM, HGL & General Studies',
      count: exams.filter((e) => String(e.level).toLowerCase().includes('advanced') || String(e.level).toLowerCase().includes('a-level')).length || 28,
      gradient: 'from-amber-600 to-orange-700',
    },
    {
      id: 'College',
      title: 'COLLEGE & DIPLOMA',
      titleSw: 'CHUO CHA KATI NA DIPLOMA',
      desc: 'Technician Certificates, Ordinary & Higher Diplomas, Professional Board Exams',
      count: exams.filter((e) => String(e.level).toLowerCase().includes('college') || String(e.level).toLowerCase().includes('diploma')).length || 18,
      gradient: 'from-emerald-600 to-teal-800',
    },
    {
      id: 'University',
      title: 'UNIVERSITY & DEGREE',
      titleSw: 'CHUO KIKUU NA DEGREE',
      desc: 'Bachelor Degrees, Software Systems, Research Methodologies & Professional Degrees',
      count: exams.filter((e) => String(e.level).toLowerCase().includes('university')).length || 15,
      gradient: 'from-rose-600 to-red-800',
    },
  ];

  const categoryCardsData = [
    {
      id: 'NECTA',
      title: 'NECTA NATIONAL EXAMINATIONS',
      titleSw: 'MITIHANI YA TAIFA YA NECTA',
      desc: 'Official National Assessment Papers, Marking Schemes & National Statistics',
    },
    {
      id: 'TAHOSSA',
      title: 'TAHOSSA EXAMINATION ZONE',
      titleSw: 'TAHOSSA EXAMINATION ZONE',
      desc: 'Tanzania Association of Secondary School Heads Joint Regional Exams & Mocks',
    },
    {
      id: 'MOCK',
      title: 'REGIONAL MOCK EXAMINATIONS',
      titleSw: 'MOCK ZA MIKOA NA KANDA',
      desc: 'Dar es Salaam, Arusha, Mwanza, Mbeya & Dodoma Regional Mock Papers',
    },
    {
      id: 'CSSC',
      title: 'CSSC & JOINT SEMINARY PAPERS',
      titleSw: 'CSSC NA MITIHANI YA PAMOJA',
      desc: 'Christian Social Services Commission & Catholic Secretariat Joint Mock Papers',
    },
  ];

  const filteredExams = exams.filter((ex) => {
    if (selectedLevelCard) {
      const lvlLow = String(ex.level || '').toLowerCase();
      const targetLow = selectedLevelCard.toLowerCase();
      if (!lvlLow.includes(targetLow)) {
        if (targetLow === 'secondary' && !lvlLow.includes('form four') && !lvlLow.includes('csee')) return false;
        if (targetLow === 'advanced' && !lvlLow.includes('form six') && !lvlLow.includes('acsee')) return false;
        if (targetLow === 'primary' && !lvlLow.includes('std') && !lvlLow.includes('psle')) return false;
      }
    }
    if (selectedCategoryCard) {
      const zoneLow = String(ex.exam_zone || '').toLowerCase();
      const typeLow = String(ex.exam_type || '').toLowerCase();
      const targetCat = selectedCategoryCard.toLowerCase();
      if (!zoneLow.includes(targetCat) && !typeLow.includes(targetCat)) return false;
    }
    return true;
  });

  const examsByYear = filteredExams.reduce<Record<string, any[]>>((acc, ex) => {
    const yr = String(ex.year || 2026);
    if (!acc[yr]) acc[yr] = [];
    acc[yr].push(ex);
    return acc;
  }, {});

  const sortedYears = Object.keys(examsByYear).sort((a, b) => Number(b) - Number(a));

  useEffect(() => {
    apiRequest<{ categories: any[] }>('/api/library/categories')
      .then((r) => setCategories(r.categories || []))
      .catch(() => {});
    apiRequest<{ posts: any[] }>('/api/posts?limit=15', { token })
      .then((r) => {
        const filtered = (r.posts || []).filter((p) =>
          ['book', 'exam', 'result', 'school_update'].includes(String(p.post_type || ''))
        );
        setLibraryUpdatePosts(filtered.length > 0 ? filtered : (r.posts || []).slice(0, 4));
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    apiRequest<{ books: any[] }>(`/api/books?${params.toString()}`)
      .then((r) => setBooks(r.books || []))
      .catch(() => {});
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (examTypeFilter !== 'all') params.set('type', examTypeFilter);
    if (examLevelFilter !== 'All') params.set('level', examLevelFilter);
    if (examSubjectFilter !== 'All') params.set('subject', examSubjectFilter);
    if (examZoneFilter !== 'All') params.set('zone', examZoneFilter);
    apiRequest<{ exams: any[] }>(`/api/exams?${params.toString()}`)
      .then((r) => setExams(r.exams || []))
      .catch(() => {});
  }, [examTypeFilter, examLevelFilter, examSubjectFilter, examZoneFilter]);

  useEffect(() => {
    if (!token) return;
    apiRequest<{ bookmarks: any[] }>('/api/bookmarks', { token })
      .then((r) => {
        setSavedBookIds(
          new Set((r.bookmarks || []).filter((b) => b.item_type === 'book').map((b) => b.item_id))
        );
      })
      .catch(() => {});
    apiRequest<{ results: any[] }>('/api/exams/results/me', { token })
      .then((r) => setExamHistory(r.results || []))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (navFocus.bookId) {
      openBook(navFocus.bookId);
      clearNavFocus();
    } else if (navFocus.examId) {
      setMainTab('exams');
      startExam(navFocus.examId);
      clearNavFocus();
    }
  }, [navFocus.bookId, navFocus.examId, clearNavFocus]);

  // Countdown Timer for Active Exam
  useEffect(() => {
    if (!activeExam || examResult || secondsLeft <= 0) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeExam, examResult, secondsLeft]);

  const openBook = async (bookId: number) => {
    try {
      const data = await apiRequest<{ book: any }>(`/api/books/${bookId}`);
      setActiveBook(data.book);
      setChapterIndex(0);
      setMainTab('books');

      setRecentBookIds((prev) => {
        const next = [bookId, ...prev.filter((id) => id !== bookId)].slice(0, 6);
        localStorage.setItem('othronekam_recent_books', JSON.stringify(next));
        return next;
      });

      if (token) {
        apiRequest('/api/progress', {
          method: 'POST',
          token,
          body: { item_type: 'book', item_id: bookId, progress_percent: 50, completed: false },
        }).catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  const toggleSaveBook = async (bookId: number) => {
    if (!token) {
      navigate('login');
      return;
    }
    const res = await apiRequest<{ saved: boolean }>('/api/bookmarks/toggle', {
      method: 'POST',
      token,
      body: { item_type: 'book', item_id: bookId },
    });
    setSavedBookIds((prev) => {
      const next = new Set(prev);
      if (res.saved) next.add(bookId);
      else next.delete(bookId);
      return next;
    });
  };

  const startExam = async (examId: number) => {
    try {
      const data = await apiRequest<{ exam: any; questions: any[] }>(`/api/exams/${examId}`);
      setActiveExam(data.exam);
      setExamQuestions(data.questions || []);
      setAnswers({});
      setExamResult(null);
      setSecondsLeft((data.exam.duration_minutes || 15) * 60);
    } catch {
      // ignore
    }
  };

  const handleSubmitExam = async () => {
    if (!activeExam || submittingExam) return;
    setSubmittingExam(true);
    try {
      const totalSeconds = (activeExam.duration_minutes || 15) * 60;
      const elapsed = Math.max(1, totalSeconds - secondsLeft);
      const res = await apiRequest<any>(`/api/exams/${activeExam.id}/submit`, {
        method: 'POST',
        token,
        body: { answers, time_taken_seconds: elapsed },
      });
      setExamResult(res);
      if (token) {
        apiRequest<{ results: any[] }>('/api/exams/results/me', { token })
          .then((r) => setExamHistory(r.results || []))
          .catch(() => {});
      }
    } finally {
      setSubmittingExam(false);
    }
  };

  const handleActivateVip = async (e: React.FormEvent) => {
    e.preventDefault();
    setVipProcessing(true);
    try {
      const res = await apiRequest<{ success: boolean; is_premium: number; message_sw: string; message_en: string }>(
        '/api/premium/activate',
        {
          method: 'POST',
          token,
          body: { phone: vipPhone, provider: vipProvider, amount: 5000 },
        }
      );
      if (res.success) {
        setIsPremiumLocal(true);
        if (user && token) {
          setUserAuth({ ...user, is_premium: 1 }, token);
        }
        setVipSuccessMsg(language === 'sw' ? res.message_sw : res.message_en);
      }
    } finally {
      setVipProcessing(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // BOOK ONLINE READER VIEW
  if (activeBook) {
    const chapters: { title: string; content: string }[] = activeBook.chapters || [];
    const currentChapter = chapters[chapterIndex] || {
      title: activeBook.title,
      content: activeBook.description_en,
    };
    const isSaved = savedBookIds.has(activeBook.id);

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <button
          type="button"
          onClick={() => setActiveBook(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('smartLibrary')}</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5">
              <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#0A0A0A] text-white mb-4 flex items-center justify-center p-4 text-center">
                {activeBook.cover_url ? (
                  <img
                    src={activeBook.cover_url}
                    alt={activeBook.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-display font-bold text-lg">{activeBook.title}</span>
                )}
              </div>
              <h1 className="text-lg font-bold text-[#0A0A0A] dark:text-white mb-1">{activeBook.title}</h1>
              <p className="text-xs text-slate-500 mb-3">
                {activeBook.author} · {activeBook.pages}p · {activeBook.year}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                {language === 'sw' ? activeBook.description_sw : activeBook.description_en}
              </p>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => toggleSaveBook(activeBook.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-[#0A0A0A] dark:text-white cursor-pointer"
                >
                  <Bookmark className="w-4 h-4 theme-accent-text" />
                  <span>{isSaved ? t('saved') : t('saveBook')}</span>
                </button>
                {activeBook.pdf_downloadable === 1 && (
                  <a
                    href={`/api/books/${activeBook.id}/download`}
                    download={activeBook.file_name || `${activeBook.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl theme-accent-btn text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>DOWNLOAD HAPA</span>
                  </a>
                )}
              </div>
            </div>

            {chapters.length > 0 && (
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-4">
                <div className="text-xs font-semibold text-slate-500 mb-2">Chapters</div>
                <div className="space-y-1">
                  {chapters.map((ch, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setChapterIndex(idx)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                        chapterIndex === idx
                          ? 'theme-accent-bg'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {ch.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-10">
            <div className="text-xs font-mono text-slate-400 mb-2">
              {chapterIndex + 1} / {Math.max(1, chapters.length)}
            </div>
            <h2 className="text-2xl font-bold text-[#0A0A0A] dark:text-white mb-6">
              {currentChapter.title}
            </h2>
            <div className="whitespace-pre-line text-base leading-relaxed text-slate-700 dark:text-slate-200 max-w-prose">
              {currentChapter.content}
            </div>

            {chapters.length > 1 && (
              <div className="mt-10 pt-6 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-between">
                <button
                  type="button"
                  disabled={chapterIndex === 0}
                  onClick={() => setChapterIndex((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Previous Chapter
                </button>
                <button
                  type="button"
                  disabled={chapterIndex >= chapters.length - 1}
                  onClick={() => setChapterIndex((i) => Math.min(chapters.length - 1, i + 1))}
                  className="px-4 py-2 rounded-lg theme-accent-btn text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next Chapter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ACTIVE EXAMINATION RUNNER VIEW
  if (activeExam) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={() => {
              setActiveExam(null);
              setExamResult(null);
            }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('libraryExamsTab')}</span>
          </button>

          {!examResult && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0A0A0A] text-white text-xs font-mono tabular-nums font-semibold">
              <Clock className="w-4 h-4 text-[#FB923C]" />
              <span>
                {t('timeRemaining')}: {formatTimer(secondsLeft)}
              </span>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 mb-6">
          <div className="text-xs text-slate-500 mb-1">
            {activeExam.subject_or_category} · {activeExam.level}
          </div>
          <h1 className="text-2xl font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw' ? activeExam.title_sw : activeExam.title_en}
          </h1>
        </div>

        {examResult ? (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">Examination Score</div>
                  <div className="text-4xl font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                    {examResult.percentage}% ({examResult.score}/{examResult.total_points})
                  </div>
                </div>
                <div
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${
                    examResult.passed
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {examResult.passed ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <XCircle className="w-5 h-5" />
                  )}
                  <span>{examResult.passed ? t('passedLabel') : t('reviewRequiredLabel')}</span>
                </div>
              </div>
              {!examResult.saved_to_profile && (
                <p className="text-xs text-slate-500">
                  Sign in to your ELARA LEARN account to save exam scores to your profile.
                </p>
              )}
            </div>

            <div className="space-y-4">
              {examResult.breakdown.map((b: any, idx: number) => (
                <div
                  key={b.question_id}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl p-5"
                >
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-slate-500">Question {idx + 1}</span>
                    <span
                      className={`font-semibold ${
                        b.is_correct ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {b.is_correct ? 'Correct' : 'Incorrect'} · {b.points_earned}/{b.points_possible} pts
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-2">
                    {language === 'sw' ? b.question_text_sw : b.question_text_en}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Your Answer: <span className="font-mono font-semibold">{b.given_answer || '—'}</span> · Correct Answer:{' '}
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {b.correct_answer}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                    {language === 'sw' ? b.explanation_sw : b.explanation_en}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {examQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6"
              >
                <div className="text-xs text-slate-500 mb-2">
                  Question {idx + 1} · {q.question_type.replace('_', ' ')} · {q.points} pts
                </div>
                <p className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">
                  {language === 'sw' ? q.question_text_sw : q.question_text_en}
                </p>

                {q.question_type === 'short_answer' ? (
                  <input
                    type="text"
                    value={answers[String(q.id)] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [String(q.id)]: e.target.value }))}
                    placeholder="Type your answer..."
                    className="w-full max-w-md px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm text-[#0A0A0A] dark:text-white focus:outline-none focus:border-[var(--brand-accent)]"
                  />
                ) : (
                  <div className="space-y-2">
                    {(q.options || []).map((opt: string, optIdx: number) => {
                      const chosen = answers[String(q.id)] === opt;
                      return (
                        <button
                          key={`${q.id}-${optIdx}`}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [String(q.id)]: opt }))}
                          className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                            chosen
                              ? 'theme-accent-soft font-semibold'
                              : 'border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={handleSubmitExam}
              disabled={submittingExam}
              className="px-7 py-3.5 rounded-xl theme-accent-bg text-sm font-semibold cursor-pointer"
            >
              {submittingExam ? 'Grading...' : t('submitExam')}
            </button>
          </div>
        )}
      </div>
    );
  }

  // MAIN LIBRARY LANDING VIEW (Books + Examinations Inside Library)
  const savedBooksList = books.filter((b) => savedBookIds.has(b.id));
  const recentBooksList = books.filter((b) => recentBookIds.includes(b.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* TOP AUTO-SCROLLING LIBRARY SHOWCASE DASHBOARD (HomePage Style) */}
      <section
        onMouseEnter={() => setLibShowcasePaused(true)}
        onMouseLeave={() => setLibShowcasePaused(false)}
        className="space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0A0A] dark:text-white">
              {t('smartLibrary')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {language === 'sw'
                ? 'Vitabu vya masomo, kamusi na kumbukumbu za mitihani zinazosonga kulia.'
                : 'Auto-scrolling library cards featuring study textbooks, references, and past exam papers.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollLibShowcase(-1)}
              aria-label="Scroll left"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] flex items-center justify-center text-[#0A0A0A] dark:text-white hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollLibShowcase(1)}
              aria-label="Scroll right"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] flex items-center justify-center text-[#0A0A0A] dark:text-white hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={libCarouselRef}
          className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth"
          style={{ scrollbarWidth: 'thin' }}
        >
          {libraryShowcaseSlides.map((slide) => (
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
                  </div>
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white/95">
                    <span>{t('smartLibrary')}</span>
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
                  onClick={() => setMainTab(slide.tab)}
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{language === 'sw' ? 'Fungua' : 'Open'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMainTab(slide.tab)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                >
                  <span>{slide.tab === 'exams' ? t('libraryExamsTab') : t('libraryBooksTab')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Library Internal Tabs: Books | Examinations | Saved & Recent */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#141414] rounded-xl border border-slate-200 dark:border-neutral-800">
          {(
            [
              ['books', t('libraryBooksTab')],
              ['exams', t('libraryExamsTab')],
              ['saved', t('librarySavedTab')],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMainTab(key)}
              className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mainTab === key
                  ? 'theme-accent-bg'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mainTab === 'books' && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery ?? ''}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-sm text-[#0A0A0A] dark:text-white focus:outline-none"
            />
          </div>
        )}
      </div>

      {mainTab === 'books' && (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                selectedCategory === 'all'
                  ? 'theme-accent-bg theme-accent-border'
                  : 'bg-white dark:bg-[#141414] border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  selectedCategory === cat.slug
                    ? 'theme-accent-bg theme-accent-border'
                    : 'bg-white dark:bg-[#141414] border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {language === 'sw' ? cat.name_sw : cat.name_en}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {books.map((book) => {
              const bookBio =
                language === 'sw'
                  ? book.description_sw || book.description_en
                  : book.description_en || book.description_sw;
              const landscapeImg = getBookLandscapeImage(book);
              return (
                <article
                  key={book.id}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-[var(--brand-accent)] transition-colors group"
                >
                  <div>
                    {/* Landscape Book Banner Photo (Picha ya Ulalo) */}
                    <div className="relative aspect-[16/9] w-full bg-[#0A0A0A] overflow-hidden">
                      <img
                        src={landscapeImg}
                        alt={book.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 text-white">
                        <div className="text-xs font-medium text-amber-200">
                          {language === 'sw' ? `Kurasa ${book.pages}` : `${book.pages} pages`} · {book.year}
                          {book.file_path ? ' · PDF' : ''}
                        </div>
                        <h3 className="text-base sm:text-lg font-extrabold leading-snug line-clamp-1 mt-0.5">
                          {book.title}
                        </h3>
                        <p className="text-xs text-slate-200 font-medium truncate">{book.author}</p>
                      </div>
                    </div>

                    {/* Visible Book BIO */}
                    <div className="p-5 pb-3 space-y-1.5">
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {language === 'sw' ? 'Maelezo ya Kitabu (Bio)' : 'Book Summary (Bio)'}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3">
                        {bookBio}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/api/books/${book.id}/download`}
                        download={book.file_name || `${book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`}
                        style={{ backgroundColor: accentColor }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-extrabold whitespace-nowrap hover:opacity-95 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>DOWNLOAD HAPA</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => openBook(book.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-[#0A0A0A] dark:text-white hover:bg-slate-50 dark:hover:bg-neutral-800 whitespace-nowrap cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{t('readOnline')}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSaveBook(book.id)}
                      aria-label={savedBookIds.has(book.id) ? t('saved') : t('saveBook')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[var(--brand-accent)] whitespace-nowrap cursor-pointer"
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${
                          savedBookIds.has(book.id) ? 'fill-current theme-accent-text' : ''
                        }`}
                      />
                      <span>{savedBookIds.has(book.id) ? t('saved') : t('saveBook')}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {mainTab === 'exams' && (
        <div className="space-y-8">
          {/* PRENIUM VIP Unlock Banner */}
          <div className="bg-[#0A0A0A] text-white border border-neutral-800 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
                <Crown className="w-4 h-4" />
                <span>{language === 'sw' ? 'PRENIUM VIP · MITIHANI & PDF' : 'PRENIUM VIP · PAST PAPERS & MARKING SCHEMES'}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold">
                {hasPremium
                  ? language === 'sw'
                    ? 'Akaunti Yako ya PRENIUM VIP Iko Wazi! Pakua PDF zote bila kikomo.'
                    : 'Your PRENIUM VIP Access is Active — Full Exam PDFs & Marking Schemes Unlocked!'
                  : language === 'sw'
                  ? 'Fungua Mitihani ya PDF na Miongozo ya Usahihishaji kwa TZS 5,000 tu'
                  : 'Unlock All Verified Exam PDFs & Official Marking Schemes for TZS 5,000'}
              </h3>
            </div>

            {!hasPremium ? (
              <button
                type="button"
                onClick={() => {
                  setVipSuccessMsg('');
                  setVipModalOpen(true);
                }}
                style={{ backgroundColor: accentColor }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-white text-xs sm:text-sm font-extrabold shrink-0 cursor-pointer hover:opacity-90"
              >
                <Crown className="w-4 h-4" />
                <span>{language === 'sw' ? 'Fungua PRENIUM (TZS 5,000)' : 'Unlock PRENIUM (TZS 5,000)'}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>VIP ACTIVE</span>
              </span>
            )}
          </div>

          {/* HIERARCHICAL DRILL-DOWN NAVIGATION STATE FOR EXAMS */}
          <div className="space-y-6">
                {/* BREADCRUMB & STEP NAVIGATOR */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 px-5 py-3.5 rounded-xl">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <button
                      type="button"
                      onClick={() => {
                        setExamNavStep('levels');
                        setSelectedLevelCard(null);
                        setSelectedCategoryCard(null);
                      }}
                      className="hover:underline text-[var(--brand-accent)] cursor-pointer"
                    >
                      {language === 'sw' ? 'Ngazi Zote' : 'All Levels'}
                    </button>
                    {selectedLevelCard && (
                      <>
                        <span>›</span>
                        <button
                          type="button"
                          onClick={() => {
                            setExamNavStep('categories');
                            setSelectedCategoryCard(null);
                          }}
                          className="hover:underline text-[var(--brand-accent)] cursor-pointer"
                        >
                          {selectedLevelCard}
                        </button>
                      </>
                    )}
                    {selectedCategoryCard && (
                      <>
                        <span>›</span>
                        <span className="text-[#0A0A0A] dark:text-white uppercase">{selectedCategoryCard}</span>
                      </>
                    )}
                  </div>

                  {examNavStep !== 'levels' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (examNavStep === 'years_exams') {
                          setExamNavStep('categories');
                          setSelectedCategoryCard(null);
                        } else if (examNavStep === 'categories') {
                          setExamNavStep('levels');
                          setSelectedLevelCard(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{language === 'sw' ? 'Rudi Nyuma' : 'Go Back'}</span>
                    </button>
                  )}
                </div>

                {/* LEVEL 1: BIG VERTICAL CARDS (KADI ZA WIMA KUBWA) */}
                {examNavStep === 'levels' && (
                  <div className="space-y-4">
                    <div className="text-sm font-extrabold uppercase tracking-wide text-[#0A0A0A] dark:text-white">
                      {language === 'sw'
                        ? 'Chagua Ngazi ya Elimu (Bonyeza Kadi Kubwa ya Wima)'
                        : 'Select Education Level (Click Big Vertical Card)'}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {levelCardsData.map((lvl) => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => {
                            setSelectedLevelCard(lvl.id);
                            setExamNavStep('categories');
                          }}
                          className="group relative bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-3xl p-7 text-left overflow-hidden shadow-xs hover:border-[var(--brand-accent)] hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[220px]"
                        >
                          <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${lvl.gradient} opacity-10 rounded-full blur-2xl group-hover:opacity-25 transition-opacity`} />
                          
                          <div className="space-y-2 relative z-10">
                            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-300">
                              {lvl.count} {language === 'sw' ? 'Mitihani' : 'Exams'}
                            </span>
                            <h3 className="text-xl sm:text-2xl font-black text-[#0A0A0A] dark:text-white group-hover:text-[var(--brand-accent)] transition-colors">
                              {language === 'sw' ? lvl.titleSw : lvl.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {lvl.desc}
                            </p>
                          </div>

                          <div className="pt-6 relative z-10 flex items-center justify-between text-xs font-extrabold" style={{ color: accentColor }}>
                            <span>{language === 'sw' ? 'Fungua Aina za Mitihani' : 'Explore Exam Categories'}</span>
                            <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* LEVEL 2: EXAM CATEGORY CARDS (KADI ZA WIMA KWENDA CHINI) */}
                {examNavStep === 'categories' && (
                  <div className="space-y-4">
                    <div className="text-sm font-extrabold uppercase tracking-wide text-[#0A0A0A] dark:text-white">
                      {language === 'sw'
                        ? `Aina za Mitihani kwa Ngazi ya ${selectedLevelCard} (Chagua Kadi)`
                        : `Exam Categories for ${selectedLevelCard} (Select Card)`}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {categoryCardsData.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategoryCard(cat.id);
                            setExamNavStep('years_exams');
                          }}
                          className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 text-left hover:border-[var(--brand-accent)] shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center justify-between group"
                        >
                          <div className="space-y-1.5 min-w-0 pr-4">
                            <span className="inline-block text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400">
                              {cat.id} BOARD
                            </span>
                            <h4 className="text-base sm:text-lg font-extrabold text-[#0A0A0A] dark:text-white group-hover:text-[var(--brand-accent)] transition-colors">
                              {language === 'sw' ? cat.titleSw : cat.title}
                            </h4>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                              {cat.desc}
                            </p>
                          </div>

                          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-neutral-800 flex items-center justify-center shrink-0 group-hover:bg-[var(--brand-accent)] group-hover:text-white transition-colors">
                            <ChevronRight className="w-5 h-5" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* LEVEL 3: YEAR LAYOUT & DOWNLOAD PAGE */}
                {examNavStep === 'years_exams' && (
                  <div className="space-y-8">
                    {sortedYears.length === 0 ? (
                      <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-12 text-center space-y-3">
                        <p className="text-sm text-slate-500">
                          {language === 'sw'
                            ? 'Hakuna mitihani iliyopatikana kwa chaguo hili kwa sasa. Unaweza kuangalia kategoria nyingine.'
                            : 'No examination papers found for this combination yet.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setExamNavStep('categories')}
                          style={{ backgroundColor: accentColor }}
                          className="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
                        >
                          {language === 'sw' ? 'Rudi Kwenye Kategoria' : 'Back to Categories'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-8">
                        {sortedYears.map((yr) => (
                          <section key={yr} className="space-y-4">
                            <div className="flex items-center gap-3 border-b border-slate-200 dark:border-neutral-800 pb-2">
                              <span className="text-base sm:text-lg font-black font-mono text-[#0A0A0A] dark:text-white bg-slate-100 dark:bg-neutral-800 px-3 py-1 rounded-xl">
                                {yr}
                              </span>
                              <span className="text-xs font-mono font-bold text-slate-500">
                                {examsByYear[yr].length} {language === 'sw' ? 'Mitihani ya Mwaka huu' : 'Papers'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                              {examsByYear[yr].map((ex, index) => {
                                const isVipLocked = Boolean(ex.is_premium) && !hasPremium;
                                const examImages = [
                                  '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
                                  '/src/assets/images/book_cover_sciences_1796459655634.jpg',
                                  '/src/assets/images/library_reading_hall_1796459656377.jpg',
                                  '/src/assets/images/course_ai_neural_1796459654493.jpg',
                                ];
                                const examImg = ex.image_url || examImages[index % examImages.length];

                                return (
                                  <div
                                    key={ex.id}
                                    className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-[var(--brand-accent)] transition-colors"
                                  >
                                    <div className="aspect-[16/7] w-full bg-neutral-900 relative overflow-hidden">
                                      <img
                                        src={examImg}
                                        alt={language === 'sw' ? ex.title_sw : ex.title_en}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover opacity-90"
                                      />
                                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-white font-semibold">
                                        <span className="bg-black/60 px-2 py-0.5 rounded text-[10px] font-mono uppercase">
                                          {selectedLevelCard} · {selectedCategoryCard}
                                        </span>
                                        <span className="bg-black/60 px-2 py-0.5 rounded text-[10px] font-mono uppercase">
                                          {yr}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="p-6 flex-1 flex flex-col justify-between">
                                      <div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                            {ex.subject_or_category} · {ex.level}
                                          </span>
                                          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase">
                                            {ex.is_premium ? (
                                              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                                {isVipLocked ? <Lock className="w-3 h-3" /> : <Crown className="w-3 h-3" />}
                                                PRENIUM VIP · TZS 5,000
                                              </span>
                                            ) : (
                                              <span className="text-emerald-600 dark:text-emerald-400">FREE PDF</span>
                                            )}
                                          </span>
                                        </div>

                                        <h4 className="text-base sm:text-lg font-bold text-[#0A0A0A] dark:text-white mb-2 leading-snug">
                                          {language === 'sw' ? ex.title_sw : ex.title_en}
                                        </h4>
                                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                                          {ex.pdf_pages ? `${ex.pdf_pages} pages` : `${ex.question_count} questions`} ·{' '}
                                          {ex.pdf_file_size || 'PDF'} · {ex.duration_minutes} mins
                                        </p>
                                      </div>

                                      <div className="mt-5 pt-3 border-t border-slate-100 dark:border-neutral-800">
                                        {isVipLocked ? (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setVipSuccessMsg('');
                                              setVipModalOpen(true);
                                            }}
                                            style={{ backgroundColor: accentColor }}
                                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold whitespace-nowrap hover:opacity-95 cursor-pointer"
                                          >
                                            <Lock className="w-3.5 h-3.5" />
                                            <span>
                                              {language === 'sw'
                                                ? 'DOWNLOAD HAPA · FUNGUA PRENIUM'
                                                : 'DOWNLOAD HAPA · UNLOCK PRENIUM'}
                                            </span>
                                          </button>
                                        ) : (
                                          <a
                                            href={`/api/exams/${ex.id}/download?download=1`}
                                            download={ex.pdf_file_name || `${ex.subject_or_category}_${ex.year || 2026}.html`}
                                            style={{ backgroundColor: accentColor }}
                                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold whitespace-nowrap hover:opacity-95 cursor-pointer"
                                          >
                                            <Download className="w-4 h-4" />
                                            <span>DOWNLOAD HAPA</span>
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </section>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

          {examHistory.length > 0 && (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 theme-accent-text" />
                <span>{t('myExams')}</span>
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-neutral-800 text-slate-500">
                      <th className="py-2 pr-4">Assessment</th>
                      <th className="py-2 pr-4">Score</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {examHistory.map((r) => (
                      <tr key={r.id} className="border-b border-slate-100 dark:border-neutral-800/60">
                        <td className="py-2.5 pr-4 font-semibold text-[#0A0A0A] dark:text-white">
                          {language === 'sw' ? r.title_sw : r.title_en}
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums">
                          {r.percentage}% ({r.score}/{r.total_points})
                        </td>
                        <td className="py-2.5 pr-4 font-semibold">
                          {r.passed ? (
                            <span className="text-emerald-600">{t('passedLabel')}</span>
                          ) : (
                            <span className="text-amber-600">{t('reviewRequiredLabel')}</span>
                          )}
                        </td>
                        <td className="py-2.5 font-mono text-slate-500">
                          {String(r.completed_at).slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {mainTab === 'saved' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white mb-4">Saved Books</h3>
            {savedBooksList.length === 0 ? (
              <p className="text-xs text-slate-500">
                {token ? 'No saved books yet.' : 'Sign in to save books to your personal library.'}
              </p>
            ) : (
              <div className="space-y-3">
                {savedBooksList.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => openBook(b.id)}
                    className="w-full text-left p-3 rounded-xl border border-slate-100 dark:border-neutral-800 hover:border-[var(--brand-accent)] cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">{b.title}</div>
                    <div className="text-xs text-slate-500">{b.author}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white mb-4">Recently Read</h3>
            {recentBooksList.length === 0 ? (
              <p className="text-xs text-slate-500">Open any book in the library to track reading history.</p>
            ) : (
              <div className="space-y-3">
                {recentBooksList.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => openBook(b.id)}
                    className="w-full text-left p-3 rounded-xl border border-slate-100 dark:border-neutral-800 hover:border-[#0A0A0A] cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">{b.title}</div>
                    <div className="text-xs text-slate-500">{b.author}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOTTOM LIBRARY, EXAMS & BOOKS UPDATES SECTION */}
      <section className="pt-6 border-t border-slate-200 dark:border-neutral-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-5 h-5 theme-accent-text" />
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0A0A0A] dark:text-white">
                {language === 'sw' ? 'Updates za Maktaba, Vitabu & Mitihani' : 'Library, Books & Exam Updates'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'sw'
                  ? 'Vitabu vipya, mitihani ya zamani, na taarifa zilizopostiwa na walimu na wanafunzi'
                  : 'Newly posted books, past papers, results, and academic updates from members'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="px-4 py-2 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
          >
            {language === 'sw' ? '+ Posti Kitabu / Mtihani' : '+ Post Book / Exam'}
          </button>
        </div>

        {libraryUpdatePosts.length === 0 ? (
          <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-xs text-slate-500">
            {language === 'sw'
              ? 'Updates mpya za vitabu na mitihani zinazopostiwa zitaonekana hapa.'
              : 'New library books, past papers, and exam updates posted by members will appear here.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {libraryUpdatePosts.map((post) => (
              <SocialPostCard
                key={`lib-upd-${post.id}`}
                post={post}
                onUpdated={(upd) =>
                  setLibraryUpdatePosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)))
                }
                onDeleted={(id) =>
                  setLibraryUpdatePosts((prev) => prev.filter((p) => Number(p.id) !== id))
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* EXAM PDF PAPER PREVIEW & PRINT MODAL */}
      {pdfPreviewExam && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-4xl h-[86vh] bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate">
                  {language === 'sw' ? pdfPreviewExam.title_sw : pdfPreviewExam.title_en}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {pdfPreviewExam.year || 2024} · {pdfPreviewExam.pdf_pages || 4} pages
                </p>
              </div>
              <div className="flex items-center gap-2">
                {Boolean(pdfPreviewExam.is_premium) && !hasPremium && (
                  <button
                    type="button"
                    onClick={() => {
                      setPdfPreviewExam(null);
                      setVipModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-extrabold cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>Unlock Answers</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => pdfFrameRef.current?.contentWindow?.print()}
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{language === 'sw' ? 'Chapisha / Pakua PDF' : 'Print / Save PDF'}</span>
                </button>
                <a
                  href={`/api/exams/${pdfPreviewExam.id}/download?download=1`}
                  download={pdfPreviewExam.pdf_file_name || `${pdfPreviewExam.subject_or_category}_exam.html`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-extrabold text-[#0A0A0A] dark:text-white whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>DOWNLOAD HAPA</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPdfPreviewExam(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              ref={pdfFrameRef}
              title="Examination Paper Preview"
              src={`/api/exams/${pdfPreviewExam.id}/download`}
              className="flex-1 w-full bg-white"
            />
          </div>
        </div>
      )}

      {/* VIP PRENIUM ACTIVATION MODAL */}
      {vipModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-sm font-extrabold text-amber-600 dark:text-amber-400">
                <Crown className="w-5 h-5" />
                <span>PRENIUM VIP · TZS 5,000</span>
              </div>
              <button
                type="button"
                onClick={() => setVipModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {vipSuccessMsg ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
                  {vipSuccessMsg}
                </div>
                <button
                  type="button"
                  onClick={() => setVipModalOpen(false)}
                  style={{ backgroundColor: accentColor }}
                  className="w-full py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
                >
                  {language === 'sw' ? 'Endelea Kutumia' : 'Continue'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleActivateVip} className="space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === 'sw'
                    ? 'Fungua miongozo yote ya usahihishaji wa mitihani (Marking Schemes), video zote za IT na masomo ya hatua kwa hatua.'
                    : 'Unlock all VIP exam marking schemes, downloadable papers, and step-by-step IT tutorials.'}
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {language === 'sw' ? 'Mtandao wa Malipo' : 'Payment Provider'}
                  </label>
                  <select
                    value={vipProvider ?? 'M-Pesa'}
                    onChange={(e) => setVipProvider(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  >
                    <option value="M-Pesa">M-Pesa (Vodacom)</option>
                    <option value="Mixx by Yas">Mixx by Yas (Tigo Pesa)</option>
                    <option value="Airtel Money">Airtel Money</option>
                    <option value="HaloPesa">HaloPesa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {language === 'sw' ? 'Namba ya Simu ya Malipo' : 'Mobile Money Phone Number'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={vipPhone ?? ''}
                    onChange={(e) => setVipPhone(e.target.value)}
                    placeholder="0712 000 000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={vipProcessing}
                  style={{ backgroundColor: accentColor }}
                  className="w-full py-3 rounded-xl text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {vipProcessing
                    ? language === 'sw'
                      ? 'Inathibitisha malipo...'
                      : 'Activating VIP...'
                    : language === 'sw'
                    ? 'Lipa TZS 5,000 & Fungua Sasa'
                    : 'Activate PRENIUM VIP (TZS 5,000)'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
