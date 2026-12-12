import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Sparkles,
  BookOpen,
  Compass,
  History,
  SlidersHorizontal,
  CheckCircle2,
  Play,
  AlertCircle,
  Calculator,
  Code,
  HelpCircle,
  FileText,
  Trash2,
  ArrowRight,
  RefreshCw,
  MessageSquare,
  GraduationCap,
  Target,
  Clock,
  Cpu,
  Eye,
  EyeOff,
  X,
  Coins,
  Crown,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { ElaraLiveClient, LiveConnectionState } from '../lib/elaraAudio.ts';

interface TranscriptTurn {
  role: 'student' | 'elara';
  text: string;
  source?: 'voice' | 'text';
}

interface OnboardingQuestion {
  key: string;
  en: string;
  sw: string;
}

interface ElaraDashboardData {
  profile: {
    user_id: number;
    preferred_name: string;
    target_subject: string;
    education_level: string;
    skill_tier: string;
    learning_goal: string;
    preferred_language: 'en' | 'sw';
    time_commitment: string;
    prior_experience: string;
    onboarding_completed: number;
    onboarding_step: number;
    active_lesson_title: string;
    active_lesson_topic: string;
    voice_name: string;
  };
  answers: Record<string, string>;
  learningPlan: {
    welcome_summary?: string;
    goals?: string[];
    roadmap?: { stage: string; title: string; description: string; duration: string }[];
    first_lesson?: { title: string; topic: string; objective: string; opening_prompt: string };
  } | null;
  onboardingQuestions: OnboardingQuestion[];
  recommendedSubjects: any[];
  recommendedCourses: any[];
  sessions: {
    id: number;
    mode: string;
    topic: string;
    summary: string;
    transcript: TranscriptTurn[];
    duration_seconds: number;
    created_at: string;
  }[];
  progressSummary: {
    completedCount: number;
    progressItems: any[];
    recentExams: any[];
    certificatesCount: number;
  };
  coinStatus?: CoinStatus;
  coinPackages?: CoinPackage[];
  aiConfigured: boolean;
}

interface CoinStatus {
  ai_coins: number;
  ai_voice_seconds: number;
  ai_unlimited_until: string;
  is_unlimited: boolean;
  has_voice_access: boolean;
}

interface CoinPackage {
  id: string;
  tier: 'minutes' | 'hours' | 'day' | 'month' | 'unlimited';
  name_en: string;
  name_sw: string;
  duration_en: string;
  duration_sw: string;
  coins: number;
  seconds: number;
  unlimited_days: number;
  price_tzs: number;
}

const ELARA_PORTRAIT_SRC = '/src/assets/images/elara_learn_teacher_1797024944415.jpg';

const VOICE_OPTIONS = [
  { id: 'Zephyr', label: 'Zephyr (Warm & Clear)' },
  { id: 'Kore', label: 'Kore (Calm Instructor)' },
  { id: 'Puck', label: 'Puck (Energetic Coach)' },
  { id: 'Charon', label: 'Charon (Deep & Steady)' },
  { id: 'Fenrir', label: 'Fenrir (Crisp Mentor)' },
];

const EDUCATION_LEVEL_CHIPS = [
  'Primary',
  'Secondary',
  'College',
  'University',
  'Postgraduate',
  'Professional',
  'Independent',
];

const SKILL_TIER_CHIPS = ['Beginner', 'Intermediate', 'Advanced'];

const SUBJECT_CHIPS = [
  'Mathematics & Physics',
  'Programming & Python',
  'AI & Data Science',
  'Cybersecurity & IT',
  'Biology & Chemistry',
  'Business & Finance',
  'English & Kiswahili',
  'Engineering',
];

