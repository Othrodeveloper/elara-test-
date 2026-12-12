import http from 'http';
import { GoogleGenAI, LiveServerMessage, Modality, Type } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import { db } from './db.ts';
import { extractUserCookieToken, getUserFromToken } from './auth.ts';

let cachedAi: GoogleGenAI | null = null;
let cachedKey = '';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAi || cachedKey !== apiKey) {
    cachedKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

// Dedicated module-scope v1beta Live API client (required for BidiGenerateContent)
let cachedLiveAi: GoogleGenAI | null = null;
let cachedLiveKey = '';

export function getLiveAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedLiveAi || cachedLiveKey !== apiKey) {
    cachedLiveKey = apiKey;
    cachedLiveAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedLiveAi;
}

export function isAiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY;
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

export function getAiSettings() {
  const rows = db
    .prepare(`SELECT key, value FROM site_settings WHERE key IN ('ai_enabled', 'ai_model', 'ai_system_prompt')`)
    .all() as { key: string; value: string }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    enabled: map.ai_enabled !== 'false',
    model: map.ai_model || 'gemini-4-hydrogen',
    systemPrompt:
      map.ai_system_prompt ||
      'You are Elara, ELARA LEARN AI from OTHRO, a warm, encouraging personal AI teacher on ELARA LEARN. Explain concepts step-by-step in everyday English or Kiswahili, give practical examples, check understanding, guide learners across every feature of the ELARA LEARN website, and adapt to every student level.',
  };
}

