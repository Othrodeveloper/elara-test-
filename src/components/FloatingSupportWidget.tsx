import React, { useState } from 'react';
import { MessageCircle, X, Megaphone, Phone, ExternalLink, Headphones } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export const FloatingSupportWidget: React.FC = () => {
  const { language, siteSettings, route } = useApp();
  const [open, setOpen] = useState(false);

  if (route === 'admin' || route === 'ai') {
    return null;
  }

  const whatsappNumber = siteSettings.whatsapp_number || siteSettings.contact_phone || '+255 712 000 450';
  const cleanDigits = whatsappNumber.replace(/[^0-9]/g, '');
  const whatsappUrl =
    siteSettings.whatsapp_url ||
    (cleanDigits ? `https://wa.me/${cleanDigits.startsWith('0') ? `255${cleanDigits.slice(1)}` : cleanDigits}` : 'https://wa.me/255712000450');
  const channelName = siteSettings.channel_name || 'ELARA LEARN Official Channel';
  const channelUrl = siteSettings.channel_url || 'https://whatsapp.com/channel/0029VaELARALEARN';

  return (
    <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="WhatsApp & Channel Support"
          className="w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#141414] border border-emerald-500/30 shadow-2xl overflow-hidden"
        >
          <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                <Headphones className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-xs font-extrabold tracking-wide">
                  {language === 'sw' ? 'Huduma kwa Wateja & Channel' : 'Customer Help & Channel'}
                </div>
                <div className="text-[11px] text-emerald-50">
                  {language === 'sw' ? 'Msaada wa haraka mtandaoni' : 'Instant support & live updates'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support widget"
              className="p-1 rounded-lg hover:bg-white/20 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            <a
              href={channelUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/25 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0A0A0A] dark:text-white truncate">
                    {language === 'sw' ? 'Fuata Channel Rasmi' : 'Follow Official Channel'}
                  </div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300 truncate">{channelName}</div>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-emerald-600 shrink-0" />
            </a>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#0F0F0F] hover:border-emerald-400 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0A0A0A] dark:text-white">
                    {language === 'sw' ? 'WhatsApp Msaada kwa Wateja' : 'WhatsApp Customer Help'}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1 font-mono">
                    <Phone className="w-3 h-3 text-emerald-600" />
                    <span>{whatsappNumber}</span>
                  </div>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
            </a>
          </div>
        </div>
      )}

      <div className="relative flex items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#25D366] opacity-70 animate-ping pointer-events-none"
        />
        <span
          aria-hidden="true"
          className="absolute -inset-1 rounded-full bg-emerald-400/35 blur-md animate-pulse pointer-events-none"
        />
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={language === 'sw' ? 'WhatsApp Msaada & Channel' : 'WhatsApp Help & Channel'}
          className="relative w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white flex items-center justify-center shadow-[0_0_24px_rgba(37,211,102,0.7)] border-2 border-white dark:border-neutral-900 transition-transform hover:scale-105 cursor-pointer"
        >
          {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-7 h-7 fill-white/15" />}
        </button>
      </div>
    </div>
  );
};
