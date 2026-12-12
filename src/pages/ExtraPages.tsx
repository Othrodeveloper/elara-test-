import React, { useEffect, useState } from 'react';
import { ThumbsUp, MessageSquare, Send, HelpCircle, CheckCircle2, Check } from 'lucide-react';
import { useApp, WEBSITE_COLOR_PALETTE } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';

export const CommunityPage: React.FC = () => {
  const { token, navigate, t } = useApp();
  const [posts, setPosts] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Academic');
  const [body, setBody] = useState('');
  const [openPostId, setOpenPostId] = useState<number | null>(null);
  const [replies, setReplies] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');

  const loadPosts = () => {
    apiRequest<{ posts: any[] }>('/api/forum')
      .then((r) => setPosts(r.posts || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      navigate('login');
      return;
    }
    const res = await apiRequest<{ post: any }>('/api/forum', {
      method: 'POST',
      token,
      body: { category, title, body },
    });
    setPosts((prev) => [res.post, ...prev]);
    setTitle('');
    setBody('');
  };

  const toggleReplies = async (postId: number) => {
    if (openPostId === postId) {
      setOpenPostId(null);
      return;
    }
    setOpenPostId(postId);
    const res = await apiRequest<{ replies: any[] }>(`/api/forum/${postId}/replies`);
    setReplies(res.replies || []);
  };

  const handleReply = async (e: React.FormEvent, postId: number) => {
    e.preventDefault();
    if (!token) {
      navigate('login');
      return;
    }
    const res = await apiRequest<{ reply: any }>(`/api/forum/${postId}/reply`, {
      method: 'POST',
      token,
      body: { body: replyText },
    });
    setReplies((prev) => [...prev, res.reply]);
    setReplyText('');
    loadPosts();
  };

  const handleLike = async (postId: number) => {
    if (!token) {
      navigate('login');
      return;
    }
    await apiRequest(`/api/forum/${postId}/like`, { method: 'POST', token });
    loadPosts();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white mb-2">{t('studentCommunity')}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Discuss academic problems, share study techniques, and collaborate on programming projects.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
      >
        <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Start a Discussion</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Discussion topic..."
            className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          >
            <option value="Academic">Academic</option>
            <option value="Technology">Technology</option>
            <option value="Exams">Exams & Study Tips</option>
          </select>
        </div>
        <textarea
          rows={3}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Ask your question or share insights..."
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
        >
          Publish Discussion
        </button>
      </form>

      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-slate-500">
            No discussions yet. Start the first thread above!
          </div>
        ) : (
          posts.map((post) => (
            <div
              key={post.id}
              className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
            >
              <div className="text-xs text-slate-500">
                {post.category} · {post.author_name} · {String(post.created_at).slice(0, 10)}
              </div>
              <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">{post.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{post.body}</p>

              <div className="flex items-center gap-4 pt-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => handleLike(post.id)}
                  className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[var(--brand-accent)] cursor-pointer"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span className="font-mono">{post.likes}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleReplies(post.id)}
                  className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{post.reply_count} Replies</span>
                </button>
              </div>

              {openPostId === post.id && (
                <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3">
                  {replies.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] text-xs space-y-1"
                    >
                      <div className="font-semibold text-[#0A0A0A] dark:text-white">{r.author_name}</div>
                      <p className="text-slate-600 dark:text-slate-300">{r.body}</p>
                    </div>
                  ))}
                  <form onSubmit={(e) => handleReply(e, post.id)} className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl theme-accent-bg text-xs font-semibold cursor-pointer"
                    >
                      Reply
                    </button>
                  </form>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const NewsPage: React.FC = () => {
  const { language, t } = useApp();
  const [news, setNews] = useState<any[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<any | null>(null);

  useEffect(() => {
    apiRequest<{ news: any[] }>('/api/news').then((r) => setNews(r.news || [])).catch(() => {});
  }, []);

  if (selectedArticle) {
    const isPending = selectedArticle.live_status === 'pending';
    const related = news
      .filter((n) => n.id !== selectedArticle.id)
      .sort((a, b) => (a.category === selectedArticle.category ? -1 : b.category === selectedArticle.category ? 1 : 0))
      .slice(0, 4);

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <button
          type="button"
          onClick={() => setSelectedArticle(null)}
          className="inline-flex items-center gap-2 text-xs font-bold theme-accent-text hover:underline cursor-pointer"
        >
          ← {language === 'sw' ? 'Rudi kwenye Taarifa Zote' : 'Back to All Updates'}
        </button>

        <article className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden">
          {selectedArticle.image_url && (
            <div className="aspect-[16/8] bg-neutral-900 relative overflow-hidden">
              <img
                src={selectedArticle.image_url}
                alt={language === 'sw' ? selectedArticle.title_sw : selectedArticle.title_en}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide shadow animate-pulse ${
                    isPending ? 'bg-amber-500 text-black' : 'bg-red-600 text-white'
                  }`}
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
                  </span>
                  <span>{isPending ? 'PENDING' : 'LIVE'}</span>
                </span>
              </div>
            </div>
          )}

          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-bold theme-accent-text">
                {selectedArticle.source_name || selectedArticle.category} · {selectedArticle.category}
              </span>
              <span className="font-mono">{String(selectedArticle.published_at).slice(0, 10)}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0A0A] dark:text-white leading-tight">
              {language === 'sw' ? selectedArticle.title_sw : selectedArticle.title_en}
            </h1>
            <div className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line pt-2 border-t border-slate-100 dark:border-neutral-800">
              {language === 'sw' ? selectedArticle.body_sw : selectedArticle.body_en}
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Taarifa Nyingine Zinazofanana' : 'Similar Related Updates'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => {
                    setSelectedArticle(rel);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden hover:shadow-md transition-shadow flex gap-3 p-3 cursor-pointer"
                >
                  {rel.image_url && (
                    <img
                      src={rel.image_url}
                      alt={language === 'sw' ? rel.title_sw : rel.title_en}
                      referrerPolicy="no-referrer"
                      className="w-24 h-20 rounded-lg object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] font-semibold theme-accent-text truncate">
                        {rel.source_name || rel.category}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-[#0A0A0A] dark:text-white line-clamp-2 mt-0.5">
                        {language === 'sw' ? rel.title_sw : rel.title_en}
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {String(rel.published_at).slice(0, 10)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{t('educationalNews')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {news.map((item) => {
          const isPending = item.live_status === 'pending';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedArticle(item);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-left bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col hover:shadow-md transition-shadow cursor-pointer"
            >
              {item.image_url && (
                <div className="aspect-[16/9] w-full bg-neutral-900 relative overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={language === 'sw' ? item.title_sw : item.title_en}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    {isPending ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/95 text-black text-[11px] font-extrabold uppercase tracking-wide shadow animate-pulse">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-black" />
                        </span>
                        <span>PENDING</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-600/95 text-white text-[11px] font-extrabold uppercase tracking-wide shadow animate-pulse">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                        </span>
                        <span>LIVE</span>
                      </span>
                    )}
                  </div>
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-3 w-full">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span className="font-semibold theme-accent-text">{item.source_name || item.category}</span>
                    <span className="font-mono">{String(item.published_at).slice(0, 10)}</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#0A0A0A] dark:text-white mb-2">
                    {language === 'sw' ? item.title_sw : item.title_en}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {language === 'sw' ? item.summary_sw : item.summary_en}
                  </p>
                </div>
                <div className="text-xs font-bold theme-accent-text pt-1">
                  {t('viewBtn')} →
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { t, siteSettings } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/contact', {
      method: 'POST',
      body: { name, email, subject, message },
    });
    setSent(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
      <div className="md:col-span-5 space-y-4">
        <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{t('contactUs')}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Reach our academic team, technical support desk, or institutional partnership office.
        </p>
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-2 text-xs">
          <div>Email: {siteSettings.contact_email || 'hello@elaralearn.edu'}</div>
          <div>Phone: {siteSettings.contact_phone || '+255 712 000 450'}</div>
          <div>Address: {siteSettings.contact_address || 'Dar es Salaam, Tanzania'}</div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="md:col-span-7 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4"
      >
        {sent && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Your message has been delivered to our team.</span>
          </div>
        )}
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your Full Name"
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address"
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can we help?"
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl theme-accent-btn text-sm font-semibold cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Send Message</span>
        </button>
      </form>
    </div>
  );
};

export const HelpCenterPage: React.FC = () => {
  const { t } = useApp();
  const faqs = [
    {
      q: 'How do I choose from all world languages?',
      a: 'Click the globe button in the top navigation bar or open Settings and press "All Languages" to search and choose your preferred language.',
    },
    {
      q: 'Where are Online Examinations and Past Papers located?',
      a: 'Open Library from the navigation bar and select the "Exams & Quizzes" tab inside the Library.',
    },
    {
      q: 'How do I earn and verify an ELARA LEARN certificate?',
      a: 'Sign in as a student, complete every lesson inside a Tech course, and click "Claim Verified Certificate". Each certificate includes a unique ID and scannable QR code.',
    },
    {
      q: 'How can teachers publish subjects and exam questions?',
      a: 'Register or sign in with a Teacher account and visit the Teachers Portal from the top menu or Profile page.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{t('helpCenter')} & FAQ</h1>
      <div className="space-y-4">
        {faqs.map((item, i) => (
          <div
            key={i}
            className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6"
          >
            <div className="flex items-start gap-2.5 font-bold text-base text-[#0A0A0A] dark:text-white mb-2">
              <HelpCircle className="w-5 h-5 theme-accent-text shrink-0 mt-0.5" />
              <span>{item.q}</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pl-7">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { language, setLanguage, openLanguagePicker, theme, toggleTheme, accentColor, setAccentColor, t } = useApp();
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{t('settings')}</h1>
      <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-3">{t('websiteColor')}</h2>
          <div className="flex flex-wrap gap-2.5">
            {WEBSITE_COLOR_PALETTE.map((col) => {
              const active = accentColor.toLowerCase() === col.hex.toLowerCase();
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setAccentColor(col.hex)}
                  title={language === 'sw' ? col.nameSw : col.nameEn}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    active ? 'border-[#0A0A0A] dark:border-white' : 'border-slate-200 dark:border-neutral-700'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: col.hex }}
                  >
                    {active && <Check className="w-3 h-3 text-white" />}
                  </span>
                  <span className="text-[#0A0A0A] dark:text-white">
                    {language === 'sw' ? col.nameSw : col.nameEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-neutral-800">
          <h2 className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-3">{t('languagePref')}</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                language === 'en'
                  ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                  : 'border-slate-200 dark:border-neutral-700'
              }`}
            >
              🇬🇧 English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('sw')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                language === 'sw'
                  ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                  : 'border-slate-200 dark:border-neutral-700'
              }`}
            >
              🇹🇿 Kiswahili
            </button>
            <button
              type="button"
              onClick={openLanguagePicker}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold border theme-accent-border theme-accent-text hover:opacity-80 cursor-pointer"
            >
              {language === 'sw' ? 'Chagua Kati ya Lugha Zote...' : 'Choose From All Languages...'}
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-neutral-800">
          <h2 className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-3">{t('darkMode')}</h2>
          <button
            type="button"
            onClick={toggleTheme}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-sm font-semibold cursor-pointer"
          >
            {theme === 'dark' ? `${t('darkLabel')} (Switch to Light)` : `${t('lightLabel')} (Switch to Dark)`}
          </button>
        </div>
      </div>
    </div>
  );
};

export const AboutAndLegalPage: React.FC<{ mode: 'about' | 'privacy' | 'terms' }> = ({ mode }) => {
  const { t, language } = useApp();
  const content = {
    about: {
      title: t('aboutUs'),
      body:
        language === 'sw'
          ? 'ELARA LEARN ("Jifunze Leo, Jenga Kesho.") ni tovuti ya kawaida na rahisi inayounganisha masomo ya shule na chuo, maktaba ya vitabu, mitihani, ujuzi wa teknolojia, na msaada wa AI kwa lugha zote.'
          : 'ELARA LEARN ("Jifunze Leo, Jenga Kesho.") is a friendly, everyday learning site bringing together school and college subjects, digital books, exams, practical tech skills, and an AI study helper.',
    },
    privacy: {
      title: t('privacyPolicy'),
      body: 'ELARA LEARN collects only essential account, learning progress, and examination history records needed to deliver personalized education and verifiable certificates. Passwords are encrypted using industry-standard cryptographic hashing, and API secrets remain strictly on the server.',
    },
    terms: {
      title: t('termsConditions'),
      body: 'Learners and instructors agree to use ELARA LEARN educational materials, cybersecurity labs, and AI assistance strictly for ethical academic and professional growth in authorized environments.',
    },
  }[mode];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 space-y-4">
        <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{content.title}</h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">{content.body}</p>
      </div>
    </div>
  );
};
