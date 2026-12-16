import React, { useState, useEffect } from 'react';
import { Bell, Megaphone, CheckCircle2, X, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

const PROMPT_STORAGE_KEY = 'othronekam_channel_prompt_done';

export const ChannelFollowModal: React.FC = () => {
  const { language, hasChosenLanguage, siteSettings, route, accentColor } = useApp();
  const [visible, setVisible] = useState(false);
  const [notifStatus, setNotifStatus] = useState<'idle' | 'granted' | 'denied'>('idle');
  const [channelClicked, setChannelClicked] = useState(false);

  useEffect(() => {
    if (!hasChosenLanguage || route === 'admin') {
      setVisible(false);
      return;
    }
    const dismissed = localStorage.getItem(PROMPT_STORAGE_KEY) === '1';
    if (!dismissed) {
      const timer = window.setTimeout(() => setVisible(true), 600);
      return () => window.clearTimeout(timer);
    }
  }, [hasChosenLanguage, route]);

  if (!visible || route === 'admin') return null;

  const channelName = siteSettings.channel_name || 'ELARA LEARN Official Channel';
  const channelUrl = siteSettings.channel_url || 'https://whatsapp.com/channel/0029VaELARALEARN';

  const handleDismiss = () => {
    localStorage.setItem(PROMPT_STORAGE_KEY, '1');
    setVisible(false);
  };

  const handleEnableNotifications = async () => {
    try {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        const perm = await window.Notification.requestPermission();
        if (perm === 'granted') {
          localStorage.setItem('othronekam_notifications_enabled', '1');
          setNotifStatus('granted');
          return;
        }
        setNotifStatus('denied');
      } else {
        localStorage.setItem('othronekam_notifications_enabled', '1');
        setNotifStatus('granted');
      }
    } catch {
      localStorage.setItem('othronekam_notifications_enabled', '1');
      setNotifStatus('granted');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={language === 'sw' ? 'Fuata Channel na Taarifa' : 'Follow Channel & Notifications'}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 shadow-2xl overflow-hidden">
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <Megaphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                  {language === 'sw'
                    ? 'Jiunge na Channel & Washa Taarifa'
                    : 'Follow Channel & Enable Notifications'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'sw'
                    ? 'Pata mitihani mipya, mafunzo ya IT, vitabu na matokeo moja kwa moja.'
                    : 'Receive new exams, IT trainings, digital books, and school updates instantly.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close"
              className="p-1.5 rounded-lg text-slate-400 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            <a
              href={channelUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setChannelClicked(true)}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Megaphone className="w-4 h-4 shrink-0" />
                <div className="text-left truncate">
                  <div className="leading-tight">
                    {language === 'sw' ? 'Fuata Channel Rasmi' : 'Follow Official Channel'}
                  </div>
                  <div className="text-[11px] text-emerald-100 truncate">{channelName}</div>
                </div>
              </div>
              {channelClicked ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <ExternalLink className="w-4 h-4 shrink-0" />
              )}
            </a>

            <button
              type="button"
              onClick={handleEnableNotifications}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-[#0F0F0F] hover:border-slate-300 dark:hover:border-neutral-600 text-sm font-semibold text-[#0A0A0A] dark:text-white cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4" style={{ color: accentColor }} />
                <span>
                  {notifStatus === 'granted'
                    ? language === 'sw'
                      ? 'Taarifa Zimewashwa!'
                      : 'Notifications Enabled!'
                    : notifStatus === 'denied'
                    ? language === 'sw'
                      ? 'Ruhusa imekataliwa kwenye kivinjari'
                      : 'Browser permission blocked'
                    : language === 'sw'
                    ? 'Washa Taarifa (Notifications)'
                    : 'Enable Notifications'}
                </span>
              </div>
              {notifStatus === 'granted' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            </button>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={handleDismiss}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
            >
              {language === 'sw' ? 'Ruka (Skip)' : 'Skip'}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              style={{ backgroundColor: accentColor }}
              className="px-5 py-2 rounded-xl text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              {language === 'sw' ? 'Endelea kwenye App' : 'Continue'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