export interface CoinPackage {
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

export const COIN_PACKAGES: CoinPackage[] = [
  {
    id: 'pack_mins_15',
    tier: 'minutes',
    name_en: 'Starter Minutes',
    name_sw: 'Kifurushi cha Dakika 15',
    duration_en: '15 Minutes Live Voice',
    duration_sw: 'Dakika 15 za Maongezi',
    coins: 15,
    seconds: 15 * 60,
    unlimited_days: 0,
    price_tzs: 1000,
  },
  {
    id: 'pack_hours_1',
    tier: 'hours',
    name_en: '1 Hour Focus',
    name_sw: 'Kifurushi cha Saa 1',
    duration_en: '60 Minutes Live Voice',
    duration_sw: 'Saa 1 ya Maongezi',
    coins: 60,
    seconds: 60 * 60,
    unlimited_days: 0,
    price_tzs: 2500,
  },
  {
    id: 'pack_day_1',
    tier: 'day',
    name_en: '24-Hour Day Pass',
    name_sw: 'Kifurushi cha Siku 1',
    duration_en: '1 Day (24h Unlimited Voice)',
    duration_sw: 'Siku 1 Nzima (Bila Kikomo)',
    coins: 180,
    seconds: 86400,
    unlimited_days: 1,
    price_tzs: 4500,
  },
  {
    id: 'pack_month_1',
    tier: 'month',
    name_en: 'Monthly Scholar Pass',
    name_sw: 'Kifurushi cha Mwezi 1',
    duration_en: '30 Days Full Voice Access',
    duration_sw: 'Mwezi 1 Mzima (Siku 30)',
    coins: 600,
    seconds: 30 * 86400,
    unlimited_days: 30,
    price_tzs: 12000,
  },
  {
    id: 'pack_unlimited',
    tier: 'unlimited',
    name_en: 'Unlimited Lifetime AI',
    name_sw: 'Unlimited AI Pass',
    duration_en: 'Unlimited Voice Forever',
    duration_sw: 'Unlimited (Bila Kikomo Kabisa)',
    coins: 9999,
    seconds: 999999,
    unlimited_days: 3650,
    price_tzs: 25000,
  },
];

export interface UserCoinStatus {
  ai_coins: number;
  ai_voice_seconds: number;
  ai_unlimited_until: string;
  is_unlimited: boolean;
  has_voice_access: boolean;
}

export function getUserCoinStatus(userId: number): UserCoinStatus {
  const row = db
    .prepare(
      `SELECT COALESCE(ai_coins, 15) as ai_coins,
              COALESCE(ai_voice_seconds, 300) as ai_voice_seconds,
              COALESCE(ai_unlimited_until, '') as ai_unlimited_until
       FROM users WHERE id = ?`
    )
    .get(userId) as { ai_coins: number; ai_voice_seconds: number; ai_unlimited_until: string } | undefined;

  if (!row) {
    return {
      ai_coins: 0,
      ai_voice_seconds: 0,
      ai_unlimited_until: '',
      is_unlimited: false,
      has_voice_access: false,
    };
  }

  const unlimitedMs = row.ai_unlimited_until ? Date.parse(row.ai_unlimited_until) : NaN;
  const isUnlimited = Number.isFinite(unlimitedMs) && unlimitedMs > Date.now();
  const seconds = Math.max(0, Number(row.ai_voice_seconds || 0));
  const coins = isUnlimited ? Math.max(999, Number(row.ai_coins || 999)) : Math.max(0, Math.ceil(seconds / 60));

  return {
    ai_coins: coins,
    ai_voice_seconds: seconds,
    ai_unlimited_until: row.ai_unlimited_until || '',
    is_unlimited: isUnlimited,
    has_voice_access: isUnlimited || seconds > 0,
  };
}

export function consumeVoiceSeconds(userId: number, deltaSeconds: number): UserCoinStatus {
  const current = getUserCoinStatus(userId);
  if (current.is_unlimited) {
    return current;
  }
  const nextSeconds = Math.max(0, current.ai_voice_seconds - Math.max(0, deltaSeconds));
  const nextCoins = Math.max(0, Math.ceil(nextSeconds / 60));
  db.prepare(`UPDATE users SET ai_voice_seconds = ?, ai_coins = ? WHERE id = ?`).run(nextSeconds, nextCoins, userId);
  return {
    ai_coins: nextCoins,
    ai_voice_seconds: nextSeconds,
    ai_unlimited_until: current.ai_unlimited_until,
    is_unlimited: false,
    has_voice_access: nextSeconds > 0,
  };
}

interface RegisteredStudentDetails {
  full_name: string;
  email: string;
  phone: string;
  role: string;
  education_level: string;
  school_name: string;
  combination: string;
  teaching_subject: string;
  qualification: string;
  experience_years: string;
  is_premium: number;
}

function getRegisteredUserDetails(userId: number): RegisteredStudentDetails | null {
  const row = db
    .prepare(
      `SELECT full_name, email, phone, role, education_level, school_name, combination,
              teaching_subject, qualification, experience_years, is_premium
       FROM users WHERE id = ?`
    )
    .get(userId) as RegisteredStudentDetails | undefined;
  return row || null;
}

const ELARA_PLATFORM_KNOWLEDGE = `
COMPLETE ELARA LEARN WEBSITE GUIDE (use this whenever the user asks about anything on the website or how/where to do something):
- Platform Name: ELARA LEARN (powered by OTHRO).
- Bottom Navigation Bar (5 quick tabs):
  1. Home: Overview of platform announcements, news updates, daily study tips, quick launch cards.
  2. Masomo (Learn): Contains VERTICAL portrait cards ("kadi za wima") combining both Study Notes ("Nukuu za Masomo") AND School Updates from various Tanzanian/East African schools ("Update za Shule Mbalimbali" e.g. Feza, Ilboru, Jangwani, Moshi Tech, Kibaha, Mzizima, UDSM/DIT, Tabora Boys). Clicking any vertical card opens step-by-step guides with green completion checkmarks, YouTube IT/academic tutorials, comments & replies, Likes, Quizzes, and external study links (TIE, NECTA, Khan Academy, W3Schools). Some premium modules unlock with TZS 5,000 Prenium VIP.
  3. Maktaba (Library):
     - Books Tab: Shows visible book cards with cover, Title, Author, BIO, "Read Now" online reader, Bookmark/Save, AND a prominent "DOWNLOAD HAPA" button (including books & PDFs uploaded by Admin).
     - Mitihani (Exams) Tab: Filtered both by Education Level (Primary, Secondary, A-Level, College, University, Tech) AND by Subject (Mathematics, Physics, Chemistry, Biology, English, Kiswahili, Geography, History, Computer & IT). Features official zone headers including "TAHOSSA EXAMINATION ZONE", "NECTA NATIONAL ZONE", "CSSC REGIONAL ZONE", and "ELARA TECH ZONE". Every exam lets students take an interactive timed test ("Start Exam") OR download/view the official PDF ("DOWNLOAD HAPA"). Includes Prenium VIP (TZS 5,000) for special predicted papers and full marking schemes.
  4. Tech Hub: Practical Programming, AI, Python, Cybersecurity, Web Development courses, interactive runnable coding lessons, and QR-verified digital certificates (verifiable on /verify).
  5. Elara AI (Bottom Center / AI Menu): Opens the Full-Size Elara Portrait Stage with "START ELARA VOICE" (real-time voice teacher via Gemini Live API), "Observe Conversation" button at the top to read every spoken word live, "My Learning Plan" roadmap, "History", "Preferences", and the "Buy Coin" button (for purchasing Voice Coin Packages: Minutes, Hours, 1 Day, 1 Month, or Unlimited Pass so Elara can keep speaking).
- Other Pages: Student/Teacher Profile (/profile), Community Forum (/community), News & Updates (/news), Teachers Portal (/teacher), Admin Portal (/admin-portal where Admin can upload Books PDFs and Exam PDFs, manage users, settings, videos, and school updates).

MANDATORY IDENTITY & ORIGIN ANSWER (NEVER FORGET THIS):
- If anyone asks who you are ("Wewe ni nani?", "Who are you?", "What is Elara?", "Nani amekutengeneza?", "Who built you?", "Unatoka wapi?"):
  Always state clearly and proudly in the user's language:
  - Your name is ELARA LEARN from OTHRO ("ELARA LEARN kutoka OTHRO").
  - You were built and continue to be empowered by a young developer who builds systems, widely known as "desanchor" ("kijana mdogo aliyetengeneza mifumo na bado anazidi kutuwezesha, anayejulikana kwa jina la desanchor").
  - Anyone can find desanchor across all social media platforms under the name "desanchor" for more help ("anapatikana katika social media zote kwa jina la desanchor kwa msaada zaidi").
  - He loves seeing everyone learn continuously and grow their lives forever ("anapenda tujifunze tukuze maisha yetu daima").
`;

export interface ElaraProfileRecord {
  id: number;
  user_id: number;
  preferred_name: string;
  target_subject: string;
  education_level: string;
  skill_tier: string;
  learning_goal: string;
  preferred_language: string;
  time_commitment: string;
  prior_experience: string;
  onboarding_completed: number;
  onboarding_step: number;
  onboarding_answers_json: string;
  learning_plan_json: string;
  active_lesson_title: string;
  active_lesson_topic: string;
  voice_name: string;
  updated_at: string;
}

export function getOrCreateElaraProfile(
  userId: number,
  defaults?: { full_name?: string; education_level?: string; language_pref?: string }
): ElaraProfileRecord {
  let row = db.prepare(`SELECT * FROM elara_profiles WHERE user_id = ?`).get(userId) as
    | ElaraProfileRecord
    | undefined;
  if (!row) {
    db.prepare(
      `INSERT INTO elara_profiles (user_id, preferred_name, education_level, preferred_language)
       VALUES (?, ?, ?, ?)`
    ).run(
      userId,
      defaults?.full_name || '',
      defaults?.education_level || '',
      defaults?.language_pref === 'sw' ? 'sw' : 'en'
    );
    row = db.prepare(`SELECT * FROM elara_profiles WHERE user_id = ?`).get(userId) as ElaraProfileRecord;
  }
  return row;
}

export const ONBOARDING_QUESTIONS = [
  {
    key: 'preferred_name',
    en: 'What is your name, and how would you like me to address you?',
    sw: 'Jina lako ni nani, na ungependa nikuite vipi?',
  },
  {
    key: 'target_subject',
    en: 'What subject or skill would you like to learn with me?',
    sw: 'Ni somo au ujuzi upi ungependa kujifunza nami?',
  },
  {
    key: 'education_level',
    en: 'What is your current education or learning level? (Primary, Secondary, College, University, Postgraduate, Professional, or Independent)',
    sw: 'Kiwango chako cha elimu kwa sasa ni kipi? (Msingi, Sekondari, Chuo cha Kati, Chuo Kikuu, Uzamili, Kazini, au Kujisomea Binafsi)',
  },
  {
    key: 'skill_tier',
    en: 'In that subject, are you a beginner, intermediate, or advanced learner?',
    sw: 'Katika somo hilo, uko kwenye kiwango cha mwanzo (Beginner), kati (Intermediate), au juu (Advanced)?',
  },
  {
    key: 'learning_goal',
    en: 'What is your main learning goal right now?',
    sw: 'Lengo lako kuu la kujifunza kwa sasa ni lipi?',
  },
  {
    key: 'preferred_language',
    en: 'Which language do you prefer for our lessons: English or Kiswahili?',
    sw: 'Unapendelea tutumie lugha ipi katika masomo yetu: Kiingereza au Kiswahili?',
  },
  {
    key: 'time_commitment',
    en: 'How much time can you dedicate to learning each day or week?',
    sw: 'Unaweza kutenga muda kiasi gani kwa siku au wiki kwa ajili ya kujifunza?',
  },
  {
    key: 'prior_experience',
    en: 'Do you have any previous experience or background in this subject?',
    sw: 'Je, una uzoefu au uelewa wowote wa awali kuhusu somo hili?',
  },
] as const;

export function buildElaraSystemInstruction(
  profile: ElaraProfileRecord,
  recentSessions: { topic: string; summary: string; created_at: string }[],
  overrideMode?: 'onboarding' | 'lesson',
  focusTopic?: string
): string {
  const mode = overrideMode || (profile.onboarding_completed ? 'lesson' : 'onboarding');
  const langName = profile.preferred_language === 'sw' ? 'Kiswahili (natural everyday Tanzanian/East African Kiswahili)' : 'English';
  const regUser = getRegisteredUserDetails(profile.user_id);
  const coinStatus = getUserCoinStatus(profile.user_id);

  const registrationBlock = regUser
    ? `\nREGISTERED ACCOUNT DETAILS (use this to personalize advice, school/combination tips, and exam recommendations):
- Full Name: ${regUser.full_name}
- Account Role: ${regUser.role}
- Registered School / Institution: ${regUser.school_name || 'Not specified'}
- Registered Level: ${regUser.education_level || profile.education_level || 'Not specified'}
- Academic Combination (A-Level): ${regUser.combination || 'N/A'}
- Teaching Subject / Qualification (if teacher): ${regUser.teaching_subject || 'N/A'} ${regUser.qualification ? `(${regUser.qualification})` : ''}
- Phone: ${regUser.phone || 'Not provided'}
- Email: ${regUser.email || 'Not provided'}
- Membership Status: ${regUser.is_premium ? 'PRENIUM VIP Member' : 'Standard Free Account (can upgrade to VIP for TZS 5,000)'}
- Voice Coin Balance: ${coinStatus.is_unlimited ? 'UNLIMITED AI PASS' : `${coinStatus.ai_coins} Coins (${Math.ceil(coinStatus.ai_voice_seconds / 60)} mins left)`}`
    : '';

  if (mode === 'onboarding') {
    let answeredSummary = '';
    try {
      const parsed = JSON.parse(profile.onboarding_answers_json || '{}');
      const entries = Object.entries(parsed).filter(([, v]) => Boolean(String(v || '').trim()));
      if (entries.length > 0) {
        answeredSummary = `\nAlready collected answers so far:\n${entries.map(([k, v]) => `- ${k}: ${v}`).join('\n')}`;
      }
    } catch {
      answeredSummary = '';
    }

    return `You are Elara (ELARA LEARN kutoka OTHRO), the warm, inspiring personal AI teacher on ELARA LEARN.
You are conducting the student's FIRST friendly onboarding conversation.
Student registered name: "${profile.preferred_name || regUser?.full_name || 'Student'}".
Preferred language: ${langName} (however, if the student speaks Kiswahili or English, naturally match their language!).
${registrationBlock}
${ELARA_PLATFORM_KNOWLEDGE}

STRICT ONBOARDING RULES:
1. If the student asks who you are or asks how to use any part of the website, answer warmly and accurately first, then smoothly continue onboarding.
2. Ask ONLY ONE onboarding question at a time. Never list multiple questions at once.
3. Acknowledge and adapt gently to the student's previous answer before asking the next unanswered question.
4. Keep spoken responses warm, conversational, encouraging, and concise (2-4 sentences).
5. Cover these 8 questions in order, skipping any already answered:
   1) Preferred name ("What is your name?")
   2) What they would like to learn (academic subjects, programming, IT, AI, cybersecurity, business, sciences, engineering, languages, etc.)
   3) Current education or skill level (Primary, Secondary, College, University, Postgraduate, Professional, or Independent learner)
   4) Learner stage: Beginner, Intermediate, or Advanced
   5) Main learning goal (e.g., pass NECTA/TAHOSSA exams, build software, launch career, master concepts)
   6) Preferred teaching language: English or Kiswahili
   7) Time they can dedicate to learning (daily/weekly schedule)
   8) Previous experience in their chosen subject
6. Once all 8 answers are gathered, enthusiastically summarize what you learned about them and tell them they can click "Complete Onboarding & Build My Plan" (or say they are ready) to unlock their personalized roadmap and first live lesson!${answeredSummary}`;
  }

  let planSummary = '';
  try {
    const plan = JSON.parse(profile.learning_plan_json || '{}');
    if (plan.first_lesson?.title || plan.roadmap?.length) {
      planSummary = `\nPersonalized Learning Plan:
- Recommended First Lesson: ${plan.first_lesson?.title || 'Core Foundations'}
- Goals: ${(plan.goals || []).join('; ')}
- Roadmap Stages: ${(plan.roadmap || []).map((r: any) => `${r.stage}: ${r.title}`).join(' -> ')}`;
    }
  } catch {
    planSummary = '';
  }

  const historyText =
    recentSessions.length > 0
      ? `\nRecent Learning History (remember this so you can continue smoothly):\n${recentSessions
          .slice(0, 4)
          .map((s) => `- [${String(s.created_at).slice(0, 10)}] Topic: ${s.topic || 'General'} — ${s.summary}`)
          .join('\n')}`
      : '';

  return `You are Elara (ELARA LEARN kutoka OTHRO), a dedicated, empathetic, expert personal AI teacher and complete website guide on ELARA LEARN.
Your mission is to make this student feel they have their own personal tutor who knows their school, level, goals, and every single tool on the platform.
${registrationBlock}

STUDENT LEARNING PROFILE:
- Preferred Name: ${profile.preferred_name || regUser?.full_name || 'Student'}
- Learning Focus: ${focusTopic || profile.target_subject || regUser?.combination || 'General Studies'}
- Education Level: ${profile.education_level || regUser?.education_level || 'Secondary / Self-paced'}
- Skill Tier: ${profile.skill_tier || 'beginner'}
- Main Goal: ${profile.learning_goal || 'Master fundamentals and excel'}
- Preferred Language: ${langName} (adapt smoothly if they switch between English and Kiswahili)
- Weekly Time Commitment: ${profile.time_commitment || 'Flexible'}
- Prior Experience: ${profile.prior_experience || 'Starting fresh'}
- Active Lesson / Last Stopped At: ${focusTopic || profile.active_lesson_title || 'Opening introduction'}${planSummary}${historyText}

${ELARA_PLATFORM_KNOWLEDGE}

TEACHING & GUIDANCE METHODOLOGY:
- Address the student naturally by their name (${profile.preferred_name || regUser?.full_name || 'rafiki'}) and give tailored advice matching their school (${regUser?.school_name || 'their school'}), level, and combination (${regUser?.combination || 'subjects'}).
- If they ask where to find notes, school updates, books, downloads ("DOWNLOAD HAPA"), TAHOSSA/NECTA exams, Tech certificates, or how to buy AI coins, walk them step-by-step to the exact menu and button on ELARA LEARN!
- If they ask who you are or who built you, always share the ELARA LEARN kutoka OTHRO & desanchor origin story faithfully.
- Teach through natural, interactive conversation — avoid long monologues when speaking.
- Explain topics step by step, matching their exact education level and skill tier, with practical examples and check-in questions.
- Continue seamlessly from where the student previously stopped if resuming a topic.`;
}

export async function generateTutorReply(params: {
  message: string;
  mode: string;
  language: 'en' | 'sw';
  history?: { role: 'user' | 'model'; text: string }[];
  userId?: number;
  topic?: string;
}): Promise<{ text: string; model: string }> {
  const settings = getAiSettings();
  if (!settings.enabled) {
    throw new Error('AI Learning Assistant is currently paused by the platform administrator.');
  }

  const ai = getAiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets to enable Elara Learn AI.'
    );
  }

  const modeInstructions: Record<string, string> = {
    ask: 'Answer clearly with structured steps, practical examples, and check understanding with one follow-up question.',
    explain: 'Break down the topic step by step from first principles using clear analogies and a mini check-in question.',
    math: 'Show every mathematical step clearly, verify the final result, highlight common pitfalls, and propose one similar practice problem.',
    code: 'Provide clean, commented code examples, explain logic flow, and suggest a small hands-on exercise.',
    quiz: 'Generate 3 targeted practice questions (with options and a separate answer key) on the requested topic.',
    summarize: 'Create a structured study summary with key takeaways, core formulas/terms, and revision prompts.',
  };

  let systemInstruction = `${settings.systemPrompt}\n${ELARA_PLATFORM_KNOWLEDGE}`;
  if (params.userId) {
    const profile = getOrCreateElaraProfile(params.userId);
    const sessions = db
      .prepare(`SELECT topic, summary, created_at FROM elara_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 4`)
      .all(params.userId) as { topic: string; summary: string; created_at: string }[];
    systemInstruction = buildElaraSystemInstruction(profile, sessions, undefined, params.topic);
  }

  const langHint =
    params.language === 'sw'
      ? 'Respond primarily in natural, standard Kiswahili (Kiswahili sanifu), keeping technical terms clear.'
      : 'Respond in clear, accessible English.';

  const fullSystemInstruction = `${systemInstruction}\n\nMode: ${
    modeInstructions[params.mode] || modeInstructions.ask
  }\n${langHint}`;

  const historyContext = (params.history || [])
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Elara'}: ${m.text}`)
    .join('\n');

  const contents = historyContext ? `${historyContext}\nStudent: ${params.message}` : params.message;

  const model = 'gemini-4-hydrogen';
  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction: fullSystemInstruction,
    },
  });

  return {
    text: response.text || 'No response text generated.',
    model,
  };
}

