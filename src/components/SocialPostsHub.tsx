import React, { useState, useRef, useEffect } from 'react';
import {
  BadgeCheck,
  Heart,
  MessageSquare,
  Pencil,
  Trash2,
  Image as ImageIcon,
  FileText,
  Download,
  Send,
  X,
  Check,
  Sparkles,
  UserPlus,
  UserCheck,
  BookOpen,
  Clock,
} from 'lucide-react';
import { useApp, UserSession } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';

export const POST_TYPES = [
  { key: 'exam', labelSw: 'Mtihani', labelEn: 'Exam' },
  { key: 'book', labelSw: 'Kitabu', labelEn: 'Book' },
  { key: 'school_update', labelSw: 'Taarifa ya Shule', labelEn: 'School Update' },
  { key: 'result', labelSw: 'Matokeo', labelEn: 'Results' },
  { key: 'tech_lesson', labelSw: 'Somo la IT / Tech', labelEn: 'Tech Lesson' },
  { key: 'post', labelSw: 'Posti ya Kawaida', labelEn: 'General Post' },
] as const;

export const VerifiedBadge: React.FC<{ verified?: boolean | number; size?: 'sm' | 'md' }> = ({
  verified,
  size = 'sm',
}) => {
  if (!verified) return null;
  const cls = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <span title="Verified Account" className="inline-flex items-center text-sky-500 shrink-0">
      <BadgeCheck className={cls} />
    </span>
  );
};

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

function compressPostImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxWidth = 1000;
        const scale = Math.min(1, maxWidth / Math.max(1, img.width));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const PostComposer: React.FC<{
  defaultType?: string;
  onCreated: (post: any) => void;
}> = ({ defaultType = 'exam', onCreated }) => {
  const { token, user, language, accentColor, setUserAuth, navigate } = useApp();
  const [postType, setPostType] = useState(defaultType);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [subjectOrSchool, setSubjectOrSchool] = useState(user?.school_name || '');
  const [level, setLevel] = useState(user?.education_level || '');
  const [imageBase64, setImageBase64] = useState('');
  const [pdfBase64, setPdfBase64] = useState('');
  const [pdfName, setPdfName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const imgRef = useRef<HTMLInputElement | null>(null);
  const pdfRef = useRef<HTMLInputElement | null>(null);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressPostImage(file);
      setImageBase64(dataUrl);
    } catch {
      setError(language === 'sw' ? 'Imeshindikana kupakia picha.' : 'Unable to process image.');
    }
  };

  const handlePdfPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (file.size > 15 * 1024 * 1024) {
      setError(language === 'sw' ? 'PDF isizidi 15MB.' : 'PDF must be 15MB or smaller.');
      return;
    }
    try {
      const dataUrl = await readFileAsBase64(file);
      setPdfBase64(dataUrl);
      setPdfName(file.name);
    } catch {
      setError(language === 'sw' ? 'Imeshindikana kusoma faili la PDF.' : 'Unable to read PDF file.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !user) {
      navigate('login');
      return;
    }
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ post: any; user?: UserSession }>('/api/posts', {
        method: 'POST',
        token,
        body: {
          post_type: postType,
          title,
          body,
          subject_or_school: subjectOrSchool,
          level,
          image_base64: imageBase64,
          pdf_base64: pdfBase64,
          pdf_name: pdfName,
        },
      });
      if (res.user) {
        setUserAuth(res.user, token);
      }
      if (res.post) {
        onCreated(res.post);
      }
      setTitle('');
      setBody('');
      setImageBase64('');
      setPdfBase64('');
      setPdfName('');
      setSuccess(
        language === 'sw'
          ? 'Posti yako imewekwa hewani kwa watumiaji wote!'
          : 'Your post is now live for everyone!'
      );
    } catch (err: any) {
      setError(err.message || 'Failed to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: accentColor }} />
          <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white">
            {language === 'sw'
              ? 'Tuma / Chapisha Mtihani, Kitabu, Taarifa ya Shule, Matokeo au Somo la IT'
              : 'Publish Exam, Book, School Update, Results, Tech Lesson, or Post'}
          </h3>
        </div>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-1.5">
        {POST_TYPES.map((pt) => {
          const active = postType === pt.key;
          return (
            <button
              key={pt.key}
              type="button"
              onClick={() => setPostType(pt.key)}
              style={active ? { backgroundColor: accentColor, borderColor: accentColor, color: '#fff' } : undefined}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? ''
                  : 'border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-[#0F0F0F] text-slate-600 dark:text-slate-300'
              }`}
            >
              {language === 'sw' ? pt.labelSw : pt.labelEn}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
          {success}
        </div>
      )}

      <input
        type="text"
        required
        value={title || ''}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={
          language === 'sw'
            ? 'Kichwa cha chapisho (mfano: Mtihani wa Physics Form 4 / Matokeo ya Shule / Somo la Python)...'
            : 'Post title (e.g. Form 4 Physics Mock / School Update / Python Lesson)...'
        }
        className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm text-[#0A0A0A] dark:text-white"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          value={subjectOrSchool || ''}
          onChange={(e) => setSubjectOrSchool(e.target.value)}
          placeholder={language === 'sw' ? 'Somo au Jina la Shule (si lazima)' : 'Subject or School Name (optional)'}
          className="px-4 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs text-[#0A0A0A] dark:text-white"
        />
        <input
          type="text"
          value={level || ''}
          onChange={(e) => setLevel(e.target.value)}
          placeholder={language === 'sw' ? 'Ngazi (mfano: Form 4, A-Level, IT)' : 'Level (e.g. Form 4, A-Level, IT)'}
          className="px-4 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs text-[#0A0A0A] dark:text-white"
        />
      </div>

      <textarea
        rows={3}
        required
        value={body || ''}
        onChange={(e) => setBody(e.target.value)}
        placeholder={
          language === 'sw'
            ? 'Andika maelezo, maswali ya mtihani, muhtasari wa kitabu, taarifa za shule au somo kamili...'
            : 'Write details, exam notes, book summary, school update, or full lesson...'
        }
        className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm text-[#0A0A0A] dark:text-white"
      />

      {(imageBase64 || pdfName) && (
        <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
          {imageBase64 && (
            <div className="relative">
              <img src={imageBase64} alt="Preview" className="h-20 w-28 object-cover rounded-lg border border-slate-200" />
              <button
                type="button"
                onClick={() => setImageBase64('')}
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          {pdfName && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-xs">
              <FileText className="w-4 h-4 text-red-600" />
              <span className="truncate max-w-[180px]">{pdfName}</span>
              <button
                type="button"
                onClick={() => {
                  setPdfBase64('');
                  setPdfName('');
                }}
                className="text-slate-400 hover:text-red-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <input ref={imgRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImagePick} className="hidden" />
          <input ref={pdfRef} type="file" accept="application/pdf" onChange={handlePdfPick} className="hidden" />

          <button
            type="button"
            onClick={() => imgRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-[#0F0F0F] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-400 cursor-pointer"
          >
            <ImageIcon className="w-4 h-4 text-sky-600" />
            <span>{language === 'sw' ? 'Weka Picha' : 'Attach Image'}</span>
          </button>

          <button
            type="button"
            onClick={() => pdfRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-[#0F0F0F] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-400 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-red-600" />
            <span>{language === 'sw' ? 'Weka PDF' : 'Attach PDF'}</span>
          </button>
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{ backgroundColor: accentColor }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{submitting ? (language === 'sw' ? 'Inachapisha...' : 'Publishing...') : language === 'sw' ? 'Chapisha Sasa' : 'Publish Now'}</span>
        </button>
      </div>
    </form>
  );
};

export const SocialPostCard: React.FC<{
  post: any;
  onUpdated?: (updated: any) => void;
  onDeleted?: (postId: number) => void;
  onAuthorClick?: (userId: number) => void;
}> = ({ post, onUpdated, onDeleted, onAuthorClick }) => {
  const { user, token, language, accentColor, navigate, setUserAuth } = useApp();
  const [liked, setLiked] = useState(Boolean(post.liked_by_me));
  const [likesCount, setLikesCount] = useState(Number(post.likes_count || 0));
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<any[]>(Array.isArray(post.comments) ? post.comments : []);
  const [commentText, setCommentText] = useState('');
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(String(post.title || ''));
  const [editBody, setEditBody] = useState(String(post.body || ''));
  const [editType, setEditType] = useState(String(post.post_type || 'post'));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  const isOwner = Boolean(user && Number(user.id) === Number(post.user_id));
  const typeMeta = POST_TYPES.find((p) => p.key === post.post_type);
  const typeLabel = typeMeta ? (language === 'sw' ? typeMeta.labelSw : typeMeta.labelEn) : post.post_type;

  const handleLike = async () => {
    if (!token) {
      navigate('login');
      return;
    }
    try {
      const res = await apiRequest<{ liked: boolean; likes_count: number }>(`/api/posts/${post.id}/like`, {
        method: 'POST',
        token,
      });
      setLiked(res.liked);
      setLikesCount(res.likes_count);
    } catch {
      // ignore
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      navigate('login');
      return;
    }
    if (!commentText.trim()) return;
    try {
      const res = await apiRequest<{ comments: any[] }>(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        token,
        body: { comment_text: commentText.trim() },
      });
      setComments(res.comments || []);
      setCommentText('');
      setCommentsOpen(true);
    } catch {
      // ignore
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ post: any }>(`/api/posts/${post.id}`, {
        method: 'PATCH',
        token,
        body: { title: editTitle, body: editBody, post_type: editType },
      });
      setEditing(false);
      if (res.post && onUpdated) onUpdated(res.post);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ ok: boolean; user?: UserSession }>(`/api/posts/${post.id}`, {
        method: 'DELETE',
        token,
      });
      if (res.user) setUserAuth(res.user, token);
      if (onDeleted) onDeleted(Number(post.id));
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {post.author_avatar ? (
            <img
              src={post.author_avatar}
              alt={post.author_name || 'User'}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-neutral-700 shrink-0"
            />
          ) : (
            <div
              className="w-10 h-10 rounded-full text-white flex items-center justify-center text-xs font-bold shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              {String(post.author_name || 'U').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              {onAuthorClick && post.user_id ? (
                <button
                  type="button"
                  onClick={() => onAuthorClick(Number(post.user_id))}
                  className="text-sm font-bold text-[#0A0A0A] dark:text-white hover:underline truncate cursor-pointer"
                >
                  {post.author_name}
                </button>
              ) : (
                <span className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate">
                  {post.author_name}
                </span>
              )}
              <VerifiedBadge verified={post.author_verified} />
              {post.author_nickname && (
                <span className="text-xs text-slate-500 font-mono truncate">@{post.author_nickname}</span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
              <span className="font-semibold theme-accent-text">{typeLabel}</span>
              {post.subject_or_school && <span>· {post.subject_or_school}</span>}
              {post.level && <span>· {post.level}</span>}
              <span>· {String(post.created_at || '').slice(0, 10)}</span>
            </div>
          </div>
        </div>

        {isOwner && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{language === 'sw' ? 'Hariri' : 'Edit'}</span>
            </button>
            {confirmDelete ? (
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{language === 'sw' ? 'Thibitisha Futa' : 'Confirm'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{language === 'sw' ? 'Futa' : 'Delete'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content or Edit Mode */}
      {editing ? (
        <form onSubmit={handleSaveEdit} className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
          <select
            value={editType || 'post'}
            onChange={(e) => setEditType(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-xs"
          >
            {POST_TYPES.map((pt) => (
              <option key={pt.key} value={pt.key}>
                {language === 'sw' ? pt.labelSw : pt.labelEn}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={editTitle || ''}
            onChange={(e) => setEditTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-sm font-semibold"
          />
          <textarea
            rows={3}
            required
            value={editBody || ''}
            onChange={(e) => setEditBody(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              style={{ backgroundColor: accentColor }}
              className="px-4 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer"
            >
              {language === 'sw' ? 'Hifadhi Mabadiliko' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-1.5 rounded-lg border border-slate-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              {language === 'sw' ? 'Ghairi' : 'Cancel'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white leading-snug">{post.title}</h3>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
            {post.body}
          </p>
        </div>
      )}

      {post.image_url && (
        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-neutral-950">
          <img
            src={post.image_url}
            alt={post.title}
            className="w-full max-h-[380px] object-cover"
          />
        </div>
      )}

      {post.pdf_url && (
        <a
          href={`${post.pdf_url}?download=1`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-[#0F0F0F] hover:border-[var(--brand-accent)] text-xs font-semibold text-[#0A0A0A] dark:text-white transition-colors"
        >
          <FileText className="w-4 h-4 text-red-600 shrink-0" />
          <span className="truncate max-w-[220px]">{post.pdf_name || 'Document.pdf'}</span>
          <Download className="w-3.5 h-3.5 theme-accent-text shrink-0" />
        </a>
      )}

      {/* Actions */}
      <div className="flex items-center gap-4 pt-2 border-t border-slate-100 dark:border-neutral-800 text-xs font-semibold">
        <button
          type="button"
          onClick={handleLike}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
            liked
              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800'
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-rose-600 text-rose-600' : ''}`} />
          <span className="font-mono">{likesCount}</span>
          <span>{language === 'sw' ? 'Like' : 'Likes'}</span>
        </button>

        <button
          type="button"
          onClick={() => setCommentsOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="font-mono">{comments.length}</span>
          <span>{language === 'sw' ? 'Maoni' : 'Comments'}</span>
        </button>
      </div>

      {commentsOpen && (
        <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 space-y-3">
          {comments.length === 0 ? (
            <p className="text-xs text-slate-400">
              {language === 'sw' ? 'Hakuna maoni bado. Kuwa wa kwanza kuchangia!' : 'No comments yet. Be the first to reply!'}
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {comments.map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-[#0A0A0A] dark:text-white">
                    <span>{c.author_name}</span>
                    <VerifiedBadge verified={c.author_verified} />
                    {c.author_nickname && (
                      <span className="text-[11px] font-mono text-slate-400">@{c.author_nickname}</span>
                    )}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{c.comment_text}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleCommentSubmit} className="flex gap-2">
            <input
              type="text"
              required
              value={commentText || ''}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={language === 'sw' ? 'Andika maoni yako...' : 'Write a comment...'}
              className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs text-[#0A0A0A] dark:text-white"
            />
            <button
              type="submit"
              style={{ backgroundColor: accentColor }}
              className="px-4 py-2 rounded-xl text-white text-xs font-semibold cursor-pointer"
            >
              {language === 'sw' ? 'Tuma' : 'Post'}
            </button>
          </form>
        </div>
      )}
    </article>
  );
};

export const MemberProfileModal: React.FC<{
  memberId: number | null;
  onClose: () => void;
  onMemberSync?: (updatedMember: any) => void;
}> = ({ memberId, onClose, onMemberSync }) => {
  const { user, token, language, accentColor, navigate, refreshUserSession } = useApp();
  const [loading, setLoading] = useState(false);
  const [member, setMember] = useState<any | null>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [tab, setTab] = useState<'all' | 'exam' | 'book' | 'tech_lesson'>('all');

  useEffect(() => {
    if (!memberId) {
      setMember(null);
      setPosts([]);
      setExams([]);
      return;
    }
    setLoading(true);
    setTab('all');
    apiRequest<{ member: any; posts: any[]; exams: any[] }>(`/api/community/members/${memberId}/posts`, { token })
      .then((res) => {
        setMember(res.member);
        setPosts(res.posts || []);
        setExams(res.exams || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [memberId, token]);

  if (!memberId) return null;

  const isSelf = Boolean(user && member && Number(user.id) === Number(member.id));

  const handleToggleFollow = async () => {
    if (!token) {
      onClose();
      navigate('login');
      return;
    }
    if (!member || isSelf) return;
    const res = await apiRequest<{ following: boolean; followers_count: number }>(
      `/api/community/follow/${member.id}`,
      { method: 'POST', token }
    );
    const next = { ...member, is_following: res.following, followers_count: res.followers_count };
    setMember(next);
    if (onMemberSync) onMemberSync(next);
    refreshUserSession();
  };

  const handleLikeMember = async () => {
    if (!token) {
      onClose();
      navigate('login');
      return;
    }
    if (!member) return;
    const res = await apiRequest<{ liked: boolean; account_likes_count: number }>(
      `/api/community/like-member/${member.id}`,
      { method: 'POST', token }
    );
    const next = { ...member, liked_account_by_me: res.liked, account_likes_count: res.account_likes_count };
    setMember(next);
    if (onMemberSync) onMemberSync(next);
  };

  const filteredPosts =
    tab === 'all' ? posts : posts.filter((p) => p.post_type === tab);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0A0A0A] dark:text-white truncate">
            <span>{member?.nickname ? `@${member.nickname}` : member?.full_name || 'Member Profile'}</span>
            {member?.is_verified ? <VerifiedBadge verified={1} /> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {loading || !member ? (
            <div className="py-12 text-center text-xs text-slate-500">
              {language === 'sw' ? 'Inapakia taarifa na machapisho...' : 'Loading member profile and posts...'}
            </div>
          ) : (
            <>
              {/* Instagram-style Member Header */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-200 dark:border-neutral-800">
                <div className="relative shrink-0 self-start sm:self-center">
                  <div
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[3px]"
                    style={{ background: `linear-gradient(135deg, ${accentColor}, #F59E0B)` }}
                  >
                    {member.avatar_url ? (
                      <img
                        src={member.avatar_url}
                        alt={member.full_name}
                        className="w-full h-full rounded-full object-cover border-2 border-white dark:border-[#141414]"
                      />
                    ) : (
                      <div
                        className="w-full h-full rounded-full text-white flex items-center justify-center text-xl font-bold border-2 border-white dark:border-[#141414]"
                        style={{ backgroundColor: accentColor }}
                      >
                        {String(member.full_name || 'M').slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <span
                    className={`absolute bottom-1 right-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border border-white dark:border-[#141414] ${
                      member.is_online
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-500 text-white'
                    }`}
                  >
                    {member.is_online ? 'Online' : 'Offline'}
                  </span>
                </div>

                <div className="flex-1 min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-lg font-extrabold text-[#0A0A0A] dark:text-white">
                          {member.full_name}
                        </h3>
                        <VerifiedBadge verified={member.is_verified} size="md" />
                      </div>
                      <div className="text-xs text-slate-500">
                        {[
                          member.nickname ? `@${member.nickname}` : '',
                          member.education_level || member.role,
                          member.school_name,
                          member.combination,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleLikeMember}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                          member.liked_account_by_me
                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-600'
                            : 'border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${member.liked_account_by_me ? 'fill-rose-600 text-rose-600' : ''}`} />
                        <span className="font-mono tabular-nums">{member.account_likes_count || 0}</span>
                        <span>{language === 'sw' ? 'Like' : 'Like'}</span>
                      </button>

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={handleToggleFollow}
                          style={!member.is_following ? { backgroundColor: accentColor } : undefined}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                            member.is_following
                              ? 'border border-slate-300 dark:border-neutral-700 text-[#0A0A0A] dark:text-white'
                              : 'text-white'
                          }`}
                        >
                          {member.is_following ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                          <span>{member.is_following ? (language === 'sw' ? 'Following' : 'Following') : 'Follow'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {member.bio && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{member.bio}</p>
                  )}

                  <div className="grid grid-cols-4 gap-2 pt-1 text-center sm:text-left">
                    <div>
                      <div className="text-base font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                        {posts.length}
                      </div>
                      <div className="text-[11px] text-slate-500">{language === 'sw' ? 'Posti' : 'Posts'}</div>
                    </div>
                    <div>
                      <div className="text-base font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                        {member.exams_count || 0}
                      </div>
                      <div className="text-[11px] text-slate-500">{language === 'sw' ? 'Mitihani' : 'Exams'}</div>
                    </div>
                    <div>
                      <div className="text-base font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                        {member.followers_count || 0}
                      </div>
                      <div className="text-[11px] text-slate-500">Followers</div>
                    </div>
                    <div>
                      <div className="text-base font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                        {(member.account_likes_count || 0) + (member.likes_received || 0)}
                      </div>
                      <div className="text-[11px] text-slate-500">Likes</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Filter Tabs inside Member View */}
              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#0F0F0F] rounded-xl border border-slate-200 dark:border-neutral-800">
                {(
                  [
                    ['all', language === 'sw' ? `Posti Zote (${posts.length})` : `All Posts (${posts.length})`],
                    ['exam', language === 'sw' ? 'Mitihani Aliyoweka' : 'Posted Exams'],
                    ['book', language === 'sw' ? 'Vitabu' : 'Books'],
                    ['tech_lesson', language === 'sw' ? 'Masomo ya IT' : 'Tech Lessons'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      tab === key
                        ? 'bg-white dark:bg-[#1C1C1C] text-[#0A0A0A] dark:text-white shadow-xs'
                        : 'text-slate-500 hover:text-[#0A0A0A] dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Formal Teacher Exams uploaded by this Member */}
              {exams.length > 0 && (tab === 'all' || tab === 'exam') && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {language === 'sw' ? `Mitihani Rasmi (${exams.length})` : `Published Examinations (${exams.length})`}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {exams.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          navigate('library', { examId: ex.id });
                        }}
                        className="text-left p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 hover:border-[var(--brand-accent)] transition-colors cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-semibold theme-accent-text">
                            {ex.subject_or_category} · {ex.level}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Clock className="w-3 h-3" />
                            {ex.duration_minutes}m
                          </span>
                        </div>
                        <div className="text-sm font-bold text-[#0A0A0A] dark:text-white line-clamp-1">
                          {language === 'sw' ? ex.title_sw : ex.title_en}
                        </div>
                        <div className="text-[11px] font-semibold theme-accent-text inline-flex items-center gap-1">
                          <BookOpen className="w-3 h-3" />
                          <span>{language === 'sw' ? 'Fungua Mtihani →' : 'Open Exam →'}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Member Posts List with Live Like & Comment */}
              {filteredPosts.length === 0 ? (
                <div className="py-10 text-center rounded-2xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#0F0F0F] text-xs text-slate-500">
                  {language === 'sw'
                    ? 'Mwanachama huyu hajachapisha posti kwenye sehemu hii bado.'
                    : 'No posts in this category from this member yet.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPosts.map((post) => (
                    <SocialPostCard
                      key={post.id}
                      post={post}
                      onUpdated={(upd) => setPosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)))}
                      onDeleted={(id) => setPosts((prev) => prev.filter((p) => Number(p.id) !== id))}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
