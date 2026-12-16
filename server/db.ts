import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.resolve(process.cwd(), 'smartothro.db');

export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      education_level TEXT DEFAULT '',
      school_name TEXT DEFAULT '',
      combination TEXT DEFAULT '',
      teaching_subject TEXT DEFAULT '',
      qualification TEXT DEFAULT '',
      experience_years TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      status TEXT NOT NULL DEFAULT 'active',
      avatar_url TEXT DEFAULT '',
      language_pref TEXT NOT NULL DEFAULT 'en',
      theme_pref TEXT NOT NULL DEFAULT 'light',
      email_verified INTEGER NOT NULL DEFAULT 1,
      teacher_approved INTEGER NOT NULL DEFAULT 0,
      assigned_permissions TEXT DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      role_scope TEXT NOT NULL DEFAULT 'user',
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title_en TEXT NOT NULL,
      title_sw TEXT NOT NULL,
      level TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_sw TEXT NOT NULL,
      notes_en TEXT NOT NULL,
      notes_sw TEXT NOT NULL,
      video_title TEXT DEFAULT '',
      video_duration TEXT DEFAULT '18 mins',
      video_transcript TEXT DEFAULT '',
      pdf_summary TEXT DEFAULT '',
      examples_json TEXT NOT NULL DEFAULT '[]',
      exercises_json TEXT NOT NULL DEFAULT '[]',
      image_url TEXT DEFAULT '',
      teacher_id INTEGER,
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title_en TEXT NOT NULL,
      title_sw TEXT NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT 'Beginner',
      description_en TEXT NOT NULL,
      description_sw TEXT NOT NULL,
      image_url TEXT DEFAULT '',
      project_brief_en TEXT DEFAULT '',
      project_brief_sw TEXT DEFAULT '',
      teacher_id INTEGER,
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER,
      subject_id INTEGER,
      order_index INTEGER NOT NULL DEFAULT 1,
      title_en TEXT NOT NULL,
      title_sw TEXT NOT NULL,
      content_en TEXT NOT NULL,
      content_sw TEXT NOT NULL,
      video_url TEXT DEFAULT '',
      pdf_url TEXT DEFAULT '',
      duration_mins INTEGER NOT NULL DEFAULT 20,
      practical_code TEXT DEFAULT '',
      exercise_prompt TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS library_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name_en TEXT NOT NULL,
      name_sw TEXT NOT NULL,
      description_en TEXT DEFAULT '',
      description_sw TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      category_slug TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_sw TEXT NOT NULL,
      cover_url TEXT DEFAULT '',
      content_chapters_json TEXT NOT NULL DEFAULT '[]',
      pdf_downloadable INTEGER NOT NULL DEFAULT 1,
      pages INTEGER NOT NULL DEFAULT 120,
      year INTEGER NOT NULL DEFAULT 2026,
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS examinations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title_en TEXT NOT NULL,
      title_sw TEXT NOT NULL,
      exam_type TEXT NOT NULL DEFAULT 'online_exam',
      subject_or_category TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT 'Secondary',
      duration_minutes INTEGER NOT NULL DEFAULT 20,
      pass_score INTEGER NOT NULL DEFAULT 60,
      pdf_url TEXT DEFAULT '',
      pdf_pages INTEGER NOT NULL DEFAULT 8,
      pdf_file_size TEXT NOT NULL DEFAULT '1.4 MB',
      is_premium INTEGER NOT NULL DEFAULT 0,
      year INTEGER NOT NULL DEFAULT 2024,
      instructions_text TEXT DEFAULT '',
      marking_scheme_text TEXT DEFAULT '',
      pdf_preview_text TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL,
      question_type TEXT NOT NULL DEFAULT 'mcq',
      question_text_en TEXT NOT NULL,
      question_text_sw TEXT NOT NULL,
      options_json TEXT NOT NULL DEFAULT '[]',
      correct_answer TEXT NOT NULL,
      explanation_en TEXT NOT NULL,
      explanation_sw TEXT NOT NULL,
      points INTEGER NOT NULL DEFAULT 10,
      FOREIGN KEY (exam_id) REFERENCES examinations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exam_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      exam_id INTEGER NOT NULL,
      score INTEGER NOT NULL,
      total_points INTEGER NOT NULL,
      percentage INTEGER NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0,
      answers_json TEXT NOT NULL DEFAULT '{}',
      time_taken_seconds INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (exam_id) REFERENCES examinations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cert_code TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      course_title TEXT NOT NULL,
      student_name TEXT NOT NULL,
      issued_at TEXT NOT NULL DEFAULT (datetime('now')),
      verified_count INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS learning_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      progress_percent INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      last_position TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, item_type, item_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, item_type, item_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS personal_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      subject_tag TEXT DEFAULT 'General',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_timetable (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      day_of_week TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      subject_title TEXT NOT NULL,
      notes TEXT DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS forum_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      category TEXT NOT NULL DEFAULT 'Academic',
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      likes INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS forum_replies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (post_id) REFERENCES forum_posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS news_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title_en TEXT NOT NULL,
      title_sw TEXT NOT NULL,
      summary_en TEXT NOT NULL,
      summary_sw TEXT NOT NULL,
      body_en TEXT NOT NULL,
      body_sw TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Education',
      source_name TEXT NOT NULL DEFAULT 'OThroNekam+ Academy',
      image_url TEXT DEFAULT '',
      external_url TEXT DEFAULT '',
      is_external INTEGER NOT NULL DEFAULT 0,
      live_status TEXT NOT NULL DEFAULT 'live',
      published_at TEXT NOT NULL DEFAULT (datetime('now')),
      status TEXT NOT NULL DEFAULT 'published'
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title_en TEXT NOT NULL,
      title_sw TEXT NOT NULL,
      message_en TEXT NOT NULL,
      message_sw TEXT NOT NULL,
      audience TEXT NOT NULL DEFAULT 'all',
      source_name TEXT NOT NULL DEFAULT 'OThroNekam+',
      image_url TEXT DEFAULT '',
      live_status TEXT NOT NULL DEFAULT 'live',
      scheduled_at TEXT NOT NULL DEFAULT (datetime('now')),
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS daily_tips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tip_en TEXT NOT NULL,
      tip_sw TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Study Habit'
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      title_en TEXT NOT NULL,
      title_sw TEXT NOT NULL,
      message_en TEXT NOT NULL,
      message_sw TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER,
      actor_email TEXT NOT NULL DEFAULT 'system',
      action TEXT NOT NULL,
      target_type TEXT DEFAULT '',
      target_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS page_visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL,
      visited_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS study_videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title_en TEXT NOT NULL,
      title_sw TEXT NOT NULL,
      bio_en TEXT NOT NULL DEFAULT '',
      bio_sw TEXT NOT NULL DEFAULT '',
      video_format TEXT NOT NULL DEFAULT 'reel',
      video_url TEXT NOT NULL,
      tiktok_link TEXT DEFAULT '',
      education_level TEXT NOT NULL DEFAULT 'All',
      subject_tag TEXT NOT NULL DEFAULT 'General',
      duration_label TEXT DEFAULT '3 mins',
      thumbnail_url TEXT DEFAULT '',
      likes_count INTEGER NOT NULL DEFAULT 0,
      created_by INTEGER,
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS study_video_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(video_id, user_id),
      FOREIGN KEY (video_id) REFERENCES study_videos(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_video_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      author_avatar TEXT DEFAULT '',
      comment_text TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (video_id) REFERENCES study_videos(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS elara_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      preferred_name TEXT DEFAULT '',
      target_subject TEXT DEFAULT '',
      education_level TEXT DEFAULT '',
      skill_tier TEXT DEFAULT 'beginner',
      learning_goal TEXT DEFAULT '',
      preferred_language TEXT DEFAULT 'en',
      time_commitment TEXT DEFAULT '',
      prior_experience TEXT DEFAULT '',
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      onboarding_step INTEGER NOT NULL DEFAULT 0,
      onboarding_answers_json TEXT NOT NULL DEFAULT '{}',
      learning_plan_json TEXT NOT NULL DEFAULT '{}',
      active_lesson_title TEXT DEFAULT '',
      active_lesson_topic TEXT DEFAULT '',
      voice_name TEXT DEFAULT 'Zephyr',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS elara_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      session_type TEXT NOT NULL DEFAULT 'lesson',
      mode TEXT NOT NULL DEFAULT 'voice',
      topic TEXT DEFAULT '',
      summary TEXT DEFAULT '',
      transcript_json TEXT NOT NULL DEFAULT '[]',
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coin_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      package_id TEXT NOT NULL,
      package_name TEXT NOT NULL,
      coins_added INTEGER NOT NULL DEFAULT 0,
      seconds_added INTEGER NOT NULL DEFAULT 0,
      amount_tzs INTEGER NOT NULL DEFAULT 0,
      provider TEXT DEFAULT 'M-Pesa',
      phone TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS schools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      school_number TEXT NOT NULL UNIQUE,
      level TEXT NOT NULL DEFAULT 'Secondary',
      region TEXT NOT NULL DEFAULT 'Dar es Salaam',
      district TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      motto TEXT DEFAULT '',
      bio_en TEXT DEFAULT '',
      bio_sw TEXT DEFAULT '',
      logo_url TEXT DEFAULT '',
      cover_url TEXT DEFAULT '',
      owner_teacher_id INTEGER,
      verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (owner_teacher_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS school_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      school_id INTEGER NOT NULL,
      author_id INTEGER,
      author_name TEXT NOT NULL DEFAULT 'School Academic Desk',
      title TEXT NOT NULL,
      caption TEXT NOT NULL,
      image_url TEXT DEFAULT '',
      update_type TEXT NOT NULL DEFAULT 'news',
      likes_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS school_update_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      update_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(update_id, user_id),
      FOREIGN KEY (update_id) REFERENCES school_updates(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS school_update_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      update_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      comment_text TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (update_id) REFERENCES school_updates(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS school_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      school_id INTEGER NOT NULL,
      uploaded_by INTEGER,
      title TEXT DEFAULT '',
      image_url TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS school_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      school_id INTEGER NOT NULL,
      source TEXT NOT NULL DEFAULT 'NECTA',
      exam_name TEXT NOT NULL,
      year INTEGER NOT NULL DEFAULT 2025,
      division_1 INTEGER NOT NULL DEFAULT 0,
      division_2 INTEGER NOT NULL DEFAULT 0,
      division_3 INTEGER NOT NULL DEFAULT 0,
      division_4 INTEGER NOT NULL DEFAULT 0,
      division_0 INTEGER NOT NULL DEFAULT 0,
      gpa REAL NOT NULL DEFAULT 0,
      pass_rate REAL NOT NULL DEFAULT 100,
      national_rank TEXT DEFAULT '',
      regional_rank TEXT DEFAULT '',
      details_json TEXT NOT NULL DEFAULT '[]',
      official_url TEXT DEFAULT 'https://matokeo.necta.go.tz',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_follows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      follower_id INTEGER NOT NULL,
      following_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(follower_id, following_id),
      FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      post_type TEXT NOT NULL DEFAULT 'post',
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      subject_or_school TEXT DEFAULT '',
      level TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      pdf_url TEXT DEFAULT '',
      pdf_name TEXT DEFAULT '',
      likes_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_post_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(post_id, user_id),
      FOREIGN KEY (post_id) REFERENCES user_posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_post_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      author_nickname TEXT DEFAULT '',
      author_avatar TEXT DEFAULT '',
      comment_text TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (post_id) REFERENCES user_posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_account_likes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      target_user_id INTEGER NOT NULL,
      liker_user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(target_user_id, liker_user_id),
      FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (liker_user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS it_service_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      service_category TEXT NOT NULL,
      service_name TEXT NOT NULL,
      target_input TEXT DEFAULT '',
      quantity INTEGER NOT NULL DEFAULT 1,
      price_tzs INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      reference_code TEXT NOT NULL,
      details_json TEXT DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS it_daily_gifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      claim_date TEXT NOT NULL,
      gift_type TEXT NOT NULL DEFAULT 'daily',
      promo_code TEXT DEFAULT '',
      reward_label TEXT NOT NULL,
      coins_awarded INTEGER NOT NULL DEFAULT 3,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS it_games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      platform TEXT NOT NULL DEFAULT 'Android APK',
      file_size TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      download_url TEXT NOT NULL,
      downloads_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS it_movies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      genre TEXT NOT NULL DEFAULT 'Tech & Sci-Fi',
      year INTEGER NOT NULL DEFAULT 2026,
      duration TEXT NOT NULL DEFAULT '1h 45m',
      rating TEXT NOT NULL DEFAULT '4.8',
      synopsis_sw TEXT NOT NULL DEFAULT '',
      synopsis_en TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      stream_url TEXT NOT NULL DEFAULT '',
      download_url TEXT NOT NULL DEFAULT '',
      stream_type TEXT NOT NULL DEFAULT 'mp4',
      action_mode TEXT NOT NULL DEFAULT 'both',
      access_tier TEXT NOT NULL DEFAULT 'free',
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'published',
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS it_channels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Tanzania',
      program TEXT NOT NULL DEFAULT '',
      schedule TEXT NOT NULL DEFAULT 'Live 24/7',
      quality TEXT NOT NULL DEFAULT '1080p HD',
      access_tier TEXT NOT NULL DEFAULT 'free',
      stream_url TEXT NOT NULL DEFAULT '',
      stream_type TEXT NOT NULL DEFAULT 'm3u8',
      image_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published',
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS it_radios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      frequency TEXT NOT NULL DEFAULT 'FM Live',
      category TEXT NOT NULL DEFAULT 'Tanzania FM',
      show_title TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      stream_url TEXT NOT NULL DEFAULT '',
      stream_type TEXT NOT NULL DEFAULT 'mp3',
      status TEXT NOT NULL DEFAULT 'published',
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  const chanCols = (db.prepare(`PRAGMA table_info(it_channels)`).all() as { name: string }[]).map((c) => c.name);
  if (!chanCols.includes('access_tier')) {
    db.exec(`ALTER TABLE it_channels ADD COLUMN access_tier TEXT NOT NULL DEFAULT 'free'`);
  }

  const movieCols = (db.prepare(`PRAGMA table_info(it_movies)`).all() as { name: string }[]).map((c) => c.name);
  if (!movieCols.includes('action_mode')) {
    db.exec(`ALTER TABLE it_movies ADD COLUMN action_mode TEXT NOT NULL DEFAULT 'both'`);
  }
  if (!movieCols.includes('download_url')) {
    db.exec(`ALTER TABLE it_movies ADD COLUMN download_url TEXT NOT NULL DEFAULT ''`);
  }
  if (!movieCols.includes('access_tier')) {
    db.exec(`ALTER TABLE it_movies ADD COLUMN access_tier TEXT NOT NULL DEFAULT 'free'`);
  }

  const userCols = (db.prepare(`PRAGMA table_info(users)`).all() as { name: string }[]).map((c) => c.name);
  if (!userCols.includes('education_level')) {
    db.exec(`ALTER TABLE users ADD COLUMN education_level TEXT DEFAULT ''`);
  }
  if (!userCols.includes('school_name')) {
    db.exec(`ALTER TABLE users ADD COLUMN school_name TEXT DEFAULT ''`);
  }
  if (!userCols.includes('combination')) {
    db.exec(`ALTER TABLE users ADD COLUMN combination TEXT DEFAULT ''`);
  }
  if (!userCols.includes('teaching_subject')) {
    db.exec(`ALTER TABLE users ADD COLUMN teaching_subject TEXT DEFAULT ''`);
  }
  if (!userCols.includes('qualification')) {
    db.exec(`ALTER TABLE users ADD COLUMN qualification TEXT DEFAULT ''`);
  }
  if (!userCols.includes('experience_years')) {
    db.exec(`ALTER TABLE users ADD COLUMN experience_years TEXT DEFAULT ''`);
  }
  if (!userCols.includes('is_premium')) {
    db.exec(`ALTER TABLE users ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 0`);
  }
  if (!userCols.includes('ai_coins')) {
    db.exec(`ALTER TABLE users ADD COLUMN ai_coins INTEGER NOT NULL DEFAULT 30`);
  }
  if (!userCols.includes('ai_voice_seconds')) {
    db.exec(`ALTER TABLE users ADD COLUMN ai_voice_seconds INTEGER NOT NULL DEFAULT 1800`);
  }
  if (!userCols.includes('ai_unlimited_until')) {
    db.exec(`ALTER TABLE users ADD COLUMN ai_unlimited_until TEXT DEFAULT ''`);
  }
  if (!userCols.includes('ai_package_expires_at')) {
    db.exec(`ALTER TABLE users ADD COLUMN ai_package_expires_at TEXT DEFAULT ''`);
  }
  if (!userCols.includes('ai_package_label')) {
    db.exec(`ALTER TABLE users ADD COLUMN ai_package_label TEXT DEFAULT ''`);
  }
  if (!userCols.includes('ai_lifetime')) {
    db.exec(`ALTER TABLE users ADD COLUMN ai_lifetime INTEGER NOT NULL DEFAULT 0`);
  }
  if (!userCols.includes('nickname')) {
    db.exec(`ALTER TABLE users ADD COLUMN nickname TEXT DEFAULT ''`);
  }
  if (!userCols.includes('bio')) {
    db.exec(`ALTER TABLE users ADD COLUMN bio TEXT DEFAULT ''`);
  }
  if (!userCols.includes('is_verified')) {
    db.exec(`ALTER TABLE users ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 0`);
  }
  if (!userCols.includes('verification_status')) {
    db.exec(`ALTER TABLE users ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'approved'`);
  }
  if (!userCols.includes('last_active_at')) {
    db.exec(`ALTER TABLE users ADD COLUMN last_active_at TEXT DEFAULT ''`);
  }
  if (!userCols.includes('cover_url')) {
    db.exec(`ALTER TABLE users ADD COLUMN cover_url TEXT DEFAULT ''`);
  }
  // Upgrade untouched legacy 5-min default accounts to the 30-minute free trial
  db.exec(
    `UPDATE users SET ai_voice_seconds = 1800, ai_coins = 30
     WHERE ai_voice_seconds = 300 AND ai_coins = 15 AND COALESCE(ai_package_expires_at, '') = '' AND COALESCE(ai_lifetime, 0) = 0`
  );

  const subjCols = (db.prepare(`PRAGMA table_info(subjects)`).all() as { name: string }[]).map((c) => c.name);
  if (!subjCols.includes('image_url')) {
    db.exec(`ALTER TABLE subjects ADD COLUMN image_url TEXT DEFAULT ''`);
  }
  if (!subjCols.includes('is_premium')) {
    db.exec(`ALTER TABLE subjects ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 1`);
  }
  if (!subjCols.includes('step_by_step_json')) {
    db.exec(`ALTER TABLE subjects ADD COLUMN step_by_step_json TEXT DEFAULT '[]'`);
  }
  if (!subjCols.includes('quiz_json')) {
    db.exec(`ALTER TABLE subjects ADD COLUMN quiz_json TEXT DEFAULT '[]'`);
  }
  if (!subjCols.includes('external_resources_json')) {
    db.exec(`ALTER TABLE subjects ADD COLUMN external_resources_json TEXT DEFAULT '[]'`);
  }
  if (!subjCols.includes('card_kind')) {
    db.exec(`ALTER TABLE subjects ADD COLUMN card_kind TEXT DEFAULT 'note'`);
  }
  if (!subjCols.includes('school_name')) {
    db.exec(`ALTER TABLE subjects ADD COLUMN school_name TEXT DEFAULT ''`);
  }

  const bookCols = (db.prepare(`PRAGMA table_info(books)`).all() as { name: string }[]).map((c) => c.name);
  if (!bookCols.includes('file_path')) {
    db.exec(`ALTER TABLE books ADD COLUMN file_path TEXT DEFAULT ''`);
  }
  if (!bookCols.includes('file_name')) {
    db.exec(`ALTER TABLE books ADD COLUMN file_name TEXT DEFAULT ''`);
  }
  if (!bookCols.includes('file_mime')) {
    db.exec(`ALTER TABLE books ADD COLUMN file_mime TEXT DEFAULT ''`);
  }
  if (!bookCols.includes('is_premium')) {
    db.exec(`ALTER TABLE books ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 0`);
  }

  const newsCols = (db.prepare(`PRAGMA table_info(news_updates)`).all() as { name: string }[]).map((c) => c.name);
  if (!newsCols.includes('source_name')) {
    db.exec(`ALTER TABLE news_updates ADD COLUMN source_name TEXT NOT NULL DEFAULT 'ELARA LEARN Academy'`);
  }
  if (!newsCols.includes('image_url')) {
    db.exec(`ALTER TABLE news_updates ADD COLUMN image_url TEXT DEFAULT ''`);
  }
  if (!newsCols.includes('external_url')) {
    db.exec(`ALTER TABLE news_updates ADD COLUMN external_url TEXT DEFAULT ''`);
  }
  if (!newsCols.includes('is_external')) {
    db.exec(`ALTER TABLE news_updates ADD COLUMN is_external INTEGER NOT NULL DEFAULT 0`);
  }
  if (!newsCols.includes('live_status')) {
    db.exec(`ALTER TABLE news_updates ADD COLUMN live_status TEXT NOT NULL DEFAULT 'live'`);
  }

  const annCols = (db.prepare(`PRAGMA table_info(announcements)`).all() as { name: string }[]).map((c) => c.name);
  if (!annCols.includes('source_name')) {
    db.exec(`ALTER TABLE announcements ADD COLUMN source_name TEXT NOT NULL DEFAULT 'ELARA LEARN'`);
  }
  if (!annCols.includes('image_url')) {
    db.exec(`ALTER TABLE announcements ADD COLUMN image_url TEXT DEFAULT ''`);
  }
  if (!annCols.includes('live_status')) {
    db.exec(`ALTER TABLE announcements ADD COLUMN live_status TEXT NOT NULL DEFAULT 'live'`);
  }

  const vidCols = (db.prepare(`PRAGMA table_info(study_videos)`).all() as { name: string }[]).map((c) => c.name);
  if (!vidCols.includes('instructions_sw')) {
    db.exec(`ALTER TABLE study_videos ADD COLUMN instructions_sw TEXT DEFAULT ''`);
  }
  if (!vidCols.includes('instructions_en')) {
    db.exec(`ALTER TABLE study_videos ADD COLUMN instructions_en TEXT DEFAULT ''`);
  }

  const commentCols = (db.prepare(`PRAGMA table_info(study_video_comments)`).all() as { name: string }[]).map((c) => c.name);
  if (!commentCols.includes('parent_id')) {
    db.exec(`ALTER TABLE study_video_comments ADD COLUMN parent_id INTEGER DEFAULT NULL`);
  }

  const examCols = (db.prepare(`PRAGMA table_info(examinations)`).all() as { name: string }[]).map((c) => c.name);
  if (!examCols.includes('pdf_url')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN pdf_url TEXT DEFAULT ''`);
  }
  if (!examCols.includes('pdf_pages')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN pdf_pages INTEGER NOT NULL DEFAULT 8`);
  }
  if (!examCols.includes('pdf_file_size')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN pdf_file_size TEXT NOT NULL DEFAULT '1.4 MB'`);
  }
  if (!examCols.includes('is_premium')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 0`);
  }
  if (!examCols.includes('year')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN year INTEGER NOT NULL DEFAULT 2024`);
  }
  if (!examCols.includes('instructions_text')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN instructions_text TEXT DEFAULT ''`);
  }
  if (!examCols.includes('marking_scheme_text')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN marking_scheme_text TEXT DEFAULT ''`);
  }
  if (!examCols.includes('pdf_preview_text')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN pdf_preview_text TEXT DEFAULT ''`);
  }
  if (!examCols.includes('exam_zone')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN exam_zone TEXT NOT NULL DEFAULT 'TAHOSSA EXAMINATION ZONE'`);
  }
  if (!examCols.includes('pdf_file_path')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN pdf_file_path TEXT DEFAULT ''`);
  }
  if (!examCols.includes('pdf_file_name')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN pdf_file_name TEXT DEFAULT ''`);
  }
  if (!examCols.includes('school_id')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN school_id INTEGER DEFAULT NULL`);
  }
  if (!examCols.includes('teacher_id')) {
    db.exec(`ALTER TABLE examinations ADD COLUMN teacher_id INTEGER DEFAULT NULL`);
  }

  const elaraSessionCols = (db.prepare(`PRAGMA table_info(elara_sessions)`).all() as { name: string }[]).map((c) => c.name);
  if (!elaraSessionCols.includes('mode')) {
    db.exec(`ALTER TABLE elara_sessions ADD COLUMN mode TEXT NOT NULL DEFAULT 'voice'`);
  }

  const userPostCols = (db.prepare(`PRAGMA table_info(user_posts)`).all() as { name: string }[]).map((c) => c.name);
  if (!userPostCols.includes('pdf_url')) {
    db.exec(`ALTER TABLE user_posts ADD COLUMN pdf_url TEXT DEFAULT ''`);
  }
  if (!userPostCols.includes('pdf_name')) {
    db.exec(`ALTER TABLE user_posts ADD COLUMN pdf_name TEXT DEFAULT ''`);
  }
  if (!userPostCols.includes('subject_or_school')) {
    db.exec(`ALTER TABLE user_posts ADD COLUMN subject_or_school TEXT DEFAULT ''`);
  }
  if (!userPostCols.includes('level')) {
    db.exec(`ALTER TABLE user_posts ADD COLUMN level TEXT DEFAULT ''`);
  }
  if (!userPostCols.includes('image_url')) {
    db.exec(`ALTER TABLE user_posts ADD COLUMN image_url TEXT DEFAULT ''`);
  }
}