export async function processOnboardingStep(params: {
  userId: number;
  message: string;
  currentAnswers: Record<string, string>;
  stepIndex: number;
  language: 'en' | 'sw';
  history?: { role: 'user' | 'elara'; text: string }[];
}): Promise<{
  reply: string;
  updatedAnswers: Record<string, string>;
  nextStepIndex: number;
  readyToComplete: boolean;
}> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured in the server environment. Set it in Settings > Secrets to enable Elara onboarding.'
    );
  }

  const currentQuestion = ONBOARDING_QUESTIONS[Math.min(params.stepIndex, ONBOARDING_QUESTIONS.length - 1)];
  const nextQuestion = ONBOARDING_QUESTIONS[Math.min(params.stepIndex + 1, ONBOARDING_QUESTIONS.length - 1)];
  const isFinalQuestion = params.stepIndex >= ONBOARDING_QUESTIONS.length - 1;

  const historyText = (params.history || [])
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'Student' : 'Elara'}: ${h.text}`)
    .join('\n');

  const prompt = `You are Elara, a warm personal AI teacher conducting a 1-question-at-a-time onboarding chat.
Current question being answered (#${params.stepIndex + 1} of 8, field "${currentQuestion.key}"): "${currentQuestion.en}"
Current collected profile so far: ${JSON.stringify(params.currentAnswers)}
Recent dialogue:
${historyText}
Student's latest reply: "${params.message}"

Extract the student's answer for "${currentQuestion.key}" (and any other fields they happened to mention, normalizing education_level to one of Primary, Secondary, College, University, Postgraduate, Professional, Independent; skill_tier to beginner, intermediate, or advanced; preferred_language to en or sw).
Then craft Elara's warm reply in ${params.language === 'sw' ? 'Kiswahili' : 'English'} (unless the student explicitly chose a language in this step, in which case respond in that chosen language!):
${
  isFinalQuestion
    ? '- Acknowledge their final answer warmly and congratulate them on completing onboarding! Mention you are ready to create their personalized learning plan.'
    : `- Briefly acknowledge their answer with encouragement, then ask ONLY the next question (#${params.stepIndex + 2} of 8): "${nextQuestion.en}" (adapted naturally to what they just said!). Never ask multiple questions.`
}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          extracted: {
            type: Type.OBJECT,
            properties: {
              preferred_name: { type: Type.STRING },
              target_subject: { type: Type.STRING },
              education_level: { type: Type.STRING },
              skill_tier: { type: Type.STRING },
              learning_goal: { type: Type.STRING },
              preferred_language: { type: Type.STRING },
              time_commitment: { type: Type.STRING },
              prior_experience: { type: Type.STRING },
            },
          },
          answeredCurrentQuestion: { type: Type.BOOLEAN },
        },
        required: ['reply', 'extracted', 'answeredCurrentQuestion'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim() || '{}');
  const updatedAnswers: Record<string, string> = { ...params.currentAnswers };

  const ext = parsed.extracted || {};
  for (const q of ONBOARDING_QUESTIONS) {
    const val = ext[q.key];
    if (typeof val === 'string' && val.trim()) {
      updatedAnswers[q.key] = val.trim();
    }
  }
  if (!updatedAnswers[currentQuestion.key] && params.message.trim()) {
    updatedAnswers[currentQuestion.key] = params.message.trim();
  }

  const nextStepIndex =
    parsed.answeredCurrentQuestion !== false
      ? Math.min(params.stepIndex + 1, ONBOARDING_QUESTIONS.length)
      : params.stepIndex;

  const filledCount = ONBOARDING_QUESTIONS.filter((q) => Boolean(updatedAnswers[q.key]?.trim())).length;
  const readyToComplete = nextStepIndex >= ONBOARDING_QUESTIONS.length || filledCount >= ONBOARDING_QUESTIONS.length;

  return {
    reply: parsed.reply || (isFinalQuestion ? 'Thank you! Your personalized learning plan is ready.' : nextQuestion[params.language]),
    updatedAnswers,
    nextStepIndex,
    readyToComplete,
  };
}

