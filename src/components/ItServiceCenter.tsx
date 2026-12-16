import React, { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  LayoutGrid,
  TrendingUp,
  Sliders,
  Tv,
  Clapperboard,
  Gamepad2,
  Trophy,
  CreditCard,
  Bot,
  Gift,
  Wrench,
  DownloadCloud,
  Globe,
  FileCode2,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  Play,
  Pause,
  Bookmark,
  Trash2,
  RefreshCw,
  ArrowLeft,
  Download,
  ExternalLink,
  Bell,
  Lock,
  Send,
  X,
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowUpRight,
  Search,
  Radio,
  Film,
  Star,
  Plus,
  ShoppingBag,
  Crown,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, downloadTextAsFile } from '../lib/api.ts';
import { LiveStreamPlayer } from './LiveStreamPlayer.tsx';

export type ItServiceCategoryKey =
  | 'it_all'
  | 'boost_follower'
  | 'panel'
  | 'channel_tv'
  | 'movies'
  | 'gamez_zone'
  | 'tips_betting'
  | 'payment_link'
  | 'bot_free_get'
  | 'gift_today'
  | 'tools'
  | 'qdl'
  | 'domain_hosting'
  | 'ai_prompts'
  | 'cyber_guard'
  | 'upcoming';

export interface ItCategoryMeta {
  key: ItServiceCategoryKey;
  group: 'core' | 'media' | 'tools';
  titleSw: string;
  titleEn: string;
  subtitleSw: string;
  subtitleEn: string;
  image: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  iconBg: string;
  badge?: string;
}

export const SocialBrandIcon: React.FC<{ brand: string; className?: string }> = ({
  brand,
  className = 'w-4 h-4',
}) => {
  const b = brand.toLowerCase();
  if (b.includes('instagram')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    );
  }
  if (b.includes('tiktok')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.3z" />
      </svg>
    );
  }
  if (b.includes('youtube')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    );
  }
  if (b.includes('facebook')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
      </svg>
    );
  }
  if (b.includes('telegram')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
    );
  }
  if (b.includes('whatsapp')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375a9.923 9.923 0 0 0 4.75 1.219c5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.328-2 1.406-.516.078-1.188.109-1.906-.125-.438-.141-1.016-.328-1.734-.641-3.047-1.313-5.031-4.391-5.188-4.594-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.531c.281-.313.609-.391.813-.391.203 0 .406 0 .578.016.188.016.438-.078.688.531.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.156.328-.313.5-.156.172-.328.391-.469.531-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.078.188-.203.797-.922 1.016-1.234.219-.313.438-.266.734-.156.297.109 1.875.891 2.203 1.047.328.156.547.234.625.359.078.125.078.734-.172 1.438z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
};

export const IT_SERVICE_CATEGORIES: ItCategoryMeta[] = [
  {
    key: 'it_all',
    group: 'core',
    titleSw: 'IT All',
    titleEn: 'IT All',
    subtitleSw: 'Kategory zote za IT, kozi za coding, updates na posti za jamii',
    subtitleEn: 'All Tech courses, tracks, live IT updates and community posts',
    image: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
    icon: LayoutGrid,
    iconColor: '#2563EB',
    iconBg: 'rgba(37, 99, 235, 0.12)',
  },
  {
    key: 'boost_follower',
    group: 'core',
    titleSw: 'Boost Follower',
    titleEn: 'Boost Follower',
    subtitleSw: 'Kuza akaunti za Instagram, TikTok, YouTube, Facebook na Telegram',
    subtitleEn: 'Grow Instagram, TikTok, YouTube, Facebook and Telegram accounts',
    image: '/src/assets/images/it_boost_social_hub_1797416867276.jpg',
    icon: TrendingUp,
    iconColor: '#E11D48',
    iconBg: 'rgba(225, 29, 72, 0.12)',
  },
  {
    key: 'panel',
    group: 'core',
    titleSw: 'Panel',
    titleEn: 'SMM & Web Panel',
    subtitleSw: 'Simamia SMM orders, cPanel, VPS hosting na API endpoints',
    subtitleEn: 'Manage SMM packages, cPanel/VPS setups and panel API keys',
    image: '/src/assets/images/it_tools_cloud_panel_1797416879250.jpg',
    icon: Sliders,
    iconColor: '#7C3AED',
    iconBg: 'rgba(124, 58, 237, 0.12)',
  },
  {
    key: 'payment_link',
    group: 'core',
    titleSw: 'Payment Link',
    titleEn: 'Payment Link',
    subtitleSw: 'Unda link ya malipo na QR code kwa M-Pesa, Mixx, Airtel na Bank',
    subtitleEn: 'Generate shareable payment links and QR checkout for mobile money',
    image: '/src/assets/images/it_payment_link_hub_1797416864903.jpg',
    icon: CreditCard,
    iconColor: '#059669',
    iconBg: 'rgba(5, 150, 105, 0.12)',
  },
  {
    key: 'channel_tv',
    group: 'media',
    titleSw: 'Channel TV',
    titleEn: 'Channel TV',
    subtitleSw: 'Tazama Live TV, vipindi vya Tech, Tanzania, Habari na Michezo',
    subtitleEn: 'Watch live TV channels for Tech, Tanzania, News and Sports',
    image: '/src/assets/images/it_channel_tv_studio_1797415678328.jpg',
    icon: Tv,
    iconColor: '#0284C7',
    iconBg: 'rgba(2, 132, 199, 0.12)',
  },
  {
    key: 'movies',
    group: 'media',
    titleSw: 'Movies',
    titleEn: 'Movies & Docs',
    subtitleSw: 'Filamu bora, Sci-Fi, Swahili Cinema na Makala za Teknolojia',
    subtitleEn: 'Curated films, Swahili cinema, Sci-Fi and Tech documentaries',
    image: '/src/assets/images/it_movies_cinema_hub_1797415679399.jpg',
    icon: Clapperboard,
    iconColor: '#DC2626',
    iconBg: 'rgba(220, 38, 38, 0.12)',
  },
  {
    key: 'gamez_zone',
    group: 'media',
    titleSw: 'ELARA STORE GAME',
    titleEn: 'ELARA STORE GAME',
    subtitleSw: 'Duka la magemu bora ya Android, PC na PPSSPP yenye picha na maelezo kamili',
    subtitleEn: 'Download Android, PC & PPSSPP games from ELARA STORE GAME or play online',
    image: '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg',
    icon: Gamepad2,
    iconColor: '#16A34A',
    iconBg: 'rgba(22, 163, 74, 0.12)',
  },
  {
    key: 'tips_betting',
    group: 'media',
    titleSw: 'Tips Betting',
    titleEn: 'Match Tips & Odds',
    subtitleSw: 'Uchambuzi wa mechi za leo na kikokotoo sahihi cha Odds na Stake',
    subtitleEn: 'Daily match insights, win confidence and combined odds calculator',
    image: '/src/assets/images/it_sports_match_hub_1797416880471.jpg',
    icon: Trophy,
    iconColor: '#D97706',
    iconBg: 'rgba(217, 119, 6, 0.12)',
  },
  {
    key: 'bot_free_get',
    group: 'tools',
    titleSw: 'Bot Free Get',
    titleEn: 'Bot Free Get',
    subtitleSw: 'Pata WhatsApp, Telegram na Instagram bots bure na jaribu hapa',
    subtitleEn: 'Build, test and export free WhatsApp, Telegram and Instagram bots',
    image: '/src/assets/images/it_bots_automation_lab_1797415679569.jpg',
    icon: Bot,
    iconColor: '#4F46E5',
    iconBg: 'rgba(79, 70, 229, 0.12)',
  },
  {
    key: 'gift_today',
    group: 'tools',
    titleSw: 'Gift Today',
    titleEn: 'Gift Today',
    subtitleSw: 'Chukua zawadi ya kila siku (+AI Coins za bure) na Promo Codes',
    subtitleEn: 'Claim free daily Elara AI Coins and redeem special gift codes',
    image: '/src/assets/images/it_gift_rewards_hub_1797416865642.jpg',
    icon: Gift,
    iconColor: '#DB2777',
    iconBg: 'rgba(219, 39, 119, 0.12)',
    badge: 'NEW',
  },
  {
    key: 'tools',
    group: 'tools',
    titleSw: 'Tools',
    titleEn: 'IT Tools',
    subtitleSw: 'QR Code Matrix, Password Generator, JSON/Base64 na Unit Converter',
    subtitleEn: 'QR generator, Password builder, JSON/Base64 and storage converter',
    image: '/src/assets/images/tech_coding_workspace_1797103057368.jpg',
    icon: Wrench,
    iconColor: '#0D9488',
    iconBg: 'rgba(13, 148, 136, 0.12)',
  },
  {
    key: 'qdl',
    group: 'tools',
    titleSw: 'QDL',
    titleEn: 'QDL Direct Links',
    subtitleSw: 'Pakua cheat-sheets za IT haraka na hifadhi direct download links',
    subtitleEn: 'Fast IT resource packs downloads and direct link organizer',
    image: '/src/assets/images/library_digital_study_1797103059228.jpg',
    icon: DownloadCloud,
    iconColor: '#EA580C',
    iconBg: 'rgba(234, 88, 12, 0.12)',
  },
  {
    key: 'domain_hosting',
    group: 'tools',
    titleSw: 'Domain & Hosting',
    titleEn: 'Domain & Hosting',
    subtitleSw: 'Tafuta na hifadhi majina ya tovuti (.co.tz, .tz, .com, .dev, .io)',
    subtitleEn: 'Search and reserve .co.tz, .com, .dev and cloud hosting plans',
    image: '/src/assets/images/tech_cyber_network_1797103060458.jpg',
    icon: Globe,
    iconColor: '#0369A1',
    iconBg: 'rgba(3, 105, 161, 0.12)',
    badge: 'NEW',
  },
  {
    key: 'ai_prompts',
    group: 'tools',
    titleSw: 'AI Scripts',
    titleEn: 'AI Prompts & Scripts',
    subtitleSw: 'Kodi za Python, Bash na AI Study Prompts tayari kunakili',
    subtitleEn: 'Ready-to-use Python, Bash automation scripts and AI prompts',
    image: '/src/assets/images/course_ai_neural_1796459654493.jpg',
    icon: FileCode2,
    iconColor: '#9333EA',
    iconBg: 'rgba(147, 51, 234, 0.12)',
    badge: 'NEW',
  },
  {
    key: 'cyber_guard',
    group: 'tools',
    titleSw: 'Cyber Tools',
    titleEn: 'Cyber Guard Lab',
    subtitleSw: 'Kizalishi cha SHA-256 Hash na ukaguzi wa usalama wa URL',
    subtitleEn: 'Real-time SHA-256 hash generator and URL safety inspector',
    image: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
    icon: ShieldCheck,
    iconColor: '#15803D',
    iconBg: 'rgba(21, 128, 61, 0.12)',
    badge: 'NEW',
  },
  {
    key: 'upcoming',
    group: 'tools',
    titleSw: 'Zinazokuja',
    titleEn: 'Huduma Zinazokuja',
    subtitleSw: 'Huduma mpya zinazokuja: 4K Arena, Cloud Bot VPS na AI Video Studio',
    subtitleEn: 'Upcoming releases: 4K Arena, Cloud Bot VPS and AI Video Studio',
    image: '/src/assets/images/it_tools_cloud_panel_1797416879250.jpg',
    icon: Sparkles,
    iconColor: '#B45309',
    iconBg: 'rgba(180, 83, 9, 0.12)',
    badge: 'NEW',
  },
];

// Deterministic SVG matrix pattern from string (works offline for QR-like preview & download)
function buildMatrixPattern(seedText: string, size = 15): boolean[][] {
  const text = seedText || 'ELARA-IT';
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const grid: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 5 && c < 5;
      const inTopRight = r < 5 && c >= size - 5;
      const inBottomLeft = r >= size - 5 && c < 5;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = r < 5 ? r : r - (size - 5);
        const lc = c < 5 ? c : c - (size - 5);
        const border = lr === 0 || lr === 4 || lc === 0 || lc === 4;
        const center = lr === 2 && lc === 2;
        row.push(border || center);
      } else {
        hash ^= (r * 31 + c * 17 + 7);
        hash = Math.imul(hash, 16777619);
        row.push(((hash >>> 0) % 2) === 0);
      }
    }
    grid.push(row);
  }
  return grid;
}

const MatrixPreviewSvg: React.FC<{ value: string; sizePx?: number }> = ({ value, sizePx = 144 }) => {
  const grid = useMemo(() => buildMatrixPattern(value, 15), [value]);
  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox="0 0 15 15"
      className="bg-white p-2 rounded-xl border border-slate-200 dark:border-neutral-700 shrink-0"
      aria-label={`Code matrix for ${value}`}
    >
      <rect width="15" height="15" fill="#ffffff" />
      {grid.map((row, r) =>
        row.map((filled, c) =>
          filled ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0A0A0A" /> : null
        )
      )}
    </svg>
  );
};

interface ServiceCenterProps {
  activeService: ItServiceCategoryKey | null;
  onSelectService: (key: ItServiceCategoryKey) => void;
}

