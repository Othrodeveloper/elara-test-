import React from 'react';
import { SmartOthroLogo, AnimatedBrandName } from './Logo.tsx';
import { useApp } from '../context/AppContext.tsx';

export const Footer: React.FC = () => {
  const { navigate, t, language, siteSettings } = useApp();

  return (
    <footer className="bg-[#0A0A0A] text-slate-200 pt-14 pb-24 lg:pb-12 border-t border-neutral-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <SmartOthroLogo size={34} />
              <AnimatedBrandName className="text-xl" invertOnDarkBg />
            </div>
            <p className="text-sm font-semibold theme-accent-text mb-3">
              {siteSettings.tagline || 'Jifunze Leo, Jenga Kesho.'}
            </p>
            <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
              {language === 'sw'
                ? siteSettings.footer_about_sw ||
                  'Kuunganisha wanafunzi, walimu, vitabu vya kidijitali, na ujuzi wa teknolojia mahali pamoja kwa urahisi.'
                : siteSettings.footer_about_en ||
                  'Connecting learners, teachers, digital books, and practical technology skills in one simple place.'}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t('allCategories')}</h3>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li>
                <button onClick={() => navigate('about')} className="hover:text-white cursor-pointer">
                  {t('aboutUs')}
                </button>
              </li>
              <li>
                <button onClick={() => navigate('learn')} className="hover:text-white cursor-pointer">
                  {t('academicSubjects')}
                </button>
              </li>
              <li>
                <button onClick={() => navigate('library')} className="hover:text-white cursor-pointer">
                  {t('smartLibrary')}
                </button>
              </li>
              <li>
                <button onClick={() => navigate('tech')} className="hover:text-white cursor-pointer">
                  {t('techHub')}
                </button>
              </li>
              <li>
                <button onClick={() => navigate('ai')} className="hover:text-white cursor-pointer">
                  {t('aiLearning')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t('helpCenter')}</h3>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li>
                <button onClick={() => navigate('community')} className="hover:text-white cursor-pointer">
                  {t('studentCommunity')}
                </button>
              </li>
              <li>
                <button onClick={() => navigate('news')} className="hover:text-white cursor-pointer">
                  {t('educationalNews')}
                </button>
              </li>
              <li>
                <button onClick={() => navigate('verify')} className="hover:text-white cursor-pointer">
                  {t('verifyCert')}
                </button>
              </li>
              <li>
                <button onClick={() => navigate('contact')} className="hover:text-white cursor-pointer">
                  {t('contactUs')}
                </button>
              </li>
              <li>
                <button onClick={() => navigate('privacy')} className="hover:text-white cursor-pointer">
                  {t('privacyPolicy')}
                </button>
              </li>
              <li>
                <button onClick={() => navigate('terms')} className="hover:text-white cursor-pointer">
                  {t('termsConditions')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t('contactUs')}</h3>
            <div className="space-y-2 text-xs text-slate-300">
              <p>{siteSettings.contact_email || 'hello@elaralearn.edu'}</p>
              <p>{siteSettings.contact_phone || '+255 712 000 450'}</p>
              <p>{siteSettings.contact_address || 'Dar es Salaam, Tanzania'}</p>
            </div>
            <div className="flex flex-wrap gap-3 mt-4 text-xs">
              <a
                href={siteSettings.youtube_url || 'https://youtube.com'}
                target="_blank"
                rel="noreferrer"
                className="theme-accent-text hover:text-white"
              >
                YouTube
              </a>
              <span aria-hidden="true" className="text-neutral-700">·</span>
              <a
                href={siteSettings.instagram_url || 'https://instagram.com'}
                target="_blank"
                rel="noreferrer"
                className="theme-accent-text hover:text-white"
              >
                Instagram
              </a>
              <span aria-hidden="true" className="text-neutral-700">·</span>
              <a
                href={siteSettings.facebook_url || 'https://facebook.com'}
                target="_blank"
                rel="noreferrer"
                className="theme-accent-text hover:text-white"
              >
                Facebook
              </a>
              <span aria-hidden="true" className="text-neutral-700">·</span>
              <a
                href={siteSettings.x_url || 'https://x.com'}
                target="_blank"
                rel="noreferrer"
                className="theme-accent-text hover:text-white"
              >
                X
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>{siteSettings.copyright_text || t('copyright')}</p>
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('teacher')} className="hover:text-white cursor-pointer">
              {t('teachersPortal')}
            </button>
            <span aria-hidden="true">·</span>
            <button onClick={() => navigate('admin')} className="hover:text-white cursor-pointer">
              {t('adminPortal')}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