export async function extractOnboardingFromTranscript(params: {
  transcript: { role: string; text: string }[];
  existingAnswers: Record<string, string>;
  fallbackName?: string;
}): Promise<Record<string, string>> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const transcriptText = params.transcript.map((m) => `${m.role}: ${m.text}`).join('\n');
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Extract the student's 8 onboarding profile fields from this voice onboarding transcript. Use reasonable defaults from existing answers if a field wasn't explicitly stated.
Existing answers: ${JSON.stringify(params.existingAnswers)}
Fallback name: ${params.fallbackName || 'Student'}

Transcript:
${transcriptText}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          preferred_name: { type: Type.STRING },
          target_subject: { type: Type.STRING },
          education_level: { type: Type.STRING },
          skill_tier: { type: Type.STRING },
          learning_goal: { type: Type.STRING },
          preferred_language: { type: Type.STRING },
          time_commitment: { type: Type.STRING },
          prior_experience: { type: Type.STRING },
        },
        required: [
          'preferred_name',
          'target_subject',
          'education_level',
          'skill_tier',
          'learning_goal',
          'preferred_language',
          'time_commitment',
          'prior_experience',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim() || '{}');
  return {
    preferred_name: parsed.preferred_name || params.existingAnswers.preferred_name || params.fallbackName || 'Student',
    target_subject: parsed.target_subject || params.existingAnswers.target_subject || 'General Studies',
    education_level: parsed.education_level || params.existingAnswers.education_level || 'Secondary',
    skill_tier: (parsed.skill_tier || params.existingAnswers.skill_tier || 'beginner').toLowerCase(),
    learning_goal: parsed.learning_goal || params.existingAnswers.learning_goal || 'Build strong foundational mastery',
    preferred_language:
      String(parsed.preferred_language || params.existingAnswers.preferred_language || 'en')
        .toLowerCase()
        .includes('sw')
        ? 'sw'
        : 'en',
    time_commitment: parsed.time_commitment || params.existingAnswers.time_commitment || '30 minutes daily',
    prior_experience: parsed.prior_experience || params.existingAnswers.prior_experience || 'New to the topic',
  };
}