export const ItServiceInnerHeader: React.FC<{
  activeService: ItServiceCategoryKey;
  onBackToDashboard: () => void;
  onSelectService?: (key: ItServiceCategoryKey) => void;
}> = ({ activeService, onBackToDashboard }) => {
  const { language, accentColor } = useApp();
  const meta = IT_SERVICE_CATEGORIES.find((c) => c.key === activeService) || IT_SERVICE_CATEGORIES[0];
  const Icon = meta.icon;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-neutral-800">
      <button
        type="button"
        onClick={onBackToDashboard}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-xs sm:text-sm font-bold text-[#0A0A0A] dark:text-white hover:border-[var(--brand-accent)] transition-all cursor-pointer shadow-xs active:scale-[0.98]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{language === 'sw' ? 'Rudi Dashboard ya Huduma' : 'Back to Services Dashboard'}</span>
      </button>

      <div className="flex items-center gap-3">
        <span
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0"
          style={{ backgroundColor: meta.iconColor }}
        >
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-extrabold text-[#0A0A0A] dark:text-white tracking-tight truncate">
              {language === 'sw' ? meta.titleSw : meta.titleEn}
            </h1>
            {meta.badge && (
              <span
                style={{ backgroundColor: accentColor }}
                className="px-2 py-0.5 rounded-md text-[10px] font-extrabold text-white uppercase tracking-wider shrink-0"
              >
                New
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            SERVICE CENTER ELARA
          </div>
        </div>
      </div>
    </div>
  );
};

export const ItServiceCategoryGrid: React.FC<ServiceCenterProps> = ({
  activeService,
  onSelectService,
}) => {
  const { language, accentColor } = useApp();
  const [serviceSearch, setServiceSearch] = useState('');

  const q = serviceSearch.trim().toLowerCase();
  const groups: {
    key: 'core' | 'media' | 'tools';
    titleSw: string;
    titleEn: string;
  }[] = [
    {
      key: 'core',
      titleSw: 'Huduma Kuu na Mitandao ya Kijamii',
      titleEn: 'Core Services & Social Growth',
    },
    {
      key: 'media',
      titleSw: 'Channel TV, Movies, Magemu na Michezo',
      titleEn: 'Live TV, Movies, Games & Match Tips',
    },
    {
      key: 'tools',
      titleSw: 'Bots, Zawadi, Zana za IT na Huduma Mpya',
      titleEn: 'Bots, Daily Gifts, IT Tools & New Drops',
    },
  ];

  const matchingCats = IT_SERVICE_CATEGORIES.filter((cat) => {
    if (!q) return true;
    return (
      cat.titleSw.toLowerCase().includes(q) ||
      cat.titleEn.toLowerCase().includes(q) ||
      cat.subtitleSw.toLowerCase().includes(q) ||
      cat.subtitleEn.toLowerCase().includes(q)
    );
  });

  return (
    <section className="space-y-8">
      {/* Search Bar (Matching HomePage style) */}
      <div className="flex items-center bg-white dark:bg-[#141414] border-2 border-slate-200 dark:border-neutral-800 focus-within:border-[var(--brand-accent)] rounded-xl px-4 py-3 shadow-xs transition-colors">
        <Search className="w-5 h-5 text-slate-400 shrink-0 mr-3" />
        <input
          type="text"
          value={serviceSearch ?? ''}
          onChange={(e) => setServiceSearch(e.target.value)}
          placeholder={
            language === 'sw'
              ? 'Tafuta huduma ya IT (mfano: Boost Follower, Panel, Channel TV, Movies, Gamez, Gift, Tools, QDL...)'
              : 'Search IT services (Boost Follower, Panel, Channel TV, Movies, Gamez, Gift, Tools, QDL...)'
          }
          className="w-full bg-transparent text-sm text-[#0A0A0A] dark:text-white placeholder:text-slate-400 focus:outline-none"
        />
        {serviceSearch && (
          <button
            type="button"
            onClick={() => setServiceSearch('')}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {matchingCats.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-slate-200 dark:border-neutral-800 text-center text-sm text-slate-500">
          {language === 'sw' ? 'Hakuna huduma iliyopatikana kwa utafutaji huo.' : 'No matching IT services found.'}
        </div>
      ) : (
        groups.map((grp) => {
          const items = matchingCats.filter((c) => c.group === grp.key);
          if (items.length === 0) return null;
          return (
            <div key={grp.key} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold text-[#0A0A0A] dark:text-white">
                  {language === 'sw' ? grp.titleSw : grp.titleEn}
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  {items.length} {language === 'sw' ? 'huduma' : 'services'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {items.map((cat) => {
                  const Icon = cat.icon;
                  const isActive = activeService === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => onSelectService(cat.key)}
                      style={isActive ? { borderColor: accentColor } : undefined}
                      className="group text-left bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden hover:border-slate-400 dark:hover:border-neutral-600 transition-all cursor-pointer flex flex-col justify-between shadow-xs"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden relative bg-[#0A0A0A]">
                        <img
                          src={cat.image}
                          alt={language === 'sw' ? cat.titleSw : cat.titleEn}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                        <span
                          style={{ backgroundColor: cat.iconColor }}
                          className="absolute top-3 left-3 w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md"
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        {cat.badge && (
                          <span
                            style={{ backgroundColor: accentColor }}
                            className="absolute top-3 right-3 px-2.5 py-0.5 rounded-md text-[11px] font-bold text-white shadow-sm"
                          >
                            New
                          </span>
                        )}
                        {cat.key === 'boost_follower' && (
                          <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5">
                            {[
                              { name: 'Instagram', bg: '#E1306C' },
                              { name: 'TikTok', bg: '#111111' },
                              { name: 'YouTube', bg: '#FF0000' },
                              { name: 'Facebook', bg: '#1877F2' },
                            ].map((s) => (
                              <span
                                key={s.name}
                                style={{ backgroundColor: s.bg }}
                                className="w-6 h-6 rounded-lg flex items-center justify-center text-white shadow-xs border border-white/20"
                                title={s.name}
                              >
                                <SocialBrandIcon brand={s.name} className="w-3.5 h-3.5" />
                              </span>
                            ))}
                          </div>
                        )}
                        {cat.key === 'bot_free_get' && (
                          <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5">
                            {[
                              { name: 'WhatsApp', bg: '#25D366' },
                              { name: 'Telegram', bg: '#0088CC' },
                              { name: 'Instagram', bg: '#E1306C' },
                            ].map((s) => (
                              <span
                                key={s.name}
                                style={{ backgroundColor: s.bg }}
                                className="w-6 h-6 rounded-lg flex items-center justify-center text-white shadow-xs border border-white/20"
                                title={s.name}
                              >
                                <SocialBrandIcon brand={s.name} className="w-3.5 h-3.5" />
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between w-full">
                        <div>
                          <h3 className="text-sm font-bold text-[#0A0A0A] dark:text-white group-hover:text-[var(--brand-accent)] transition-colors">
                            {language === 'sw' ? cat.titleSw : cat.titleEn}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed mt-0.5">
                            {language === 'sw' ? cat.subtitleSw : cat.subtitleEn}
                          </p>
                        </div>

                        <div
                          className="pt-2 flex items-center justify-between text-xs font-semibold"
                          style={{ color: cat.iconColor }}
                        >
                          <span>{language === 'sw' ? 'Fungua Ukurasa' : 'Open Page'}</span>
                          <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
};

// ============================================================================
// MAIN SERVICE CENTER WORKBENCH (Renders active category panel)
// ============================================================================

export const ItServiceWorkspace: React.FC<{
  activeService: ItServiceCategoryKey;
  onSelectService: (key: ItServiceCategoryKey) => void;
}> = ({ activeService, onSelectService }) => {
  const { language, token, user, setUserAuth, navigate, accentColor } = useApp();
  const [orders, setOrders] = useState<any[]>([]);
  const [gifts, setGifts] = useState<any[]>([]);
  const [claimedToday, setClaimedToday] = useState(false);
  const [redeemedCodes, setRedeemedCodes] = useState<string[]>([]);
  const [toast, setToast] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3800);
  };

  const copyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 1800);
  };

  const loadMyServices = async () => {
    if (!token) return;
    try {
      const res = await apiRequest<{
        orders: any[];
        gifts: any[];
        claimedToday: boolean;
        redeemedCodes: string[];
      }>('/api/it-services/my', { token });
      setOrders(res.orders || []);
      setGifts(res.gifts || []);
      setClaimedToday(Boolean(res.claimedToday));
      setRedeemedCodes(res.redeemedCodes || []);
    } catch {
      // ignore non-fatal load failure
    }
  };

  useEffect(() => {
    loadMyServices();
  }, [token]);

  const submitOrder = async (payload: {
    service_category: string;
    service_name: string;
    target_input: string;
    quantity: number;
    price_tzs: number;
    details?: Record<string, unknown>;
  }) => {
    if (!token) {
      navigate('login');
      return null;
    }
    const res = await apiRequest<{ order: any }>('/api/it-services/orders', {
      method: 'POST',
      token,
      body: payload,
    });
    if (res.order) {
      setOrders((prev) => [res.order, ...prev]);
    }
    return res.order;
  };

  const deleteOrder = async (id: number) => {
    if (!token) return;
    await apiRequest(`/api/it-services/orders/${id}`, { method: 'DELETE', token });
    setOrders((prev) => prev.filter((o) => o.id !== id));
  };

  if (activeService === 'it_all') return null;

  return (
    <section className="space-y-6">
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeService === 'boost_follower' && (
        <BoostFollowerPanel
          language={language}
          accentColor={accentColor}
          orders={orders.filter((o) => o.service_category === 'boost_follower')}
          onSubmitOrder={submitOrder}
          onDeleteOrder={deleteOrder}
          onToast={showToast}
        />
      )}

      {activeService === 'panel' && (
        <SmmServerPanel
          language={language}
          accentColor={accentColor}
          orders={orders.filter((o) => o.service_category === 'panel')}
          onSubmitOrder={submitOrder}
          onDeleteOrder={deleteOrder}
          onToast={showToast}
          copyText={copyText}
          copiedId={copiedId}
        />
      )}

      {activeService === 'channel_tv' && (
        <ChannelTvPanel
          language={language}
          accentColor={accentColor}
          orders={orders.filter((o) => o.service_category === 'channel_link')}
          onSubmitOrder={submitOrder}
          onDeleteOrder={deleteOrder}
          onToast={showToast}
          copyText={copyText}
          copiedId={copiedId}
        />
      )}

      {activeService === 'movies' && (
        <MoviesHubPanel language={language} accentColor={accentColor} />
      )}

      {activeService === 'gamez_zone' && (
        <GamezZonePanel language={language} accentColor={accentColor} />
      )}

      {activeService === 'tips_betting' && (
        <TipsBettingPanel language={language} accentColor={accentColor} />
      )}

      {activeService === 'payment_link' && (
        <PaymentLinkPanel
          language={language}
          accentColor={accentColor}
          orders={orders.filter((o) => o.service_category === 'payment_link')}
          onSubmitOrder={submitOrder}
          onDeleteOrder={deleteOrder}
          onToast={showToast}
          copyText={copyText}
          copiedId={copiedId}
        />
      )}

      {activeService === 'bot_free_get' && (
        <BotFreeGetPanel
          language={language}
          accentColor={accentColor}
          onSubmitOrder={submitOrder}
          onToast={showToast}
          copyText={copyText}
          copiedId={copiedId}
        />
      )}

      {activeService === 'gift_today' && (
        <GiftTodayPanel
          language={language}
          accentColor={accentColor}
          user={user}
          token={token}
          gifts={gifts}
          claimedToday={claimedToday}
          redeemedCodes={redeemedCodes}
          onClaimed={(freshUser, gift, msg) => {
            if (freshUser && token) setUserAuth(freshUser, token);
            if (gift) setGifts((prev) => [gift, ...prev]);
            if (gift?.gift_type === 'daily') setClaimedToday(true);
            if (gift?.promo_code) setRedeemedCodes((prev) => [...prev, gift.promo_code]);
            showToast(msg);
          }}
          onLogin={() => navigate('login')}
        />
      )}

      {activeService === 'tools' && (
        <ItToolsWorkbench
          language={language}
          accentColor={accentColor}
          copyText={copyText}
          copiedId={copiedId}
        />
      )}

      {activeService === 'qdl' && (
        <QdlHubPanel
          language={language}
          accentColor={accentColor}
          orders={orders.filter((o) => o.service_category === 'qdl')}
          onSubmitOrder={submitOrder}
          onToast={showToast}
          copyText={copyText}
          copiedId={copiedId}
        />
      )}

      {activeService === 'domain_hosting' && (
        <DomainHostingPanel
          language={language}
          accentColor={accentColor}
          orders={orders.filter((o) => o.service_category === 'domain_hosting')}
          onSubmitOrder={submitOrder}
          onToast={showToast}
        />
      )}

      {activeService === 'ai_prompts' && (
        <AiPromptsScriptsPanel
          language={language}
          accentColor={accentColor}
          copyText={copyText}
          copiedId={copiedId}
        />
      )}

      {activeService === 'cyber_guard' && (
        <CyberGuardLabPanel
          language={language}
          accentColor={accentColor}
          copyText={copyText}
          copiedId={copiedId}
        />
      )}

      {activeService === 'upcoming' && (
        <UpcomingDropsPanel
          language={language}
          accentColor={accentColor}
          orders={orders.filter((o) => o.service_category === 'upcoming_notify')}
          onSubmitOrder={submitOrder}
          onToast={showToast}
          onSelectService={onSelectService}
        />
      )}
    </section>
  );
};

// ----------------------------------------------------------------------------
// 1. BOOST FOLLOWER PANEL
// ----------------------------------------------------------------------------
const BOOST_PLATFORMS = [
  { id: 'Instagram', service: 'Instagram Real Followers', brandColor: '#E1306C', ratePer100: 1500, min: 100, max: 50000 },
  { id: 'TikTok', service: 'TikTok Followers & Views', brandColor: '#111111', ratePer100: 1200, min: 100, max: 100000 },
  { id: 'YouTube', service: 'YouTube Subscribers & Watch', brandColor: '#FF0000', ratePer100: 2500, min: 100, max: 25000 },
  { id: 'Facebook', service: 'Facebook Page Followers', brandColor: '#1877F2', ratePer100: 1300, min: 100, max: 50000 },
  { id: 'Telegram', service: 'Telegram Channel Members', brandColor: '#0088CC', ratePer100: 1000, min: 100, max: 80000 },
  { id: 'X / Twitter', service: 'X (Twitter) Growth Pack', brandColor: '#0F172A', ratePer100: 1800, min: 100, max: 30000 },
];

const BoostFollowerPanel: React.FC<{
  language: string;
  accentColor: string;
  orders: any[];
  onSubmitOrder: (p: any) => Promise<any>;
  onDeleteOrder: (id: number) => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ language, accentColor, orders, onSubmitOrder, onDeleteOrder, onToast }) => {
  const [platform, setPlatform] = useState(BOOST_PLATFORMS[0].id);
  const [targetLink, setTargetLink] = useState('');
  const [quantity, setQuantity] = useState(500);
  const [saving, setSaving] = useState(false);

  const selected = BOOST_PLATFORMS.find((p) => p.id === platform) || BOOST_PLATFORMS[0];
  const priceTzs = Math.round((quantity / 100) * selected.ratePer100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetLink.trim()) return;
    setSaving(true);
    try {
      const created = await onSubmitOrder({
        service_category: 'boost_follower',
        service_name: `${selected.id}: ${selected.service}`,
        target_input: targetLink.trim(),
        quantity,
        price_tzs: priceTzs,
        details: { platform: selected.id },
      });
      if (created) {
        setTargetLink('');
        onToast(
          language === 'sw'
            ? `Ombi la Boost (${created.reference_code}) limehifadhiwa! Idadi: ${quantity.toLocaleString()}.`
            : `Boost request ${created.reference_code} queued for ${quantity.toLocaleString()} units.`
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <span
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-sm"
            style={{ backgroundColor: selected.brandColor }}
          >
            <SocialBrandIcon brand={selected.id} className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">
              Boost Follower & Social Growth
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chagua mtandao halisi: Instagram, TikTok, YouTube, Facebook, Telegram au X
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">{language === 'sw' ? 'Gharama Makadirio' : 'Estimated Cost'}</div>
          <div className="text-lg font-bold tabular-nums text-[#0A0A0A] dark:text-white">
            TZS {priceTzs.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {BOOST_PLATFORMS.map((p) => {
              const active = platform === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlatform(p.id)}
                  style={active ? { backgroundColor: p.brandColor, borderColor: p.brandColor, color: '#fff' } : undefined}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold truncate transition-all cursor-pointer ${
                    active
                      ? 'shadow-sm'
                      : 'border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-[#0F0F0F] text-slate-700 dark:text-slate-200 hover:border-slate-400'
                  }`}
                >
                  <span
                    style={active ? { backgroundColor: 'rgba(255,255,255,0.2)' } : { backgroundColor: p.brandColor, color: '#fff' }}
                    className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                  >
                    <SocialBrandIcon brand={p.id} className="w-3.5 h-3.5" />
                  </span>
                  <span className="truncate">{p.id}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Link au Username ya Akaunti' : 'Profile Link or @Username'}
            </label>
            <input
              type="text"
              required
              value={targetLink ?? ''}
              onChange={(e) => setTargetLink(e.target.value)}
              placeholder={`https://${selected.id.toLowerCase().split(' ')[0]}.com/username au @jina`}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm text-[#0A0A0A] dark:text-white"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0A0A0A] dark:text-white">
                {language === 'sw' ? 'Idadi ya Followers / Views' : 'Quantity'}
              </span>
              <span className="font-mono tabular-nums font-bold" style={{ color: accentColor }}>
                {quantity.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={selected.min}
              max={10000}
              step={100}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full accent-[var(--brand-accent)]"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[250, 500, 1000, 2500, 5000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuantity(preset)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-neutral-700 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 hover:border-[var(--brand-accent)] cursor-pointer"
                >
                  {preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl theme-accent-btn text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {saving
              ? language === 'sw'
                ? 'Inatuma ombi...'
                : 'Submitting...'
              : language === 'sw'
              ? `Tuma Ombi la Boost (TZS ${priceTzs.toLocaleString()})`
              : `Place Boost Order (TZS ${priceTzs.toLocaleString()})`}
          </button>
        </form>

        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Maombi Yako ya Boost' : 'Your Boost Queue'}
            </h4>
            <span className="text-xs font-mono tabular-nums text-slate-500">{orders.length}</span>
          </div>
          {orders.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-200 dark:border-neutral-800 text-center text-xs text-slate-500">
              {language === 'sw'
                ? 'Bado hujatuma ombi la boost. Chagua mtandao kushoto na uweke username kisha utume.'
                : 'No boost orders yet. Choose a platform and submit a target username or link.'}
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0A0A0A] dark:text-white truncate">
                      {ord.service_name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {ord.target_input} · <span className="font-mono tabular-nums">{Number(ord.quantity).toLocaleString()}</span> · TZS{' '}
                      <span className="font-mono tabular-nums">{Number(ord.price_tzs).toLocaleString()}</span>
                    </div>
                    <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {ord.reference_code} · {ord.status}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteOrder(ord.id)}
                    aria-label="Remove order"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// 2. SMM & WEB SERVER PANEL
// ----------------------------------------------------------------------------
const PANEL_SERVICES = [
  { code: 'SMM-101', name: 'Instagram Likes & Story Views', pricePerUnit: 800, unit: '1,000 Views' },
  { code: 'SMM-204', name: 'TikTok ForYou Engagement Pack', pricePerUnit: 2200, unit: '1,000 Engagements' },
  { code: 'WEB-301', name: 'cPanel & SSL Certificate Setup', pricePerUnit: 15000, unit: '1 Domain' },
  { code: 'WEB-402', name: 'Cloud VPS Node.js Deploy', pricePerUnit: 25000, unit: '1 Month' },
  { code: 'API-505', name: 'WhatsApp Business Webhook API', pricePerUnit: 12000, unit: '1 Instance' },
];

const SmmServerPanel: React.FC<{
  language: string;
  accentColor: string;
  orders: any[];
  onSubmitOrder: (p: any) => Promise<any>;
  onDeleteOrder: (id: number) => Promise<void>;
  onToast: (msg: string) => void;
  copyText: (t: string, id: string) => void;
  copiedId: string;
}> = ({ language, accentColor, orders, onSubmitOrder, onDeleteOrder, onToast, copyText, copiedId }) => {
  const [selectedCode, setSelectedCode] = useState(PANEL_SERVICES[0].code);
  const [target, setTarget] = useState('');
  const [qty, setQty] = useState(1);
  const [apiKeyPreview, setApiKeyPreview] = useState('elr_panel_demo_94f2a8c1');

  const svc = PANEL_SERVICES.find((s) => s.code === selectedCode) || PANEL_SERVICES[0];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target.trim()) return;
    const order = await onSubmitOrder({
      service_category: 'panel',
      service_name: `[${svc.code}] ${svc.name}`,
      target_input: target.trim(),
      quantity: qty,
      price_tzs: qty * svc.pricePerUnit,
      details: { unit: svc.unit },
    });
    if (order) {
      setTarget('');
      onToast(
        language === 'sw'
          ? `Panel Order ${order.reference_code} imeanzishwa!`
          : `Panel order ${order.reference_code} created!`
      );
    }
  };

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <span
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white"
            style={{ backgroundColor: '#7C3AED' }}
          >
            <Sliders className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'IT & SMM Control Panel' : 'IT & SMM Control Panel'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'sw'
                ? 'Simamia huduma za SMM, Web Hosting, cPanel na API Endpoints sehemu moja.'
                : 'Manage SMM packages, cPanel/VPS setups, and panel API keys.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 rounded-xl px-3 py-2">
          <span className="text-[11px] font-mono text-slate-500">Token:</span>
          <code className="text-xs font-mono text-[#0A0A0A] dark:text-white">{apiKeyPreview}</code>
          <button
            type="button"
            onClick={() => copyText(apiKeyPreview, 'panel-key')}
            className="p-1 text-slate-500 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
          >
            {copiedId === 'panel-key' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() =>
              setApiKeyPreview(`elr_panel_${Math.random().toString(36).slice(2, 10)}`)
            }
            aria-label="Rotate preview key"
            className="p-1 text-slate-500 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleCreate} className="lg:col-span-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Chagua Huduma ya Panel' : 'Select Panel Service'}
            </label>
            <select
              value={selectedCode ?? ''}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm text-[#0A0A0A] dark:text-white"
            >
              {PANEL_SERVICES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name} (TZS {s.pricePerUnit.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Target Link / Domain / Namba' : 'Target Link / Domain / Endpoint'}
            </label>
            <input
              type="text"
              required
              value={target ?? ''}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="mfano: mydomain.co.tz au https://instagram.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm text-[#0A0A0A] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
                {language === 'sw' ? 'Idadi (Units)' : 'Units'}
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm font-mono tabular-nums"
              />
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
              <div className="text-[11px] text-slate-500">Jumla</div>
              <div className="text-sm font-bold font-mono tabular-nums" style={{ color: accentColor }}>
                TZS {(qty * svc.pricePerUnit).toLocaleString()}
              </div>
            </div>
          </div>

          <button type="submit" className="w-full py-2.5 rounded-xl theme-accent-btn text-sm font-bold cursor-pointer">
            {language === 'sw' ? 'Washa Huduma Kwenye Panel' : 'Launch Panel Service'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          <h4 className="text-sm font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw' ? 'Orodha ya Panel Services & Orders' : 'Active Panel Services & Orders'}
          </h4>
          <div className="overflow-x-auto border border-slate-200 dark:border-neutral-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#0F0F0F] border-b border-slate-200 dark:border-neutral-800 text-slate-500">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Ref</th>
                  <th className="py-2.5 px-3 font-semibold">Service</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-500">
                      {language === 'sw' ? 'Hakuna order ya panel bado.' : 'No panel orders placed yet.'}
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-neutral-900/40">
                      <td className="py-2.5 px-3 font-mono text-[11px]">{o.reference_code}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[#0A0A0A] dark:text-white">{o.service_name}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-[200px]">{o.target_input}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        TZS {Number(o.price_tzs).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteOrder(o.id)}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// SHARED AUTO-SCROLLING UPDATES DASHBOARD (Movies, Games & Channels)
// ----------------------------------------------------------------------------
interface MediaScrollSlide {
  id: string | number;
  title: string;
  subtitle: string;
  image: string;
  metaLeft: string;
  metaRight?: string;
  tier?: string;
  raw: any;
}

interface BillboardSlide {
  id: string | number;
  title: string;
  image: string;
  badge?: string;
  badgeColor?: 'emerald' | 'amber' | 'red' | 'sky' | 'violet';
  raw: any;
}

export const BigLandscapeBillboard: React.FC<{
  slides: BillboardSlide[];
  onSelectSlide: (raw: any) => void;
  accentColor?: string;
}> = ({ slides, onSelectSlide, accentColor = '#3B82F6' }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length, isPaused]);

  if (slides.length === 0) return null;

  const currentSlide = slides[currentIndex % slides.length];

  const goPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const getBadgeStyle = (color?: string) => {
    if (color === 'amber') return 'bg-amber-400 text-black';
    if (color === 'emerald') return 'bg-emerald-400 text-black';
    if (color === 'red') return 'bg-red-600 text-white';
    if (color === 'sky') return 'bg-sky-500 text-white';
    if (color === 'violet') return 'bg-violet-600 text-white';
    return 'bg-white/20 text-white backdrop-blur-xs';
  };

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onClick={() => onSelectSlide(currentSlide.raw)}
      className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden aspect-[21/9] min-h-[220px] sm:min-h-[300px] md:min-h-[360px] bg-black border border-white/10 group cursor-pointer shadow-2xl select-none"
    >
      <img
        key={currentSlide.id}
        src={currentSlide.image}
        alt={currentSlide.title}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
      />

      {/* Cinematic Vignette Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/15 pointer-events-none" />

      {/* Slide Badge (Top-Left) */}
      {currentSlide.badge && (
        <div className="absolute top-3.5 sm:top-5 left-4 sm:left-6 flex items-center gap-2 pointer-events-none">
          <span
            className={`px-2.5 sm:px-3 py-1 rounded-md sm:rounded-lg text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-md ${getBadgeStyle(
              currentSlide.badgeColor
            )}`}
          >
            {currentSlide.badge}
          </span>
        </div>
      )}

      {/* Bottom Title ONLY (Zero paragraphs / zero text clutter) */}
      <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-20 sm:right-28 pointer-events-none">
        <h2 className="text-xl sm:text-3xl md:text-5xl font-black text-white uppercase tracking-tight drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)] line-clamp-1">
          {currentSlide.title}
        </h2>
      </div>

      {/* Left / Right Navigation Chevrons */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md text-white border border-white/20 flex items-center justify-center transition-all opacity-85 group-hover:opacity-100 cursor-pointer shadow-lg active:scale-95 z-10"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-md text-white border border-white/20 flex items-center justify-center transition-all opacity-85 group-hover:opacity-100 cursor-pointer shadow-lg active:scale-95 z-10"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Slide Indicator Dots (Bottom Right) */}
      {slides.length > 1 && (
        <div className="absolute bottom-4 sm:bottom-6 right-4 sm:right-6 flex items-center gap-1.5 z-10">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentIndex(idx);
              }}
              aria-label={`Slide ${idx + 1}`}
              className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${
                idx === currentIndex % slides.length
                  ? 'w-5 sm:w-7 bg-white shadow-sm'
                  : 'w-1.5 sm:w-2 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const MediaUpdatesScrollDashboard: React.FC<{
  heading: string;
  subheading?: string;
  items: MediaScrollSlide[];
  accentColor: string;
  darkSurface?: boolean;
  onSelect: (raw: any) => void;
}> = ({ heading, subheading, items, accentColor, darkSurface = true, onSelect }) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = setInterval(() => {
      const el = scrollRef.current;
      if (!el) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 12) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: 360, behavior: 'smooth' });
      }
    }, 4200);
    return () => clearInterval(timer);
  }, [paused, items.length]);

  if (items.length === 0) return null;

  const scrollByDir = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 360, behavior: 'smooth' });
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h4
            className={`text-sm sm:text-base font-extrabold tracking-tight ${
              darkSurface ? 'text-white' : 'text-[#0A0A0A] dark:text-white'
            }`}
          >
            {heading}
          </h4>
          {subheading && (
            <p className={`text-xs truncate ${darkSurface ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>
              {subheading}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollByDir(-1)}
            aria-label="Scroll updates left"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              darkSurface
                ? 'border-white/15 bg-white/10 text-white hover:bg-white/20'
                : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-[#0A0A0A] dark:text-white hover:border-slate-400'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDir(1)}
            aria-label="Scroll updates right"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              darkSurface
                ? 'border-white/15 bg-white/10 text-white hover:bg-white/20'
                : 'border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#141414] text-[#0A0A0A] dark:text-white hover:border-slate-400'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth"
        style={{ scrollbarWidth: 'none' }}
      >
        {items.map((item) => {
          const isPremium = String(item.tier || '').toLowerCase() === 'premium';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.raw)}
              className={`snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-[33%] text-left rounded-2xl overflow-hidden border transition-all group cursor-pointer ${
                darkSurface
                  ? 'bg-[#12131A] border-white/10 hover:border-white/35'
                  : 'bg-white dark:bg-[#141414] border-slate-200 dark:border-neutral-800 hover:border-[var(--brand-accent)]'
              }`}
            >
              <div className="relative aspect-[16/9] w-full bg-black overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/15" />

                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                  {item.tier ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                        isPremium ? 'bg-amber-400 text-black' : 'bg-emerald-400 text-black'
                      }`}
                    >
                      {isPremium && <Crown className="w-2.5 h-2.5" />}
                      <span>{isPremium ? 'PREMIUM' : 'FREE'}</span>
                    </span>
                  ) : (
                    <span
                      style={{ backgroundColor: accentColor }}
                      className="px-2 py-0.5 rounded-md text-[10px] font-extrabold text-white"
                    >
                      UPDATE
                    </span>
                  )}
                  {item.metaRight && (
                    <span className="px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold">
                      {item.metaRight}
                    </span>
                  )}
                </div>

                <div className="absolute bottom-3 left-3.5 right-3.5 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-200 truncate">
                    {item.metaLeft}
                  </div>
                  <h5 className="text-sm sm:text-base font-extrabold text-white line-clamp-1">
                    {item.title}
                  </h5>
                  <p className="text-xs text-slate-200/90 line-clamp-1">{item.subtitle}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// 3. CHANNEL TV HUB (Buy Link Channel + Tazama TV Live Azam Max + Sikiliza Redio)
// ----------------------------------------------------------------------------
const LINK_CHANNEL_PACKAGES = [
  {
    id: 'azam-tz-m3u',
    nameSw: 'Link ya Channel za Tanzania & Michezo (M3U8 / MPD - Siku 30)',
    nameEn: 'Tanzania & Sports Live Channel Link (M3U8 / MPD - 30 Days)',
    priceTzs: 10000,
    format: 'M3U8 + MPD + Web Player',
  },
  {
    id: 'vip-all-tv',
    nameSw: 'VIP All Channels + Movies & Sports (M3U + Xtream Link)',
    nameEn: 'VIP All Channels + Movies & Sports (M3U + Xtream Link)',
    priceTzs: 22000,
    format: 'M3U + MPD + MP4',
  },
  {
    id: 'radio-podcast-pro',
    nameSw: 'Custom Web Radio & TV Embed Link (Biashara / Kituo)',
    nameEn: 'Custom Web Radio & TV Stream Link Bundle',
    priceTzs: 15000,
    format: 'Icecast / HLS / DASH',
  },
];

const ChannelTvPanel: React.FC<{
  language: string;
  accentColor: string;
  orders: any[];
  onSubmitOrder: (p: any) => Promise<any>;
  onDeleteOrder: (id: number) => Promise<void>;
  onToast: (msg: string) => void;
  copyText: (t: string, id: string) => void;
  copiedId: string;
}> = ({ language, accentColor, orders, onSubmitOrder, onDeleteOrder, onToast, copyText, copiedId }) => {
  const { adminToken } = useApp();
  const [viewMode, setViewMode] = useState<'tv_live' | 'radio' | 'buy_link'>('tv_live');
  const [channels, setChannels] = useState<any[]>([]);
  const [radios, setRadios] = useState<any[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(true);
  const [selectedChannelAction, setSelectedChannelAction] = useState<any | null>(null);

  // ELARA TV MAX Live state
  const [tvCatFilter, setTvCatFilter] = useState('All');
  const [activeChannelId, setActiveChannelId] = useState<number | null>(null);
  const [favIds, setFavIds] = useState<number[]>([]);
  const [showAdminAddChannel, setShowAdminAddChannel] = useState(false);
  const [newChName, setNewChName] = useState('');
  const [newChCat, setNewChCat] = useState('Tanzania');
  const [newChTier, setNewChTier] = useState<'free' | 'premium'>('free');
  const [newChProgram, setNewChProgram] = useState('');
  const [newChUrl, setNewChUrl] = useState('');
  const [newChType, setNewChType] = useState('m3u8');
  const [newChImg, setNewChImg] = useState('');
  const [savingChannel, setSavingChannel] = useState(false);

  // Live Radio state
  const [radioCatFilter, setRadioCatFilter] = useState('All');
  const [activeRadioId, setActiveRadioId] = useState<number | null>(null);
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [radioVolume, setRadioVolume] = useState(0.85);
  const [radioError, setRadioError] = useState('');
  const [showAdminAddRadio, setShowAdminAddRadio] = useState(false);
  const [newRadName, setNewRadName] = useState('');
  const [newRadFreq, setNewRadFreq] = useState('99.5 FM');
  const [newRadCat, setNewRadCat] = useState('Tanzania FM');
  const [newRadShow, setNewRadShow] = useState('');
  const [newRadUrl, setNewRadUrl] = useState('');
  const [newRadImg, setNewRadImg] = useState('');
  const [savingRadio, setSavingRadio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tvCardsScrollRef = useRef<HTMLDivElement | null>(null);
  const radioCardsScrollRef = useRef<HTMLDivElement | null>(null);

  // Buy Link Channel state
  const [selectedPkgId, setSelectedPkgId] = useState(LINK_CHANNEL_PACKAGES[0].id);
  const [buyerPhone, setBuyerPhone] = useState('');
  const [payNetwork, setPayNetwork] = useState('M-Pesa');
  const [deviceApp, setDeviceApp] = useState('Web Browser & Smart TV');

  const loadChannelsAndRadios = () => {
    setLoadingMedia(true);
    Promise.all([
      apiRequest<{ channels: any[] }>('/api/it-services/channels').catch(() => ({ channels: [] })),
      apiRequest<{ radios: any[] }>('/api/it-services/radios').catch(() => ({ radios: [] })),
    ])
      .then(([chRes, radRes]) => {
        const chList = chRes.channels || [];
        const radList = radRes.radios || [];
        setChannels(chList);
        setRadios(radList);
        if (chList.length > 0 && activeChannelId === null) setActiveChannelId(chList[0].id);
        if (radList.length > 0 && activeRadioId === null) setActiveRadioId(radList[0].id);
      })
      .finally(() => setLoadingMedia(false));
  };

  useEffect(() => {
    loadChannelsAndRadios();
  }, []);

  useEffect(() => {
    if (!selectedChannelAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedChannelAction(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedChannelAction]);

  const activeRadio = radios.find((r) => r.id === activeRadioId) || radios[0] || null;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeRadio?.stream_url) return;
    let hls: Hls | null = null;
    setRadioError('');

    const url = String(activeRadio.stream_url).trim();
    const isHls = url.toLowerCase().includes('.m3u8') || url.toLowerCase().includes('.m3u');

    if (isHls && Hls.isSupported()) {
      hls = new Hls();
      hls.loadSource(url);
      hls.attachMedia(audio);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (radioPlaying) {
          audio.play().catch(() => setRadioError('Bofya Play tena kuruhusu sauti ya redio.'));
        }
      });
    } else {
      audio.src = url;
      if (radioPlaying) {
        audio.play().catch(() => setRadioError('Redio stream imezuiwa na kivinjari au haipatikani sasa.'));
      }
    }

    return () => {
      if (hls) {
        try {
          hls.destroy();
        } catch {
          // ignore
        }
      }
    };
  }, [activeRadioId]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = radioVolume;
  }, [radioVolume]);

  const toggleRadioStation = (station: any) => {
    const audio = audioRef.current;
    if (!audio) return;
    setRadioError('');
    if (activeRadioId === station.id && radioPlaying) {
      audio.pause();
      setRadioPlaying(false);
    } else if (activeRadioId === station.id && !radioPlaying) {
      audio
        .play()
        .then(() => setRadioPlaying(true))
        .catch(() => {
          setRadioPlaying(false);
          setRadioError('Bofya Play kuruhusu redio ianze kucheza.');
        });
    } else {
      setActiveRadioId(station.id);
      setRadioPlaying(true);
      setTimeout(() => {
        audioRef.current
          ?.play()
          .then(() => setRadioPlaying(true))
          .catch(() => {
            setRadioPlaying(false);
            setRadioError('Stream ya kituo hiki haikujibu kwa haraka, jaribu kituo kingine.');
          });
      }, 120);
    }
  };

  const tvCategories = useMemo(() => {
    const rawCats = Array.from(new Set(channels.map((c) => String(c.category || 'Tanzania'))));
    return ['All', 'Free', 'Premium', ...rawCats];
  }, [channels]);

  const visibleChannels = channels.filter((c) => {
    const tier = String(c.access_tier || 'free').toLowerCase();
    if (tvCatFilter === 'All') return true;
    if (tvCatFilter === 'Free') return tier !== 'premium';
    if (tvCatFilter === 'Premium') return tier === 'premium';
    return c.category === tvCatFilter;
  });

  const activeChannel = channels.find((c) => c.id === activeChannelId) || channels[0] || null;

  const radioCategories = useMemo(
    () => ['All', ...Array.from(new Set(radios.map((r) => String(r.category || 'Tanzania FM'))))],
    [radios]
  );
  const visibleRadios = radios.filter((r) => radioCatFilter === 'All' || r.category === radioCatFilter);

  const toggleFav = (id: number) => {
    setFavIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAdminAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || savingChannel) return;
    setSavingChannel(true);
    try {
      await apiRequest('/api/admin/content/channels', {
        method: 'POST',
        token: adminToken,
        body: {
          name: newChName,
          category: newChCat,
          access_tier: newChTier,
          program: newChProgram,
          stream_url: newChUrl,
          stream_type: newChType,
          image_url: newChImg,
        },
      });
      setNewChName('');
      setNewChProgram('');
      setNewChUrl('');
      setNewChImg('');
      setShowAdminAddChannel(false);
      onToast(language === 'sw' ? 'Channel mpya imeongezwa kwenye ELARA TV MAX!' : 'New TV channel published!');
      loadChannelsAndRadios();
    } finally {
      setSavingChannel(false);
    }
  };

  const handleAdminAddRadio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || savingRadio) return;
    setSavingRadio(true);
    try {
      await apiRequest('/api/admin/content/radios', {
        method: 'POST',
        token: adminToken,
        body: {
          name: newRadName,
          frequency: newRadFreq,
          category: newRadCat,
          show_title: newRadShow,
          stream_url: newRadUrl,
          image_url: newRadImg,
        },
      });
      setNewRadName('');
      setNewRadShow('');
      setNewRadUrl('');
      setNewRadImg('');
      setShowAdminAddRadio(false);
      onToast(language === 'sw' ? 'Redio mpya imeongezwa!' : 'New radio station published!');
      loadChannelsAndRadios();
    } finally {
      setSavingRadio(false);
    }
  };

  const selectedPkg =
    LINK_CHANNEL_PACKAGES.find((p) => p.id === selectedPkgId) || LINK_CHANNEL_PACKAGES[0];

  const handleBuyChannelLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const ord = await onSubmitOrder({
      service_category: 'channel_link',
      service_name: selectedPkg.nameSw,
      target_input: `${buyerPhone.trim() || 'Web User'} (${deviceApp})`,
      quantity: 1,
      price_tzs: selectedPkg.priceTzs,
      details: { network: payNetwork, format: selectedPkg.format },
    });
    if (ord) {
      onToast(
        language === 'sw'
          ? `Oda ya Link Channel (${ord.reference_code}) imepokelewa! Tumia code hii kupokea link.`
          : `Channel link order ${ord.reference_code} confirmed!`
      );
      setBuyerPhone('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Persistent Audio Element for Radio */}
      <audio
        ref={audioRef}
        onEnded={() => setRadioPlaying(false)}
        onError={() => {
          if (radioPlaying) {
            setRadioPlaying(false);
            setRadioError('Stream ya kituo hiki haipatikani sasa. Jaribu redio nyingine.');
          }
        }}
      />

      {/* TOP SUB-NAVIGATION BAR: 3 TABS (Chaneli Zote | Sikiliza Redio | Buy Link Channel) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-sky-600 flex items-center justify-center text-white shadow-xs shrink-0">
            <Tv className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-[#0A0A0A] dark:text-white flex items-center gap-2">
              <span>ELARA TV MAX</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-red-600 text-white tracking-wider uppercase">
                LIVE
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'sw'
                ? 'Tazama chaneli za live, sikiliza redio na agiza playlist za IPTV'
                : 'Watch live TV, listen to radio stations, and order IPTV playlists'}
            </p>
          </div>
        </div>

        {/* 3 Sub-Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-black/50 border border-slate-200 dark:border-neutral-800 overflow-x-auto">
          <button
            type="button"
            onClick={() => setViewMode('tv_live')}
            style={viewMode === 'tv_live' ? { backgroundColor: '#0284C7', color: '#fff' } : undefined}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'tv_live'
                ? 'shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>{language === 'sw' ? `Chaneli Zote (${channels.length})` : `All Channels (${channels.length})`}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('radio')}
            style={viewMode === 'radio' ? { backgroundColor: '#7C3AED', color: '#fff' } : undefined}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'radio'
                ? 'shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{language === 'sw' ? `Sikiliza Redio (${radios.length} FM)` : `FM Radio (${radios.length})`}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('buy_link')}
            style={viewMode === 'buy_link' ? { backgroundColor: '#D97706', color: '#fff' } : undefined}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              viewMode === 'buy_link'
                ? 'shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{language === 'sw' ? 'Buy Link Channel' : 'Buy Channel Link'}</span>
          </button>
        </div>
      </div>

      {/* ACTIVE RADIO BAR WHEN PLAYING */}
      {activeRadio && radioPlaying && (
        <div className="rounded-2xl bg-[#110B20] border border-violet-500/40 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={isSafeDownloadHref(activeRadio.image_url) ? activeRadio.image_url : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg'}
              alt={activeRadio.name}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/20"
            />
            <div className="min-w-0">
              <div className="text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>REDIO INACHEZA LIVE · {activeRadio.frequency}</span>
              </div>
              <div className="text-sm font-bold truncate">{activeRadio.name}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={radioVolume}
              onChange={(e) => setRadioVolume(Number(e.target.value))}
              aria-label="Radio volume"
              className="w-24 accent-violet-500"
            />
            <button
              type="button"
              onClick={() => toggleRadioStation(activeRadio)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          </div>
        </div>
      )}



      {/* CHANNEL ACTION MODAL (Opens when clicking a Channel card in Hub / Scrolling Dashboard) */}
      {selectedChannelAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedChannelAction.name}
          onClick={() => setSelectedChannelAction(null)}
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl overflow-hidden bg-[#0D1426] border border-white/15 text-white shadow-2xl"
          >
            <div className="relative aspect-[16/9] bg-black overflow-hidden">
              <img
                src={
                  isSafeDownloadHref(selectedChannelAction.image_url)
                    ? selectedChannelAction.image_url
                    : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg'
                }
                alt={selectedChannelAction.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1426] via-black/40 to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedChannelAction(null)}
                aria-label="Close channel dialog"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/75 text-white hover:bg-black flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-4 right-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      String(selectedChannelAction.access_tier || 'free').toLowerCase() === 'premium'
                        ? 'bg-amber-400 text-black'
                        : 'bg-emerald-400 text-black'
                    }`}
                  >
                    {String(selectedChannelAction.access_tier || 'free').toUpperCase()}
                  </span>
                  <span className="text-sky-300 uppercase">
                    {String(selectedChannelAction.stream_type || 'm3u8')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-200">{selectedChannelAction.quality || '1080p HD'}</span>
                </div>
                <h4 className="text-xl font-extrabold text-white">{selectedChannelAction.name}</h4>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="text-xs text-slate-300 space-y-1">
                <div className="font-semibold text-white">
                  {selectedChannelAction.category} · {selectedChannelAction.schedule || 'Live 24/7'}
                </div>
                <p className="text-slate-300 leading-relaxed">{selectedChannelAction.program}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveChannelId(selectedChannelAction.id);
                    setSelectedChannelAction(null);
                    setViewMode('tv_live');
                  }}
                  style={{ backgroundColor: accentColor }}
                  className="flex-1 min-w-[160px] min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-extrabold hover:opacity-95 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{language === 'sw' ? 'Tazama Live (ELARA TV MAX)' : 'Watch Live Now'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChannelAction(null);
                    setViewMode('buy_link');
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-amber-400" />
                  <span>{language === 'sw' ? 'Buy Link' : 'Buy Link'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 1: DEDICATED INNER ELARA TV MAX STREAMING PAGE */}
      {viewMode === 'tv_live' && (
        <div className="space-y-6">
          {/* Billboard: Large landscape photo with Channel Title ONLY (Zero paragraph clutter) */}
          <BigLandscapeBillboard
            slides={channels.map((ch) => ({
              id: ch.id,
              title: ch.name,
              image: isSafeDownloadHref(ch.image_url)
                ? ch.image_url
                : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg',
              badge: String(ch.access_tier || 'free').toUpperCase(),
              badgeColor: String(ch.access_tier || 'free').toLowerCase() === 'premium' ? 'amber' : 'sky',
              raw: ch,
            }))}
            onSelectSlide={(ch) => setSelectedChannelAction(ch)}
            accentColor="#0284C7"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              <h4 className="text-base sm:text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
                <Tv className="w-5 h-5 text-sky-400" />
                <span>ELARA TV MAX (Live Stream)</span>
              </h4>
              <p className="text-xs text-slate-400">
                {language === 'sw'
                  ? 'Video ya channel inacheza hapo juu, chagua chaneli kutoka kwenye kategoria au orodha ya chini.'
                  : 'Live video streams above. Select a category or tap any channel card below.'}
              </p>
            </div>

            {adminToken && (
              <button
                type="button"
                onClick={() => setShowAdminAddChannel((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAdminAddChannel ? 'Funga Form' : 'Weka Channel'}</span>
              </button>
            )}
          </div>

          {/* FIXED TOP LIVE VIDEO STAGE */}
          <div className="shrink-0 bg-black border-b border-white/10">
            <div className="max-w-5xl mx-auto w-full">
              {activeChannel ? (
                <LiveStreamPlayer
                  src={isSafeDownloadHref(activeChannel.stream_url) ? activeChannel.stream_url : ''}
                  streamType={activeChannel.stream_type}
                  poster={
                    isSafeDownloadHref(activeChannel.image_url)
                      ? activeChannel.image_url
                      : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg'
                  }
                  title={activeChannel.name}
                  subtitle={`${activeChannel.category} · ${activeChannel.program} · ${activeChannel.quality || 'HD'}`}
                  badgeText="ELARA TV MAX · LIVE"
                  accessTier={activeChannel.access_tier || 'free'}
                  accentColor={accentColor}
                  compact
                  autoPlay
                />
              ) : (
                <div className="h-[220px] sm:h-[280px] flex items-center justify-center text-xs text-slate-400">
                  {loadingMedia ? 'Inapakia ELARA TV MAX...' : 'Hakuna channel bado.'}
                </div>
              )}
            </div>
          </div>

          {/* HORIZONTAL CATEGORY SCROLL RAIL (Left-to-Right Layout) */}
          <div className="shrink-0 bg-[#080E1C] border-b border-white/10">
            <div
              className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto"
              style={{ scrollbarWidth: 'none' }}
            >
              {tvCategories.map((cat) => {
                const isSelected = tvCatFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setTvCatFilter(cat);
                      tvCardsScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={isSelected ? { backgroundColor: accentColor, color: '#fff' } : undefined}
                    className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      isSelected
                        ? 'shadow-sm'
                        : 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {cat === 'Premium' && <Crown className="w-3.5 h-3.5 text-amber-300" />}
                    <span>{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* SCROLLABLE LOWER GRID OF VERTICAL AZAM-MAX STYLE CHANNEL CARDS */}
          <div ref={tvCardsScrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 bg-[#050811]">
            <div className="max-w-7xl mx-auto space-y-5">
              {showAdminAddChannel && adminToken && (
                <form
                  onSubmit={handleAdminAddChannel}
                  className="p-4 rounded-2xl bg-[#0D1426] border border-white/15 space-y-3"
                >
                  <div className="text-xs font-bold text-sky-300">
                    Admin: Weka Channel Mpya ELARA TV MAX (.mpd, .m3u, .m3u8, .mp4)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      required
                      value={newChName ?? ''}
                      onChange={(e) => setNewChName(e.target.value)}
                      placeholder="Jina la Channel"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    />
                    <select
                      value={newChCat ?? 'Tanzania'}
                      onChange={(e) => setNewChCat(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    >
                      <option value="Tanzania">Tanzania</option>
                      <option value="Sports">Sports</option>
                      <option value="Habari & News">Habari &amp; News</option>
                      <option value="Tech & Science">Tech &amp; Science</option>
                      <option value="Entertainment">Entertainment</option>
                    </select>
                    <select
                      value={newChTier ?? 'free'}
                      onChange={(e) => setNewChTier(e.target.value === 'premium' ? 'premium' : 'free')}
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    >
                      <option value="free">FREE (Bure)</option>
                      <option value="premium">PREMIUM (VIP)</option>
                    </select>
                    <select
                      value={newChType ?? 'm3u8'}
                      onChange={(e) => setNewChType(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    >
                      <option value="m3u8">HLS (.m3u8 / .m3u)</option>
                      <option value="mpd">MPEG-DASH (.mpd)</option>
                      <option value="mp4">Direct Video (.mp4)</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="url"
                      required
                      value={newChUrl ?? ''}
                      onChange={(e) => setNewChUrl(e.target.value)}
                      placeholder="Stream URL (https://...m3u8 / .mpd / .mp4)"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newChProgram ?? ''}
                      onChange={(e) => setNewChProgram(e.target.value)}
                      placeholder="Kipindi kinachorushwa"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newChImg ?? ''}
                      onChange={(e) => setNewChImg(e.target.value)}
                      placeholder="Link ya Picha / Logo (Optional)"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingChannel}
                    style={{ backgroundColor: accentColor }}
                    className="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
                  >
                    {savingChannel ? 'Inachapisha...' : 'Chapisha Channel'}
                  </button>
                </form>
              )}

              <div className="flex items-center justify-between gap-3">
                <h4 className="text-sm font-bold text-slate-200">
                  {tvCatFilter === 'All'
                    ? language === 'sw'
                      ? 'Channel Zote za ELARA TV MAX'
                      : 'All ELARA TV MAX Channels'
                    : `${tvCatFilter} Channels`}
                </h4>
                <span className="text-xs text-slate-400 tabular-nums">
                  {visibleChannels.length} {language === 'sw' ? 'chaneli' : 'channels'}
                </span>
              </div>

              {loadingMedia ? (
                <div className="py-10 text-center text-xs text-slate-400">Inapakia channel...</div>
              ) : visibleChannels.length === 0 ? (
                <div className="py-12 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
                  {language === 'sw'
                    ? 'Hakuna channel kwenye kategoria hii bado.'
                    : 'No channels in this category yet.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 pb-8">
                  {visibleChannels.map((ch) => {
                    const isCurrent = activeChannel?.id === ch.id;
                    const isPremium = String(ch.access_tier || 'free').toLowerCase() === 'premium';
                    const chImg = isSafeDownloadHref(ch.image_url)
                      ? ch.image_url
                      : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg';
                    return (
                      <div
                        key={ch.id}
                        onClick={() => setActiveChannelId(ch.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setActiveChannelId(ch.id);
                          }
                        }}
                        style={isCurrent ? { borderColor: accentColor } : undefined}
                        className={`group rounded-2xl overflow-hidden border transition-all cursor-pointer bg-[#0D1426] flex flex-col justify-between ${
                          isCurrent
                            ? 'ring-2 ring-sky-400/70'
                            : 'border-white/10 hover:border-sky-400/60'
                        }`}
                      >
                        {/* Vertical Portrait Channel Poster */}
                        <div className="relative aspect-[3/4] bg-slate-900 overflow-hidden">
                          <img
                            src={chImg}
                            alt={ch.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/45" />

                          {/* Top Row: FREE / PREMIUM & Stream Format */}
                          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide ${
                                isPremium ? 'bg-amber-400 text-black' : 'bg-emerald-400 text-black'
                              }`}
                            >
                              {isPremium && <Crown className="w-2.5 h-2.5" />}
                              <span>{isPremium ? 'PREMIUM' : 'FREE'}</span>
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-black/75 text-sky-300 text-[10px] font-bold uppercase">
                              {String(ch.stream_type || 'm3u8').toUpperCase()}
                            </span>
                          </div>

                          {/* Top-Right Save / Playing Indicator on Image Bottom */}
                          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-white/95 flex items-center gap-1">
                              <Play className="w-3 h-3 fill-current text-sky-400" />
                              <span>{isCurrent ? (language === 'sw' ? 'Inacheza' : 'Playing') : (language === 'sw' ? 'Tazama' : 'Watch')}</span>
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFav(ch.id);
                              }}
                              aria-label="Save channel"
                              className="p-1.5 rounded-lg bg-black/60 text-white hover:text-amber-300 cursor-pointer"
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${
                                  favIds.includes(ch.id) ? 'fill-amber-400 text-amber-400' : ''
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        {/* Vertical Card Footer: Channel Name & Metadata Below */}
                        <div className="p-3 bg-[#0D1426] space-y-1 border-t border-white/10">
                          <h5 className="text-xs sm:text-sm font-bold text-white line-clamp-1">{ch.name}</h5>
                          <p className="text-[11px] text-slate-400 line-clamp-1">{ch.program}</p>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 pt-0.5">
                            <span className={isPremium ? 'text-amber-300 font-bold' : 'text-emerald-400 font-bold'}>
                              {isPremium ? 'Premium' : 'Free'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate text-slate-400">{ch.category}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: DEDICATED INNER RADIO STREAMING PAGE */}
      {viewMode === 'radio' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              <h4 className="text-base sm:text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-violet-400" />
                <span>ELARA REDIO LIVE (FM Stations)</span>
              </h4>
              <p className="text-xs text-slate-400">
                {language === 'sw'
                  ? 'Sikiliza vituo vya redio vya Tanzania moja kwa moja bila kuacha ukurasa.'
                  : 'Stream live FM radio stations directly without leaving the page.'}
              </p>
            </div>

            {adminToken && (
              <button
                type="button"
                onClick={() => setShowAdminAddRadio((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAdminAddRadio ? 'Funga Form' : 'Weka Redio'}</span>
              </button>
            )}
          </div>

          {/* FIXED TOP RADIO AUDIO PLAYER STAGE */}
          {activeRadio && (
            <div className="shrink-0 bg-[#120D26] border-b border-white/10 px-4 sm:px-6 py-3.5">
              <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-black shrink-0 border border-white/15">
                    <img
                      src={
                        isSafeDownloadHref(activeRadio.image_url)
                          ? activeRadio.image_url
                          : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg'
                      }
                      alt={activeRadio.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <span className={radioPlaying ? 'text-emerald-400' : 'text-violet-300'}>
                        {radioPlaying ? 'INACHEZA LIVE' : 'TAYARI KUCHEZA'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-300 tabular-nums">{activeRadio.frequency}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-400">{activeRadio.category}</span>
                    </div>
                    <h4 className="text-sm sm:text-base font-extrabold text-white truncate">
                      {activeRadio.name}
                    </h4>
                    <p className="text-xs text-slate-300 truncate">{activeRadio.show_title}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-slate-300" />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={radioVolume}
                      onChange={(e) => setRadioVolume(Number(e.target.value))}
                      aria-label="Radio volume"
                      className="w-24 accent-violet-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleRadioStation(activeRadio)}
                    style={{ backgroundColor: radioPlaying ? '#7C3AED' : accentColor }}
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {radioPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                    <span>{radioPlaying ? 'Pause' : 'Play Radio'}</span>
                  </button>
                </div>
              </div>
              {radioError && (
                <div className="max-w-5xl mx-auto mt-2 px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200">
                  {radioError}
                </div>
              )}
            </div>
          )}

          {/* HORIZONTAL RADIO CATEGORY SCROLL RAIL */}
          <div className="shrink-0 bg-[#0E0A1D] border-b border-white/10">
            <div
              className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto"
              style={{ scrollbarWidth: 'none' }}
            >
              {radioCategories.map((cat) => {
                const isSelected = radioCatFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setRadioCatFilter(cat);
                      radioCardsScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={isSelected ? { backgroundColor: '#7C3AED', color: '#fff' } : undefined}
                    className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'shadow-sm'
                        : 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SCROLLABLE RADIO STATIONS GRID */}
          <div ref={radioCardsScrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 bg-[#0A0716]">
            <div className="max-w-7xl mx-auto space-y-5">
              {showAdminAddRadio && adminToken && (
                <form
                  onSubmit={handleAdminAddRadio}
                  className="p-4 rounded-2xl bg-[#140F29] border border-white/15 space-y-3"
                >
                  <div className="text-xs font-bold text-violet-300">Admin: Weka Kituo Kipya cha Redio</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={newRadName ?? ''}
                      onChange={(e) => setNewRadName(e.target.value)}
                      placeholder="Jina la Redio (e.g. Clouds FM)"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newRadFreq ?? ''}
                      onChange={(e) => setNewRadFreq(e.target.value)}
                      placeholder="Frequency (e.g. 88.5 FM)"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    />
                    <select
                      value={newRadCat ?? 'Tanzania FM'}
                      onChange={(e) => setNewRadCat(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    >
                      <option value="Tanzania FM">Tanzania FM</option>
                      <option value="Music & Vibe">Music &amp; Vibe</option>
                      <option value="Habari & Jamii">Habari &amp; Jamii</option>
                      <option value="Gospel & Dini">Gospel &amp; Dini</option>
                      <option value="Tech & Campus">Tech &amp; Campus</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="url"
                      required
                      value={newRadUrl ?? ''}
                      onChange={(e) => setNewRadUrl(e.target.value)}
                      placeholder="Audio Stream URL (https://...mp3 / .aac / .m3u8)"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newRadShow ?? ''}
                      onChange={(e) => setNewRadShow(e.target.value)}
                      placeholder="Kipindi / Show Description"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={newRadImg ?? ''}
                      onChange={(e) => setNewRadImg(e.target.value)}
                      placeholder="Picha ya Redio URL (Optional)"
                      className="px-3 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingRadio}
                    className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {savingRadio ? 'Inahifadhi...' : 'Chapisha Redio'}
                  </button>
                </form>
              )}

              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-200">
                  {radioCatFilter === 'All'
                    ? language === 'sw'
                      ? 'Vituo Vyote vya Redio'
                      : 'All Live Radio Stations'
                    : `${radioCatFilter} Stations`}
                </h4>
                <span className="text-xs text-slate-400 tabular-nums">
                  {visibleRadios.length} {language === 'sw' ? 'vituo' : 'stations'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-8">
                {visibleRadios.map((rad) => {
                  const isPlayingThis = activeRadio?.id === rad.id && radioPlaying;
                  const radImg = isSafeDownloadHref(rad.image_url)
                    ? rad.image_url
                    : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg';
                  return (
                    <div
                      key={rad.id}
                      style={isPlayingThis ? { borderColor: '#8B5CF6' } : undefined}
                      className={`p-4 rounded-2xl border flex items-center gap-4 justify-between transition-colors bg-[#130E24] ${
                        isPlayingThis ? 'ring-1 ring-violet-400/60' : 'border-white/10 hover:border-violet-400/50'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-black shrink-0 border border-white/15">
                          <img
                            src={radImg}
                            alt={rad.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-1 right-1 w-6 h-6 rounded-lg bg-violet-600/95 text-white flex items-center justify-center shadow-xs">
                            <Radio className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-300">
                            <span>{rad.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums text-slate-300">{rad.frequency}</span>
                          </div>
                          <h4 className="text-sm font-bold text-white truncate">{rad.name}</h4>
                          <p className="text-xs text-slate-400 line-clamp-1">{rad.show_title}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleRadioStation(rad)}
                        style={isPlayingThis ? { backgroundColor: '#7C3AED' } : { backgroundColor: accentColor }}
                        aria-label={isPlayingThis ? `Pause ${rad.name}` : `Play ${rad.name}`}
                        className="w-11 h-11 rounded-full text-white flex items-center justify-center shrink-0 shadow-sm hover:opacity-90 cursor-pointer"
                      >
                        {isPlayingThis ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5 fill-current" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: DEDICATED INNER BUY LINK CHANNEL PAGE */}
      {viewMode === 'buy_link' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              <h4 className="text-base sm:text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-amber-400" />
                <span>BUY LINK CHANNEL (IPTV / M3U)</span>
              </h4>
              <p className="text-xs text-slate-400">
                {language === 'sw'
                  ? 'Agiza link yako binafsi ya M3U, MPD au Xtream inayofanya kazi kwenye Smart TV, Simu na Kompyuta.'
                  : 'Order personal M3U/Xtream playlist links compatible with Smart TVs and VLC.'}
              </p>
            </div>
          </div>

          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleBuyChannelLink}
                className="lg:col-span-5 space-y-4 bg-[#0D1426] border border-white/10 rounded-3xl p-5 sm:p-6"
              >
                <div>
                  <h4 className="text-base font-extrabold text-white">
                    {language === 'sw' ? 'Buy Link Channel (M3U8 / MPD / Smart TV)' : 'Buy Private Channel Link'}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    {language === 'sw'
                      ? 'Chagua kifurushi cha link za channel na ulipe kupata playlist yako binafsi.'
                      : 'Choose a streaming playlist package and submit your delivery number.'}
                  </p>
                </div>

                <div className="space-y-2.5">
                  {LINK_CHANNEL_PACKAGES.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPkgId(pkg.id)}
                      style={selectedPkgId === pkg.id ? { borderColor: accentColor } : undefined}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        selectedPkgId === pkg.id
                          ? 'bg-white/10'
                          : 'bg-black/30 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">
                          {language === 'sw' ? pkg.nameSw : pkg.nameEn}
                        </span>
                        <span className="text-xs font-extrabold tabular-nums shrink-0 text-amber-400">
                          TZS {pkg.priceTzs.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">{pkg.format}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={payNetwork}
                    onChange={(e) => setPayNetwork(e.target.value)}
                    className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                  >
                    <option value="M-Pesa">M-Pesa</option>
                    <option value="Mixx by Yas">Mixx by Yas</option>
                    <option value="Airtel Money">Airtel Money</option>
                  </select>
                  <select
                    value={deviceApp}
                    onChange={(e) => setDeviceApp(e.target.value)}
                    className="px-3 py-2.5 rounded-xl bg-black/50 border border-white/20 text-xs text-white"
                  >
                    <option value="Web Browser & Smart TV">Smart TV / Web</option>
                    <option value="Android / IPTV Smarters">Android IPTV App</option>
                    <option value="VLC / Kodi PC">VLC / Kodi PC</option>
                  </select>
                </div>

                <input
                  type="text"
                  required
                  value={buyerPhone ?? ''}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="Namba ya WhatsApp / Simu (e.g. 0712000450)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/20 text-sm text-white"
                />

                <button
                  type="submit"
                  style={{ backgroundColor: accentColor }}
                  className="w-full py-2.5 rounded-xl text-white text-sm font-bold cursor-pointer"
                >
                  {language === 'sw'
                    ? `Agiza Link · TZS ${selectedPkg.priceTzs.toLocaleString()}`
                    : `Order Link · TZS ${selectedPkg.priceTzs.toLocaleString()}`}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3 bg-[#0D1426] border border-white/10 rounded-3xl p-5 sm:p-6">
                <h4 className="text-sm font-bold text-white">
                  {language === 'sw' ? 'Oda Zako za Link Channel' : 'Your Channel Link Orders'}
                </h4>
                {orders.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
                    {language === 'sw'
                      ? 'Bado hujaagiza link channel. Chagua kifurushi kushoto.'
                      : 'No channel link orders placed yet.'}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {orders.map((ord) => {
                      const generatedPlaylistUrl = `https://elara-stream.local/playlist/${ord.reference_code}.m3u8`;
                      return (
                        <div
                          key={ord.id}
                          className="p-4 rounded-xl bg-black/40 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="text-xs font-bold text-white">{ord.service_name}</div>
                            <div className="text-[11px] text-slate-400">
                              Ref: {ord.reference_code} · TZS {Number(ord.price_tzs).toLocaleString()} · {ord.target_input}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => copyText(generatedPlaylistUrl, `ch-ord-${ord.id}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/20 text-xs font-semibold text-white cursor-pointer"
                            >
                              {copiedId === `ch-ord-${ord.id}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedId === `ch-ord-${ord.id}` ? 'Copied' : 'Copy Ref Link'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteOrder(ord.id)}
                              className="p-1.5 text-slate-400 hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

// ----------------------------------------------------------------------------
// 4. MOVIES & TECH DOCS HUB (ELARAFLIX + SCROLLING DASHBOARD + CLICK ACTION MODAL)
// ----------------------------------------------------------------------------
const MoviesHubPanel: React.FC<{ language: string; accentColor: string }> = ({ language, accentColor }) => {
  const [movies, setMovies] = useState<any[]>([]);
  const [loadingMovies, setLoadingMovies] = useState(true);
  const [genre, setGenre] = useState('All');
  const [search, setSearch] = useState('');
  const [watchlist, setWatchlist] = useState<number[]>([]);
  const [selectedMovieAction, setSelectedMovieAction] = useState<any | null>(null);
  const [activeMovie, setActiveMovie] = useState<any | null>(null);

  const catalogCardsRef = useRef<HTMLDivElement | null>(null);
  const playerCardsRef = useRef<HTMLDivElement | null>(null);

  const loadMovies = () => {
    setLoadingMovies(true);
    apiRequest<{ movies: any[] }>('/api/it-services/movies')
      .then((res) => {
        const list = res.movies || [];
        setMovies(list);
        if (list.length > 0 && watchlist.length === 0) {
          setWatchlist([list[0].id]);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingMovies(false));
  };

  useEffect(() => {
    loadMovies();
  }, []);

  useEffect(() => {
    if (!activeMovie && !selectedMovieAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedMovieAction) setSelectedMovieAction(null);
        else setActiveMovie(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMovie, selectedMovieAction]);

  const genres = useMemo(
    () => [
      'All',
      'Free',
      'Premium',
      'Downloadable',
      'My List',
      ...Array.from(new Set(movies.map((m) => String(m.genre || 'Cinema')))),
    ],
    [movies]
  );

  const filtered = movies.filter((m) => {
    const tier = String(m.access_tier || 'free').toLowerCase();
    const mode = String(m.action_mode || 'both').toLowerCase();
    const gOk =
      genre === 'All'
        ? true
        : genre === 'Free'
        ? tier !== 'premium'
        : genre === 'Premium'
        ? tier === 'premium'
        : genre === 'Downloadable'
        ? mode !== 'watch'
        : genre === 'My List'
        ? watchlist.includes(m.id)
        : m.genre === genre;
    const qOk = !search.trim() || String(m.title || '').toLowerCase().includes(search.toLowerCase());
    return gOk && qOk;
  });

  const toggleWatchlist = (id: number) => {
    setWatchlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const getMovieActionMode = (mv: any): 'both' | 'watch' | 'download' => {
    const raw = String(mv?.action_mode || 'both').toLowerCase();
    if (raw === 'watch' || raw === 'download') return raw;
    return 'both';
  };

  const getMovieDownloadHref = (mv: any): string => {
    const mode = getMovieActionMode(mv);
    if (mode === 'watch') return '';
    const candidate = String(mv?.download_url || mv?.stream_url || '').trim();
    return isSafeDownloadHref(candidate) ? candidate : '';
  };

  const netflixRed = '#E50914';

  const renderMovieCard = (mv: any) => {
    const saved = watchlist.includes(mv.id);
    const isPremium = String(mv.access_tier || 'free').toLowerCase() === 'premium';
    const isCurrent = activeMovie?.id === mv.id;
    const poster = isSafeDownloadHref(mv.image_url)
      ? mv.image_url
      : '/src/assets/images/it_movies_cinema_hub_1797415679399.jpg';

    return (
      <article
        key={mv.id}
        onClick={() => setSelectedMovieAction(mv)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setSelectedMovieAction(mv);
          }
        }}
        style={isCurrent ? { borderColor: netflixRed } : undefined}
        className={`group rounded-2xl overflow-hidden bg-[#121218] border transition-all flex flex-col cursor-pointer shadow-sm ${
          isCurrent ? 'ring-2 ring-red-500/70' : 'border-white/10 hover:border-red-500/80'
        }`}
      >
        <div className="relative aspect-[3/4] bg-black overflow-hidden">
          <img
            src={poster}
            alt={mv.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/35" />

          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide ${
                isPremium ? 'bg-amber-400 text-black' : 'bg-emerald-400 text-black'
              }`}
            >
              {isPremium && <Crown className="w-2.5 h-2.5" />}
              <span>{isPremium ? 'PREMIUM' : 'FREE'}</span>
            </span>
            <span className="px-2 py-0.5 rounded bg-black/75 text-amber-300 text-[10px] font-bold inline-flex items-center gap-1">
              <Star className="w-2.5 h-2.5 fill-amber-400" />
              {mv.rating || '4.8'}
            </span>
          </div>

          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-1.5">
            <span className="text-xs font-semibold text-white/95 truncate">{mv.genre}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleWatchlist(mv.id);
              }}
              aria-label="Save to My List"
              className="p-1.5 rounded-lg bg-black/60 text-white hover:text-amber-300 cursor-pointer shrink-0"
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>
          </div>
        </div>

        <div className="p-3.5 space-y-1">
          <h4 className="text-sm sm:text-base font-bold text-white line-clamp-1">{mv.title}</h4>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <span>{mv.year}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{mv.duration}</span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="rounded-3xl overflow-hidden bg-[#0B0B0D] text-white border border-neutral-800 shadow-2xl">
      {/* Netflix-Style Top Navigation Bar */}
      <div className="px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B0B0D]/95">
        <div className="flex items-center gap-3">
          <span
            style={{ color: netflixRed }}
            className="text-xl sm:text-2xl font-black tracking-tight whitespace-nowrap"
          >
            ELARAFLIX
          </span>
          <span className="text-xs font-semibold text-slate-400">Movies &amp; Cinema</span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search ?? ''}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={language === 'sw' ? 'Tafuta filamu...' : 'Search titles...'}
            className="pl-8 pr-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-400 w-48 sm:w-64 focus:outline-none focus:border-red-500"
          />
        </div>
      </div>

      <div className="p-5 sm:p-7 space-y-6">
        {/* Large Landscape Billboard: Movie Title ONLY (Zero paragraphs / zero text clutter) */}
        <BigLandscapeBillboard
          slides={movies.map((mv) => ({
            id: mv.id,
            title: mv.title,
            image: isSafeDownloadHref(mv.image_url)
              ? mv.image_url
              : '/src/assets/images/it_movies_cinema_hub_1797415679399.jpg',
            badge: String(mv.access_tier || 'free').toUpperCase(),
            badgeColor: String(mv.access_tier || 'free').toLowerCase() === 'premium' ? 'amber' : 'red',
            raw: mv,
          }))}
          onSelectSlide={(mv) => setSelectedMovieAction(mv)}
          accentColor={netflixRed}
        />

        {/* Horizontal Category Rail (Left-to-Right Scrollable) */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 pt-2 border-t border-white/10"
          style={{ scrollbarWidth: 'none' }}
        >
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => {
                setGenre(g);
                catalogCardsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }}
              style={genre === g ? { backgroundColor: netflixRed, color: '#fff' } : undefined}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                genre === g ? 'shadow-sm' : 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Larger Clean Portrait Movie Cards (No direct download/watch buttons on cards) */}
        <div ref={catalogCardsRef} className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm sm:text-base font-extrabold text-white">
                {genre === 'All'
                  ? language === 'sw'
                    ? 'Filamu Zote za ELARAFLIX'
                    : 'All ELARAFLIX Movies'
                  : genre}
              </h4>
              <p className="text-xs text-slate-400">
                {language === 'sw'
                  ? 'Bofya kadi ya movie kufungua chaguo la Kutazama au Kudownload.'
                  : 'Tap any movie card to open Watch or Download options.'}
              </p>
            </div>
            <span className="text-xs text-slate-400 tabular-nums">{filtered.length} movies</span>
          </div>

          {loadingMovies ? (
            <div className="py-10 text-center text-xs text-slate-400">Inapakia filamu...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
              Hakuna filamu iliyopatikana kwa kategoria hii.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {filtered.map((mv) => renderMovieCard(mv))}
            </div>
          )}
        </div>
      </div>

      {/* MOVIE OPTIONS MODAL (Appears ONLY when clicking a Movie card or scrolling slide) */}
      {selectedMovieAction && (() => {
        const mode = getMovieActionMode(selectedMovieAction);
        const canWatch = mode !== 'download';
        const dlHref = getMovieDownloadHref(selectedMovieAction);
        const canDownload = mode !== 'watch' && Boolean(dlHref);
        const isPremium = String(selectedMovieAction.access_tier || 'free').toLowerCase() === 'premium';
        const saved = watchlist.includes(selectedMovieAction.id);
        const poster = isSafeDownloadHref(selectedMovieAction.image_url)
          ? selectedMovieAction.image_url
          : '/src/assets/images/it_movies_cinema_hub_1797415679399.jpg';

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedMovieAction.title}
            onClick={() => setSelectedMovieAction(null)}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-3xl overflow-hidden bg-[#121218] border border-white/15 text-white shadow-2xl"
            >
              <div className="relative aspect-[16/9] bg-black overflow-hidden">
                <img
                  src={poster}
                  alt={selectedMovieAction.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-black/40 to-transparent" />
                <button
                  type="button"
                  onClick={() => setSelectedMovieAction(null)}
                  aria-label="Close movie options"
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/75 text-white hover:bg-black flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-3 left-5 right-5 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        isPremium ? 'bg-amber-400 text-black' : 'bg-emerald-400 text-black'
                      }`}
                    >
                      {isPremium ? 'PREMIUM' : 'FREE'}
                    </span>
                    <span className="text-slate-200">{selectedMovieAction.genre}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-200">{selectedMovieAction.year}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-200">{selectedMovieAction.duration}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      {selectedMovieAction.rating || '4.8'}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white">{selectedMovieAction.title}</h3>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {language === 'sw'
                    ? selectedMovieAction.synopsis_sw || selectedMovieAction.synopsis_en
                    : selectedMovieAction.synopsis_en || selectedMovieAction.synopsis_sw}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  {canWatch && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMovie(selectedMovieAction);
                        setSelectedMovieAction(null);
                      }}
                      style={{ backgroundColor: netflixRed }}
                      className="flex-1 min-w-[150px] min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-extrabold hover:opacity-95 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>{language === 'sw' ? 'Tazama Movie' : 'Watch Movie'}</span>
                    </button>
                  )}
                  {canDownload && (
                    <a
                      href={dlHref}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-w-[150px] min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs sm:text-sm font-extrabold cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{language === 'sw' ? 'Download Movie' : 'Download Movie'}</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleWatchlist(selectedMovieAction.id)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-amber-400 text-amber-400' : ''}`} />
                    <span>{saved ? 'Saved' : 'My List'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* DEDICATED INNER ELARAFLIX STREAMING VIEW (Fixed Compact Top Video + Horizontal Categories + Larger Portrait Cards Below) */}
      {activeMovie && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ELARAFLIX Cinema Stream"
          className="fixed inset-0 z-50 bg-[#07070A] text-white flex flex-col overflow-hidden"
        >
          {/* Compact 3-Zone Top Header Bar */}
          <header className="h-14 shrink-0 px-4 sm:px-6 border-b border-white/10 bg-[#0D0D12] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setActiveMovie(null)}
              className="inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{language === 'sw' ? 'Rudi' : 'Back'}</span>
            </button>

            <div className="font-display text-base sm:text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0 flex items-center gap-2">
              <Film className="w-5 h-5 text-red-500" />
              <span style={{ color: netflixRed }}>ELARAFLIX</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {getMovieDownloadHref(activeMovie) ? (
                <a
                  href={getMovieDownloadHref(activeMovie)}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleWatchlist(activeMovie.id)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bookmark className={`w-3.5 h-3.5 ${watchlist.includes(activeMovie.id) ? 'fill-white' : ''}`} />
                  <span>{watchlist.includes(activeMovie.id) ? 'Saved' : 'My List'}</span>
                </button>
              )}
            </div>
          </header>

          {/* FIXED COMPACT TOP MOVIE PLAYER STAGE */}
          <div className="shrink-0 bg-black border-b border-white/10">
            <div className="max-w-5xl mx-auto w-full">
              <LiveStreamPlayer
                src={
                  isSafeDownloadHref(activeMovie.stream_url)
                    ? activeMovie.stream_url
                    : 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
                }
                streamType={activeMovie.stream_type || 'mp4'}
                poster={
                  isSafeDownloadHref(activeMovie.image_url)
                    ? activeMovie.image_url
                    : '/src/assets/images/it_movies_cinema_hub_1797415679399.jpg'
                }
                title={activeMovie.title}
                subtitle={`${activeMovie.genre} · ${activeMovie.year} · ${activeMovie.duration}`}
                badgeText="ELARAFLIX · STREAM"
                accessTier={activeMovie.access_tier || 'free'}
                downloadHref={getMovieDownloadHref(activeMovie)}
                accentColor={netflixRed}
                compact
                autoPlay
              />
            </div>
          </div>

          {/* HORIZONTAL CATEGORY SCROLL RAIL BELOW PLAYER */}
          <div className="shrink-0 bg-[#0D0D12] border-b border-white/10">
            <div
              className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto"
              style={{ scrollbarWidth: 'none' }}
            >
              {genres.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGenre(g);
                    playerCardsRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  style={genre === g ? { backgroundColor: netflixRed, color: '#fff' } : undefined}
                  className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    genre === g ? 'shadow-sm' : 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {g === 'Premium' && <Crown className="w-3.5 h-3.5 text-amber-300" />}
                  <span>{g}</span>
                </button>
              ))}
            </div>
          </div>

          {/* SCROLLABLE LARGER PORTRAIT MOVIE CARDS BELOW */}
          <div ref={playerCardsRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 bg-[#07070A]">
            <div className="max-w-7xl mx-auto space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-200">
                  {genre === 'All' ? 'Filamu Zote (Bofya kadi kufungua chaguo)' : `${genre} Movies`}
                </h4>
                <span className="text-xs text-slate-400 tabular-nums">{filtered.length} movies</span>
              </div>

              {filtered.length === 0 ? (
                <div className="py-10 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
                  Hakuna filamu kwenye kategoria hii.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 pb-8">
                  {filtered.map((mv) => renderMovieCard(mv))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ----------------------------------------------------------------------------
// 5. GAMEZ ZONE (Fixed Vertical Downloadable Games + PC/Android Categories + Arcade)
// ----------------------------------------------------------------------------
const MEMORY_SYMBOLS = ['CPU', 'BOT', 'API', 'SQL', 'RAM', 'NET', 'GIT', 'SSH'];

function createShuffledDeck() {
  const arr = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const isSafeDownloadHref = (raw: string) => {
  const s = String(raw || '').trim();
  return /^https?:\/\//i.test(s) || s.startsWith('/');
};

const GamezZonePanel: React.FC<{ language: string; accentColor: string }> = ({ language, accentColor }) => {
  const [sectionTab, setSectionTab] = useState<'download' | 'arcade'>('download');
  const [gameCategory, setGameCategory] = useState('All');
  const [gameSearch, setGameSearch] = useState('');
  const [selectedGame, setSelectedGame] = useState<any | null>(null);
  const [gameTab, setGameTab] = useState<'memory' | 'math' | 'xo'>('memory');
  const [downloadGames, setDownloadGames] = useState<any[]>([]);
  const [loadingGames, setLoadingGames] = useState(true);

  const loadGames = () => {
    setLoadingGames(true);
    apiRequest<{ games: any[] }>('/api/it-services/games')
      .then((res) => setDownloadGames(res.games || []))
      .catch(() => {})
      .finally(() => setLoadingGames(false));
  };

  useEffect(() => {
    loadGames();
  }, []);

  useEffect(() => {
    if (!selectedGame) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedGame(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedGame]);

  const handleTrackDownload = (gameId: number) => {
    apiRequest<{ game?: { downloads_count: number } }>(`/api/it-services/games/${gameId}/download`, {
      method: 'POST',
    })
      .then((res) => {
        if (res?.game) {
          setDownloadGames((prev) =>
            prev.map((g) => (g.id === gameId ? { ...g, downloads_count: res.game!.downloads_count } : g))
          );
          setSelectedGame((cur: any) =>
            cur && cur.id === gameId ? { ...cur, downloads_count: res.game!.downloads_count } : cur
          );
        }
      })
      .catch(() => {});
  };

  // Memory Game state
  const [deck, setDeck] = useState<string[]>(() => createShuffledDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  const flipCard = (idx: number) => {
    if (flipped.length >= 2 || flipped.includes(idx) || matched.includes(idx)) return;
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);
    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      if (deck[a] === deck[b]) {
        setMatched((prev) => [...prev, a, b]);
        setFlipped([]);
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  const resetMemory = () => {
    setDeck(createShuffledDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
  };

  // Math Blitz state
  const makeQuestion = () => {
    const a = 3 + Math.floor(Math.random() * 18);
    const b = 2 + Math.floor(Math.random() * 14);
    const ans = a + b;
    const opts = Array.from(new Set([ans, ans + 2, Math.max(1, ans - 3), ans + 5])).sort(
      () => Math.random() - 0.5
    );
    return { text: `${a} + ${b} = ?`, ans, opts };
  };
  const [mathQ, setMathQ] = useState(() => makeQuestion());
  const [mathScore, setMathScore] = useState(0);
  const [mathStreak, setMathStreak] = useState(0);

  const answerMath = (val: number) => {
    if (val === mathQ.ans) {
      setMathScore((s) => s + 10);
      setMathStreak((st) => st + 1);
    } else {
      setMathStreak(0);
    }
    setMathQ(makeQuestion());
  };

  // Tic-Tac-Toe state
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const checkWinner = (b: (string | null)[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ];
    for (const [x, y, z] of lines) {
      if (b[x] && b[x] === b[y] && b[x] === b[z]) return b[x];
    }
    return b.every(Boolean) ? 'DRAW' : null;
  };
  const xoWinner = checkWinner(board);

  const playXo = (idx: number) => {
    if (board[idx] || xoWinner) return;
    const next = [...board];
    next[idx] = 'X';
    if (!checkWinner(next)) {
      const empties = next.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
      if (empties.length > 0) {
        const pick = empties[Math.floor(Math.random() * empties.length)];
        next[pick] = 'O';
      }
    }
    setBoard(next);
  };

  const platformCategories = ['All', 'Android APK', 'PC', 'PPSSPP / ISO', 'Console / Web'];
  const filteredGames = downloadGames.filter((gm) => {
    const plat = String(gm.platform || '').toLowerCase();
    const catOk =
      gameCategory === 'All'
        ? true
        : gameCategory === 'Android APK'
        ? plat.includes('android') || plat.includes('apk')
        : gameCategory === 'PC'
        ? plat.includes('pc') || plat.includes('windows')
        : gameCategory === 'PPSSPP / ISO'
        ? plat.includes('ppsspp') || plat.includes('iso')
        : plat.includes('console') || plat.includes('web') || plat.includes('playstation');
    const q = gameSearch.trim().toLowerCase();
    const qOk =
      !q ||
      String(gm.title || '').toLowerCase().includes(q) ||
      String(gm.bio || '').toLowerCase().includes(q) ||
      plat.includes(q);
    return catOk && qOk;
  });

  return (
    <div className="rounded-3xl overflow-hidden bg-[#0A0E17] text-white border border-slate-800 shadow-2xl">
      {/* ELARA STORE GAME Top Storefront Bar */}
      <div className="px-5 sm:px-7 py-4 border-b border-white/10 bg-[#0E1422] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-emerald-500 text-black flex items-center justify-center shadow-md shrink-0">
            <Gamepad2 className="w-6 h-6" />
          </span>
          <div>
            <h3 className="text-lg sm:text-xl font-black tracking-tight text-white">
              ELARA STORE GAME
            </h3>
            <p className="text-xs text-slate-400">
              {language === 'sw'
                ? 'Duka Rasmi la Magemu ya Android APK, PC & PPSSPP · Bofya Kadi Kupakua'
                : 'Official Game Store for Android APK, PC & PPSSPP · Tap Any Card to Download'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={gameSearch ?? ''}
              onChange={(e) => setGameSearch(e.target.value)}
              placeholder={language === 'sw' ? 'Tafuta game...' : 'Search games...'}
              className="pl-8 pr-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-400 w-44 sm:w-56 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/50 border border-white/10">
            <button
              type="button"
              onClick={() => setSectionTab('download')}
              style={sectionTab === 'download' ? { backgroundColor: '#10B981', color: '#000' } : undefined}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                sectionTab === 'download' ? '' : 'text-slate-300 hover:text-white'
              }`}
            >
              {language === 'sw' ? `Store (${downloadGames.length})` : `Store (${downloadGames.length})`}
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('arcade')}
              style={sectionTab === 'arcade' ? { backgroundColor: accentColor, color: '#fff' } : undefined}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                sectionTab === 'arcade' ? '' : 'text-slate-300 hover:text-white'
              }`}
            >
              {language === 'sw' ? 'Cheza Hapa' : 'Web Arcade'}
            </button>
          </div>
        </div>
      </div>

      {sectionTab === 'download' && (
        <div className="p-5 sm:p-7 space-y-6">
          {/* Large Landscape Billboard: Game Title ONLY (Zero paragraphs / zero text clutter) */}
          <BigLandscapeBillboard
            slides={downloadGames.map((gm) => ({
              id: gm.id,
              title: gm.title,
              image: isSafeDownloadHref(gm.image_url)
                ? gm.image_url
                : '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg',
              badge: String(gm.platform || 'GAME').toUpperCase(),
              badgeColor: 'emerald',
              raw: gm,
            }))}
            onSelectSlide={(gm) => setSelectedGame(gm)}
            accentColor="#10B981"
          />

          {/* Horizontal Category Filter Rail */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 pt-2 border-t border-white/10"
            style={{ scrollbarWidth: 'none' }}
          >
            {platformCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setGameCategory(cat)}
                style={gameCategory === cat ? { backgroundColor: '#10B981', color: '#000' } : undefined}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  gameCategory === cat
                    ? 'shadow-sm'
                    : 'bg-white/10 text-slate-300 hover:bg-white/15 hover:text-white'
                }`}
              >
                {cat === 'All' ? (language === 'sw' ? 'Magemu Yote' : 'All Games') : cat}
              </button>
            ))}
          </div>

          {/* Store Catalog Grid (Larger Clean Store Cards without inline download buttons) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm sm:text-base font-extrabold text-white">
                  {gameCategory === 'All'
                    ? language === 'sw'
                      ? 'Magemu Yote Kwenye Store'
                      : 'All Store Games'
                    : gameCategory}
                </h4>
                <p className="text-xs text-slate-400">
                  {language === 'sw'
                    ? 'Bofya kadi ya mchezo wowote kuona BIO yake kamili na chaguo la kudownload.'
                    : 'Tap any game card to view full details and direct download.'}
                </p>
              </div>
              <span className="text-xs text-slate-400 tabular-nums">{filteredGames.length} games</span>
            </div>

            {loadingGames ? (
              <div className="py-10 text-center text-xs text-slate-400">
                {language === 'sw' ? 'Inapakia ELARA STORE GAME...' : 'Loading store catalog...'}
              </div>
            ) : filteredGames.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
                {language === 'sw'
                  ? 'Hakuna game iliyopatikana kwenye kategoria hii.'
                  : 'No games found in this category.'}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {filteredGames.map((gm) => {
                  const safeImg = isSafeDownloadHref(gm.image_url)
                    ? gm.image_url
                    : '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg';
                  return (
                    <article
                      key={gm.id}
                      onClick={() => setSelectedGame(gm)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedGame(gm);
                        }
                      }}
                      className="group rounded-2xl overflow-hidden bg-[#111726] border border-white/10 hover:border-emerald-400 transition-all flex flex-col cursor-pointer shadow-sm"
                    >
                      <div className="relative aspect-[3/4] bg-black overflow-hidden">
                        <img
                          src={safeImg}
                          alt={gm.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/35" />

                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-md bg-emerald-400 text-black text-[10px] font-extrabold">
                            {gm.platform || 'Game'}
                          </span>
                          {gm.file_size && (
                            <span className="px-2 py-0.5 rounded bg-black/75 text-slate-100 text-[10px] font-bold tabular-nums">
                              {gm.file_size}
                            </span>
                          )}
                        </div>

                        <div className="absolute bottom-3 left-3 right-3 text-xs text-slate-200 font-semibold tabular-nums">
                          {Number(gm.downloads_count || 0).toLocaleString()} downloads
                        </div>
                      </div>

                      <div className="p-3.5 space-y-1">
                        <h5 className="text-sm sm:text-base font-extrabold text-white line-clamp-1">
                          {gm.title}
                        </h5>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          {gm.bio || (language === 'sw' ? 'Bofya kuona maelezo na kupakua.' : 'Tap for details & download.')}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ELARA STORE GAME DETAIL & DOWNLOAD MODAL (Reveals Download option when clicking a Game card) */}
      {selectedGame && (() => {
        const safeImg = isSafeDownloadHref(selectedGame.image_url)
          ? selectedGame.image_url
          : '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg';
        const safeDownload = isSafeDownloadHref(selectedGame.download_url) ? selectedGame.download_url : '#';

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedGame.title}
            onClick={() => setSelectedGame(null)}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-3xl overflow-hidden bg-[#111726] border border-white/15 text-white shadow-2xl"
            >
              <div className="relative aspect-[16/9] bg-black overflow-hidden">
                <img
                  src={safeImg}
                  alt={selectedGame.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111726] via-black/40 to-transparent" />
                <button
                  type="button"
                  onClick={() => setSelectedGame(null)}
                  aria-label="Close game dialog"
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/75 text-white hover:bg-black flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="absolute bottom-3 left-5 right-5 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="px-2 py-0.5 rounded bg-emerald-400 text-black text-[10px] font-extrabold">
                      {selectedGame.platform || 'Game'}
                    </span>
                    {selectedGame.file_size && (
                      <span className="text-slate-200 tabular-nums">{selectedGame.file_size}</span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-200 tabular-nums">
                      {Number(selectedGame.downloads_count || 0).toLocaleString()} downloads
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white">{selectedGame.title}</h3>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-emerald-400">
                    {language === 'sw' ? 'Bio & Maelezo ya Mchezo' : 'About this Game'}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {selectedGame.bio ||
                      (language === 'sw'
                        ? 'Mchezo kamili upo tayari kwa kupakua moja kwa moja kwenye kifaa chako.'
                        : 'Full game package ready for direct download.')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={safeDownload}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleTrackDownload(selectedGame.id)}
                    className="flex-1 min-w-[180px] min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{language === 'sw' ? 'Download Game Direct' : 'Download Direct'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedGame(null)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    {language === 'sw' ? 'Funga' : 'Close'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {sectionTab === 'arcade' && (
        <div className="p-5 sm:p-7 space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'memory', label: 'Code Memory' },
              { id: 'math', label: 'Speed Math' },
              { id: 'xo', label: 'XO vs Bot' },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGameTab(g.id as any)}
                style={gameTab === g.id ? { backgroundColor: accentColor } : undefined}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  gameTab === g.id ? 'text-white' : 'bg-slate-100 dark:bg-[#0F0F0F] text-slate-700 dark:text-slate-200'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

      {gameTab === 'memory' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
              Code Memory Match · <span className="font-mono tabular-nums">{moves} moves</span> ·{' '}
              <span className="font-mono tabular-nums">{matched.length / 2}/8 pairs</span>
            </div>
            <button
              type="button"
              onClick={resetMemory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto">
            {deck.map((symbol, idx) => {
              const revealed = flipped.includes(idx) || matched.includes(idx);
              return (
                <button
                  key={`${symbol}-${idx}`}
                  type="button"
                  onClick={() => flipCard(idx)}
                  style={revealed ? { borderColor: accentColor } : undefined}
                  className={`h-16 rounded-xl border font-mono text-sm font-bold transition-all cursor-pointer ${
                    matched.includes(idx)
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : revealed
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 dark:bg-[#0F0F0F] border-slate-200 dark:border-neutral-800 text-slate-400 hover:border-slate-400'
                  }`}
                >
                  {revealed ? symbol : '?'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {gameTab === 'math' && (
        <div className="max-w-md mx-auto text-center space-y-4 py-3">
          <div className="flex items-center justify-center gap-6 text-xs font-mono tabular-nums text-slate-500">
            <span>Score: <strong className="text-[#0A0A0A] dark:text-white">{mathScore}</strong></span>
            <span>Streak: <strong className="text-emerald-600">{mathStreak}x</strong></span>
          </div>
          <div className="text-3xl font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white py-3">
            {mathQ.text}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {mathQ.opts.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => answerMath(opt)}
                className="py-3 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 hover:border-[var(--brand-accent)] font-mono text-lg font-bold text-[#0A0A0A] dark:text-white cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {gameTab === 'xo' && (
        <div className="max-w-xs mx-auto text-center space-y-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>
              {xoWinner
                ? xoWinner === 'DRAW'
                  ? language === 'sw'
                    ? 'Sare! Jaribu tena.'
                    : 'Draw! Play again.'
                  : `${xoWinner} Wins!`
                : language === 'sw'
                ? 'Zamu yako (X)'
                : 'Your turn (X)'}
            </span>
            <button
              type="button"
              onClick={() => setBoard(Array(9).fill(null))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs cursor-pointer"
            >
              Reset
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {board.map((cell, i) => (
              <button
                key={i}
                type="button"
                onClick={() => playXo(i)}
                className="h-20 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 text-2xl font-extrabold text-[#0A0A0A] dark:text-white cursor-pointer"
              >
                {cell || ''}
              </button>
            ))}
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  );
};

// ----------------------------------------------------------------------------
// 6. TIPS BETTING (Match Analytics & Odds Calculator)
// ----------------------------------------------------------------------------
const MATCH_INSIGHTS = [
  { match: 'Simba SC vs Azam FC', league: 'NBC Premier League', tip: 'Over 1.5 Goals', odds: 1.48, confidence: 84 },
  { match: 'Yanga SC vs Coastal Union', league: 'NBC Premier League', tip: 'Home Win (1)', odds: 1.35, confidence: 88 },
  { match: 'Arsenal vs Chelsea', league: 'Premier League', tip: 'Both Teams Score (GG)', odds: 1.72, confidence: 76 },
  { match: 'Real Madrid vs Sevilla', league: 'La Liga', tip: 'Home Win & Over 1.5', odds: 1.58, confidence: 81 },
];

const TipsBettingPanel: React.FC<{ language: string; accentColor: string }> = ({ language, accentColor }) => {
  const [stake, setStake] = useState(5000);
  const [selectedSlip, setSelectedSlip] = useState<number[]>([0, 1]);

  const togglePick = (idx: number) => {
    setSelectedSlip((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  };

  const totalOdds = selectedSlip.reduce((acc, idx) => acc * (MATCH_INSIGHTS[idx]?.odds || 1), 1);
  const potentialReturn = Math.round(stake * totalOdds);

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white bg-amber-600">
            <Trophy className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Tips Betting & Uchambuzi wa Odds' : 'Match Tips & Odds Analytics'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'sw'
                ? 'Takwimu za mechi za leo na kikokotoo cha odds (18+ Responsible Play).'
                : 'Daily statistical match picks and combined odds calculator (18+ Educational Analytics).'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-2.5">
          {MATCH_INSIGHTS.map((m, idx) => {
            const picked = selectedSlip.includes(idx);
            return (
              <button
                key={m.match}
                type="button"
                onClick={() => togglePick(idx)}
                style={picked ? { borderColor: accentColor } : undefined}
                className={`w-full text-left p-4 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                  picked
                    ? 'bg-slate-50 dark:bg-[#1A1A1A]'
                    : 'bg-white dark:bg-[#0F0F0F] border-slate-200 dark:border-neutral-800'
                }`}
              >
                <div>
                  <div className="text-[11px] text-slate-500">{m.league}</div>
                  <div className="text-sm font-bold text-[#0A0A0A] dark:text-white mt-0.5">{m.match}</div>
                  <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                    Pick: {m.tip} · Confidence {m.confidence}%
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold font-mono tabular-nums" style={{ color: accentColor }}>
                    {m.odds.toFixed(2)}
                  </div>
                  <div className="text-[10px] text-slate-400">{picked ? 'Selected' : 'Add'}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-4">
          <h4 className="text-sm font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw' ? 'Kikokotoo cha Odds & Stake' : 'Odds & Payout Calculator'}
          </h4>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Stake (TZS)</label>
            <input
              type="number"
              min={500}
              step={500}
              value={stake}
              onChange={(e) => setStake(Math.max(100, Number(e.target.value) || 0))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-sm font-mono tabular-nums"
            />
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-neutral-800 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Selections</span>
              <span className="font-mono tabular-nums font-bold">{selectedSlip.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Odds</span>
              <span className="font-mono tabular-nums font-bold">{totalOdds.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-slate-200 dark:border-neutral-800">
              <span className="font-bold text-[#0A0A0A] dark:text-white">Estimated Return</span>
              <span className="font-mono tabular-nums font-extrabold" style={{ color: accentColor }}>
                TZS {potentialReturn.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// 7. PAYMENT LINK GENERATOR
// ----------------------------------------------------------------------------
const PaymentLinkPanel: React.FC<{
  language: string;
  accentColor: string;
  orders: any[];
  onSubmitOrder: (p: any) => Promise<any>;
  onDeleteOrder: (id: number) => Promise<void>;
  onToast: (msg: string) => void;
  copyText: (t: string, id: string) => void;
  copiedId: string;
}> = ({ language, accentColor, orders, onSubmitOrder, onDeleteOrder, onToast, copyText, copiedId }) => {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(10000);
  const [network, setNetwork] = useState('M-Pesa');
  const [phone, setPhone] = useState('');
  const [previewOrder, setPreviewOrder] = useState<any | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !phone.trim()) return;
    const order = await onSubmitOrder({
      service_category: 'payment_link',
      service_name: title.trim(),
      target_input: `${network}: ${phone.trim()}`,
      quantity: 1,
      price_tzs: amount,
      details: { network, phone: phone.trim() },
    });
    if (order) {
      setTitle('');
      setPreviewOrder(order);
      onToast(
        language === 'sw'
          ? `Payment Link (${order.reference_code}) imeundwa!`
          : `Payment link ${order.reference_code} ready!`
      );
    }
  };

  const makeUrl = (refCode: string) => `${window.location.origin}/?pay=${encodeURIComponent(refCode)}`;

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white bg-emerald-600">
          <CreditCard className="w-5 h-5" />
        </span>
        <div>
          <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw' ? 'Payment Link Generator' : 'Payment Link Generator'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            M-Pesa · Mixx by Yas · Airtel Money · HaloPesa · QR Checkout
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleGenerate} className="lg:col-span-5 space-y-3.5">
          <input
            type="text"
            required
            value={title ?? ''}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={language === 'sw' ? 'Sababu ya Malipo (mfano: Huduma ya Website)' : 'Payment Title (e.g. Web Design Fee)'}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={network ?? 'M-Pesa'}
              onChange={(e) => setNetwork(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            >
              <option value="M-Pesa">M-Pesa</option>
              <option value="Mixx by Yas">Mixx by Yas</option>
              <option value="Airtel Money">Airtel Money</option>
              <option value="HaloPesa">HaloPesa</option>
              <option value="Card / Bank">Card / Bank</option>
            </select>
            <input
              type="number"
              min={500}
              required
              value={amount}
              onChange={(e) => setAmount(Math.max(100, Number(e.target.value) || 0))}
              placeholder="Amount (TZS)"
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm font-mono tabular-nums"
            />
          </div>
          <input
            type="text"
            required
            value={phone ?? ''}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={language === 'sw' ? 'Namba ya kupokea malipo (mfano 0755...)' : 'Receiving Phone / Account'}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl theme-accent-btn text-sm font-bold cursor-pointer">
            {language === 'sw' ? 'Tengeneza Payment Link' : 'Generate Payment Link'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {previewOrder && (
            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center gap-4">
              <MatrixPreviewSvg value={makeUrl(previewOrder.reference_code)} sizePx={96} />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {previewOrder.service_name} · TZS {Number(previewOrder.price_tzs).toLocaleString()}
                </div>
                <div className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate">
                  {makeUrl(previewOrder.reference_code)}
                </div>
                <button
                  type="button"
                  onClick={() => copyText(makeUrl(previewOrder.reference_code), 'pay-preview')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  {copiedId === 'pay-preview' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === 'pay-preview' ? 'Copied' : 'Copy Payment Link'}</span>
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0A0A0A] dark:text-white truncate">{ord.service_name}</div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {ord.target_input} · TZS {Number(ord.price_tzs).toLocaleString()} · {ord.reference_code}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText(makeUrl(ord.reference_code), `pay-${ord.id}`)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                  >
                    {copiedId === `pay-${ord.id}` ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteOrder(ord.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// 8. BOT FREE GET (Bot Builder + Interactive Sandbox)
// ----------------------------------------------------------------------------
const BOT_TEMPLATES = [
  { id: 'wa-study', name: 'WhatsApp Auto-Reply & Shop Bot', trigger: 'menu', reply: 'Karibu! Chagua 1: Huduma, 2: Bei, 3: Wasiliana nasi.' },
  { id: 'tg-group', name: 'Telegram Study & Exam Moderator Bot', trigger: '/exam', reply: 'Mitihani ya NECTA na vitabu vya PDF vinapatikana hapa: /notes /pdf' },
  { id: 'ig-dm', name: 'Instagram Auto-DM Responder', trigger: 'bei', reply: 'Asante kwa ujumbe! Tunakutumia orodha ya vifurushi vyetu hivi sasa.' },
];

const BotFreeGetPanel: React.FC<{
  language: string;
  accentColor: string;
  onSubmitOrder: (p: any) => Promise<any>;
  onToast: (msg: string) => void;
  copyText: (t: string, id: string) => void;
  copiedId: string;
}> = ({ language, accentColor, onSubmitOrder, onToast, copyText, copiedId }) => {
  const [tplId, setTplId] = useState(BOT_TEMPLATES[0].id);
  const [botName, setBotName] = useState('ElaraAssistantBot');
  const [triggerWord, setTriggerWord] = useState(BOT_TEMPLATES[0].trigger);
  const [replyText, setReplyText] = useState(BOT_TEMPLATES[0].reply);
  const [testInput, setTestInput] = useState('');
  const [chatLog, setChatLog] = useState<{ from: 'user' | 'bot'; text: string }[]>([]);

  const selectTemplate = (t: (typeof BOT_TEMPLATES)[number]) => {
    setTplId(t.id);
    setTriggerWord(t.trigger);
    setReplyText(t.reply);
  };

  const botConfigJson = JSON.stringify(
    {
      botName: botName || 'ElaraBot',
      template: tplId,
      rules: [{ match: triggerWord || 'hi', reply: replyText || 'Hello!' }],
      runtime: 'Node.js / Webhook',
    },
    null,
    2
  );

  const testBot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testInput.trim()) return;
    const userMsg = testInput.trim();
    const matched = userMsg.toLowerCase().includes(triggerWord.toLowerCase());
    const botReply = matched
      ? replyText
      : language === 'sw'
      ? `Bot (${botName}): Andika "${triggerWord}" ili kupata jibu la kiotomatiki.`
      : `Bot (${botName}): Type "${triggerWord}" to trigger auto-reply.`;
    setChatLog((prev) => [...prev, { from: 'user', text: userMsg }, { from: 'bot', text: botReply }]);
    setTestInput('');
  };

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="relative rounded-2xl overflow-hidden aspect-[21/7] min-h-[150px] bg-[#0A0A0A] border border-slate-200 dark:border-neutral-800">
        <img
          src="/src/assets/images/it_bots_automation_lab_1797415679569.jpg"
          alt="Bot Free Get Lab"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 text-white">
          <div className="text-xs font-mono text-indigo-300">WhatsApp · Telegram · Instagram · Free Config</div>
          <h3 className="text-xl sm:text-2xl font-extrabold">Bot Free Get Studio</h3>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {BOT_TEMPLATES.map((t) => {
          const brandName = t.id.startsWith('wa') ? 'WhatsApp' : t.id.startsWith('tg') ? 'Telegram' : 'Instagram';
          const brandBg = brandName === 'WhatsApp' ? '#25D366' : brandName === 'Telegram' ? '#0088CC' : '#E1306C';
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTemplate(t)}
              style={tplId === t.id ? { backgroundColor: brandBg, color: '#fff' } : undefined}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                tplId === t.id ? 'shadow-xs' : 'bg-slate-100 dark:bg-[#0F0F0F] text-slate-700 dark:text-slate-200'
              }`}
            >
              <SocialBrandIcon brand={brandName} className="w-4 h-4 shrink-0" />
              <span>{t.name}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-3">
          <input
            type="text"
            value={botName ?? ''}
            onChange={(e) => setBotName(e.target.value)}
            placeholder="Bot Name"
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <input
            type="text"
            value={triggerWord ?? ''}
            onChange={(e) => setTriggerWord(e.target.value)}
            placeholder="Trigger keyword (e.g. menu)"
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm font-mono"
          />
          <textarea
            rows={3}
            value={replyText ?? ''}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Auto reply message"
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyText(botConfigJson, 'bot-json')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              {copiedId === 'bot-json' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>Copy Bot JSON</span>
            </button>
            <button
              type="button"
              onClick={() => downloadTextAsFile(`${botName || 'bot'}-config.json`, botConfigJson)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Free Bot</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const o = await onSubmitOrder({
                  service_category: 'bot_free_get',
                  service_name: `Free Bot: ${botName}`,
                  target_input: triggerWord,
                  quantity: 1,
                  price_tzs: 0,
                  details: { tplId, replyText },
                });
                if (o) onToast(`Bot ${botName} (${o.reference_code}) imehifadhiwa bure!`);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Save Free Bot</span>
            </button>
          </div>
        </div>

        {/* Live Bot Tester */}
        <div className="lg:col-span-6 p-4 rounded-2xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 flex flex-col justify-between gap-3 min-h-[240px]">
          <div className="text-xs font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw' ? `Jaribu Bot (${botName}) Hapa` : `Live Bot Sandbox (${botName})`}
          </div>
          <div className="flex-1 space-y-2 max-h-48 overflow-y-auto">
            {chatLog.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                {language === 'sw'
                  ? `Andika "${triggerWord}" hapa chini kuona jinsi bot anavyojibu.`
                  : `Send "${triggerWord}" below to test your bot reply.`}
              </p>
            ) : (
              chatLog.map((c, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-xl text-xs max-w-[85%] ${
                    c.from === 'user'
                      ? 'ml-auto bg-slate-900 text-white'
                      : 'bg-white dark:bg-[#161616] border border-slate-200 dark:border-neutral-800 text-[#0A0A0A] dark:text-white'
                  }`}
                >
                  {c.text}
                </div>
              ))
            )}
          </div>
          <form onSubmit={testBot} className="flex gap-2">
            <input
              type="text"
              value={testInput ?? ''}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder={`Andika "${triggerWord}"...`}
              className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-xs"
            />
            <button type="submit" className="px-3.5 py-2 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// 9. GIFT TODAY (Real Daily Reward + Promo Codes)
// ----------------------------------------------------------------------------
const GiftTodayPanel: React.FC<{
  language: string;
  accentColor: string;
  user: any;
  token: string | null;
  gifts: any[];
  claimedToday: boolean;
  redeemedCodes: string[];
  onClaimed: (freshUser: any, gift: any, msg: string) => void;
  onLogin: () => void;
}> = ({ language, accentColor, user, token, gifts, claimedToday, redeemedCodes, onClaimed, onLogin }) => {
  const [promoCode, setPromoCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const claimDaily = async () => {
    if (!token) {
      onLogin();
      return;
    }
    setErr('');
    setBusy(true);
    try {
      const res = await apiRequest<{ user: any; gift: any; rewardLabel: string }>('/api/it-services/gift-claim', {
        method: 'POST',
        token,
        body: { mode: 'daily' },
      });
      onClaimed(res.user, res.gift, `Hongera! Umepata ${res.rewardLabel}`);
    } catch (e: any) {
      setErr(e.message || 'Imeshindikana kuchukua zawadi.');
    } finally {
      setBusy(false);
    }
  };

  const redeemPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      onLogin();
      return;
    }
    if (!promoCode.trim()) return;
    setErr('');
    setBusy(true);
    try {
      const res = await apiRequest<{ user: any; gift: any; rewardLabel: string }>('/api/it-services/gift-claim', {
        method: 'POST',
        token,
        body: { mode: 'promo', promo_code: promoCode.trim() },
      });
      setPromoCode('');
      onClaimed(res.user, res.gift, `Code imekubali! Umepata ${res.rewardLabel}`);
    } catch (e: any) {
      setErr(e.message || 'Code haijakubaliwa.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white bg-pink-600">
            <Gift className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Gift Today — Zawadi ya Kila Siku' : 'Gift Today — Daily Rewards'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'sw'
                ? 'Chukua Elara AI Coins za bure kila siku na uingize promo codes.'
                : 'Claim free daily Elara AI Coins and redeem special promo codes.'}
            </p>
          </div>
        </div>
        {user && (
          <div className="text-right">
            <div className="text-[11px] text-slate-500">Salio Lako la AI Coins</div>
            <div className="text-lg font-extrabold font-mono tabular-nums" style={{ color: accentColor }}>
              {Number(user.ai_coins || 0)} Coins
            </div>
          </div>
        )}
      </div>

      {err && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-4">
          <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw' ? 'Zawadi ya Leo (+3 AI Coins + 3 Mins)' : 'Daily Check-In Gift (+3 AI Coins)'}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {claimedToday
              ? language === 'sw'
                ? 'Tayari umechukua zawadi ya leo. Rudi kesho kuchukua tena!'
                : 'You have already claimed today’s gift. Come back tomorrow!'
              : language === 'sw'
              ? 'Bofya hapa chini kupokea coins zako za bure za leo papo hapo.'
              : 'Click below to instantly add today’s free Elara AI coins to your account.'}
          </p>
          <button
            type="button"
            disabled={claimedToday || busy}
            onClick={claimDaily}
            className="w-full py-3 rounded-xl theme-accent-btn text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {claimedToday
              ? language === 'sw'
                ? 'Umeshachukua Leo'
                : 'Claimed Today'
              : language === 'sw'
              ? 'Chukua Zawadi ya Leo'
              : 'Claim Today’s Gift'}
          </button>
        </div>

        <form
          onSubmit={redeemPromo}
          className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-3"
        >
          <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw' ? 'Tumia Promo Code ya Zawadi' : 'Redeem Gift Code'}
          </div>
          <div className="text-[11px] text-slate-500">
            Codes za sasa:{' '}
            {['ELARA2026', 'TECHFREE', 'BOOSTVIP'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setPromoCode(c)}
                className="mr-2 font-mono font-bold underline cursor-pointer"
                style={{ color: redeemedCodes.includes(c) ? '#94a3b8' : accentColor }}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={promoCode ?? ''}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="Weka code (mfano ELARA2026)"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-sm font-mono uppercase"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2.5 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer"
            >
              Redeem
            </button>
          </div>
        </form>
      </div>

      {gifts.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Recent Gifts Claimed</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {gifts.slice(0, 6).map((g) => (
              <div
                key={g.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 text-xs flex justify-between"
              >
                <span className="font-semibold text-[#0A0A0A] dark:text-white">{g.reward_label}</span>
                <span className="font-mono text-slate-400">{g.claim_date}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ----------------------------------------------------------------------------
// 10. IT TOOLS WORKBENCH (QR/Matrix, Password Gen, JSON/Base64, Unit Converter)
// ----------------------------------------------------------------------------
const ItToolsWorkbench: React.FC<{
  language: string;
  accentColor: string;
  copyText: (t: string, id: string) => void;
  copiedId: string;
}> = ({ language, accentColor, copyText, copiedId }) => {
  const [toolTab, setToolTab] = useState<'qr' | 'password' | 'json' | 'convert'>('qr');
  const [qrInput, setQrInput] = useState('https://elaralearn.ac.tz');
  const [passLen, setPassLen] = useState(14);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  const [generatedPass, setGeneratedPass] = useState('Elara#2026!Secure');
  const [jsonInput, setJsonInput] = useState('{"platform":"ELARA LEARN","module":"IT Tools","active":true}');
  const [jsonError, setJsonError] = useState('');
  const [mbValue, setMbValue] = useState(1024);

  const regenPassword = () => {
    const base = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const chars = includeSymbols ? base + '!@#$%^&*_-' : base;
    let out = '';
    for (let i = 0; i < passLen; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    setGeneratedPass(out);
  };

  const formatJson = () => {
    try {
      setJsonInput(JSON.stringify(JSON.parse(jsonInput), null, 2));
      setJsonError('');
    } catch (e: any) {
      setJsonError(e.message || 'Invalid JSON');
    }
  };

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white bg-teal-600">
            <Wrench className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">IT Tools Workbench</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              QR Matrix · Password Generator · JSON/Base64 · Storage Converter
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'qr', label: 'QR Matrix' },
            { id: 'password', label: 'Password Gen' },
            { id: 'json', label: 'JSON & Base64' },
            { id: 'convert', label: 'Data Units' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setToolTab(t.id as any)}
              style={toolTab === t.id ? { backgroundColor: accentColor, color: '#fff' } : undefined}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                toolTab === t.id ? '' : 'bg-slate-100 dark:bg-[#0F0F0F] text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {toolTab === 'qr' && (
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <MatrixPreviewSvg value={qrInput} sizePx={160} />
          <div className="flex-1 w-full space-y-3">
            <label className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Weka Link au Maandishi ya Kugeuza Kuwa Code' : 'Enter URL or Text'}
            </label>
            <input
              type="text"
              value={qrInput ?? ''}
              onChange={(e) => setQrInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
            <button
              type="button"
              onClick={() => copyText(qrInput, 'qr-val')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer"
            >
              {copiedId === 'qr-val' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'qr-val' ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>
        </div>
      )}

      {toolTab === 'password' && (
        <div className="max-w-lg space-y-4">
          <div className="flex items-center gap-2 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
            <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
            <code className="flex-1 font-mono text-sm text-[#0A0A0A] dark:text-white truncate">{generatedPass}</code>
            <button
              type="button"
              onClick={() => copyText(generatedPass, 'pwd')}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              {copiedId === 'pwd' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span>Length: <strong className="font-mono tabular-nums">{passLen}</strong></span>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSymbols}
                onChange={(e) => setIncludeSymbols(e.target.checked)}
              />
              <span>Symbols (!@#$)</span>
            </label>
          </div>
          <input
            type="range"
            min={8}
            max={32}
            value={passLen}
            onChange={(e) => setPassLen(Number(e.target.value))}
            className="w-full accent-[var(--brand-accent)]"
          />
          <button
            type="button"
            onClick={regenPassword}
            className="px-4 py-2.5 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer"
          >
            Generate New Strong Password
          </button>
        </div>
      )}

      {toolTab === 'json' && (
        <div className="space-y-3">
          {jsonError && <div className="text-xs text-red-600 font-mono">{jsonError}</div>}
          <textarea
            rows={6}
            value={jsonInput ?? ''}
            onChange={(e) => setJsonInput(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 font-mono text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={formatJson} className="px-3.5 py-2 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer">
              Format JSON
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  setJsonInput(btoa(unescape(encodeURIComponent(jsonInput))));
                  setJsonError('');
                } catch {
                  setJsonError('Base64 encode failed');
                }
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              Encode Base64
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  setJsonInput(decodeURIComponent(escape(atob(jsonInput.trim()))));
                  setJsonError('');
                } catch {
                  setJsonError('Invalid Base64 string');
                }
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              Decode Base64
            </button>
          </div>
        </div>
      )}

      {toolTab === 'convert' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Megabytes (MB)</label>
            <input
              type="number"
              min={0}
              value={mbValue}
              onChange={(e) => setMbValue(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 font-mono text-sm tabular-nums"
            />
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-1 text-xs font-mono tabular-nums">
            <div>KB: {(mbValue * 1024).toLocaleString()}</div>
            <div>GB: {(mbValue / 1024).toFixed(3)}</div>
            <div>TB: {(mbValue / (1024 * 1024)).toFixed(6)}</div>
          </div>
        </div>
      )}
    </div>
  );
};

// ----------------------------------------------------------------------------
// 11. QDL (Quick Direct Link & Resource Packs)
// ----------------------------------------------------------------------------
const QDL_PACKS = [
  {
    id: 'qdl-py',
    title: 'Python & FastAPI Quick Reference Pack',
    size: '42 KB',
    filename: 'python-fastapi-cheatsheet.txt',
    content: '# ELARA LEARN QDL - Python & FastAPI Cheat Sheet\n\npip install fastapi uvicorn\nuvicorn main:app --reload\n\n# List comprehension\nsquares = [x*x for x in range(10)]\n',
  },
  {
    id: 'qdl-linux',
    title: 'Linux Server & Terminal Commands Guide',
    size: '36 KB',
    filename: 'linux-commands-qdl.txt',
    content: '# ELARA LEARN QDL - Essential Linux Commands\n\nls -la\nss -tulpn\nsystemctl status nginx\ndf -h\ntail -f /var/log/syslog\n',
  },
  {
    id: 'qdl-git',
    title: 'Git & GitHub Team Workflow Starter',
    size: '28 KB',
    filename: 'git-workflow-qdl.txt',
    content: '# ELARA LEARN QDL - Git Workflow\ngit checkout -b feature/my-work\ngit add .\ngit commit -m "feat: update"\ngit push -u origin feature/my-work\n',
  },
  {
    id: 'qdl-sql',
    title: 'SQLite & PostgreSQL Queries Kit',
    size: '31 KB',
    filename: 'sql-queries-qdl.txt',
    content: '# ELARA LEARN QDL - SQL Queries Kit\nSELECT id, full_name FROM users WHERE status = \'active\';\nCREATE INDEX idx_users_email ON users(email);\n',
  },
];

const QdlHubPanel: React.FC<{
  language: string;
  accentColor: string;
  orders: any[];
  onSubmitOrder: (p: any) => Promise<any>;
  onToast: (msg: string) => void;
  copyText: (t: string, id: string) => void;
  copiedId: string;
}> = ({ language, accentColor, orders, onSubmitOrder, onToast, copyText, copiedId }) => {
  const [customUrl, setCustomUrl] = useState('');

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    const o = await onSubmitOrder({
      service_category: 'qdl',
      service_name: 'QDL Direct Link',
      target_input: customUrl.trim(),
      quantity: 1,
      price_tzs: 0,
    });
    if (o) {
      setCustomUrl('');
      onToast(`QDL Link ${o.reference_code} imehifadhiwa!`);
    }
  };

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white bg-orange-600">
          <DownloadCloud className="w-5 h-5" />
        </span>
        <div>
          <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">QDL — Quick Direct Links & Packs</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'sw'
              ? 'Pakua miongozo ya IT kwa haraka au hifadhi direct download links zako.'
              : 'Instant cheat-sheet downloads and saved quick direct links.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSaveLink} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="url"
          required
          value={customUrl ?? ''}
          onChange={(e) => setCustomUrl(e.target.value)}
          placeholder="https://example.com/file.zip"
          className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <button type="submit" className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer whitespace-nowrap">
          Save QDL Link
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {QDL_PACKS.map((pk) => (
          <div
            key={pk.id}
            className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate">{pk.title}</div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                {pk.filename} · {pk.size}
              </div>
            </div>
            <button
              type="button"
              onClick={() => downloadTextAsFile(pk.filename, pk.content)}
              style={{ backgroundColor: accentColor }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Get</span>
            </button>
          </div>
        ))}
      </div>

      {orders.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-500">Saved QDL Links</div>
          {orders.map((o) => (
            <div
              key={o.id}
              className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3 text-xs"
            >
              <span className="truncate font-mono">{o.target_input}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copyText(o.target_input, `qdl-${o.id}`)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-neutral-700 cursor-pointer"
                >
                  {copiedId === `qdl-${o.id}` ? 'Copied' : 'Copy'}
                </button>
                {/^https?:\/\//i.test(o.target_input) && (
                  <a
                    href={o.target_input}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 text-slate-500 hover:text-[#0A0A0A] dark:hover:text-white"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ----------------------------------------------------------------------------
// 12. DOMAIN & HOSTING CHECKER (NEW)
// ----------------------------------------------------------------------------
const DomainHostingPanel: React.FC<{
  language: string;
  accentColor: string;
  orders: any[];
  onSubmitOrder: (p: any) => Promise<any>;
  onToast: (msg: string) => void;
}> = ({ language, accentColor, onSubmitOrder, onToast }) => {
  const [domainBase, setDomainBase] = useState('elarashop');
  const cleanSlug = domainBase.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'mysite';
  const tlds = [
    { ext: '.co.tz', price: 25000 },
    { ext: '.tz', price: 30000 },
    { ext: '.com', price: 32000 },
    { ext: '.dev', price: 38000 },
    { ext: '.io', price: 85000 },
  ];

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white bg-sky-700">
          <Globe className="w-5 h-5" />
        </span>
        <div>
          <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">Domain & Cloud Hosting</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'sw' ? 'Tafuta jina la tovuti (.co.tz, .com, .dev) na hifadhi ombi.' : 'Search & reserve domain names and hosting plans.'}
          </p>
        </div>
      </div>

      <input
        type="text"
        value={domainBase ?? ''}
        onChange={(e) => setDomainBase(e.target.value)}
        placeholder="Andika jina la domain..."
        className="w-full max-w-md px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm font-mono"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {tlds.map((t) => {
          const full = `${cleanSlug}${t.ext}`;
          return (
            <div
              key={t.ext}
              className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-2"
            >
              <div>
                <div className="text-sm font-bold font-mono text-[#0A0A0A] dark:text-white">{full}</div>
                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                  TZS {t.price.toLocaleString()} / yr
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const o = await onSubmitOrder({
                    service_category: 'domain_hosting',
                    service_name: `Domain Reservation: ${full}`,
                    target_input: full,
                    quantity: 1,
                    price_tzs: t.price,
                  });
                  if (o) onToast(`Ombi la domain ${full} (${o.reference_code}) limehifadhiwa!`);
                }}
                style={{ backgroundColor: accentColor }}
                className="px-3 py-1.5 rounded-lg text-white text-xs font-bold cursor-pointer"
              >
                Reserve
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// 13. AI PROMPTS & SCRIPTS LIBRARY (NEW)
// ----------------------------------------------------------------------------
const SCRIPT_SNIPPETS = [
  {
    id: 'py-scraper',
    title: 'Python Fast API Client Script',
    lang: 'Python',
    code: 'import urllib.request, json\nwith urllib.request.urlopen("https://api.github.com") as r:\n    print(json.loads(r.read().decode()))',
  },
  {
    id: 'ai-study',
    title: 'NECTA Exam Revision Master Prompt',
    lang: 'AI Prompt',
    code: 'Act as an experienced Tanzanian secondary teacher. Break down this Physics topic into: 1) Core Formula, 2) Real-life example, 3) 3 NECTA-style questions with marking scheme.',
  },
  {
    id: 'bash-backup',
    title: 'Linux Automated Folder Backup',
    lang: 'Bash',
    code: '#!/bin/bash\ntar -czf backup-$(date +%F).tar.gz ./project\necho "Backup complete"',
  },
];

const AiPromptsScriptsPanel: React.FC<{
  language: string;
  accentColor: string;
  copyText: (t: string, id: string) => void;
  copiedId: string;
}> = ({ language, copyText, copiedId }) => (
  <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-5">
    <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
      <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white bg-purple-600">
        <FileCode2 className="w-5 h-5" />
      </span>
      <div>
        <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">AI Prompts & Automation Scripts</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {language === 'sw' ? 'Nakili au pakua kodi na prompts tayari.' : 'Copy or download curated automation scripts and study prompts.'}
        </p>
      </div>
    </div>

    <div className="space-y-4">
      {SCRIPT_SNIPPETS.map((s) => (
        <div
          key={s.id}
          className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono text-slate-500">{s.lang}</span>
              <h4 className="text-sm font-bold text-[#0A0A0A] dark:text-white">{s.title}</h4>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => copyText(s.code, s.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
              >
                {copiedId === s.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === s.id ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadTextAsFile(`${s.id}.txt`, s.code)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg theme-accent-btn text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </div>
          <pre className="p-3 rounded-lg bg-[#0A0A0A] text-sky-100 text-xs font-mono overflow-x-auto">
            <code>{s.code}</code>
          </pre>
        </div>
      ))}
    </div>
  </div>
);

// ----------------------------------------------------------------------------
// 14. CYBER GUARD LAB (Real Web Crypto SHA-256 + URL Inspector)
// ----------------------------------------------------------------------------
const CyberGuardLabPanel: React.FC<{
  language: string;
  accentColor: string;
  copyText: (t: string, id: string) => void;
  copiedId: string;
}> = ({ language, copyText, copiedId }) => {
  const [hashInput, setHashInput] = useState('ELARA-LEARN-2026');
  const [sha256, setSha256] = useState('');
  const [urlToCheck, setUrlToCheck] = useState('https://elaralearn.ac.tz/verify');

  useEffect(() => {
    let active = true;
    (async () => {
      if (typeof crypto === 'undefined' || !crypto.subtle) return;
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(hashInput || ''));
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      if (active) setSha256(hex);
    })();
    return () => {
      active = false;
    };
  }, [hashInput]);

  const urlReport = useMemo(() => {
    try {
      const parsed = new URL(urlToCheck.trim());
      return {
        valid: true,
        https: parsed.protocol === 'https:',
        host: parsed.hostname,
        path: parsed.pathname,
      };
    } catch {
      return { valid: false, https: false, host: '', path: '' };
    }
  }, [urlToCheck]);

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white bg-emerald-700">
          <ShieldCheck className="w-5 h-5" />
        </span>
        <div>
          <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">Cyber Guard & Security Lab</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'sw' ? 'Kizalishi cha SHA-256 na ukaguzi wa usalama wa URL.' : 'Real-time SHA-256 digest & URL structure inspector.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-3">
          <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">SHA-256 Hash Generator</div>
          <input
            type="text"
            value={hashInput ?? ''}
            onChange={(e) => setHashInput(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-xs font-mono"
          />
          <div className="p-3 rounded-lg bg-[#0A0A0A] text-emerald-300 font-mono text-[11px] break-all">
            {sha256 || 'Computing...'}
          </div>
          <button
            type="button"
            onClick={() => copyText(sha256, 'sha256')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
          >
            {copiedId === 'sha256' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>Copy SHA-256</span>
          </button>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-3">
          <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">URL Safety Inspector</div>
          <input
            type="text"
            value={urlToCheck ?? ''}
            onChange={(e) => setUrlToCheck(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-xs font-mono"
          />
          {urlReport.valid ? (
            <div className="space-y-1 text-xs">
              <div className={urlReport.https ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'}>
                Protocol: {urlReport.https ? 'HTTPS (Encrypted)' : 'HTTP (Unencrypted)'}
              </div>
              <div className="text-slate-600 dark:text-slate-300 font-mono">Host: {urlReport.host}</div>
              <div className="text-slate-500 font-mono">Path: {urlReport.path}</div>
            </div>
          ) : (
            <div className="text-xs text-red-600">URL si sahihi. Hakikisha inaanza na https://</div>
          )}
        </div>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------------
// 15. UPCOMING DROPS (With clean NEW badges & Notify Me persistence)
// ----------------------------------------------------------------------------
const UPCOMING_FEATURES = [
  {
    id: 'up-iptv-4k',
    titleSw: 'Ultra 4K Live Sports & E-Sports Arena',
    titleEn: 'Ultra 4K Live Sports & E-Sports Arena',
    eta: 'Coming Soon · Q1',
    descSw: 'Utazamaji wa mechi na mashindano ya gaming kwa ubora wa 4K na ratiba ya moja kwa moja.',
    descEn: 'Low-latency 4K sports & gaming tournaments stream with live schedule.',
  },
  {
    id: 'up-vps-cloud',
    titleSw: 'One-Click Cloud VPS & Bot Hosting',
    titleEn: 'One-Click Cloud VPS & Bot Hosting',
    eta: 'Coming Soon · Q1',
    descSw: 'Washa WhatsApp na Telegram bots zako 24/7 kwenye seva za cloud moja kwa moja.',
    descEn: 'Deploy 24/7 WhatsApp & Telegram automation bots directly on managed cloud nodes.',
  },
  {
    id: 'up-ai-video',
    titleSw: 'AI Short Video & Dubbing Studio',
    titleEn: 'AI Short Video & Dubbing Studio',
    eta: 'Coming Soon · Q2',
    descSw: 'Tengeneza video fupi za masomo na biashara kwa Kiswahili na Kiingereza.',
    descEn: 'Generate educational & promo short videos with Swahili/English narration.',
  },
  {
    id: 'up-esim',
    titleSw: 'Global Virtual Numbers & eSIM Desk',
    titleEn: 'Global Virtual Numbers & eSIM Desk',
    eta: 'Coming Soon · Q2',
    descSw: 'Pata namba za biashara na vifurushi vya data za kimataifa kwa haraka.',
    descEn: 'Instant business virtual lines and international travel eSIM bundles.',
  },
];

const UpcomingDropsPanel: React.FC<{
  language: string;
  accentColor: string;
  orders: any[];
  onSubmitOrder: (p: any) => Promise<any>;
  onToast: (msg: string) => void;
  onSelectService: (key: ItServiceCategoryKey) => void;
}> = ({ language, accentColor, orders, onSubmitOrder, onToast, onSelectService }) => {
  const subscribedNames = new Set(orders.map((o) => o.service_name));

  return (
    <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white bg-amber-600">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Huduma Mpya Zinazokuja' : 'Upcoming IT Releases'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {language === 'sw'
                ? 'Huduma mpya zilizowekwa alama ya NEW zinaanza kuingia hivi karibuni. Jiunge kupata taarifa.'
                : 'Brand new upcoming modules marked NEW. Request early access notifications.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelectService('it_all')}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
        >
          {language === 'sw' ? 'Angalia IT All' : 'View IT All'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {UPCOMING_FEATURES.map((item, idx) => {
          const title = language === 'sw' ? item.titleSw : item.titleEn;
          const isSubscribed = subscribedNames.has(title);
          const UpIcons = [Tv, Bot, Clapperboard, Globe];
          const UpColors = ['#0284C7', '#4F46E5', '#DC2626', '#059669'];
          const ItemIcon = UpIcons[idx % UpIcons.length];
          const itemColor = UpColors[idx % UpColors.length];
          return (
            <div
              key={item.id}
              className="relative p-5 rounded-2xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-3 hover:border-slate-300 dark:hover:border-neutral-700 transition-colors"
            >
              <span
                style={{ backgroundColor: accentColor }}
                className="absolute top-3.5 right-3.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold text-white shadow-xs"
              >
                New
              </span>
              <div className="flex items-start gap-3 pr-12">
                <span
                  style={{ backgroundColor: itemColor }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                >
                  <ItemIcon className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-xs font-medium text-slate-500">{item.eta}</div>
                  <h4 className="text-base font-bold text-[#0A0A0A] dark:text-white mt-0.5">{title}</h4>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {language === 'sw' ? item.descSw : item.descEn}
              </p>
              <button
                type="button"
                disabled={isSubscribed}
                onClick={async () => {
                  const o = await onSubmitOrder({
                    service_category: 'upcoming_notify',
                    service_name: title,
                    target_input: item.id,
                    quantity: 1,
                    price_tzs: 0,
                  });
                  if (o) onToast(`Utapewa taarifa mara tu "${title}" ikifunguliwa!`);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-xs font-bold text-[#0A0A0A] dark:text-white cursor-pointer disabled:opacity-60"
              >
                <Bell className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>{isSubscribed ? 'Subscribed' : language === 'sw' ? 'Nijulishe Ikifunguka' : 'Notify Me'}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
