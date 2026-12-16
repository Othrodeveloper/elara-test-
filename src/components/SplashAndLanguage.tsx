import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ArrowRight, Search, Globe } from 'lucide-react';
import { SmartOthroLogo, AnimatedBrandName } from './Logo.tsx';
import { useApp } from '../context/AppContext.tsx';
import { WORLD_LANGUAGES, translateKey } from '../i18n/translations.ts';

const SPLASH_SEQUENCE = [
  'SMART',
  'BRAIN',
  'STUDY',
  'MONEY',
  'LIFE',
  'AND OVER ALL BE CONNECTED',
];

export const SplashScreen: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const { t, accentColor } = useApp();
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const stepTimer = setInterval(() => {
      setStepIndex((prev) => (prev < SPLASH_SEQUENCE.length - 1 ? prev + 1 : prev));
    }, 620);

    const finishTimer = setTimeout(() => {
      sessionStorage.setItem('othronekam_splash_done', '1');
      onFinish();
    }, 4300);

    return () => {
      clearInterval(stepTimer);
      clearTimeout(finishTimer);
    };
  }, [onFinish]);

  const networkNodes = [
    { x: 160, y: 26, label: 'SMART' },
    { x: 264, y: 74, label: 'BRAIN' },
    { x: 274, y: 176, label: 'STUDY' },
    { x: 160, y: 224, label: 'MONEY' },
    { x: 46, y: 176, label: 'LIFE' },
    { x: 56, y: 74, label: 'CONNECT' },
  ];

  const activeWord = SPLASH_SEQUENCE[stepIndex];

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A0A0A] text-white px-6 overflow-hidden">
      <div className="relative w-full max-w-lg flex flex-col items-center text-center">
        {/* Rotating Radar + Study Network Visualization */}
        <div className="relative w-80 h-64 mb-3 flex items-center justify-center">
          <svg viewBox="0 0 320 250" className="w-full h-full" aria-hidden="true">
            <defs>
              <linearGradient id="radarBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.45" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Concentric Radar Rings */}
            <circle cx="160" cy="125" r="38" fill="none" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="1" />
            <circle cx="160" cy="125" r="70" fill="none" stroke={accentColor} strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 4" />
            <circle cx="160" cy="125" r="104" fill="none" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1" />

            {/* Crosshairs */}
            <line x1="48" y1="125" x2="272" y2="125" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="1" />
            <line x1="160" y1="18" x2="160" y2="232" stroke="#FFFFFF" strokeOpacity="0.08" strokeWidth="1" />

            {/* Rotating Radar Sweep Wedge */}
            <motion.g
              style={{ transformOrigin: '160px 125px' }}
              animate={{ rotate: 360 }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
            >
              <path
                d="M 160 125 L 160 21 A 104 104 0 0 1 248 70 Z"
                fill="url(#radarBeamGrad)"
              />
              <line x1="160" y1="125" x2="160" y2="21" stroke={accentColor} strokeWidth="2" strokeOpacity="0.85" />
            </motion.g>

            {/* Outer Ring Connections */}
            <polygon
              points="160,26 264,74 274,176 160,224 46,176 56,74"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.14"
              strokeWidth="1"
            />

            {/* Network Edges & Traveling Pulses */}
            {networkNodes.map((node, i) => (
              <g key={node.label}>
                <line
                  x1={node.x}
                  y1={node.y}
                  x2={160}
                  y2={125}
                  stroke={accentColor}
                  strokeOpacity="0.4"
                  strokeWidth="1.3"
                  strokeDasharray="3 3"
                />
                <motion.circle
                  r="3"
                  fill="#FFFFFF"
                  animate={{
                    cx: [node.x, 160],
                    cy: [node.y, 125],
                    opacity: [0.2, 1, 0.2],
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    delay: i * 0.22,
                    ease: 'easeInOut',
                  }}
                />
              </g>
            ))}

            {/* Radar Network Nodes */}
            {networkNodes.map((node, idx) => {
              const active = idx <= stepIndex;
              return (
                <g key={`node-${node.label}`}>
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="18"
                    fill={active ? accentColor : '#141414'}
                    fillOpacity={active ? 0.25 : 1}
                    stroke={active ? accentColor : '#404040'}
                    strokeWidth="1.5"
                  />
                  <text
                    x={node.x}
                    y={node.y + 3}
                    textAnchor="middle"
                    fill={active ? '#FFFFFF' : '#94A3B8'}
                    fontSize="7.5"
                    fontWeight="700"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Center Brand Hub */}
          <motion.div
            initial={{ scale: 0.78, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div
              className="p-2.5 rounded-2xl bg-[#0A0A0A] border-2 shadow-2xl"
              style={{ borderColor: accentColor }}
            >
              <SmartOthroLogo size={46} />
            </div>
          </motion.div>
        </div>

        {/* Website Name */}
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
          <AnimatedBrandName className="text-3xl sm:text-4xl" invertOnDarkBg />
        </h1>

        {/* Sequential Words Appearing One by One */}
        <div className="min-h-[44px] flex items-center justify-center mb-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeWord}
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28 }}
              className="text-lg sm:text-2xl font-extrabold tracking-wide text-white"
              style={{ color: stepIndex === SPLASH_SEQUENCE.length - 1 ? accentColor : '#FFFFFF' }}
            >
              {activeWord}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Trail of Revealed Words */}
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] font-semibold text-slate-400 mb-6 min-h-[20px]">
          {SPLASH_SEQUENCE.slice(0, stepIndex + 1).map((word, idx) => (
            <span
              key={word}
              className={idx === stepIndex ? 'text-white font-bold' : 'text-slate-400'}
            >
              {word}
              {idx < stepIndex ? ' ·' : ''}
            </span>
          ))}
        </div>

        {/* Progress Bar */}
        <div className="w-64 h-1.5 bg-white/15 rounded-full overflow-hidden mb-3">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 4.15, ease: 'linear' }}
            className="h-full rounded-full"
            style={{ backgroundColor: accentColor }}
          />
        </div>
        <span className="text-xs text-slate-300">{t('loadingInit')}</span>
      </div>
    </div>
  );
};