export const AiTutorPage: React.FC = () => {
  const { language, token, user, setUserAuth, accentColor, navFocus, clearNavFocus, navigate, setLanguage } = useApp();

  const [dashboard, setDashboard] = useState<ElaraDashboardData | null>(null);
  const [loadingDash, setLoadingDash] = useState(true);
  const [activeTab, setActiveTab] = useState<'classroom' | 'plan' | 'history' | 'preferences'>('classroom');
  const [forceOnboarding, setForceOnboarding] = useState(false);

  // Coin & Voice Package State
  const [coinStatus, setCoinStatus] = useState<CoinStatus>({
    ai_coins: user?.ai_coins ?? 15,
    ai_voice_seconds: user?.ai_voice_seconds ?? 300,
    ai_unlimited_until: user?.ai_unlimited_until ?? '',
    is_unlimited: Boolean(user?.ai_unlimited_until && Date.parse(user.ai_unlimited_until) > Date.now()),
    has_voice_access: true,
  });
  const [buyCoinModalOpen, setBuyCoinModalOpen] = useState(false);
  const [buyingPackId, setBuyingPackId] = useState<string | null>(null);
  const [coinProvider, setCoinProvider] = useState('M-Pesa');
  const [coinPhone, setCoinPhone] = useState(user?.phone || '');
  const [coinNotice, setCoinNotice] = useState('');

  // Full-size portrait vs Observe Conversation drawer toggle (starts closed so portrait is front & center)
  const [observeOpen, setObserveOpen] = useState(false);

  // Onboarding state (1 question at a time)
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [onboardingAnswers, setOnboardingAnswers] = useState<Record<string, string>>({});
  const [onboardingDialog, setOnboardingDialog] = useState<TranscriptTurn[]>([]);
  const [onboardingInput, setOnboardingInput] = useState('');
  const [onboardingSending, setOnboardingSending] = useState(false);
  const [buildingPlan, setBuildingPlan] = useState(false);
  const [onboardingError, setOnboardingError] = useState('');

  // Live Voice Classroom state
  const [voiceState, setVoiceState] = useState<LiveConnectionState>('idle');
  const [voiceError, setVoiceError] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [aiLevel, setAiLevel] = useState(0);
  const [selectedVoice, setSelectedVoice] = useState('Zephyr');
  const [activeTopic, setActiveTopic] = useState('');
  const [voiceTranscript, setVoiceTranscript] = useState<TranscriptTurn[]>([]);
  const [voiceSessionStart, setVoiceSessionStart] = useState<number>(0);
  const [savingSession, setSavingSession] = useState(false);

  // Text Chat Fallback state
  const [chatMode, setChatMode] = useState<'ask' | 'explain' | 'math' | 'code' | 'quiz' | 'summarize'>('ask');
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<TranscriptTurn[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  // Editable Preferences state
  const [prefForm, setPrefForm] = useState({
    preferred_name: '',
    target_subject: '',
    education_level: 'Secondary',
    skill_tier: 'beginner',
    learning_goal: '',
    preferred_language: 'en' as 'en' | 'sw',
    time_commitment: '',
    prior_experience: '',
    voice_name: 'Zephyr',
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefMessage, setPrefMessage] = useState('');

  const liveClientRef = useRef<ElaraLiveClient | null>(null);
  const voiceTranscriptRef = useRef<TranscriptTurn[]>([]);
  const conversationEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    voiceTranscriptRef.current = voiceTranscript;
  }, [voiceTranscript]);

  useEffect(() => {
    if (observeOpen) {
      conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [observeOpen, voiceTranscript, chatMessages, onboardingDialog]);

  const syncFormFromDashboard = useCallback(
    (data: ElaraDashboardData) => {
      const p = data.profile;
      if (data.coinStatus) {
        setCoinStatus(data.coinStatus);
      }
      setOnboardingStep(Math.min(p.onboarding_step || 0, Math.max(0, data.onboardingQuestions.length - 1)));
      setOnboardingAnswers(data.answers || {});
      setSelectedVoice(p.voice_name || 'Zephyr');
      setActiveTopic(p.active_lesson_title || p.active_lesson_topic || p.target_subject || '');
      setPrefForm({
        preferred_name: p.preferred_name || user?.full_name || '',
        target_subject: p.target_subject || '',
        education_level: p.education_level || user?.education_level || 'Secondary',
        skill_tier: (p.skill_tier || 'beginner').toLowerCase(),
        learning_goal: p.learning_goal || '',
        preferred_language: p.preferred_language === 'sw' ? 'sw' : 'en',
        time_commitment: p.time_commitment || '',
        prior_experience: p.prior_experience || '',
        voice_name: p.voice_name || 'Zephyr',
      });

      setOnboardingDialog((prev) => {
        if (prev.length > 0) return prev;
        const stepIdx = Math.min(p.onboarding_step || 0, data.onboardingQuestions.length - 1);
        const q = data.onboardingQuestions[stepIdx];
        const useSw = (p.preferred_language || language) === 'sw';
        const welcomeLine = useSw
          ? `Karibu ${p.preferred_name || user?.full_name || ''}! Mimi ni Elara, mwalimu wako binafsi wa ELARA LEARN AI kutoka OTHRO. Tutazungumza hatua kwa hatua ili nikutengenezee mpango wa kipekee wa masomo.\n\n${q?.sw || ''}`
          : `Welcome ${p.preferred_name || user?.full_name || ''}! I'm Elara from OTHRO, your personal AI teacher on ELARA LEARN. Let's talk one question at a time so I can build your personalized study roadmap.\n\n${q?.en || ''}`;
        return [{ role: 'elara', text: welcomeLine, source: 'text' }];
      });
    },
    [language, user?.education_level, user?.full_name]
  );

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoadingDash(true);
    try {
      const data = await apiRequest<ElaraDashboardData>('/api/elara/dashboard', { token });
      setDashboard(data);
      syncFormFromDashboard(data);
    } catch {
      // handled gracefully
    } finally {
      setLoadingDash(false);
    }
  }, [token, syncFormFromDashboard]);

  useEffect(() => {
    loadDashboard();
    return () => {
      liveClientRef.current?.stop();
    };
  }, [loadDashboard]);

  const appendTranscriptChunk = useCallback(
    (setter: React.Dispatch<React.SetStateAction<TranscriptTurn[]>>, role: 'student' | 'elara', text: string) => {
      const clean = text.replace(/\s+/g, ' ');
      if (!clean.trim()) return;
      setter((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === role) {
          const joined = (last.text + (last.text.endsWith(' ') || clean.startsWith(' ') ? '' : ' ') + clean).trim();
          return [...prev.slice(0, -1), { ...last, text: joined, source: 'voice' }];
        }
        return [...prev, { role, text: clean.trim(), source: 'voice' }];
      });
    },
    []
  );

  const saveVoiceSession = useCallback(
    async (
      turns: TranscriptTurn[],
      mode: 'voice' | 'onboarding' | 'text',
      topicOverride?: string,
      startedAt?: number
    ) => {
      if (!token || turns.length < 2) return;
      setSavingSession(true);
      try {
        const duration = startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 1000)) : 0;
        await apiRequest('/api/elara/sessions', {
          method: 'POST',
          token,
          body: {
            mode,
            topic: topicOverride || activeTopic || dashboard?.profile.target_subject || 'Live Lesson',
            transcript: turns,
            duration_seconds: duration,
          },
        });
        await loadDashboard();
      } catch {
        // non-fatal save error
      } finally {
        setSavingSession(false);
      }
    },
    [token, activeTopic, dashboard?.profile.target_subject, loadDashboard]
  );

  const startLiveVoice = useCallback(
    async (opts?: { mode?: 'onboarding' | 'lesson'; topic?: string }) => {
      setVoiceError('');
      setIsMuted(false);

      if (!coinStatus.has_voice_access) {
        setVoiceError(
          language === 'sw'
            ? 'Muda wako wa coin umeisha! Nunua kifurushi kipya cha Coin ili Elara azidi kuongea nawe.'
            : 'Your voice coin package has finished! Buy a new Coin package so Elara can keep speaking with you.'
        );
        setBuyCoinModalOpen(true);
        return;
      }

      const isOnboardingMode =
        opts?.mode === 'onboarding' ||
        (!opts?.mode && (forceOnboarding || !dashboard?.profile.onboarding_completed));
      const mode: 'onboarding' | 'lesson' = isOnboardingMode ? 'onboarding' : 'lesson';
      const topic = opts?.topic || activeTopic || dashboard?.profile.active_lesson_title || '';

      if (opts?.topic) {
        setActiveTopic(opts.topic);
      }

      if (!liveClientRef.current) {
        liveClientRef.current = new ElaraLiveClient({
          onStateChange: (state, err) => {
            setVoiceState(state);
            if (err) setVoiceError(err);
          },
          onInputTranscript: (txt) => {
            appendTranscriptChunk(setVoiceTranscript, 'student', txt);
            if (mode === 'onboarding') {
              appendTranscriptChunk(setOnboardingDialog, 'student', txt);
            }
          },
          onOutputTranscript: (txt) => {
            appendTranscriptChunk(setVoiceTranscript, 'elara', txt);
            if (mode === 'onboarding') {
              appendTranscriptChunk(setOnboardingDialog, 'elara', txt);
            }
          },
          onTurnComplete: () => {
            // turn finished
          },
          onInterrupted: () => {
            setAiSpeaking(false);
            setAiLevel(0);
          },
          onSpeakingChange: (speaking) => setAiSpeaking(speaking),
          onMicLevel: (lvl) => setMicLevel(lvl),
          onAiLevel: (lvl) => setAiLevel(lvl),
          onCoinsUpdate: (info) => {
            setCoinStatus(info);
          },
          onOutOfCoins: (msg) => {
            setVoiceState('idle');
            setAiSpeaking(false);
            setMicLevel(0);
            setAiLevel(0);
            setVoiceError(msg);
            setCoinNotice('');
            setBuyCoinModalOpen(true);
          },
        });
      }

      setVoiceSessionStart(Date.now());
      await liveClientRef.current.start({
        mode,
        topic,
        voice: selectedVoice,
      });
    },
    [
      coinStatus.has_voice_access,
      language,
      forceOnboarding,
      dashboard?.profile.onboarding_completed,
      dashboard?.profile.active_lesson_title,
      activeTopic,
      selectedVoice,
      appendTranscriptChunk,
    ]
  );

  const handleBuyCoinPack = async (packageId: string) => {
    if (!token || buyingPackId) return;
    setBuyingPackId(packageId);
    setCoinNotice('');
    try {
      const res = await apiRequest<{
        success: boolean;
        package: CoinPackage;
        status: CoinStatus;
      }>('/api/elara/coins/buy', {
        method: 'POST',
        token,
        body: {
          package_id: packageId,
          provider: coinProvider,
          phone: coinPhone,
        },
      });
      if (res.status) {
        setCoinStatus(res.status);
        if (user) {
          setUserAuth(
            {
              ...user,
              ai_coins: res.status.ai_coins,
              ai_voice_seconds: res.status.ai_voice_seconds,
              ai_unlimited_until: res.status.ai_unlimited_until,
            },
            token
          );
        }
      }
      setVoiceError('');
      setCoinNotice(
        language === 'sw'
          ? `Hongera! Umepata ${res.package.name_sw} (${res.package.duration_sw}). Bofya START ELARA VOICE kuongea tena!`
          : `Activated ${res.package.name_en} (${res.package.duration_en})! Tap START ELARA VOICE to continue.`
      );
    } catch (err: any) {
      setCoinNotice(err?.message || 'Payment failed.');
    } finally {
      setBuyingPackId(null);
    }
  };

  const formatCoinTime = (st: CoinStatus) => {
    if (st.is_unlimited) return language === 'sw' ? 'Unlimited Pass' : 'Unlimited Pass';
    const secs = Math.max(0, Number(st.ai_voice_seconds || 0));
    if (secs >= 3600) {
      const hrs = Math.floor(secs / 3600);
      const mins = Math.floor((secs % 3600) / 60);
      return `${hrs}h ${mins}m`;
    }
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const endLiveVoice = useCallback(async () => {
    liveClientRef.current?.stop();
    setVoiceState('idle');
    setAiSpeaking(false);
    setMicLevel(0);
    setAiLevel(0);

    const turns = voiceTranscriptRef.current;
    if (turns.length >= 2) {
      const mode = forceOnboarding || !dashboard?.profile.onboarding_completed ? 'onboarding' : 'voice';
      await saveVoiceSession(turns, mode, activeTopic, voiceSessionStart);
    }
  }, [forceOnboarding, dashboard?.profile.onboarding_completed, activeTopic, voiceSessionStart, saveVoiceSession]);

  // Handle direct navigation triggers (Bottom Elara AI 'stage', Dashboard 'voice', 'plan', 'history', 'settings', 'onboarding')
  useEffect(() => {
    if (loadingDash || !dashboard) return;
    if (!navFocus.elaraAction && !navFocus.elaraTopic) return;

    const action = navFocus.elaraAction;
    const topic = navFocus.elaraTopic;
    clearNavFocus();

    if (action === 'stage') {
      setActiveTab('classroom');
      setObserveOpen(false);
      setForceOnboarding(false);
    } else if (action === 'onboarding') {
      setActiveTab('classroom');
      setForceOnboarding(true);
      setObserveOpen(false);
    } else if (action === 'plan') {
      setForceOnboarding(false);
      setActiveTab('plan');
    } else if (action === 'history') {
      setForceOnboarding(false);
      setActiveTab('history');
    } else if (action === 'settings') {
      setForceOnboarding(false);
      setActiveTab('preferences');
    } else if (action === 'voice') {
      setForceOnboarding(!dashboard.profile.onboarding_completed);
      setActiveTab('classroom');
      startLiveVoice({
        mode: dashboard.profile.onboarding_completed ? 'lesson' : 'onboarding',
        topic: topic || dashboard.profile.active_lesson_title,
      });
    }
  }, [loadingDash, dashboard, navFocus, clearNavFocus, startLiveVoice]);

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    liveClientRef.current?.setMuted(next);
  };

  // Text Onboarding Turn (1 question at a time)
  const handleSendOnboardingReply = async (customText?: string) => {
    const text = (customText ?? onboardingInput).trim();
    if (!text || onboardingSending || !token) return;
    setOnboardingError('');
    if (!customText) setOnboardingInput('');

    const nextDialog = [...onboardingDialog, { role: 'student' as const, text, source: 'text' as const }];
    setOnboardingDialog(nextDialog);
    setOnboardingSending(true);

    try {
      const res = await apiRequest<{
        reply: string;
        updatedAnswers: Record<string, string>;
        nextStepIndex: number;
        readyToComplete: boolean;
      }>('/api/elara/onboarding/message', {
        method: 'POST',
        token,
        body: {
          message: text,
          currentAnswers: onboardingAnswers,
          stepIndex: onboardingStep,
          language,
          history: nextDialog.slice(-8),
        },
      });

      setOnboardingAnswers(res.updatedAnswers);
      setOnboardingStep(res.nextStepIndex);
      setOnboardingDialog((prev) => [...prev, { role: 'elara', text: res.reply, source: 'text' }]);

      if (res.updatedAnswers.preferred_language === 'sw' || res.updatedAnswers.preferred_language === 'en') {
        setLanguage(res.updatedAnswers.preferred_language);
      }
    } catch (err: any) {
      setOnboardingError(err?.message || 'Unable to process onboarding reply.');
    } finally {
      setOnboardingSending(false);
    }
  };

  // Complete Onboarding & Build Personalized Learning Plan
  const handleCompleteOnboarding = async () => {
    if (!token || buildingPlan) return;
    setOnboardingError('');
    setBuildingPlan(true);

    try {
      if (voiceState === 'connected') {
        liveClientRef.current?.stop();
        setVoiceState('idle');
      }

      let finalAnswers = { ...onboardingAnswers };

      if (voiceTranscript.length >= 2) {
        try {
          const extracted = await apiRequest<{ answers: Record<string, string> }>(
            '/api/elara/onboarding/analyze-transcript',
            {
              method: 'POST',
              token,
              body: {
                transcript: voiceTranscript,
                existingAnswers: finalAnswers,
              },
            }
          );
          finalAnswers = { ...finalAnswers, ...(extracted.answers || {}) };
        } catch {
          // continue with collected answers
        }
      }

      const updatedDash = await apiRequest<ElaraDashboardData>('/api/elara/onboarding/complete', {
        method: 'POST',
        token,
        body: { answers: finalAnswers },
      });

      setDashboard(updatedDash);
      syncFormFromDashboard(updatedDash);
      setForceOnboarding(false);
      setActiveTab('plan');
    } catch (err: any) {
      setOnboardingError(err?.message || 'Unable to generate your personalized learning plan.');
    } finally {
      setBuildingPlan(false);
    }
  };

  // Text Chat Fallback Send
  const handleSendTextChat = async (customPrompt?: string) => {
    const text = (customPrompt ?? chatInput).trim();
    if (!text || chatLoading || !token) return;
    setChatError('');
    if (!customPrompt) setChatInput('');

    const nextHistory = [...chatMessages, { role: 'student' as const, text, source: 'text' as const }];
    setChatMessages(nextHistory);
    setChatLoading(true);

    try {
      const res = await apiRequest<{ text: string; model: string }>('/api/elara/chat', {
        method: 'POST',
        token,
        body: {
          message: text,
          mode: chatMode,
          language,
          topic: activeTopic,
          history: chatMessages.slice(-8).map((m) => ({
            role: m.role === 'student' ? 'user' : 'model',
            text: m.text,
          })),
        },
      });
      setChatMessages((prev) => [...prev, { role: 'elara', text: res.text, source: 'text' }]);
    } catch (err: any) {
      setChatError(err?.message || 'Unable to reach ELARA LEARN AI.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleSavePreferences = async (regeneratePlan: boolean) => {
    if (!token || savingPrefs) return;
    setSavingPrefs(true);
    setPrefMessage('');
    try {
      const updated = await apiRequest<ElaraDashboardData>('/api/elara/profile', {
        method: 'PATCH',
        token,
        body: {
          ...prefForm,
          regenerate_plan: regeneratePlan,
        },
      });
      setDashboard(updated);
      syncFormFromDashboard(updated);
      setLanguage(prefForm.preferred_language);
      setPrefMessage(
        regeneratePlan
          ? language === 'sw'
            ? 'Mapendeleo yamehifadhiwa na mpango mpya wa masomo umeundwa!'
            : 'Preferences saved and personalized learning roadmap regenerated!'
          : language === 'sw'
          ? 'Mapendeleo yako yamehifadhiwa.'
          : 'Your learning preferences have been saved.'
      );
    } catch (err: any) {
      setPrefMessage(err?.message || 'Failed to save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleDeleteSession = async (id: number) => {
    if (!token) return;
    await apiRequest(`/api/elara/sessions/${id}`, { method: 'DELETE', token }).catch(() => {});
    loadDashboard();
  };

  const profile = dashboard?.profile;
  const questions = dashboard?.onboardingQuestions || [];
  const showOnboarding = Boolean(profile && (forceOnboarding || !profile.onboarding_completed));
  const currentQ = questions[Math.min(onboardingStep, Math.max(0, questions.length - 1))];
  const filledCount = Object.values(onboardingAnswers).filter((v) => Boolean(String(v || '').trim())).length;

  const quickReplyChipsForStep = (): string[] => {
    if (!currentQ) return [];
    switch (currentQ.key) {
      case 'preferred_name': {
        if (!user?.full_name?.trim()) return [];
        const full = user.full_name.trim();
        const first = full.split(/\s+/)[0] || '';
        return Array.from(new Set([full, first].filter(Boolean)));
      }
      case 'target_subject':
        return SUBJECT_CHIPS;
      case 'education_level':
        return EDUCATION_LEVEL_CHIPS;
      case 'skill_tier':
        return SKILL_TIER_CHIPS;
      case 'preferred_language':
        return ['English', 'Kiswahili'];
      case 'time_commitment':
        return ['20 minutes daily', '1 hour daily', '3 hours per week', 'Weekends only'];
      case 'prior_experience':
        return ['Complete beginner', 'Studied basics at school', 'Some practical projects'];
      default:
        return [
          'Pass upcoming examinations with top grades',
          'Build real-world tech & coding projects',
          'Improve everyday understanding step by step',
        ];
    }
  };

  // Combine Voice Transcript + active Text or Onboarding messages so Observe Conversation shows EVERY word cleanly
  const combinedObservedWords = useMemo<TranscriptTurn[]>(() => {
    if (showOnboarding) {
      const merged = [...onboardingDialog];
      for (const vt of voiceTranscript) {
        const alreadyIn = merged.some(
          (m) => m.role === vt.role && m.text.trim() === vt.text.trim() && m.source === 'voice'
        );
        if (!alreadyIn) merged.push(vt);
      }
      return merged;
    }
    return [...voiceTranscript, ...chatMessages];
  }, [showOnboarding, onboardingDialog, voiceTranscript, chatMessages]);

  if (loadingDash && !dashboard) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 text-center text-sm text-slate-500">
        {language === 'sw' ? 'Inaandaa darasa lako la ELARA LEARN AI...' : 'Preparing your ELARA LEARN AI stage...'}
      </div>
    );
  }

  const plan = dashboard?.learningPlan;
  const studentDisplayName = profile?.preferred_name || user?.full_name || 'Student';
  const voiceModeToLaunch: 'onboarding' | 'lesson' = showOnboarding ? 'onboarding' : 'lesson';

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Compact Classroom Switcher Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#141414] rounded-xl border border-slate-200 dark:border-neutral-800">
          {(
            [
              {
                id: 'classroom',
                label: language === 'sw' ? 'Elara AI Stage' : 'Elara Stage',
                icon: Sparkles,
              },
              {
                id: 'plan',
                label: language === 'sw' ? 'Mpango Wangu' : 'My Learning Plan',
                icon: Compass,
              },
              {
                id: 'history',
                label: language === 'sw' ? 'Historia' : 'History',
                icon: History,
              },
              {
                id: 'preferences',
                label: language === 'sw' ? 'Mapendeleo' : 'Preferences',
                icon: SlidersHorizontal,
              },
            ] as const
          ).map((tabItem) => {
            const Icon = tabItem.icon;
            const active = activeTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setActiveTab(tabItem.id)}
                style={active ? { backgroundColor: accentColor, color: '#fff' } : undefined}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  active ? 'shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tabItem.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Coin Balance & Buy Coin Package Trigger */}
          <div className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 text-xs">
            <Coins className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="font-mono font-bold text-[#0A0A0A] dark:text-white tabular-nums">
              {coinStatus.is_unlimited
                ? '∞'
                : `${coinStatus.ai_coins} Coins`}
            </span>
            <span className="text-slate-400">·</span>
            <span className="font-mono text-slate-600 dark:text-slate-300 tabular-nums">
              {formatCoinTime(coinStatus)}
            </span>
            <button
              type="button"
              onClick={() => {
                setCoinNotice('');
                setBuyCoinModalOpen(true);
              }}
              style={{ backgroundColor: accentColor }}
              className="ml-1 px-2.5 py-1.5 rounded-lg text-white text-[11px] font-extrabold whitespace-nowrap hover:opacity-95 cursor-pointer"
            >
              Buy Coin
            </button>
          </div>

          {showOnboarding && profile?.onboarding_completed === 1 && (
            <button
              type="button"
              onClick={() => setForceOnboarding(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <span>{language === 'sw' ? 'Rudi Somo Kuu' : 'Exit Onboarding'}</span>
            </button>
          )}
          {!showOnboarding && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('classroom');
                setForceOnboarding(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{language === 'sw' ? 'Anza Upya Utambulisho' : 'Redo Onboarding'}</span>
            </button>
          )}
        </div>
      </div>

      {!dashboard?.aiConfigured && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Gemini Live &amp; AI requires configuration:</strong> Set <code>GEMINI_API_KEY</code> in Settings &gt; Secrets to enable live voice and AI responses.
          </span>
        </div>
      )}

      {/* ============================================================================
          TAB 1: FULL-SIZE ELARA PORTRAIT CARD + TOP OBSERVE CONVERSATION + START ELARA VOICE
          ============================================================================ */}
      {activeTab === 'classroom' && (
        <div className={observeOpen ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch' : 'flex justify-center'}>
          {/* FULL-SIZE ELARA LEARN PORTRAIT CARD */}
          <div
            className={`${
              observeOpen
                ? 'lg:col-span-5 min-h-[600px] sm:min-h-[680px]'
                : 'w-full max-w-xl min-h-[76vh] sm:min-h-[700px] max-h-[840px]'
            } relative rounded-3xl overflow-hidden border border-neutral-800 bg-gradient-to-b from-[#0F1B24] via-[#0B1218] to-[#06090D] text-white shadow-2xl flex flex-col justify-between`}
          >
            {/* Portrait Image of Elara wearing "ELARA LEARN" T-shirt */}
            <img
              src={ELARA_PORTRAIT_SRC}
              alt="Elara Learn AI Teacher wearing ELARA LEARN t-shirt"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-[50%_15%]"
            />

            {/* Measured Studio Scrims protecting Top & Bottom text without obscuring her smile or t-shirt */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/90 pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/95 via-black/70 to-transparent pointer-events-none" />

            {/* TOP BAR OF FULL-SIZE CARD: STATUS + OBSERVE CONVERSATION TOGGLE */}
            <div className="relative z-10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 text-xs font-bold">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      voiceState === 'connected'
                        ? aiSpeaking
                          ? 'bg-sky-400'
                          : 'bg-emerald-400'
                        : voiceState === 'connecting'
                        ? 'bg-amber-400'
                        : voiceState === 'error'
                        ? 'bg-red-500'
                        : 'bg-slate-400'
                    }`}
                  />
                  <span>
                    {voiceState === 'connected'
                      ? aiSpeaking
                        ? language === 'sw'
                          ? 'Elara Anazungumza'
                          : 'Elara Speaking'
                        : isMuted
                        ? language === 'sw'
                          ? 'Maikrofoni Imezimwa'
                          : 'Mic Muted'
                        : language === 'sw'
                        ? 'Elara Anakusikiliza'
                        : 'Listening'
                      : voiceState === 'connecting'
                      ? language === 'sw'
                        ? 'Inaunganisha...'
                        : 'Connecting...'
                      : 'ELARA LEARN AI'}
                  </span>
                </div>

                <select
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  disabled={voiceState === 'connected'}
                  aria-label="Elara voice preset"
                  className="px-2.5 py-1.5 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white focus:outline-none cursor-pointer"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id} className="bg-[#0A0A0A] text-white">
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* TOP BUTTON: OBSERVE CONVERSATION (Shows all words when clicked) */}
              <button
                type="button"
                onClick={() => setObserveOpen((prev) => !prev)}
                style={observeOpen ? { backgroundColor: accentColor, borderColor: accentColor } : undefined}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold tracking-wide border backdrop-blur-md shadow-lg transition-all cursor-pointer ${
                  observeOpen
                    ? 'text-white'
                    : 'bg-black/70 hover:bg-black/85 border-white/25 text-white'
                }`}
              >
                {observeOpen ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>
                  {observeOpen
                    ? language === 'sw'
                      ? 'Funga Mazungumzo'
                      : 'Hide Conversation'
                    : language === 'sw'
                    ? 'Observe Conversation'
                    : 'Observe Conversation'}
                </span>
                {combinedObservedWords.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-mono tabular-nums">
                    {combinedObservedWords.length}
                  </span>
                )}
              </button>
            </div>

            {/* MIDDLE UNOBSTRUCTED PORTRAIT ZONE (Shows Elara's face & "ELARA LEARN" t-shirt clearly) */}
            <div className="flex-1 min-h-[220px]" />

            {/* BOTTOM STAGE DOCK INSIDE FULL-SIZE CARD: TOPIC / ONBOARDING + START ELARA VOICE */}
            <div className="relative z-10 p-5 sm:p-6 space-y-4">
              {showOnboarding && currentQ ? (
                <div className="rounded-2xl bg-black/65 backdrop-blur-md border border-white/15 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    <span style={{ color: accentColor }}>
                      {language === 'sw'
                        ? `Swali ${Math.min(onboardingStep + 1, questions.length)} / ${questions.length}`
                        : `Question ${Math.min(onboardingStep + 1, questions.length)} of ${questions.length}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setObserveOpen(true)}
                      className="text-white/90 hover:underline cursor-pointer normal-case font-semibold"
                    >
                      {language === 'sw' ? 'Jibu kwa Maandishi →' : 'Answer by Text →'}
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-white leading-snug">
                    {language === 'sw' ? currentQ.sw : currentQ.en}
                  </p>
                </div>
              ) : (
                <div className="text-center space-y-0.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    {language === 'sw' ? `Karibu ${studentDisplayName}` : `Hi ${studentDisplayName}`}
                  </div>
                  <div className="text-sm sm:text-base font-bold text-white truncate">
                    {activeTopic || profile?.active_lesson_title || profile?.target_subject || 'Your Personal AI Teacher'}
                  </div>
                </div>
              )}

              {/* Real Acoustic Level Visualizer (Active when Voice Connected) */}
              {voiceState === 'connected' && (
                <div className="flex items-end justify-center gap-1.5 h-8">
                  {[0.25, 0.5, 0.75, 1, 0.85, 1, 0.75, 0.5, 0.25].map((m, idx) => {
                    const activeLvl = aiSpeaking ? aiLevel : micLevel;
                    const h = Math.max(6, Math.round(activeLvl * m * 32));
                    return (
                      <span
                        key={idx}
                        className="w-1.5 rounded-full transition-all duration-75"
                        style={{
                          height: `${h}px`,
                          backgroundColor: aiSpeaking ? '#38BDF8' : accentColor,
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Primary CTA: START ELARA VOICE / END ELARA VOICE */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                {voiceState !== 'connected' ? (
                  <button
                    type="button"
                    onClick={() => startLiveVoice({ mode: voiceModeToLaunch, topic: activeTopic })}
                    disabled={voiceState === 'connecting'}
                    style={{ backgroundColor: accentColor }}
                    className="w-full sm:w-auto min-w-[240px] inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl text-white text-sm sm:text-base font-extrabold tracking-wide uppercase shadow-2xl hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
                  >
                    <Mic className="w-5 h-5" />
                    <span>
                      {voiceState === 'connecting'
                        ? language === 'sw'
                          ? 'INAUNGANISHA...'
                          : 'CONNECTING...'
                        : 'START ELARA VOICE'}
                    </span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={endLiveVoice}
                      className="w-full sm:w-auto min-w-[210px] inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-extrabold tracking-wide uppercase shadow-2xl cursor-pointer"
                    >
                      <PhoneOff className="w-5 h-5" />
                      <span>END ELARA VOICE</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="inline-flex items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white text-xs font-bold cursor-pointer"
                    >
                      {isMuted ? <MicOff className="w-4 h-4 text-amber-400" /> : <Mic className="w-4 h-4" />}
                      <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                    </button>
                  </>
                )}

                {!observeOpen && (
                  <button
                    type="button"
                    onClick={() => setObserveOpen(true)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-4 rounded-2xl bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>{language === 'sw' ? 'Soma Maneno' : 'Observe Words'}</span>
                  </button>
                )}
              </div>

              {voiceError && (
                <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-xs text-red-100 text-center space-y-2">
                  <div>{voiceError}</div>
                  {!coinStatus.has_voice_access && (
                    <button
                      type="button"
                      onClick={() => {
                        setCoinNotice('');
                        setBuyCoinModalOpen(true);
                      }}
                      style={{ backgroundColor: accentColor }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>{language === 'sw' ? 'Nunua Coin Sasa' : 'Buy Coin Now'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT/EXPANDED PANEL: OBSERVE CONVERSATION (Visible ONLY when clicked) */}
          {observeOpen && (
            <div className="lg:col-span-7 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-3xl flex flex-col overflow-hidden min-h-[580px] max-h-[840px] shadow-xl">
              {/* Panel Header */}
              <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      <Eye className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold text-[#0A0A0A] dark:text-white">
                        {language === 'sw'
                          ? 'Observe Conversation — Maneno Yote'
                          : 'Observe Conversation — Full Word Transcript'}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {language === 'sw'
                          ? 'Maneno yote mnayoongea na Elara kwa sauti au maandishi yanaonekana hapa.'
                          : 'Every spoken word and text reply between you and Elara appears here word-for-word.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {combinedObservedWords.length >= 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          saveVoiceSession(
                            combinedObservedWords,
                            showOnboarding ? 'onboarding' : 'voice',
                            activeTopic,
                            voiceSessionStart
                          )
                        }
                        disabled={savingSession}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{savingSession ? 'Saving...' : language === 'sw' ? 'Hifadhi' : 'Save'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setObserveOpen(false)}
                      aria-label="Close conversation view"
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Mode Chips (when in regular teaching mode) */}
                {!showOnboarding && (
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { key: 'ask', label: language === 'sw' ? 'Uliza' : 'Ask', icon: HelpCircle },
                        { key: 'explain', label: language === 'sw' ? 'Eleza Hatua' : 'Step-by-Step', icon: BookOpen },
                        { key: 'math', label: language === 'sw' ? 'Hisabati' : 'Math', icon: Calculator },
                        { key: 'code', label: language === 'sw' ? 'Kodi / IT' : 'Code', icon: Code },
                        { key: 'quiz', label: language === 'sw' ? 'Mazoezi' : 'Exercises', icon: Sparkles },
                        { key: 'summarize', label: language === 'sw' ? 'Muhtasari' : 'Summary', icon: FileText },
                      ] as const
                    ).map((m) => {
                      const Icon = m.icon;
                      const active = chatMode === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setChatMode(m.key)}
                          style={active ? { backgroundColor: accentColor, color: '#fff' } : undefined}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            active ? '' : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {showOnboarding && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <span>
                        {language === 'sw'
                          ? `Hatua ya Utambulisho ${Math.min(onboardingStep + 1, questions.length)} kati ya ${questions.length}`
                          : `Onboarding Step ${Math.min(onboardingStep + 1, questions.length)} of ${questions.length}`}
                      </span>
                      <span className="font-mono">
                        {filledCount}/{questions.length}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(12, Math.round((Math.max(filledCount, onboardingStep) / Math.max(1, questions.length)) * 100))
                          )}%`,
                          backgroundColor: accentColor,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Scrollable Full Conversation Word Stream */}
              <div className="flex-1 p-4 sm:p-5 space-y-3.5 overflow-y-auto">
                {combinedObservedWords.length === 0 ? (
                  <div className="py-10 text-center space-y-4">
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      {language === 'sw'
                        ? `Hujambo ${studentDisplayName}! Bofya START ELARA VOICE kuongea na Elara au andika swali lako hapa chini—maneno yote yataonekana hapa.`
                        : `Hi ${studentDisplayName}! Tap START ELARA VOICE to talk with Elara or pick a starter prompt below to read every word here.`}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {[
                        language === 'sw'
                          ? `Nifundishe ${activeTopic || profile?.target_subject || 'somo langu'} hatua kwa hatua na mifano.`
                          : `Teach me ${activeTopic || profile?.target_subject || 'my next topic'} step by step with examples.`,
                        language === 'sw'
                          ? 'Nipe zoezi dogo la kupima uelewa wangu kisha usahihishe.'
                          : 'Give me a short exercise to check my understanding and grade my answer.',
                        language === 'sw'
                          ? 'Endelea pale tulipoishia kwenye somo lililopita.'
                          : 'Continue from where we stopped in my previous lesson.',
                      ].map((prompt, idx) => (
                        <button
                          key={`prompt-${idx}`}
                          type="button"
                          onClick={() => handleSendTextChat(prompt)}
                          className="text-left px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-[#0F0F0F] hover:border-[var(--brand-accent)] text-xs text-[#0A0A0A] dark:text-slate-200 cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  combinedObservedWords.map((turn, idx) => (
                    <div key={`turn-${idx}`} className={`flex ${turn.role === 'student' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                          turn.role === 'student'
                            ? 'bg-[#0A0A0A] text-white'
                            : 'bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 text-[#0A0A0A] dark:text-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 mb-1 text-[10px] font-bold uppercase tracking-wider opacity-65">
                          <span>{turn.role === 'student' ? studentDisplayName : 'Elara Learn AI'}</span>
                          <span>{turn.source === 'voice' ? 'VOICE' : 'TEXT'}</span>
                        </div>
                        {turn.text}
                      </div>
                    </div>
                  ))
                )}

                {(onboardingSending || chatLoading) && (
                  <div className="text-xs text-slate-500 px-2">
                    {language === 'sw' ? 'Elara anaandika...' : 'Elara is responding...'}
                  </div>
                )}

                {(onboardingError || chatError) && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                    {onboardingError || chatError}
                  </div>
                )}

                <div ref={conversationEndRef} />
              </div>

              {/* Quick Contextual Chips & Plan Completion (when Onboarding) */}
              {showOnboarding && (
                <div className="px-4 sm:px-5 pb-3 space-y-2.5 border-t border-slate-100 dark:border-neutral-800 pt-3">
                  {quickReplyChipsForStep().length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {quickReplyChipsForStep().map((chip, idx) => (
                        <button
                          key={`${currentQ?.key || 'chip'}-${idx}`}
                          type="button"
                          onClick={() => handleSendOnboardingReply(chip)}
                          disabled={onboardingSending}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-[#0F0F0F] hover:border-[var(--brand-accent)] text-xs font-medium text-[#0A0A0A] dark:text-slate-200 cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}

                  {(filledCount > 0 || voiceTranscript.length >= 2) && (
                    <button
                      type="button"
                      onClick={handleCompleteOnboarding}
                      disabled={buildingPlan}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {buildingPlan
                          ? language === 'sw'
                            ? 'Inaunda Mpango Wako...'
                            : 'Building Your Learning Plan...'
                          : language === 'sw'
                          ? 'Kamilisha na Unda Mpango Wangu'
                          : 'Complete Onboarding & Build My Plan'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Text Composer Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (showOnboarding) {
                    handleSendOnboardingReply();
                  } else {
                    handleSendTextChat();
                  }
                }}
                className="p-4 border-t border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#0F0F0F] flex gap-2.5"
              >
                <input
                  type="text"
                  value={showOnboarding ? onboardingInput : chatInput}
                  onChange={(e) =>
                    showOnboarding ? setOnboardingInput(e.target.value) : setChatInput(e.target.value)
                  }
                  placeholder={
                    showOnboarding
                      ? language === 'sw'
                        ? 'Andika jibu lako kwa Elara...'
                        : 'Type your onboarding answer...'
                      : language === 'sw'
                      ? 'Andika swali au jibu lako hapa...'
                      : 'Type a question, code snippet, or answer...'
                  }
                  className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-sm text-[#0A0A0A] dark:text-white focus:outline-none focus:border-[var(--brand-accent)]"
                />
                <button
                  type="submit"
                  disabled={
                    showOnboarding
                      ? onboardingSending || !onboardingInput.trim()
                      : chatLoading || !chatInput.trim()
                  }
                  style={{ backgroundColor: accentColor }}
                  className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">{language === 'sw' ? 'Tuma' : 'Send'}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PERSONALIZED LEARNING PLAN & RECOMMENDED COURSES */}
      {activeTab === 'plan' && (
        <div className="space-y-6">
          {!plan ? (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center space-y-4">
              <GraduationCap className="w-10 h-10 mx-auto" style={{ color: accentColor }} />
              <h2 className="text-xl font-bold text-[#0A0A0A] dark:text-white">
                {language === 'sw'
                  ? 'Mpango Wako Binafsi Bado Haujaundwa'
                  : 'Your Personalized Plan Is Ready to Be Built'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
                {language === 'sw'
                  ? 'Zungumza na Elara kwa sauti au jibu maswali mafupi ya utambulisho ili akuandalie mpango wako wa masomo.'
                  : 'Speak with Elara or answer a few quick questions inside Observe Conversation to generate your custom roadmap.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('classroom');
                  setForceOnboarding(true);
                  setObserveOpen(true);
                }}
                style={{ backgroundColor: accentColor }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-white text-xs font-bold cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{language === 'sw' ? 'Anza Utambulisho Sasa' : 'Start Onboarding Now'}</span>
              </button>
            </div>
          ) : (
            <>
              {plan.welcome_summary && (
                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-[#0A0A0A] dark:text-white flex items-center gap-2">
                      <GraduationCap className="w-5 h-5" style={{ color: accentColor }} />
                      <span>{language === 'sw' ? 'Mpango Wako Binafsi wa Masomo' : 'Your Personalized Study Roadmap'}</span>
                    </h2>
                    <span className="text-xs font-mono text-slate-500">
                      {profile?.time_commitment} · {profile?.preferred_language === 'sw' ? 'Kiswahili' : 'English'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{plan.welcome_summary}</p>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {plan.first_lesson && (
                  <div className="lg:col-span-6 bg-[#0A0A0A] text-white border border-neutral-800 rounded-2xl p-6 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                        {language === 'sw' ? 'SOMO LA KWANZA LINALOPENDEKEZWA' : 'RECOMMENDED FIRST LESSON'}
                      </div>
                      <h3 className="text-xl font-extrabold">{plan.first_lesson.title}</h3>
                      <p className="text-xs text-slate-300 leading-relaxed">{plan.first_lesson.objective}</p>
                    </div>
                    <div className="flex flex-wrap gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTopic(plan.first_lesson!.title);
                          setActiveTab('classroom');
                          startLiveVoice({ mode: 'lesson', topic: plan.first_lesson!.title });
                        }}
                        style={{ backgroundColor: accentColor }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
                      >
                        <Mic className="w-4 h-4" />
                        <span>{language === 'sw' ? 'Start Elara Voice' : 'Start Elara Voice'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTopic(plan.first_lesson!.title);
                          setActiveTab('classroom');
                          setObserveOpen(true);
                          handleSendTextChat(plan.first_lesson!.opening_prompt || `Teach me ${plan.first_lesson!.title}`);
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{language === 'sw' ? 'Soma kwa Maandishi' : 'Start in Text Chat'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {plan.goals && plan.goals.length > 0 && (
                  <div className="lg:col-span-6 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3">
                    <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white flex items-center gap-2">
                      <Target className="w-4 h-4" style={{ color: accentColor }} />
                      <span>{language === 'sw' ? 'Malengo Yako Yanayofikika' : 'Achievable Learning Goals'}</span>
                    </h3>
                    <ul className="space-y-2.5">
                      {plan.goals.map((g, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{g}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {plan.roadmap && plan.roadmap.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">
                    {language === 'sw' ? 'Ramani ya Hatua za Kujifunza' : 'Step-by-Step Learning Roadmap'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {plan.roadmap.map((step, i) => (
                      <div
                        key={i}
                        className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 flex flex-col justify-between space-y-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold uppercase" style={{ color: accentColor }}>
                              {step.stage}
                            </span>
                            <span className="font-mono text-slate-500">{step.duration}</span>
                          </div>
                          <h4 className="text-sm font-bold text-[#0A0A0A] dark:text-white">{step.title}</h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{step.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTopic(step.title);
                            setActiveTab('classroom');
                            startLiveVoice({ mode: 'lesson', topic: step.title });
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-bold hover:underline cursor-pointer"
                          style={{ color: accentColor }}
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{language === 'sw' ? 'Jifunze Hatua Hii' : 'Study This Step'}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
                  <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4" style={{ color: accentColor }} />
                    <span>{language === 'sw' ? 'Masomo Yanayopendekezwa' : 'Recommended Academic Subjects'}</span>
                  </h3>
                  <div className="space-y-2.5">
                    {(dashboard?.recommendedSubjects || []).map((subj) => (
                      <div
                        key={subj.id}
                        className="p-3.5 rounded-xl border border-slate-100 dark:border-neutral-800 bg-slate-50 dark:bg-[#0F0F0F] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate">
                            {language === 'sw' ? subj.title_sw : subj.title_en}
                          </div>
                          <div className="text-xs text-slate-500">{subj.level}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate('learn', { subjectId: subj.id })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white shrink-0 cursor-pointer"
                          style={{ backgroundColor: accentColor }}
                        >
                          <span>{language === 'sw' ? 'Fungua' : 'Open'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
                  <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white flex items-center gap-2">
                    <Cpu className="w-4 h-4" style={{ color: accentColor }} />
                    <span>{language === 'sw' ? 'Kozi za Teknolojia & Ujuzi' : 'Recommended Tech & Skill Courses'}</span>
                  </h3>
                  <div className="space-y-2.5">
                    {(dashboard?.recommendedCourses || []).map((c) => (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-xl border border-slate-100 dark:border-neutral-800 bg-slate-50 dark:bg-[#0F0F0F] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate">
                            {language === 'sw' ? c.title_sw : c.title_en}
                          </div>
                          <div className="text-xs text-slate-500">
                            {c.category} · {c.level}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate('tech', { courseId: c.id })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white shrink-0 cursor-pointer"
                          style={{ backgroundColor: accentColor }}
                        >
                          <span>{language === 'sw' ? 'Fungua' : 'Open'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: LEARNING HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {dashboard?.sessions.length === 0 ? (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center space-y-3">
              <History className="w-8 h-8 mx-auto text-slate-400" />
              <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                {language === 'sw' ? 'Bado hujakamilisha kipindi kilichohifadhiwa' : 'No Saved Voice or Study Sessions Yet'}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {language === 'sw'
                  ? 'Bofya START ELARA VOICE kwenye picha ya Elara kisha hifadhi mazungumzo yako ili akumbuke ulipoishia.'
                  : 'Start a voice or text session on the Elara Stage and save it inside Observe Conversation to keep your continuous learning memory.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dashboard?.sessions.map((s) => (
                <div
                  key={s.id}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-bold uppercase" style={{ color: accentColor }}>
                        {s.mode} session
                      </span>
                      <span className="font-mono inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {String(s.created_at).slice(0, 10)}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-[#0A0A0A] dark:text-white">{s.topic}</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{s.summary}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTopic(s.topic);
                        setActiveTab('classroom');
                        startLiveVoice({ mode: 'lesson', topic: s.topic });
                      }}
                      style={{ backgroundColor: accentColor }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{language === 'sw' ? 'Endelea Somo' : 'Resume with Voice'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteSession(s.id)}
                      aria-label="Delete session"
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: EDITABLE LEARNING PREFERENCES */}
      {activeTab === 'preferences' && (
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 max-w-3xl space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Hariri Mapendeleo Yako ya Kujifunza' : 'Edit Your Personalized Learning Preferences'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {language === 'sw'
                ? 'Elara anatumia taarifa hizi kubadilisha ufundishaji, lugha na kiwango cha mifano.'
                : 'Elara uses this profile to adapt every voice lesson, difficulty level, and roadmap.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'sw' ? 'Jina Unalopendelea' : 'Preferred Name'}
              </label>
              <input
                type="text"
                value={prefForm.preferred_name}
                onChange={(e) => setPrefForm((p) => ({ ...p, preferred_name: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'sw' ? 'Unachotaka Kujifunza' : 'Target Subject / Skill'}
              </label>
              <input
                type="text"
                value={prefForm.target_subject}
                onChange={(e) => setPrefForm((p) => ({ ...p, target_subject: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'sw' ? 'Kiwango cha Elimu' : 'Education / Learner Level'}
              </label>
              <select
                value={prefForm.education_level}
                onChange={(e) => setPrefForm((p) => ({ ...p, education_level: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              >
                {EDUCATION_LEVEL_CHIPS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'sw' ? 'Kiwango cha Ujuzi' : 'Skill Tier'}
              </label>
              <select
                value={prefForm.skill_tier}
                onChange={(e) => setPrefForm((p) => ({ ...p, skill_tier: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'sw' ? 'Lugha ya Masomo' : 'Teaching Language'}
              </label>
              <select
                value={prefForm.preferred_language}
                onChange={(e) => setPrefForm((p) => ({ ...p, preferred_language: e.target.value === 'sw' ? 'sw' : 'en' }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              >
                <option value="en">English</option>
                <option value="sw">Kiswahili</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'sw' ? 'Muda wa Kujifunza' : 'Time Commitment'}
              </label>
              <input
                type="text"
                value={prefForm.time_commitment}
                onChange={(e) => setPrefForm((p) => ({ ...p, time_commitment: e.target.value }))}
                placeholder="e.g. 45 mins daily"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'sw' ? 'Sauti ya Elara' : 'Elara Voice Preset'}
              </label>
              <select
                value={prefForm.voice_name}
                onChange={(e) => setPrefForm((p) => ({ ...p, voice_name: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {language === 'sw' ? 'Uzoefu wa Awali' : 'Previous Experience'}
              </label>
              <input
                type="text"
                value={prefForm.prior_experience}
                onChange={(e) => setPrefForm((p) => ({ ...p, prior_experience: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {language === 'sw' ? 'Lengo Kuu la Kujifunza' : 'Main Learning Goal'}
            </label>
            <input
              type="text"
              value={prefForm.learning_goal}
              onChange={(e) => setPrefForm((p) => ({ ...p, learning_goal: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
          </div>

          {prefMessage && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-medium text-[#0A0A0A] dark:text-slate-200">
              {prefMessage}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={savingPrefs}
              onClick={() => handleSavePreferences(false)}
              className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-bold text-[#0A0A0A] dark:text-white cursor-pointer"
            >
              {savingPrefs ? 'Saving...' : language === 'sw' ? 'Hifadhi Mapendeleo' : 'Save Preferences'}
            </button>
            <button
              type="button"
              disabled={savingPrefs}
              onClick={() => handleSavePreferences(true)}
              style={{ backgroundColor: accentColor }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{language === 'sw' ? 'Hifadhi na Unda Mpango Mpya' : 'Save & Regenerate AI Plan'}</span>
            </button>
          </div>
        </div>
      )}
      {/* BUY COIN PACKAGES MODAL */}
      {buyCoinModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-3xl p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-500 mb-1">
                  <Coins className="w-4 h-4" />
                  <span>ELARA VOICE COINS &amp; TIME PACKAGES</span>
                </div>
                <h3 className="text-xl font-bold text-[#0A0A0A] dark:text-white">
                  {language === 'sw'
                    ? 'Nunua Kifurushi cha Coin Ili Elara Azidi Kuongea Nawe'
                    : 'Buy Coin Packages to Keep Speaking With Elara'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'sw'
                    ? `Salio lako sasa: ${coinStatus.is_unlimited ? 'Unlimited Pass' : `${coinStatus.ai_coins} Coins (${formatCoinTime(coinStatus)})`}`
                    : `Current balance: ${coinStatus.is_unlimited ? 'Unlimited Pass' : `${coinStatus.ai_coins} Coins (${formatCoinTime(coinStatus)})`}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBuyCoinModalOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {coinNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                {coinNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  {language === 'sw' ? 'Mtandao wa Malipo' : 'Payment Provider'}
                </label>
                <select
                  value={coinProvider}
                  onChange={(e) => setCoinProvider(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold"
                >
                  <option value="M-Pesa">M-Pesa (Vodacom)</option>
                  <option value="Mixx by Yas">Mixx by Yas (Tigo Pesa)</option>
                  <option value="Airtel Money">Airtel Money</option>
                  <option value="HaloPesa">HaloPesa</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  {language === 'sw' ? 'Namba ya Simu' : 'Mobile Money Phone'}
                </label>
                <input
                  type="tel"
                  value={coinPhone}
                  onChange={(e) => setCoinPhone(e.target.value)}
                  placeholder="0712 000 000"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(dashboard?.coinPackages || []).map((pkg) => {
                const isUnlimited = pkg.tier === 'unlimited';
                return (
                  <div
                    key={pkg.id}
                    className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                      isUnlimited
                        ? 'bg-[#0A0A0A] text-white border-amber-500/60 sm:col-span-2'
                        : 'bg-slate-50 dark:bg-[#0F0F0F] border-slate-200 dark:border-neutral-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-500 mb-1">
                          {isUnlimited ? <Crown className="w-3.5 h-3.5" /> : <Coins className="w-3.5 h-3.5" />}
                          <span>{pkg.tier.toUpperCase()}</span>
                        </div>
                        <h4
                          className={`text-sm font-bold ${
                            isUnlimited ? 'text-white' : 'text-[#0A0A0A] dark:text-white'
                          }`}
                        >
                          {language === 'sw' ? pkg.name_sw : pkg.name_en}
                        </h4>
                        <p
                          className={`text-xs mt-0.5 ${
                            isUnlimited ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {language === 'sw' ? pkg.duration_sw : pkg.duration_en}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-extrabold font-mono tabular-nums">
                          TZS {pkg.price_tzs.toLocaleString()}
                        </div>
                        <div className="text-[11px] font-mono text-amber-500">
                          +{pkg.coins} Coins
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={buyingPackId === pkg.id}
                      onClick={() => handleBuyCoinPack(pkg.id)}
                      style={{ backgroundColor: accentColor }}
                      className="w-full py-2.5 rounded-xl text-white text-xs font-extrabold whitespace-nowrap hover:opacity-95 disabled:opacity-50 cursor-pointer"
                    >
                      {buyingPackId === pkg.id
                        ? language === 'sw'
                          ? 'Inalipa...'
                          : 'Activating...'
                        : language === 'sw'
                        ? `Buy Coin · TZS ${pkg.price_tzs.toLocaleString()}`
                        : `Buy Package · TZS ${pkg.price_tzs.toLocaleString()}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