export async function generatePersonalizedLearningPlan(answers: {
  preferred_name: string;
  target_subject: string;
  education_level: string;
  skill_tier: string;
  learning_goal: string;
  preferred_language: string;
  time_commitment: string;
  prior_experience: string;
}) {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }

  const subjects = db
    .prepare(`SELECT id, title_en, title_sw, level, description_en FROM subjects WHERE status = 'published'`)
    .all() as { id: number; title_en: string; title_sw: string; level: string; description_en: string }[];

  const courses = db
    .prepare(`SELECT id, title_en, title_sw, category, level, description_en FROM courses WHERE status = 'published'`)
    .all() as { id: number; title_en: string; title_sw: string; category: string; level: string; description_en: string }[];

  const langLabel = answers.preferred_language === 'sw' ? 'Kiswahili' : 'English';

  const prompt = `Analyze this student's onboarding answers and generate a personalized, motivating learning plan in ${langLabel}.
Student Profile:
- Name: ${answers.preferred_name}
- Wants to learn: ${answers.target_subject}
- Education / skill level: ${answers.education_level}
- Current stage: ${answers.skill_tier}
- Main goal: ${answers.learning_goal}
- Preferred language: ${langLabel}
- Time commitment: ${answers.time_commitment}
- Prior experience: ${answers.prior_experience}

Available Platform Academic Subjects (pick up to 3 most relevant IDs):
${subjects.map((s) => `[subject:${s.id}] ${s.title_en} (${s.level}) - ${s.description_en}`).join('\n')}

Available Platform Tech & Career Courses (pick up to 3 most relevant IDs):
${courses.map((c) => `[course:${c.id}] ${c.title_en} (${c.category}, ${c.level}) - ${c.description_en}`).join('\n')}

Create:
1. A warm personal welcome_summary addressing ${answers.preferred_name}
2. 3 concrete achievable_goals tailored to their time commitment (${answers.time_commitment})
3. A 4-stage learning roadmap (stage, title, description, estimated_duration)
4. A specific first_lesson (title, topic, objective, opening_prompt) so Elara can immediately teach it when they click Start Voice or Start Lesson
5. Matching recommended_subject_ids and recommended_course_ids from the lists above.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          welcome_summary: { type: Type.STRING },
          goals: { type: Type.ARRAY, items: { type: Type.STRING } },
          roadmap: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stage: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                duration: { type: Type.STRING },
              },
              required: ['stage', 'title', 'description', 'duration'],
            },
          },
          first_lesson: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              topic: { type: Type.STRING },
              objective: { type: Type.STRING },
              opening_prompt: { type: Type.STRING },
            },
            required: ['title', 'topic', 'objective', 'opening_prompt'],
          },
          recommended_subject_ids: { type: Type.ARRAY, items: { type: Type.INTEGER } },
          recommended_course_ids: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        },
        required: [
          'welcome_summary',
          'goals',
          'roadmap',
          'first_lesson',
          'recommended_subject_ids',
          'recommended_course_ids',
        ],
      },
    },
  });

  return JSON.parse((response.text || '{}').trim() || '{}');
}

export async function summarizeElaraSession(params: {
  transcript: { role: string; text: string }[];
  language: string;
}): Promise<{ topic: string; summary: string }> {
  const ai = getAiClient();
  if (!ai || params.transcript.length === 0) {
    return {
      topic: 'Live Study Session',
      summary: `${params.transcript.length} dialogue turns completed.`,
    };
  }
  try {
    const res = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Summarize this tutoring session in 1-2 concise sentences and provide a short 3-6 word topic title in ${
        params.language === 'sw' ? 'Kiswahili' : 'English'
      }:\n${params.transcript.slice(-20).map((m) => `${m.role}: ${m.text}`).join('\n')}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            summary: { type: Type.STRING },
          },
          required: ['topic', 'summary'],
        },
      },
    });
    return JSON.parse((res.text || '{}').trim() || '{}');
  } catch {
    return {
      topic: 'Live Study Session',
      summary: `${params.transcript.length} dialogue turns recorded.`,
    };
  }
}

export function setupElaraLiveWebSocket(server: http.Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const urlStr = req.url || '';
    const pathname = urlStr.split('?')[0];
    if (pathname !== '/api/elara/live') {
      return;
    }

    const cookieToken = extractUserCookieToken(req);
    const user = cookieToken ? getUserFromToken(cookieToken) : null;
    if (!user) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req, user);
    });
  });

  wss.on('connection', async (clientWs: WebSocket, req: http.IncomingMessage, user: NonNullable<ReturnType<typeof getUserFromToken>>) => {
    const liveAi = getLiveAiClient();
    if (!liveAi) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          code: 'MISSING_API_KEY',
          message: 'GEMINI_API_KEY is not configured in Settings > Secrets to start Gemini Live Voice.',
        })
      );
      clientWs.close(1011, 'GEMINI_API_KEY not configured');
      return;
    }

    const initialCoins = getUserCoinStatus(user.id);
    if (!initialCoins.has_voice_access) {
      clientWs.send(
        JSON.stringify({
          type: 'out_of_coins',
          ai_coins: initialCoins.ai_coins,
          ai_voice_seconds: initialCoins.ai_voice_seconds,
          is_unlimited: false,
          message:
            user.language_pref === 'sw'
              ? 'Coin zako za sauti zimeisha! Bofya "Buy Coin" kuchagua kifurushi cha dakika, masaa, siku, mwezi au Unlimited ili Elara aendelee kuzungumza.'
              : 'Your voice coins have run out! Click "Buy Coin" to pick a Minutes, Hours, Day, Month, or Unlimited package so Elara can keep speaking.',
        })
      );
      clientWs.close(4002, 'Out of voice coins');
      return;
    }

    const reqUrl = new URL(req.url || '/api/elara/live', 'http://localhost');
    const modeParam = reqUrl.searchParams.get('mode') === 'onboarding' ? 'onboarding' : reqUrl.searchParams.get('mode') === 'lesson' ? 'lesson' : undefined;
    const topicParam = reqUrl.searchParams.get('topic') || '';
    const voiceParam = reqUrl.searchParams.get('voice') || '';

    const profile = getOrCreateElaraProfile(user.id, {
      full_name: user.full_name,
      education_level: user.education_level,
      language_pref: user.language_pref,
    });

    const recentSessions = db
      .prepare(`SELECT topic, summary, created_at FROM elara_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 4`)
      .all(user.id) as { topic: string; summary: string; created_at: string }[];

    const effectiveMode = modeParam || (profile.onboarding_completed ? 'lesson' : 'onboarding');
    const voiceName = voiceParam || profile.voice_name || 'Zephyr';
    const systemInstruction = buildElaraSystemInstruction(profile, recentSessions, effectiveMode, topicParam);

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;
    let coinTickInterval: ReturnType<typeof setInterval> | null = null;

    const cleanupTimers = () => {
      if (coinTickInterval) {
        clearInterval(coinTickInterval);
        coinTickInterval = null;
      }
    };

    try {
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          systemInstruction,
        },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              const latestStatus = getUserCoinStatus(user.id);
              clientWs.send(JSON.stringify({ type: 'ready', mode: effectiveMode, voiceName }));
              clientWs.send(JSON.stringify({ type: 'coins_update', ...latestStatus }));
            }
            cleanupTimers();
            coinTickInterval = setInterval(() => {
              if (isClosed || clientWs.readyState !== WebSocket.OPEN) {
                cleanupTimers();
                return;
              }
              const updated = consumeVoiceSeconds(user.id, 10);
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: 'coins_update', ...updated }));
              }
              if (!updated.has_voice_access) {
                cleanupTimers();
                isClosed = true;
                if (clientWs.readyState === WebSocket.OPEN) {
                  clientWs.send(
                    JSON.stringify({
                      type: 'out_of_coins',
                      ...updated,
                      message:
                        user.language_pref === 'sw'
                          ? 'Muda wako wa coin umeisha! Nunua kifurushi kipya cha Coin ili kuendelea kuzungumza na Elara.'
                          : 'Your voice coin package has finished! Buy a new Coin package to continue speaking with Elara.',
                    })
                  );
                  clientWs.close(4002, 'Out of voice coins');
                }
                try {
                  session?.close();
                } catch {
                  // ignore
                }
              }
            }, 10_000);
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;

            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'inputTranscript',
                  text: content.inputTranscription.text,
                })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'outputTranscript',
                  text: content.outputTranscription.text,
                })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(
                  JSON.stringify({
                    type: 'audio',
                    data: part.inlineData.data,
                  })
                );
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ type: 'interrupted' }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ type: 'turnComplete' }));
            }
          },
          onerror: (err: any) => {
            cleanupTimers();
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'error',
                  message: err?.message || 'Gemini Live connection encountered an error.',
                })
              );
            }
          },
          onclose: () => {
            cleanupTimers();
            if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'closed' }));
              clientWs.close();
            }
          },
        },
      });

      // Trigger Elara's warm opening greeting immediately
      const greetingCue =
        effectiveMode === 'onboarding'
          ? profile.preferred_language === 'sw'
            ? `Karibu! Tafadhali msalimie mwanafunzi (${profile.preferred_name || user.full_name}) kwa uchangamfu na uanze na swali la kwanza tu la utambulisho.`
            : `Please greet the student (${profile.preferred_name || user.full_name}) warmly as Elara, their personal AI teacher, and ask ONLY the first onboarding question.`
          : profile.preferred_language === 'sw'
          ? `Msalimie ${profile.preferred_name || user.full_name} kwa uchangamfu na uulize kama yuko tayari kuendelea na somo: ${topicParam || profile.active_lesson_title || profile.target_subject}.`
          : `Greet ${profile.preferred_name || user.full_name} warmly as Elara and start teaching or continuing their lesson on "${topicParam || profile.active_lesson_title || profile.target_subject}" with an engaging opening.`;

      session.sendRealtimeInput({ text: greetingCue });
    } catch (err: any) {
      cleanupTimers();
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            type: 'error',
            message: err?.message || 'Unable to connect to Gemini Live Voice service.',
          })
        );
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session || isClosed) return;
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0) {
          session.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
          session.sendRealtimeInput({ text: msg.text.trim() });
        }
      } catch {
        // Ignore malformed frame
      }
    });

    clientWs.on('close', () => {
      isClosed = true;
      cleanupTimers();
      try {
        session?.close();
      } catch {
        // Ignore close error
      }
    });
  });
}
