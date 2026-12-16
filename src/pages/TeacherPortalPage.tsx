import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Cpu,
  Megaphone,
  Users,
  Plus,
  HelpCircle,
  School,
  Camera,
  Award,
  FileText,
  Upload,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const TeacherPortalPage: React.FC = () => {
  const { user, token, navigate, t, language, accentColor } = useApp();
  const [overview, setOverview] = useState<any | null>(null);
  const [tab, setTab] = useState<
    'schools' | 'school_media' | 'subjects' | 'courses' | 'lessons' | 'exams' | 'students' | 'announce'
  >('schools');
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  // School Registration Form (Walimu)
  const [schoolName, setSchoolName] = useState('');
  const [schoolNo, setSchoolNo] = useState('');
  const [schoolLevel, setSchoolLevel] = useState('Secondary');
  const [schoolRegion, setSchoolRegion] = useState('Dar es Salaam');
  const [schoolDistrict, setSchoolDistrict] = useState('');
  const [schoolPhone, setSchoolPhone] = useState('');
  const [schoolMotto, setSchoolMotto] = useState('');
  const [schoolBio, setSchoolBio] = useState('');
  const [schoolPhotoBase64, setSchoolPhotoBase64] = useState('');
  const [schoolPhotoName, setSchoolPhotoName] = useState('');

  // Post School Update Form (Instagram Feed)
  const [targetSchoolId, setTargetSchoolId] = useState('');
  const [updTitle, setUpdTitle] = useState('');
  const [updCaption, setUpdCaption] = useState('');
  const [updType, setUpdType] = useState('news');
  const [updPhotoBase64, setUpdPhotoBase64] = useState('');
  const [updPhotoName, setUpdPhotoName] = useState('');

  // School Photo, Results & Exam Forms
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryPhotoBase64, setGalleryPhotoBase64] = useState('');
  const [galleryPhotoName, setGalleryPhotoName] = useState('');

  const [resExamName, setResExamName] = useState('');
  const [resYear, setResYear] = useState('2026');
  const [resDiv1, setResDiv1] = useState('45');
  const [resDiv2, setResDiv2] = useState('28');
  const [resDiv3, setResDiv3] = useState('12');
  const [resGpa, setResGpa] = useState('1.85');
  const [resSource, setResSource] = useState<'SCHOOL' | 'NECTA'>('SCHOOL');

  const [schExamTitle, setSchExamTitle] = useState('');
  const [schExamSubject, setSchExamSubject] = useState('Mathematics');
  const [schExamDuration, setSchExamDuration] = useState('90');
  const [schExamPdfName, setSchExamPdfName] = useState('');
  const [schExamPdfBase64, setSchExamPdfBase64] = useState('');

  // Legacy Academic & Tech Forms
  const [subjTitleEn, setSubjTitleEn] = useState('');
  const [subjTitleSw, setSubjTitleSw] = useState('');
  const [subjLevel, setSubjLevel] = useState('Secondary');
  const [subjDescEn, setSubjDescEn] = useState('');
  const [subjNotesEn, setSubjNotesEn] = useState('');

  const [courseTitleEn, setCourseTitleEn] = useState('');
  const [courseCat, setCourseCat] = useState('programming');
  const [courseLevel, setCourseLevel] = useState('Beginner');
  const [courseDescEn, setCourseDescEn] = useState('');

  const [lessonCourseId, setLessonCourseId] = useState('');
  const [lessonTitleEn, setLessonTitleEn] = useState('');
  const [lessonContentEn, setLessonContentEn] = useState('');
  const [lessonCode, setLessonCode] = useState('');

  const [examId, setExamId] = useState('');
  const [qText, setQText] = useState('');
  const [qOpts, setQOpts] = useState('Option A, Option B, Option C, Option D');
  const [qCorrect, setQCorrect] = useState('');

  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');

  const loadOverview = () => {
    if (!token) return;
    apiRequest<any>('/api/teacher/overview', { token })
      .then((res) => {
        setOverview(res);
        if (res.schools?.length && !targetSchoolId) setTargetSchoolId(String(res.schools[0].id));
        if (res.courses?.length && !lessonCourseId) setLessonCourseId(String(res.courses[0].id));
        if (res.exams?.length && !examId) setExamId(String(res.exams[0].id));
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadOverview();
  }, [token]);

  if (
    !user ||
    !token ||
    (user.role !== 'teacher' && !['admin', 'super_admin', 'academic_manager'].includes(user.role))
  ) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8">
          <h1 className="text-2xl font-bold text-[#0A0A0A] dark:text-white mb-2">{t('teachersPortal')}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
            {language === 'sw'
              ? 'Ingia au jisajili ukiwa na akaunti ya Mwalimu (Teacher) ili uweze kusajili Shule yako na namba ya NECTA, kuposti update za picha, matokeo na mitihani.'
              : 'Sign in with a Teacher account (or register as a Teacher) to register your School with its NECTA number, post school updates, upload photos, and publish exams.'}
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
            >
              {t('signIn')}
            </button>
            <button
              type="button"
              onClick={() => navigate('register')}
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
            >
              {language === 'sw' ? 'Jisajili Kama Mwalimu' : 'Register as Teacher'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const clearFeedback = () => {
    setMsg('');
    setErrMsg('');
  };

  const registerSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    try {
      const res = await apiRequest<{ school: any }>('/api/teacher/schools', {
        method: 'POST',
        token,
        body: {
          name: schoolName,
          school_number: schoolNo,
          level: schoolLevel,
          region: schoolRegion,
          district: schoolDistrict,
          phone: schoolPhone,
          motto: schoolMotto,
          bio_sw: schoolBio,
          bio_en: schoolBio,
          photo_base64: schoolPhotoBase64,
        },
      });
      setSchoolName('');
      setSchoolNo('');
      setSchoolDistrict('');
      setSchoolPhone('');
      setSchoolMotto('');
      setSchoolBio('');
      setSchoolPhotoBase64('');
      setSchoolPhotoName('');
      setTargetSchoolId(String(res.school.id));
      setMsg(
        language === 'sw'
          ? `Shule "${res.school.name}" (${res.school.school_number}) imesajiliwa na kuunganishwa na NECTA!`
          : `School "${res.school.name}" (${res.school.school_number}) registered and connected to NECTA!`
      );
      loadOverview();
    } catch (err: any) {
      setErrMsg(err.message || 'Imeshindikana kusajili shule.');
    }
  };

  const postSchoolUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!targetSchoolId) {
      setErrMsg('Chagua shule kwanza.');
      return;
    }
    try {
      await apiRequest(`/api/teacher/schools/${targetSchoolId}/updates`, {
        method: 'POST',
        token,
        body: {
          title: updTitle,
          caption: updCaption,
          update_type: updType,
          photo_base64: updPhotoBase64,
        },
      });
      setUpdTitle('');
      setUpdCaption('');
      setUpdPhotoBase64('');
      setUpdPhotoName('');
      setMsg(
        language === 'sw'
          ? 'Update ya shule imepostiwa na sasa inaonekana kwenye Shule Feed!'
          : 'School update published to the Instagram-style feed!'
      );
      loadOverview();
    } catch (err: any) {
      setErrMsg(err.message || 'Imeshindikana kuposti update.');
    }
  };

  const uploadSchoolPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    try {
      await apiRequest(`/api/teacher/schools/${targetSchoolId}/photos`, {
        method: 'POST',
        token,
        body: { title: galleryTitle, photo_base64: galleryPhotoBase64 },
      });
      setGalleryTitle('');
      setGalleryPhotoBase64('');
      setGalleryPhotoName('');
      setMsg(language === 'sw' ? 'Picha ya shule imehifadhiwa!' : 'School photo uploaded!');
      loadOverview();
    } catch (err: any) {
      setErrMsg(err.message || 'Imeshindikana kupakia picha.');
    }
  };

  const publishSchoolResults = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    try {
      await apiRequest(`/api/teacher/schools/${targetSchoolId}/results`, {
        method: 'POST',
        token,
        body: {
          exam_name: resExamName,
          year: Number(resYear),
          division_1: Number(resDiv1),
          division_2: Number(resDiv2),
          division_3: Number(resDiv3),
          gpa: Number(resGpa),
          source: resSource,
        },
      });
      setResExamName('');
      setMsg(language === 'sw' ? 'Matokeo ya shule yamechapishwa!' : 'School results published!');
    } catch (err: any) {
      setErrMsg(err.message || 'Imeshindikana kuchapisha matokeo.');
    }
  };

  const publishSchoolExam = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    try {
      await apiRequest(`/api/teacher/schools/${targetSchoolId}/exams`, {
        method: 'POST',
        token,
        body: {
          title_en: schExamTitle,
          title_sw: schExamTitle,
          subject_or_category: schExamSubject,
          duration_minutes: Number(schExamDuration),
          pdf_file_name: schExamPdfName,
          pdf_base64: schExamPdfBase64,
        },
      });
      setSchExamTitle('');
      setSchExamPdfName('');
      setSchExamPdfBase64('');
      setMsg(language === 'sw' ? 'Mtihani wa shule umewekwa!' : 'School examination published!');
      loadOverview();
    } catch (err: any) {
      setErrMsg(err.message || 'Imeshindikana kuweka mtihani.');
    }
  };

  const createSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    const res = await apiRequest<{ subject: any }>('/api/teacher/subjects', {
      method: 'POST',
      token,
      body: {
        title_en: subjTitleEn,
        title_sw: subjTitleSw || subjTitleEn,
        level: subjLevel,
        description_en: subjDescEn,
        notes_en: subjNotesEn,
      },
    });
    setSubjTitleEn('');
    setSubjTitleSw('');
    setSubjDescEn('');
    setSubjNotesEn('');
    setMsg(`Subject created (status: ${res.subject.status}).`);
    loadOverview();
  };

  const createCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    const res = await apiRequest<{ course: any }>('/api/teacher/courses', {
      method: 'POST',
      token,
      body: {
        title_en: courseTitleEn,
        category: courseCat,
        level: courseLevel,
        description_en: courseDescEn,
      },
    });
    setCourseTitleEn('');
    setCourseDescEn('');
    setMsg(`Course created (status: ${res.course.status}).`);
    loadOverview();
  };

  const createLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    await apiRequest('/api/teacher/lessons', {
      method: 'POST',
      token,
      body: {
        course_id: Number(lessonCourseId),
        title_en: lessonTitleEn,
        content_en: lessonContentEn,
        practical_code: lessonCode,
      },
    });
    setLessonTitleEn('');
    setLessonContentEn('');
    setLessonCode('');
    setMsg('Lesson added to course.');
    loadOverview();
  };

  const addQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    await apiRequest(`/api/teacher/exams/${examId}/questions`, {
      method: 'POST',
      token,
      body: {
        question_type: 'mcq',
        question_text_en: qText,
        options: qOpts.split(',').map((s) => s.trim()).filter(Boolean),
        correct_answer: qCorrect,
      },
    });
    setQText('');
    setQCorrect('');
    setMsg('Question added to examination.');
  };

  const publishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    await apiRequest('/api/teacher/announcements', {
      method: 'POST',
      token,
      body: { title_en: annTitle, message_en: annMsg },
    });
    setAnnTitle('');
    setAnnMsg('');
    setMsg('Announcement published to students.');
  };

  const schoolList: any[] = overview?.schools || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{t('teachersPortal')}</h1>
          <p className="text-xs text-slate-500 mt-1">
            {language === 'sw' ? 'Mwalimu:' : 'Instructor:'} {user.full_name} ·{' '}
            {overview?.approved
              ? language === 'sw'
                ? 'Mwalimu Aliyethibitishwa (Sajili Shule & Post Updates)'
                : 'Approved Instructor'
              : 'Content submissions follow Admin approval policy'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('learn')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-bold text-[#0A0A0A] dark:text-white cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{language === 'sw' ? 'Fungua Ukurasa wa Shule' : 'Open Shule Hub'}</span>
          </button>
        </div>
      </div>

      {msg && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}
      {errMsg && (
        <div className="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
          {errMsg}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#141414] rounded-xl border border-slate-200 dark:border-neutral-800 w-fit max-w-full overflow-x-auto">
        {(
          [
            ['schools', language === 'sw' ? 'Sajili Shule & Update' : 'Register School & Post', School],
            ['school_media', language === 'sw' ? 'Picha, Matokeo & Mitihani' : 'Photos, Results & Exams', Camera],
            ['subjects', 'Subjects', BookOpen],
            ['courses', 'Courses', Cpu],
            ['lessons', 'Add Lesson', Plus],
            ['exams', 'Exam Questions', HelpCircle],
            ['students', 'Student Progress', Users],
            ['announce', 'Announcements', Megaphone],
          ] as const
        ).map(([k, label, Icon]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            style={tab === k ? { backgroundColor: accentColor } : undefined}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === k ? 'text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: REGISTER SCHOOL + POST INSTAGRAM UPDATE */}
      {tab === 'schools' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form A: Sajili Shule Mpya */}
          <form
            onSubmit={registerSchool}
            className="lg:col-span-6 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <School className="w-5 h-5" style={{ color: accentColor }} />
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                {language === 'sw' ? 'Sajili Shule Mpya (Na Namba ya NECTA)' : 'Register New School'}
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              {language === 'sw'
                ? 'Shule ikisajiliwa itaunganishwa otomatiki na matokeo ya NECTA kulingana na namba ya shule na kuonekana kwenye orodha ya Shule.'
                : 'Registered schools automatically link NECTA results by school center number and appear on the Shule Hub.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={schoolName ?? ''}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder={language === 'sw' ? 'Jina la Shule (mf. Mzumbe Secondary)' : 'School Name'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
              <input
                type="text"
                required
                value={schoolNo ?? ''}
                onChange={(e) => setSchoolNo(e.target.value.toUpperCase())}
                placeholder={language === 'sw' ? 'Namba ya Shule (mf. S0135)' : 'NECTA Number (e.g. S0135)'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm font-mono uppercase"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={schoolLevel ?? 'Secondary'}
                onChange={(e) => setSchoolLevel(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              >
                {['Primary', 'Secondary', 'Advanced', 'College', 'University'].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={schoolRegion ?? ''}
                onChange={(e) => setSchoolRegion(e.target.value)}
                placeholder={language === 'sw' ? 'Mkoa (mf. Morogoro)' : 'Region'}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
              <input
                type="text"
                value={schoolPhone ?? ''}
                onChange={(e) => setSchoolPhone(e.target.value)}
                placeholder={language === 'sw' ? 'Simu ya Shule' : 'School Phone'}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={schoolDistrict ?? ''}
                onChange={(e) => setSchoolDistrict(e.target.value)}
                placeholder={language === 'sw' ? 'Wilaya / Mji' : 'District'}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
              <input
                type="text"
                value={schoolMotto ?? ''}
                onChange={(e) => setSchoolMotto(e.target.value)}
                placeholder={language === 'sw' ? 'Kauli Mbiu (Motto)' : 'School Motto'}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>

            <textarea
              rows={2}
              value={schoolBio ?? ''}
              onChange={(e) => setSchoolBio(e.target.value)}
              placeholder={language === 'sw' ? 'Maelezo mafupi (BIO) kuhusu shule...' : 'Short school bio...'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />

            <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-neutral-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <span className="inline-flex items-center gap-2 truncate">
                <Upload className="w-4 h-4 shrink-0" />
                <span>
                  {schoolPhotoName ||
                    (language === 'sw' ? 'Pakia Picha / Nembo ya Shule (JPG/PNG)' : 'Upload School Photo / Logo')}
                </span>
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setSchoolPhotoName(file.name);
                  setSchoolPhotoBase64(await readFileAsBase64(file));
                }}
              />
            </label>

            <button
              type="submit"
              style={{ backgroundColor: accentColor }}
              className="w-full py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
            >
              {language === 'sw' ? 'Sajili Shule & Unganisha NECTA' : 'Register School & Link NECTA'}
            </button>
          </form>

          {/* Form B: Post Update ya Shule (Instagram Feed) */}
          <form
            key="teacher-post-update-form"
            onSubmit={postSchoolUpdate}
            className="lg:col-span-6 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5" style={{ color: accentColor }} />
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                {language === 'sw' ? 'Post Update ya Shule (Instagram Feed)' : 'Post School Update'}
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              {language === 'sw'
                ? 'Chapisha taarifa mpya na picha itakayoonekana moja kwa moja kwenye Feed ya Shule zote na wasifu wa shule husika.'
                : 'Publish a photo update directly to the All School Updates feed and the school profile.'}
            </p>

            <select
              value={targetSchoolId ?? ''}
              onChange={(e) => setTargetSchoolId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            >
              {schoolList.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name} ({sc.school_number})
                </option>
              ))}
            </select>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={updTitle ?? ''}
                onChange={(e) => setUpdTitle(e.target.value)}
                placeholder={language === 'sw' ? 'Kichwa cha Update...' : 'Update Headline...'}
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
              <select
                value={updType ?? 'news'}
                onChange={(e) => setUpdType(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              >
                <option value="news">{language === 'sw' ? 'Habari / Matukio' : 'News'}</option>
                <option value="results">{language === 'sw' ? 'Matokeo' : 'Results'}</option>
                <option value="exam">{language === 'sw' ? 'Mitihani' : 'Exam'}</option>
                <option value="event">{language === 'sw' ? 'Tukio la Shule' : 'Event'}</option>
              </select>
            </div>

            <textarea
              rows={4}
              required
              value={updCaption ?? ''}
              onChange={(e) => setUpdCaption(e.target.value)}
              placeholder={language === 'sw' ? 'Andika maelezo kamili ya update ya shule...' : 'Write caption...'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />

            <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-neutral-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <span className="inline-flex items-center gap-2 truncate">
                <Upload className="w-4 h-4 shrink-0" />
                <span>
                  {updPhotoName ||
                    (language === 'sw' ? 'Chagua Picha ya Update (Hiari, JPG/PNG)' : 'Attach Update Photo (Optional)')}
                </span>
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUpdPhotoName(file.name);
                  setUpdPhotoBase64(await readFileAsBase64(file));
                }}
              />
            </label>

            <button
              type="submit"
              style={{ backgroundColor: accentColor }}
              className="w-full py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
            >
              {language === 'sw' ? 'Chapisha Update Kwenye Shule Feed' : 'Publish Update to Feed'}
            </button>
          </form>

          {/* List of Registered Schools */}
          <div className="lg:col-span-12 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-3">
              {language === 'sw'
                ? `Shule Zilizosajiliwa (${schoolList.length})`
                : `Registered Schools (${schoolList.length})`}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {schoolList.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => navigate('learn', { schoolId: sc.id })}
                  className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-100 dark:border-neutral-800 text-left hover:border-[var(--brand-accent)] cursor-pointer"
                >
                  <img
                    src={sc.logo_url || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg'}
                    alt={sc.name}
                    className="w-11 h-11 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0A0A0A] dark:text-white truncate">{sc.name}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {sc.school_number} · {sc.region}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SCHOOL PHOTOS, RESULTS & EXAMS */}
      {tab === 'school_media' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-4 flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {language === 'sw' ? 'Chagua Shule Unayosimamia:' : 'Select School:'}
            </span>
            <select
              value={targetSchoolId ?? ''}
              onChange={(e) => setTargetSchoolId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm font-semibold"
            >
              {schoolList.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name} ({sc.school_number})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Upload School Gallery Photo */}
            <form
              key="teacher-gallery-form"
              onSubmit={uploadSchoolPhoto}
              className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
            >
              <div className="flex items-center gap-2 font-bold text-sm text-[#0A0A0A] dark:text-white">
                <Camera className="w-4 h-4" style={{ color: accentColor }} />
                <span>{language === 'sw' ? 'Pakia Picha za Shule' : 'Upload School Photo'}</span>
              </div>
              <input
                type="text"
                value={galleryTitle ?? ''}
                onChange={(e) => setGalleryTitle(e.target.value)}
                placeholder={language === 'sw' ? 'Maelezo mafupi ya picha...' : 'Photo caption...'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
              <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-neutral-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <span className="inline-flex items-center gap-2 truncate">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>{galleryPhotoName || (language === 'sw' ? 'Chagua Picha (JPG/PNG)' : 'Select Image')}</span>
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setGalleryPhotoName(file.name);
                    setGalleryPhotoBase64(await readFileAsBase64(file));
                  }}
                />
              </label>
              <button
                type="submit"
                style={{ backgroundColor: accentColor }}
                className="w-full py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
              >
                {language === 'sw' ? 'Pakia Picha' : 'Upload Photo'}
              </button>
            </form>

            {/* Publish School / NECTA Result */}
            <form
              key="teacher-results-form"
              onSubmit={publishSchoolResults}
              className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
            >
              <div className="flex items-center gap-2 font-bold text-sm text-[#0A0A0A] dark:text-white">
                <Award className="w-4 h-4" style={{ color: accentColor }} />
                <span>{language === 'sw' ? 'Chapisha Matokeo ya Shule' : 'Publish School Results'}</span>
              </div>
              <input
                type="text"
                required
                value={resExamName ?? ''}
                onChange={(e) => setResExamName(e.target.value)}
                placeholder={language === 'sw' ? 'Mf. Mock Form 4 Term 1' : 'Exam Name'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={resSource ?? 'SCHOOL'}
                  onChange={(e) => setResSource(e.target.value as 'SCHOOL' | 'NECTA')}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                >
                  <option value="SCHOOL">School Internal</option>
                  <option value="NECTA">NECTA Official</option>
                </select>
                <input
                  type="number"
                  value={resYear ?? ''}
                  onChange={(e) => setResYear(e.target.value)}
                  placeholder="Year"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <input
                  type="number"
                  value={resDiv1 ?? ''}
                  onChange={(e) => setResDiv1(e.target.value)}
                  placeholder="Div I"
                  className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                />
                <input
                  type="number"
                  value={resDiv2 ?? ''}
                  onChange={(e) => setResDiv2(e.target.value)}
                  placeholder="Div II"
                  className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                />
                <input
                  type="number"
                  value={resDiv3 ?? ''}
                  onChange={(e) => setResDiv3(e.target.value)}
                  placeholder="Div III"
                  className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                />
                <input
                  type="text"
                  value={resGpa ?? ''}
                  onChange={(e) => setResGpa(e.target.value)}
                  placeholder="GPA"
                  className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: accentColor }}
                className="w-full py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
              >
                {language === 'sw' ? 'Hifadhi Matokeo' : 'Publish Results'}
              </button>
            </form>

            {/* Upload School Exam */}
            <form
              key="teacher-school-exam-form"
              onSubmit={publishSchoolExam}
              className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
            >
              <div className="flex items-center gap-2 font-bold text-sm text-[#0A0A0A] dark:text-white">
                <FileText className="w-4 h-4" style={{ color: accentColor }} />
                <span>{language === 'sw' ? 'Weka Mtihani wa Shule (PDF)' : 'Add School Exam (PDF)'}</span>
              </div>
              <input
                type="text"
                required
                value={schExamTitle ?? ''}
                onChange={(e) => setSchExamTitle(e.target.value)}
                placeholder={language === 'sw' ? 'Jina la Mtihani...' : 'Exam Title...'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={schExamSubject ?? ''}
                  onChange={(e) => setSchExamSubject(e.target.value)}
                  placeholder="Subject"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="number"
                  value={schExamDuration ?? ''}
                  onChange={(e) => setSchExamDuration(e.target.value)}
                  placeholder="Minutes"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
              </div>
              <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-neutral-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <span className="inline-flex items-center gap-2 truncate">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>{schExamPdfName || (language === 'sw' ? 'Pakia PDF ya Mtihani (Hiari)' : 'Upload Exam PDF')}</span>
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setSchExamPdfName(file.name);
                    setSchExamPdfBase64(await readFileAsBase64(file));
                  }}
                />
              </label>
              <button
                type="submit"
                style={{ backgroundColor: accentColor }}
                className="w-full py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer"
              >
                {language === 'sw' ? 'Chapisha Mtihani' : 'Publish Exam'}
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'subjects' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            key="teacher-subjects-form"
            onSubmit={createSubject}
            className="lg:col-span-5 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
          >
            <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Create Academic Subject</h2>
            <input
              type="text"
              required
              value={subjTitleEn ?? ''}
              onChange={(e) => setSubjTitleEn(e.target.value)}
              placeholder="Subject Title (English)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
            <input
              type="text"
              value={subjTitleSw ?? ''}
              onChange={(e) => setSubjTitleSw(e.target.value)}
              placeholder="Jina la Somo (Kiswahili)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
            <select
              value={subjLevel ?? 'Secondary'}
              onChange={(e) => setSubjLevel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            >
              {['Primary', 'Secondary', 'Advanced', 'College', 'University', 'Professional'].map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              required
              value={subjDescEn ?? ''}
              onChange={(e) => setSubjDescEn(e.target.value)}
              placeholder="Subject description"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
            <textarea
              rows={4}
              value={subjNotesEn ?? ''}
              onChange={(e) => setSubjNotesEn(e.target.value)}
              placeholder="Detailed learning notes..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
            >
              Submit Subject
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">Academic Subjects</h2>
            <div className="space-y-2.5">
              {(overview?.subjects || []).map((s: any) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-100 dark:border-neutral-800 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#0A0A0A] dark:text-white">{s.title_en}</div>
                    <div className="text-slate-500">{s.level}</div>
                  </div>
                  <span className="font-semibold capitalize theme-accent-text">{s.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'courses' && (
        <form
          key="teacher-courses-form"
          onSubmit={createCourse}
          className="max-w-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
        >
          <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Create Tech or Skill Course</h2>
          <input
            type="text"
            required
            value={courseTitleEn ?? ''}
            onChange={(e) => setCourseTitleEn(e.target.value)}
            placeholder="Course Title"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={courseCat ?? 'computer_studies'}
              onChange={(e) => setCourseCat(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            >
              <option value="computer_studies">Computer Studies</option>
              <option value="it">Information Technology</option>
              <option value="programming">Programming</option>
              <option value="cybersecurity">Cybersecurity</option>
              <option value="ai">Artificial Intelligence</option>
              <option value="digital_skills">Digital Skills</option>
              <option value="advanced_tech">Advanced Tech</option>
            </select>
            <select
              value={courseLevel ?? 'Beginner'}
              onChange={(e) => setCourseLevel(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <textarea
            rows={4}
            required
            value={courseDescEn ?? ''}
            onChange={(e) => setCourseDescEn(e.target.value)}
            placeholder="Course description..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
          >
            Submit Course
          </button>
        </form>
      )}

      {tab === 'lessons' && (
        <form
          key="teacher-lessons-form"
          onSubmit={createLesson}
          className="max-w-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
        >
          <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Upload Lesson Content</h2>
          <select
            value={lessonCourseId ?? ''}
            onChange={(e) => setLessonCourseId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          >
            {(overview?.courses || []).map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.title_en}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={lessonTitleEn ?? ''}
            onChange={(e) => setLessonTitleEn(e.target.value)}
            placeholder="Lesson Title"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <textarea
            rows={4}
            required
            value={lessonContentEn ?? ''}
            onChange={(e) => setLessonContentEn(e.target.value)}
            placeholder="Lesson tutorial prose..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <textarea
            rows={3}
            value={lessonCode ?? ''}
            onChange={(e) => setLessonCode(e.target.value)}
            placeholder="Optional practical code or lab snippet..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-mono"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
          >
            Add Lesson
          </button>
        </form>
      )}

      {tab === 'exams' && (
        <form
          key="teacher-exams-form"
          onSubmit={addQuestion}
          className="max-w-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
        >
          <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Add Examination Question</h2>
          <select
            value={examId ?? ''}
            onChange={(e) => setExamId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          >
            {(overview?.exams || []).map((ex: any) => (
              <option key={ex.id} value={ex.id}>
                {ex.title_en}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={qText ?? ''}
            onChange={(e) => setQText(e.target.value)}
            placeholder="Question text"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <input
            type="text"
            value={qOpts ?? ''}
            onChange={(e) => setQOpts(e.target.value)}
            placeholder="Comma-separated choices"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <input
            type="text"
            required
            value={qCorrect ?? ''}
            onChange={(e) => setQCorrect(e.target.value)}
            placeholder="Exact correct answer"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl theme-accent-bg text-xs font-semibold cursor-pointer"
          >
            Add Question
          </button>
        </form>
      )}

      {tab === 'students' && (
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 overflow-x-auto">
          <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">
            Assigned Student Progress
          </h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-neutral-800 text-slate-500">
                <th className="py-2 pr-4">Student</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Completed Items</th>
                <th className="py-2">Average Exam</th>
              </tr>
            </thead>
            <tbody>
              {(overview?.students || []).map((st: any) => (
                <tr key={st.id} className="border-b border-slate-100 dark:border-neutral-800/60">
                  <td className="py-2.5 pr-4 font-semibold text-[#0A0A0A] dark:text-white">{st.full_name}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{st.email}</td>
                  <td className="py-2.5 pr-4 font-mono tabular-nums">{st.completed_items}</td>
                  <td className="py-2.5 font-mono tabular-nums">
                    {st.avg_exam_score !== null ? `${st.avg_exam_score}%` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'announce' && (
        <form
          key="teacher-announce-form"
          onSubmit={publishAnnouncement}
          className="max-w-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
        >
          <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Publish Announcement</h2>
          <input
            type="text"
            required
            value={annTitle ?? ''}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement Title"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <textarea
            rows={4}
            required
            value={annMsg ?? ''}
            onChange={(e) => setAnnMsg(e.target.value)}
            placeholder="Message to students..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
          >
            Publish Announcement
          </button>
        </form>
      )}
    </div>
  );
};