export const LanguageSelectorScreen: React.FC = () => {
  const { language, confirmLanguageChoice, accentColor } = useApp();
  const [selected, setSelected] = useState<string>(language || 'sw');
  const [search, setSearch] = useState('');

  const filteredLanguages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return WORLD_LANGUAGES;
    return WORLD_LANGUAGES.filter(
      (l) =>
        l.nativeName.toLowerCase().includes(q) ||
        l.englishName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [search]);

  const activeLangObj = WORLD_LANGUAGES.find((l) => l.code === selected) || WORLD_LANGUAGES[0];

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0A0A0A] px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-4xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <SmartOthroLogo size={42} />
            <div>
              <AnimatedBrandName className="text-xl" />
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Jifunze Leo, Jenga Kesho.
              </div>
            </div>
          </div>

          <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: accentColor }}>
            <Globe className="w-4 h-4" />
            <span>{activeLangObj.greeting}</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] dark:text-white mb-2">
          {translateKey(selected, 'chooseLanguage')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-5 leading-relaxed">
          {translateKey(selected, 'chooseLanguageDesc')}
        </p>

        {/* Search Languages Box */}
        <div className="relative mb-5">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search ?? ''}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={translateKey(selected, 'searchLanguagePlaceholder')}
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0A0A0A] border border-slate-200 dark:border-neutral-800 text-sm text-[#0A0A0A] dark:text-white focus:outline-none"
          />
        </div>

        {/* All Languages Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto pr-1 mb-6">
          {filteredLanguages.length === 0 ? (
            <div className="col-span-full text-center py-8 text-sm text-slate-500">
              No matching language found.
            </div>
          ) : (
            filteredLanguages.map((opt) => {
              const isActive = selected === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setSelected(opt.code)}
                  style={isActive ? { borderColor: accentColor } : undefined}
                  className={`text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    isActive
                      ? 'bg-red-50/60 dark:bg-red-950/25'
                      : 'border-slate-200 dark:border-neutral-800 hover:border-[#0A0A0A] dark:hover:border-neutral-500 bg-white dark:bg-[#0F0F0F]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl leading-none shrink-0" role="img" aria-label={opt.englishName}>
                      {opt.flag}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate">
                        {opt.nativeName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {opt.englishName}
                      </div>
                    </div>
                  </div>

                  {isActive && <Check className="w-4 h-4 shrink-0" style={{ color: accentColor }} />}
                </button>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-neutral-800">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            {translateKey(selected, 'selectedLabel')}:{' '}
            <span className="font-bold text-[#0A0A0A] dark:text-white">
              {activeLangObj.flag} {activeLangObj.nativeName}
            </span>
          </div>

          <button
            type="button"
            onClick={() => confirmLanguageChoice(selected)}
            style={{ backgroundColor: accentColor }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl text-white font-semibold text-sm transition-opacity hover:opacity-90 cursor-pointer"
          >
            <span>{translateKey(selected, 'continueBtn')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};
