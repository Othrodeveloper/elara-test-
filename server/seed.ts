import { db } from './db.ts';
import { hashPassword } from './auth.ts';

export function seedDatabase() {
  // Bootstrap Super Admin from environment variables or hidden primary super_admin hash
  const envAdminEmailRaw = process.env.ADMIN_EMAIL?.trim().toLowerCase() || '';
  const envAdminPhoneRaw = process.env.ADMIN_PHONE?.trim() || '0713822753';
  const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
  const cleanPhoneDigits = envAdminPhoneRaw.replace(/\s+/g, '');
  const targetEmail = envAdminEmailRaw || 'superadmin@elaralearn.local';
  const existingAdmin = db
    .prepare(
      `SELECT id FROM users WHERE role = 'super_admin' OR LOWER(email) = ? OR (phone != '' AND REPLACE(phone, ' ', '') = ?) LIMIT 1`
    )
    .get(targetEmail, cleanPhoneDigits) as { id: number } | undefined;

  const adminHash = envAdminPass
    ? hashPassword(envAdminPass)
    : '$2b$12$/bAjIQKyq25PjoIPgX8slujKg8Uc05rpKo5ek.fjx9B9Vl5eBoFvy';

  if (!existingAdmin) {
    db.prepare(
      `INSERT INTO users (full_name, nickname, email, phone, password_hash, role, status, teacher_approved, is_verified, verification_status, assigned_permissions)
       VALUES (?, ?, ?, ?, ?, 'super_admin', 'active', 1, 1, 'approved', '["*"]')`
    ).run('ELARA LEARN Super Admin', 'superadmin', targetEmail, cleanPhoneDigits, adminHash);
  } else {
    db.prepare(
      `UPDATE users SET
         phone = COALESCE(NULLIF(?, ''), phone),
         password_hash = CASE WHEN ? != '' THEN ? ELSE password_hash END,
         role = 'super_admin',
         status = 'active',
         teacher_approved = 1,
         is_verified = 1,
         verification_status = 'approved',
         assigned_permissions = '["*"]'
       WHERE id = ?`
    ).run(cleanPhoneDigits, envAdminPass || '', adminHash, existingAdmin.id);
  }

  // Default site settings
  const defaultSettings: Record<string, string> = {
    site_name: 'ELARA LEARN',
    tagline: 'Jifunze Leo, Jenga Kesho.',
    site_description:
      'Jukwaa kamili la masomo ya shule, vyuo, maktaba ya vitabu, mitihani, teknolojia na msaada wa AI.',
    primary_color: '#0A0A0A',
    accent_color: '#DC2626',
    contact_email: 'hello@elaralearn.edu',
    contact_phone: '+255 712 000 450',
    contact_address: 'Dar es Salaam, Tanzania',
    whatsapp_number: '+255712000450',
    whatsapp_url: 'https://wa.me/255712000450',
    channel_name: 'ELARA LEARN Official Channel',
    channel_url: 'https://whatsapp.com/channel/0029VaELARALEARN',
    copyright_text: 'Copyright © 2026 ELARA LEARN. Haki Zote Zimehifadhiwa.',
    facebook_url: 'https://facebook.com/elaralearn',
    instagram_url: 'https://instagram.com/elaralearn',
    youtube_url: 'https://youtube.com/@elaralearn',
    x_url: 'https://x.com/elaralearn',
    footer_about_en:
      'Connecting learners, teachers, digital books, and practical technology skills in one simple place.',
    footer_about_sw:
      'Kuunganisha wanafunzi, walimu, vitabu vya kidijitali, na ujuzi wa teknolojia mahali pamoja kwa urahisi.',
    hero_banner_title_en: 'Learn school subjects, read books, and build real tech skills.',
    hero_banner_title_sw: 'Soma masomo ya shule, vitabu vya maktaba, na ujuzi wa teknolojia kwa urahisi.',
    ai_enabled: 'true',
    ai_model: 'gemini-4-hydrogen',
    ai_system_prompt:
      'You are Elara, OThroNekam+ AI Helper, a friendly and clear study assistant. Give simple step-by-step explanations, worked math and coding examples, and reply in everyday English or Kiswahili to match the student.',
    maintenance_mode: 'false',
    teacher_auto_approve_content: 'false',
    seo_keywords: 'ELARA LEARN, Jifunze Leo Jenga Kesho, Kiswahili education, programming academy, digital library, online exams',
  };

  const insertSetting = db.prepare(
    `INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)`
  );
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  // Upgrade previously seeded SmartOthro+ site_settings to OThroNekam+ Red & Black branding
  const currentNameRow = db
    .prepare(`SELECT value FROM site_settings WHERE key = 'site_name'`)
    .get() as { value: string } | undefined;
  if (currentNameRow?.value === 'SmartOthro+') {
    const upsertSetting = db.prepare(
      `INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    );
    const upgradeKeys = [
      'site_name',
      'site_description',
      'primary_color',
      'accent_color',
      'contact_email',
      'footer_about_en',
      'footer_about_sw',
      'hero_banner_title_en',
      'hero_banner_title_sw',
      'ai_system_prompt',
      'seo_keywords',
    ];
    for (const k of upgradeKeys) {
      if (defaultSettings[k]) upsertSetting.run(k, defaultSettings[k]);
    }
    db.prepare(`UPDATE news_updates SET title_en = REPLACE(title_en, 'SmartOthro+', 'OThroNekam+'), title_sw = REPLACE(title_sw, 'SmartOthro+', 'OThroNekam+')`).run();
    db.prepare(`UPDATE announcements SET message_en = REPLACE(message_en, 'SmartOthro+', 'OThroNekam+'), message_sw = REPLACE(message_sw, 'SmartOthro+', 'OThroNekam+')`).run();
    db.prepare(`UPDATE notifications SET title_en = REPLACE(title_en, 'SmartOthro+', 'OThroNekam+'), title_sw = REPLACE(title_sw, 'SmartOthro+', 'OThroNekam+')`).run();
    db.prepare(`UPDATE books SET author = REPLACE(author, 'SmartOthro+', 'OThroNekam+')`).run();
  }

  // Upgrade news_updates & announcements with Tanzanian academic sources, images, dates & live/pending status
  const tzNewsCount = (
    db.prepare(`SELECT COUNT(*) as c FROM news_updates WHERE LENGTH(body_sw) > 250`).get() as { c: number }
  ).c;
  if (tzNewsCount === 0) {
    db.prepare(`DELETE FROM news_updates`).run();
    const tzUpdates = [
      {
        title_en: 'NECTA CSEE & ACSEE Past Papers & Marking Schemes Updated',
        title_sw: 'NECTA: Mitihani Iliyopita ya Kidato cha 4 & 6 na Miongozo ya Masahihisho',
        summary_en:
          'Verified Physics, Chemistry, Biology, Mathematics, and Civics revision papers from NECTA Tanzania are now open inside the Digital Library.',
        summary_sw:
          'Mitihani ya majaribio ya Fizikia, Kemia, Baiolojia, Hisabati na Uraia kutoka vyanzo vya NECTA sasa ipo tayari kwenye Maktaba ya OThroNekam+.',
        body_en:
          'National Examination preparation requires structured practice under real timing conditions rather than passive reading. OThroNekam+ has compiled verified CSEE (Form 4) and ACSEE (Form 6) past questions alongside step-by-step marking schemes aligned with NECTA Tanzania standards.\n\nSubjects currently live include Basic Mathematics, Physics (Mechanics, Electromagnetism & Modern Physics), Chemistry (Stoichiometry & Organic Synthesis), Biology, Geography, History, Civics, and English Language. Every timed examination inside the Smart Library provides automated scoring and explains why each answer is correct.\n\nHow to study effectively:\n1. Select your level inside the Library -> Online Examinations tab.\n2. Attempt one full timed paper without notes to benchmark your current readiness.\n3. Review every missed question immediately and ask the AI Study Helper for worked examples on weak topics.',
        body_sw:
          'Maandalizi ya mitihani ya taifa yanahitaji mazoezi yenye mpangilio maalumu na usimamizi wa muda badala ya kusoma madaftari tu bila kujipima. OThroNekam+ imekusanya maswali ya mitihani iliyopita ya Kidato cha Nne (CSEE) na Kidato cha Sita (ACSEE) pamoja na miongozo ya masahihisho inayofuata viwango vya NECTA Tanzania.\n\nMasomo yaliyowekwa sasa ni pamoja na Hisabati (Basic & Advanced), Fizikia, Kemia, Baiolojia, Jiografia, Historia, Uraia, Kiswahili na Kiingereza. Kila mtihani ndani ya Maktaba ya Kidijitali una kipima muda na hutoa majibu sahihi pamoja na ufafanuzi mara baada ya kukamilisha.\n\nHatua za kufuata ili kufaulu vizuri:\n1. Fungua sehemu ya Maktaba (Library) kisha chagua Mitihani ya Mtandaoni.\n2. Fanya mtihani mmoja kwa muda uliopangwa bila kuangalia vitabu ili kupima uelewa wako halisi.\n3. Kagua maswali uliyokosa na tumia Msaidizi wa Masomo AI kupata mifano ya ziada kwenye mada zinazokusumbua.',
        category: 'Mitihani & Mtaala',
        source_name: 'NECTA Tanzania',
        image_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
        live_status: 'live',
        published_at: '2026-12-05',
      },
      {
        title_en: 'TIE New Secondary & A-Level Digital Textbooks Available Free',
        title_sw: 'TIE (Taasisi ya Elimu Tanzania): Vitabu Vipya vya Kidijitali Vimetoka',
        summary_en:
          'Updated Form 1–6 competence-based syllabi notes and STEM guides aligned with Taasisi ya Elimu Tanzania (TIE) are live for reading.',
        summary_sw:
          'Nukuu mpya za mtaala ulioboreshwa wa Kidato cha 1 hadi 6 kulingana na Taasisi ya Elimu Tanzania (TIE) zimewekwa mtandaoni bure.',
        body_en:
          'Taasisi ya Elimu Tanzania (TIE) emphasizes competence-based learning that equips secondary and high school students to apply concepts to real-world problems. All updated learning notes on OThroNekam+ follow this curriculum sequence across Primary, O-Level, and A-Level combinations such as PCM, PCB, PGM, EGM, and HGL.\n\nInside the Learn section, every subject includes clear topic summaries, worked numerical problems, diagrams, and self-check practice questions. Students in schools with limited printed textbook copies can read anytime on a phone or computer.\n\nTeachers can also publish supplementary class notes and assignments via the Teachers Portal to support learners across Tanzania.',
        body_sw:
          'Taasisi ya Elimu Tanzania (TIE) inasisitiza ujifunzaji unaojenga umahiri (Competence-Based Curriculum) ili mwanafunzi aweze kutumia maarifa kutatua changamoto za maisha ya kila siku. Nukuu zote ndani ya OThroNekam+ zimepangwa kufuata mtiririko huo kuanzia Shule ya Msingi, Sekondari (O-Level) hadi Kidato cha Tano na Sita (PCM, PCB, PGM, EGM, HGL).\n\nNdani ya sehemu ya Masomo (Learn), kila somo lina muhtasari wa mada, mifano iliyokokotolewa hatua kwa hatua, na maswali ya mazoezi ya kujipima. Wanafunzi wanaotumia simu au kompyuta wanaweza kusoma muda wowote bila gharama za ziada.\n\nWalimu pia wanaweza kuchapisha nukuu na majaribio ya darasa kupitia sehemu ya Walimu ili kusaidia wanafunzi wengi zaidi nchini Tanzania.',
        category: 'Mtaala wa Shule',
        source_name: 'Taasisi ya Elimu Tanzania (TIE)',
        image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
        live_status: 'live',
        published_at: '2026-12-04',
      },
      {
        title_en: 'DIT & COSTECH Tanzania Youth Coding, AI & Cybersecurity Bootcamp',
        title_sw: 'DIT & COSTECH Academy: Mafunzo ya Python, AI na Usalama Mtandaoni',
        summary_en:
          'Hands-on software development, Linux networking, and AI engineering lessons curated alongside Tanzanian technology academies.',
        summary_sw:
          'Kozi za vitendo za uandishi wa programu, mitandao na Akili Bandia kutoka vyuo vya teknolojia nchini Tanzania sasa zinapatikana moja kwa moja.',
        body_en:
          'Digital skills are now among the fastest-growing career pathways in East Africa. Working alongside standards championed by Tanzania technology academies including DIT and COSTECH innovation hubs, OThroNekam+ Tech Hub brings practical modules in Python programming, Web Development (HTML, CSS, TypeScript), Computer Networking, and Cybersecurity.\n\nEvery module combines short theory lessons with interactive code editors and real debugging challenges. Once you finish all lessons and pass the practical assessment, you automatically unlock a verifiable certificate carrying a unique QR code.\n\nWhether you are a secondary student exploring coding for the first time or a college student preparing for industry internships, you can start directly inside the Tech tab.',
        body_sw:
          'Ujuzi wa kidijitali na TEHAMA ni miongoni mwa sekta zinazokua kwa kasi zaidi katika soko la ajira Afrika Mashariki. Kwa kufuata miongozo ya vyuo vya teknolojia nchini Tanzania vikiwemo DIT na vituo vya ubunifu vya COSTECH, sehemu ya Teknolojia ya OThroNekam+ inakuletea masomo ya vitendo ya Python, Uundaji wa Tovuti, Mitandao ya Kompyuta na Usalama Mtandaoni.\n\nKila kozi ina maelezo mepesi yakifuatiwa na mazoezi halisi ya kuandika msimbo (code). Ukikamilisha kozi na kufaulu jaribio la mwisho, mfumo unakutengenezea cheti chenye msimbo wa QR kinachoweza kuthibitishwa mtandaoni na mwajiri au chuo.\n\nHata kama ndio unaanza kujifunza kompyuta kwa mara ya kwanza, miongozo hii imepangwa kuanzia hatua ya msingi hadi ngazi ya juu.',
        category: 'Teknolojia & Ujuzi',
        source_name: 'DIT & COSTECH Academy',
        image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        live_status: 'live',
        published_at: '2026-12-03',
      },
      {
        title_en: 'TCU & HESLB 2026/2027 University Admission & Loan Guidebook',
        title_sw: 'TCU & HESLB: Mwongozo wa Udahili wa Vyuo Vikuu na Mikopo 2026/2027',
        summary_en:
          'Upcoming official admission cut-off points, degree programmes, and scholarship portal timeline scheduled for release soon.',
        summary_sw:
          'Orodha ya sifa za kujiunga na vyuo vikuu, kozi mpya na ratiba ya maombi ya mikopo inatarajiwa kutoka hivi karibuni — endelea kufuatilia.',
        body_en:
          'This upcoming guide compiles official entry requirements, subject combinations, and minimum points for Bachelor Degree programmes regulated by TCU alongside Diploma & Certificate pathways overseen by NACTVET.\n\nIn addition, applicants will find a complete checklist for Higher Education Students Loans Board (HESLB) documentation—including verified birth certificates, national IDs, academic transcripts, and application window deadlines.\n\nStatus Note: This publication is currently marked PENDING ahead of the official 2026/2027 admission window opening on December 10. Bookmark this update and watch for the badge to turn LIVE.',
        body_sw:
          'Mwongozo huu ujao unakusanya sifa rasmi za kujiunga na programu za Shahada katika vyuo vikuu chini ya Tume ya Vyuo Vikuu Tanzania (TCU) pamoja na kozi za Stashahada na Astashahada zinazosimamiwa na NACTVET.\n\nAidha, waombaji watapata orodha kamili ya nyaraka muhimu za kuomba mkopo wa Bodi ya Mikopo ya Wanafunzi wa Elimu ya Juu (HESLB), ikiwemo uthibitisho wa vyeti vya kuzaliwa, NIDA na tarehe za kufunguliwa kwa dirisha la maombi.\n\nKumbuka: Taarifa hii ipo katika hali ya PENDING ikisubiri dirisha rasmi kufunguliwa tarehe 10 Desemba 2026. Itaanza kuwaka LIVE mara tu orodha kamili itakapotolewa.',
        category: 'Vyuo Vikuu',
        source_name: 'TCU & NACTVET Tanzania',
        image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        live_status: 'pending',
        published_at: '2026-12-10',
      },
      {
        title_en: 'VETA & Digital Entrepreneurship Skills Cohort — Registration Opening',
        title_sw: 'VETA Skills Academy: Ujuzi wa Ufundi wa Kisasa na Biashara Kidijitali',
        summary_en:
          'Upcoming practical short courses in Solar Tech, Graphic Design, Hardware Repair, and E-Commerce launching next week.',
        summary_sw:
          'Kozi fupi zijazo za Ubunifu wa Picha, Matengenezo ya Kompyuta, Teknolojia ya Nishati Jua na Biashara Mtandaoni zinazinduliwa wiki ijayo.',
        body_en:
          'Designed for Form 4 and Form 6 graduates as well as working youth seeking practical self-employment skills, the VETA Skills Academy cohort pairs vocational excellence with modern digital tools.\n\nFeatured upcoming tracks include:\n- Computer Hardware Maintenance & Smartphone Troubleshooting\n- Graphic Design, Branding & Social Media Marketing\n- Solar Energy Installation Fundamentals\n- Small Business Bookkeeping & Digital Payments\n\nEnrollment opens December 12, 2026. Keep checking the Pending badge for live registration access.',
        body_sw:
          'Programu hii imeandaliwa mahususi kwa wahitimu wa Kidato cha 4, Kidato cha 6 na vijana wanaotafuta ujuzi wa moja kwa moja wa kujiajiri kwa kuchanganya viwango vya VETA na zana za kisasa za kidijitali.\n\nMiongoni mwa fani zitakazofunguliwa ni:\n- Matengenezo ya Kompyuta na Simu Janja\n- Ubunifu wa Picha (Graphic Design) na Masoko ya Mtandaoni\n- Misingi ya Ufungaji wa Mifumo ya Nishati ya Jua (Solar Tech)\n- Utunzaji wa Mahesabu ya Biashara Ndogo\n\nUsajili utafunguliwa rasmi tarehe 12 Desemba 2026. Endelea kufuatilia taarifa hii itakapoanza kuwaka LIVE.',
        category: 'Ujuzi Academy',
        source_name: 'VETA Vocational Hub',
        image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
        live_status: 'pending',
        published_at: '2026-12-12',
      },
      {
        title_en: 'UDSM & NM-AIST Research & Data Science Challenge 2026',
        title_sw: 'UDSM & NM-AIST: Mashindano ya Sayansi ya Data na Ubunifu Tanzania',
        summary_en:
          'Open datasets, Python algorithm practice modules, and mentorship sessions are live for college and A-Level STEM students.',
        summary_sw:
          'Masomo ya uchambuzi wa data, algoriti na ushauri wa utafiti kwa wanafunzi wa vyuo na sayansi A-Level yameshawekwa hewani.',
        body_en:
          'Innovation hubs from Tanzanian universities including UDSM and Nelson Mandela African Institution of Science and Technology (NM-AIST) are encouraging young scholars to apply data science and algorithmic thinking to agriculture, health, and clean water challenges.\n\nTo prepare students for project-based competitions, OThroNekam+ has published starter research methodology notes, Python data manipulation guides, and statistical probability practice inside our Learn and Tech sections.\n\nStart exploring today and discuss ideas with peers inside the Student Community forum.',
        body_sw:
          'Vituo vya ubunifu vya vyuo vikuu nchini Tanzania vikiwemo Chuo Kikuu cha Dar es Salaam (UDSM) na NM-AIST vinahamasisha wanafunzi kutumia sayansi ya data na teknolojia kutatua changamoto za kilimo, afya na maji safi.\n\nIli kuwasaidia wanafunzi kujiandaa na mashindano hayo, OThroNekam+ imeweka nukuu za mbinu za utafiti (Research Methods), uchambuzi wa takwimu kwa Python na mazoezi ya hisabati ndani ya sehemu za Masomo na Teknolojia.\n\nUnaweza pia kushirikisha mawazo yako na wanafunzi wenzako ndani ya Jukwaa la Wanafunzi.',
        category: 'Utafiti & STEM',
        source_name: 'UDSM Innovation Hub',
        image_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
        live_status: 'live',
        published_at: '2026-12-02',
      },
    ];
    const ins = db.prepare(
      `INSERT INTO news_updates (title_en, title_sw, summary_en, summary_sw, body_en, body_sw, category, source_name, image_url, live_status, published_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
    );
    for (const n of tzUpdates) {
      ins.run(
        n.title_en,
        n.title_sw,
        n.summary_en,
        n.summary_sw,
        n.body_en,
        n.body_sw,
        n.category,
        n.source_name,
        n.image_url,
        n.live_status,
        n.published_at
      );
    }
  }

  const tzAnnCount = (
    db.prepare(`SELECT COUNT(*) as c FROM announcements WHERE image_url != ''`).get() as { c: number }
  ).c;
  if (tzAnnCount === 0) {
    db.prepare(`DELETE FROM announcements`).run();
    const tzAnns = [
      {
        title_en: '2026 Tanzania Academic & Tech Cohort — Live Now',
        title_sw: 'Msimu wa Masomo na Teknolojia Tanzania 2026 Uko Hewani',
        message_en:
          'Explore TIE-aligned school notes, NECTA practice exams, Python programming labs, and QR-verified certificates today.',
        message_sw:
          'Soma nukuu za TIE, fanya mitihani ya majaribio ya NECTA, na jifunze Python upate cheti chako chenye QR leo.',
        source_name: 'OThroNekam+ Tanzania',
        image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        live_status: 'live',
        scheduled_at: '2026-12-05',
      },
      {
        title_en: 'National STEM & Library Mock Examinations Released',
        title_sw: 'Mitihani ya Majaribio ya Taifa na Maktaba Imefunguliwa',
        message_en:
          'Timed exams for Form 4, Form 6 (PCM/PCB), and Computer Studies are live with instant grading.',
        message_sw:
          'Mitihani yenye muda kwa Kidato cha 4, Kidato cha 6 na Kompyuta iko live na inatoa matokeo papo hapo.',
        source_name: 'NECTA & OThroNekam+',
        image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
        live_status: 'live',
        scheduled_at: '2026-12-04',
      },
      {
        title_en: 'Upcoming AI Engineering & VETA Career Fair Live Session',
        title_sw: 'Semina Ijayo ya AI na Ujuzi wa Ajira (VETA & COSTECH)',
        message_en:
          'Interactive live career & coding workshop scheduled for December 12. Bookmark now while registration is pending opening.',
        message_sw:
          'Warsha ijayo ya moja kwa moja ya AI na ajira kwa vijana itafanyika Desemba 12. Kaa tayari huku ratiba ikikaribia.',
        source_name: 'COSTECH & VETA Academy',
        image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        live_status: 'pending',
        scheduled_at: '2026-12-12',
      },
    ];
    const insAnn = db.prepare(
      `INSERT INTO announcements (title_en, title_sw, message_en, message_sw, audience, source_name, image_url, live_status, scheduled_at, active)
       VALUES (?, ?, ?, ?, 'all', ?, ?, ?, ?, 1)`
    );
    for (const a of tzAnns) {
      insAnn.run(a.title_en, a.title_sw, a.message_en, a.message_sw, a.source_name, a.image_url, a.live_status, a.scheduled_at);
    }
  }

  // Populate image_url and step_by_step_json on subjects
  const subjectImages = [
    '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
    '/src/assets/images/book_cover_sciences_1796459655634.jpg',
    '/src/assets/images/tech_academy_banner_1796459654661.jpg',
    '/src/assets/images/library_reading_hall_1796459656377.jpg',
    '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
    '/src/assets/images/course_ai_neural_1796459654493.jpg',
  ];

  const defaultSteps = JSON.stringify([
    {
      step_title: 'Hatua ya 1: Misingi Mikuu na Ufafanuzi wa Nadharia (Core Concepts)',
      bio: 'BIO: Elewa dhana za msingi, maana ya maneno muhimu, na misingi ya kanuni zinazoongoza mada hii kwa viwango vya mitihani ya kitaifa na kimataifa.',
      image: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
      instructions: 'Soma maelezo ya mwanzo kwa umakini, andika maneno mapya kwenye kijitabu chako cha nukuu kisha thibitisha mifano iliyotolewa.',
      full_content: `### 1. Utangulizi wa Mada na Misingi ya Awali
Kila somo lina misingi yake mikuu inayolenga kujenga uwezo wa mwanafunzi kuelewa chanzo na matumizi ya maarifa hayo katika maisha ya kila siku na taaluma yake.

#### A. Ufafanuzi wa Dhana Muhimu:
- **Dhana ya Msingi:** Ufahamu wa jinsi mfumo unavyofanya kazi kuanzia ngazi ya awali hadi kiwango cha kati bila kukariri ovyo.
- **Kanuni Kuu:** Miongozo inayotumika kutatua changamoto za kihesabu, kisayansi au kiteknolojia kwa usahihi wa hali ya juu.
- **Istilahi za Kitaalamu:** Misamiati maalum inayotumiwa katika mitihani ya NECTA, vyuo na taasisi za elimu ya juu.

#### B. Mfano wa Vitendo (Worked Concept):
Katika kutatua tatizo lolote la mwanzo, anza kwa kubainisha taarifa zilizotolewa (Given Data), kisha weka kanuni inayofaa (Formula/Rule), na uingize tarakimu au maelezo kwa mtiririko safi wa kimpangilio.

#### C. Maswali ya Mazoezi ya Awali:
1. Eleza tofauti kati ya nadharia na matumizi yake halisi katika sekta ya kisasa.
2. Orodhesha kanuni tatu kuu zinazoongoza mada hii na eleza maana ya kila kipengele.`,
    },
    {
      step_title: 'Hatua ya 2: Mifano Iliyotatuliwa na Ufundi wa Maswali (Worked Examples)',
      bio: 'BIO: Hatua kwa hatua ya utatuzi wa maswali magumu ya mitihani yaliyotatuliwa kwa kina ili usipoteze alama kwenye mtihani au jaribio la darasani.',
      image: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
      instructions: 'Fuatilia kila mstari wa ufumbuzi, funga jibu na ujaribu kulitatua tena peke yako bila kutazama daftari.',
      full_content: `### 2. Njia za Kina za Kutatua Maswali ya Mitihani
Hapa tunachunguza mifano halisi ya maswali ya mitihani iliyopita na jinsi ya kupanga majibu kulingana na muundo wa kusahihisha (Marking Scheme).

#### A. Hatua Tano za Kupata Alama 100%:
1. **Kusoma Swali:** Soma swali mara mbili ili kubaini kile hasa kinachoulizwa kabla ya kuanza kuandika.
2. **Kupanga Hatua:** Andika fomula, kanuni au hatua za awali zinazohitajika.
3. **Mkokotoo Safi:** Onyesha njia zote za kati bila kuruka hatua hata kama jibu linaonekana wazi.
4. **Vipimo (Units):** Usisahau kuweka alama au vipimo sahihi (k.m. m/s, kg, TZS, %, au aina ya data).
5. **Uhakiki wa Mwisho:** Kagua tena alama za kujumlisha, kutoa au mabano.

#### B. Mfano wa Swali Gumu lililotatuliwa:
Mwanafunzi anaelekezwa jinsi ya kuepuka makosa ya kawaida yanayofanywa na wengi wanapojibu maswali yenye mitego ya kimtihani.`,
    },
    {
      step_title: 'Hatua ya 3: Miongozo ya Vitendo, TEHAMA na Muhtasari wa Mwisho (Final Mastery)',
      bio: 'BIO: Muhtasari kamili wa masomo, nukuu za haraka za marudio kabla ya mtihani, na mbinu za kutumia maarifa haya kwenye teknolojia na kazi za kisasa.',
      image: '/src/assets/images/library_reading_hall_1796459656377.jpg',
      instructions: 'Fanya mtihani wa majaribio wa dakika 15, jipe alama kulingana na mwongozo wa majibu, kisha shiriki kwenye jukwaa la majadiliano.',
      full_content: `### 3. Muhtasari wa Mada na Maandalizi ya Mwisho
Kukamilika kwa hatua hii kunakuhakikishia utayari wa kufaulu kwa kiwango cha juu zaidi darasani na kwenye mitihani mikubwa.

#### A. Muhtasari wa Kanuni Zote za Mada (Cheat Sheet):
- Fomula zote muhimu zimejumuishwa hapa kwa ajili ya marudio ya haraka kabla ya chumba cha mtihani.
- Vidokezo vya maswali ya kawaida yanayojirudia mara kwa mara kwenye mitihani ya NECTA na vyuo.
- Maeneo yenye uzito mkubwa wa alama unayopaswa kuyazingatia kwa makini.

#### B. Muunganiko na Teknolojia (IT & Digital Skills):
Maarifa uliyojifunza hapa yanatumika moja kwa moja kwenye uchambuzi wa mifumo ya kompyuta, data science, na usimamizi wa miradi halisi ya kiteknolojia.

#### C. Maswali ya Mwisho ya Kujipima:
- Fanya mazoezi ya kujibu maswali 5 ya mtihani yaliyoambatanishwa na ujitathmini uwezo wako kabla ya kuanza somo linalofuata.`,
    },
  ]);

  const defaultQuiz = JSON.stringify([
    {
      id: 1,
      question_sw: 'Je, ni hatua gani ya kwanza na muhimu kabla ya kuanza kutatua swali lolote la mtihani?',
      question_en: 'What is the first and most critical step before attempting to solve an examination problem?',
      options_sw: [
        'Kusoma swali mara mbili na kuandika taarifa zilizotolewa (Given Data)',
        'Kukisia jibu na kuliandika haraka ili kuokoa muda',
        'Kuanza kuchora michoro bila kusoma maelekezo',
        'Kumuuliza mwanafunzi aliye karibu nawe',
      ],
      options_en: [
        'Read the problem twice and write down the given data and required outcome',
        'Guess the answer immediately to save time',
        'Draw diagrams without reading instructions',
        'Ask the person sitting next to you',
      ],
      correct_index: 0,
      explanation_sw: 'Kusoma swali mara mbili na kubainisha kile kilichotolewa na kile kinachotakiwa kunakuzuia kufanya makosa madogo ya kizembe.',
      explanation_en: 'Extracting given data and the exact target variable prevents misinterpretation and unforced calculation errors.',
    },
    {
      id: 2,
      question_sw: 'Kwa nini vipimo (Units k.m. m/s, kg, TZS, %) ni vya lazima kwenye jibu la mwisho?',
      question_en: 'Why are units of measurement mandatory in final numerical answers?',
      options_sw: [
        'Bila vipimo jibu linakosa maana ya kisayansi na hukatwa alama kwenye Marking Scheme',
        'Vipimo ni kwa ajili ya kupamba karatasi tu',
        'Vipimo vinatumika kwa hesabu za shule ya msingi pekee',
        'Mwalimu hahitaji kuona vipimo mradi namba ipo',
      ],
      options_en: [
        'Without correct units the answer lacks scientific meaning and loses marks in the marking scheme',
        'Units are purely decorative',
        'Units only apply to primary school math',
        'Examiners do not care about units as long as the number exists',
      ],
      correct_index: 0,
      explanation_sw: 'Vipimo sahihi vinathibitisha maana halisi ya namba na ni kigezo kikuu cha kupata alama kamili kwenye mitihani ya NECTA na vyuo.',
      explanation_en: 'Units validate physical quantities and are strictly required for full credit in national marking schemes.',
    },
    {
      id: 3,
      question_sw: 'Kati ya mbinu zifuatazo, ipi huongeza uwezo wa kukumbuka masomo kwa zaidi ya 40%?',
      question_en: 'Which study method improves memory retention by more than 40%?',
      options_sw: [
        'Kujipima kwa maswali ya vitendo (Active Recall & Practice Tests)',
        'Kusoma madaftari kwa macho tu bila kuandika chochote',
        'Kusoma mara moja tu usiku wa kabla ya mtihani',
        'Kukariri nukuu bila kuelewa maana yake',
      ],
      options_en: [
        'Active recall through timed practice tests and problem solving',
        'Passive rereading without taking notes or solving questions',
        'Cramming solely the night before an exam',
        'Rote memorization without understanding underlying logic',
      ],
      correct_index: 0,
      explanation_sw: 'Utafiti wa elimu unaonyesha kuwa kujipima mara kwa mara (Active Recall) huimarisha kumbukumbu kwenye ubongo zaidi ya kusoma tu bila kujaribu.',
      explanation_en: 'Educational cognitive research proves active self-testing yields over 40% higher long-term retention compared to passive rereading.',
    },
  ]);

  const defaultExternalResources = JSON.stringify([
    {
      name: 'Taasisi ya Elimu Tanzania (TIE) Portal',
      description_sw: 'Miongozo rasmi ya mitaala mipya, mihtasari ya masomo, na vitabu vya kiada vya Kidato cha 1 hadi 6.',
      description_en: 'Official curriculum syllabi, competence frameworks, and textbooks from Tanzania Institute of Education.',
      url: 'https://www.tie.go.tz',
      category: 'Mtaala Rasmi wa Tanzania',
      badge: 'Rasmi Tanzania',
    },
    {
      name: 'NECTA Past Papers & Marking Schemes',
      description_sw: 'Mitihani ya taifa iliyopita ya CSEE (Kidato cha 4) na ACSEE (Kidato cha 6) kwa ajili ya marudio.',
      description_en: 'National examinations past papers and sample question formats for secondary and high school candidates.',
      url: 'https://www.necta.go.tz',
      category: 'Mitihani ya Taifa',
      badge: 'NECTA',
    },
    {
      name: 'Khan Academy Open Learning',
      description_sw: 'Masomo ya video na mazoezi ya bure ya Hisabati, Fizikia, Kemia, Baiolojia na Sayansi ya Kompyuta.',
      description_en: 'Free world-class interactive exercises and video lessons across STEM subjects.',
      url: 'https://www.khanacademy.org',
      category: 'Sayansi & Hisabati',
      badge: 'Video & Mazoezi',
    },
    {
      name: 'W3Schools & MDN Web Docs',
      description_sw: 'Miongozo mikubwa zaidi duniani ya kujifunzia Python, HTML, CSS, JavaScript, SQL na Mitandao.',
      description_en: 'Comprehensive reference guides and interactive editors for programming, web tech, and databases.',
      url: 'https://www.w3schools.com',
      category: 'TEHAMA & Programu',
      badge: 'IT & Uhandisi',
    },
    {
      name: 'Python.org Official Documentation',
      description_sw: 'Mwongozo rasmi na maelezo ya kina ya lugha ya Python kwa wanaoanza na waliobobea.',
      description_en: 'Official Python standard library docs, language tutorials, and syntax references.',
      url: 'https://docs.python.org/3/',
      category: 'TEHAMA & Programu',
      badge: 'Python',
    },
  ]);

  const allSubjects = db.prepare(`SELECT id, image_url, step_by_step_json, quiz_json, external_resources_json FROM subjects`).all() as any[];
  const updSubj = db.prepare(
    `UPDATE subjects SET image_url = COALESCE(NULLIF(image_url, ''), ?), step_by_step_json = ?, quiz_json = ?, external_resources_json = ? WHERE id = ?`
  );
  allSubjects.forEach((row, idx) => {
    const img = row.image_url || subjectImages[idx % subjectImages.length];
    updSubj.run(img, defaultSteps, defaultQuiz, defaultExternalResources, row.id);
  });

  // Seed Study Videos (TikTok-style Reels + Level-specific YouTube Educational Videos with BIOs)
  const videoCount = (db.prepare(`SELECT COUNT(*) as c FROM study_videos`).get() as { c: number }).c;
  if (videoCount === 0) {
    const seededVideos = [
      // TikTok-style Vertical Study Reels (swipe up / pandisha juu)
      {
        title_en: 'Quadratic Factoring Hack in Minutes',
        title_sw: 'Mbinu ya Haraka ya Kutatua Milinganyo ya Mraba (Quadratic)',
        bio_en:
          'Quick visual breakdown showing how to factor quadratic expressions ax² + bx + c = 0 cleanly for Secondary O-Level Mathematics exams.',
        bio_sw:
          'Maelezo mafupi na mepesi ya namna ya kuchambua milinganyo ya mraba (ax² + bx + c = 0) kwa mitihani ya Hisabati Sekondari.',
        video_format: 'reel',
        video_url: 'https://www.youtube.com/watch?v=ZZ5LpwO-An4',
        tiktok_link: 'https://www.tiktok.com/@khanacademy',
        education_level: 'Secondary',
        subject_tag: 'Mathematics',
        duration_label: '3 mins Reel',
        thumbnail_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
        likes_count: 142,
      },
      {
        title_en: 'Periodic Table Secrets & Atomic Patterns',
        title_sw: 'Siri za Jedwali la Elementi (Periodic Table) Kemia',
        bio_en:
          'Understand valence electrons, groups, and reactivity trends across metals and nonmetals fast. Swipe up for the next study reel.',
        bio_sw:
          'Elewa mpangilio wa elementi, elektroni za mwisho na tabia za kemikali kwa haraka. Pandisha juu kuona video inayofuata.',
        video_format: 'reel',
        video_url: 'https://www.youtube.com/watch?v=t_f8bB1kf6M',
        tiktok_link: 'https://www.tiktok.com/@khanacademy',
        education_level: 'Secondary',
        subject_tag: 'Chemistry',
        duration_label: '4 mins Reel',
        thumbnail_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
        likes_count: 118,
      },
      {
        title_en: 'Types of Cells & Organelles Made Visual',
        title_sw: 'Aina za Seli Hai na Kazi Zake (Baiolojia)',
        bio_en:
          'See how plant, animal, and specialized body cells differ in shape and function. Tap Likes or add your Biology question in the comments.',
        bio_sw:
          'Jifunze tofauti kati ya seli za mimea na wanyama na kazi za kila kiungo cha seli. Weka Like na andika swali lako kwenye maoni.',
        video_format: 'reel',
        video_url: 'https://www.youtube.com/watch?v=Uiqro5TUyLA',
        tiktok_link: 'https://www.tiktok.com/@khanacademy',
        education_level: 'Primary',
        subject_tag: 'Biology',
        duration_label: '4 mins Reel',
        thumbnail_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        likes_count: 96,
      },
      {
        title_en: 'Completing the Square — A-Level Pure Math',
        title_sw: 'Kukamilisha Mraba (Completing the Square) — A-Level',
        bio_en:
          'Essential Form 5 & Form 6 PCM algebra skill used in calculus, conic sections, and quadratic proof questions.',
        bio_sw:
          'Ujuzi muhimu wa Hisabati ya Kidato cha Tano na Sita (PCM/PGM) unaotumika kwenye mitihani ya A-Level.',
        video_format: 'reel',
        video_url: 'https://www.youtube.com/watch?v=bNQY0z76M5A',
        tiktok_link: 'https://www.tiktok.com/@khanacademy',
        education_level: 'Advanced',
        subject_tag: 'Advanced Math',
        duration_label: '5 mins Reel',
        thumbnail_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
        likes_count: 84,
      },
      // YouTube Full Educational Lessons Organized by Level & Kidato with BIO
      {
        title_en: 'Prokaryotic vs Eukaryotic Cells (Biology Mastery)',
        title_sw: 'Seli za Prokaryotic na Eukaryotic — Somo Kamili la Baiolojia',
        bio_en:
          'BIO: Detailed biology tutorial comparing bacteria (prokaryotes) with plant and animal cells (eukaryotes). Recommended for Secondary, A-Level (PCB), and College Biology students.',
        bio_sw:
          'BIO: Somo la kina linalolinganisha seli rahisi na seli zenye kiini kamili. Linafaa kwa wanafunzi wa Sekondari, A-Level (PCB) na Vyuo.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=QOR9is_nQJ8',
        tiktok_link: '',
        education_level: 'College',
        subject_tag: 'Biology',
        duration_label: '7 mins',
        thumbnail_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
        likes_count: 75,
      },
      {
        title_en: 'The Quadratic Formula — Step-by-Step Derivation & Practice',
        title_sw: 'Kanuni ya Mraba (Quadratic Formula) — Ufafanuzi Hatua kwa Hatua',
        bio_en:
          'BIO: Learn how to apply x = (-b ± √(b² - 4ac)) / 2a accurately without sign mistakes, prepared for Form 2, Form 3, and Form 4 Mathematics candidates.',
        bio_sw:
          'BIO: Jifunze kutumia kanuni ya mraba bila makosa ya alama (+ au -). Imeandaliwa kwa Kidato cha 2 hadi 4.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=V-pqaqbwwmg',
        tiktok_link: '',
        education_level: 'Secondary',
        subject_tag: 'Mathematics',
        duration_label: '8 mins',
        thumbnail_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
        likes_count: 109,
      },
      {
        title_en: 'Groups of the Periodic Table & Chemical Reactivity',
        title_sw: 'Makundi ya Jedwali la Elementi na Mienendo ya Kemia (A-Level)',
        bio_en:
          'BIO: Explains Alkali Metals, Alkaline Earth Metals, Halogens, and Noble Gases along with valence shells for A-Level Chemistry (PCM/PCB) and University prep.',
        bio_sw:
          'BIO: Ufafanuzi wa makundi makuu ya elementi, mwenendo wa mmenyuko wa kikemia kwa wanafunzi wa A-Level (PCM/PCB) na Vyuo Vikuu.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=Jg3Fo4WD8XE',
        tiktok_link: '',
        education_level: 'Advanced',
        subject_tag: 'Chemistry',
        duration_label: '9 mins',
        thumbnail_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
        likes_count: 64,
      },
      {
        title_en: 'Foundational Cell Diversity for Primary & Junior Science',
        title_sw: 'Misingi ya Viumbe Hai na Seli kwa Shule ya Msingi & Sekondari',
        bio_en:
          'BIO: Clear introductory lesson showing how cells form tissues and organs in humans and plants. Ideal for Standard 6–7 and Form 1 Science learners.',
        bio_sw:
          'BIO: Somo la awali linaloonesha namna seli zinavyounda viungo vya mwili na mimea. Bora kwa Darasa la 6–7 na Kidato cha 1.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=Uiqro5TUyLA',
        tiktok_link: '',
        education_level: 'Primary',
        subject_tag: 'Science',
        duration_label: '5 mins',
        thumbnail_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        likes_count: 58,
      },
      {
        title_en: 'University & Professional Algebra Problem Solving Lab',
        title_sw: 'Maabara ya Aljebra na Mbinu za Uhandisi (Chuo Kikuu & Taaluma)',
        bio_en:
          'BIO: Strengthen algebraic manipulation skills required across engineering, economics, and computer science degree programmes.',
        bio_sw:
          'BIO: Imarisha ujuzi wa aljebra unaohitajika kwenye fani za Uhandisi, Uchumi na Sayansi ya Kompyuta vyuoni.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=bNQY0z76M5A',
        tiktok_link: '',
        education_level: 'University',
        subject_tag: 'Engineering Math',
        duration_label: '6 mins',
        thumbnail_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        likes_count: 47,
      },
    ];

    const insVid = db.prepare(
      `INSERT INTO study_videos (
         title_en, title_sw, bio_en, bio_sw, video_format, video_url, tiktok_link,
         education_level, subject_tag, duration_label, thumbnail_url, likes_count, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
    );
    for (const v of seededVideos) {
      insVid.run(
        v.title_en,
        v.title_sw,
        v.bio_en,
        v.bio_sw,
        v.video_format,
        v.video_url,
        v.tiktok_link,
        v.education_level,
        v.subject_tag,
        v.duration_label,
        v.thumbnail_url,
        v.likes_count
      );
    }

    // Seed initial helpful comments if any user exists
    const anyUser = db.prepare(`SELECT id, full_name FROM users ORDER BY id ASC LIMIT 1`).get() as
      | { id: number; full_name: string }
      | undefined;
    const firstVid = db.prepare(`SELECT id FROM study_videos ORDER BY id ASC LIMIT 1`).get() as
      | { id: number }
      | undefined;
    if (anyUser && firstVid) {
      db.prepare(
        `INSERT INTO study_video_comments (video_id, user_id, author_name, comment_text)
         VALUES (?, ?, ?, ?)`
      ).run(
        firstVid.id,
        anyUser.id,
        'OThroNekam+ Mentor',
        'Njia hii ya factoring imerahisisha sana maswali ya Quadratic! Jaribu maswali ya mazoezi chini ya somo la Hisabati.'
      );
    }
  }

  // Ensure IT YouTube courses & instruction guides are present
  const itCount = (
    db.prepare(`SELECT COUNT(*) as c FROM study_videos WHERE subject_tag LIKE '%IT%' OR subject_tag = 'Computer Science'`).get() as { c: number }
  ).c;
  if (itCount === 0) {
    const itVideos = [
      {
        title_en: 'Python Programming Full Course for Beginners (IT)',
        title_sw: 'Uandishi wa Programu za Python — Kuanzia Mwanzo Hadi Mwisho (IT)',
        bio_en: 'BIO: Complete hands-on introduction to Python fundamentals covering variables, loops, conditionals, functions, and data structures for modern software engineering.',
        bio_sw: 'BIO: Somo hili linakufundisha misingi yote ya Python: Variables, Data Types, Loops (for/while), na Functions kwa mifano halisi inayoeleweka haraka.',
        instructions_en: 'STUDY INSTRUCTIONS: 1. Launch the interactive code editor in the Tech Hub. 2. Practice typing the variables and loops shown in the tutorial. 3. Build a small working CLI calculator as your mastery challenge.',
        instructions_sw: 'MAELEKEZO YA SOMO: 1. Pakua au fungua mkalimani wa Python (au tumia Tech Hub ya OThroNekam+). 2. Andika msimbo uliopo kwenye video mwenyewe bila kukopi. 3. Fanya jaribio la kutengeneza kikokotoo rahisi (Calculator) baada ya kutazama.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=kqtD5dpn9C8',
        education_level: 'College',
        subject_tag: 'IT & Programu',
        duration_label: '45 mins',
        thumbnail_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        likes_count: 230,
      },
      {
        title_en: 'Full Stack Web Development: HTML5, CSS3 & JavaScript (IT)',
        title_sw: 'Uundaji Kamili wa Tovuti na Mifumo (HTML, CSS & JS) — IT Mastery',
        bio_en: 'BIO: Master HTML5 markup, responsive CSS styling, and interactive JavaScript logic to design modern, mobile-first web pages.',
        bio_sw: 'BIO: Jifunze jinsi ya kutengeneza ukurasa wa kisasa unaovutia na unaofanya kazi vizuri kwenye simu na kompyuta kwa kutumia viwango vya kisasa vya wavuti.',
        instructions_en: 'STUDY INSTRUCTIONS: 1. Code along with the structure tags. 2. Experiment with CSS flexbox and grid layouts. 3. Add JavaScript DOM listeners to handle user clicks.',
        instructions_sw: 'MAELEKEZO YA SOMO: 1. Fuatilia hatua kwa hatua jinsi tag za HTML zinavyoundwa. 2. Jaribu kubadilisha rangi na mpangilio kwa CSS. 3. Unganisha script ya JavaScript kubadilisha maandishi mtu anapobofya kitufe.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=mU6anWqZJcc',
        education_level: 'University',
        subject_tag: 'IT & Wavuti',
        duration_label: '38 mins',
        thumbnail_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
        likes_count: 195,
      },
      {
        title_en: 'Computer Networking, IP Addressing & OSI Model (IT)',
        title_sw: 'Misingi ya Mitandao ya Kompyuta, IP na Uendeshaji (Networking)',
        bio_en: 'BIO: In-depth visual explanation of computer networks, the 7-layer OSI model, packet routing, and local network diagnostics.',
        bio_sw: 'BIO: Mwongozo wa kina kuhusu namna kompyuta zinavyowasiliana kupitia mtandao: OSI Model 7 Layers, IP Addresses (IPv4 vs IPv6), Routers na Switches.',
        instructions_en: 'STUDY INSTRUCTIONS: 1. Memorize the 7 layers of OSI model. 2. Run ping and traceroute in your terminal to see packet hops. 3. Summarize the role of subnets in your notebook.',
        instructions_sw: 'MAELEKEZO YA SOMO: 1. Kariri ngazi 7 za mfumo wa OSI (Physical hadi Application). 2. Fungua Terminal au CMD kwenye kompyuta yako na ujaribu amri ya ping google.com. 3. Andika muhtasari wa jinsi router inavyotofautiana na switch.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=IPvYjXCsTg8',
        education_level: 'Professional',
        subject_tag: 'IT & Mitandao',
        duration_label: '28 mins',
        thumbnail_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
        likes_count: 144,
      },
      {
        title_en: 'Database Design & SQL Querying Mastery (IT & Data)',
        title_sw: 'Mifumo ya Hifadhidata (Databases) na Lugha ya SQL (IT & Data)',
        bio_en: 'BIO: Learn how to architect relational schemas, normalize tables, and execute efficient SQL statements (SELECT, JOIN, GROUP BY).',
        bio_sw: 'BIO: Jifunze kutengeneza majedwali, kuunganisha data (JOINs), na kuandika amri za SELECT, INSERT, UPDATE, na DELETE kwa ufanisi wa hali ya juu.',
        instructions_en: 'STUDY INSTRUCTIONS: 1. Examine Primary and Foreign Key relationships. 2. Write filter queries using WHERE and HAVING clauses. 3. Practice table indexing principles.',
        instructions_sw: 'MAELEKEZO YA SOMO: 1. Angalia jinsi Primary Key na Foreign Key zinavyounganisha majedwali. 2. Andika sentensi ya SQL inayochuja taarifa. 3. Zingatia umuhimu wa usalama dhidi ya SQL Injection.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
        education_level: 'College',
        subject_tag: 'IT & Hifadhidata',
        duration_label: '32 mins',
        thumbnail_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        likes_count: 168,
      },
      {
        title_en: 'Cybersecurity Principles & Digital Threat Protection (IT)',
        title_sw: 'Usalama Mtandaoni na Ulinzi wa Taarifa (Cybersecurity Essentials)',
        bio_en: 'BIO: Understand modern cyber threats, encryption standards, authentication protocols, and defense strategies to keep digital assets secure.',
        bio_sw: 'BIO: Fahamu mbinu za kiusalama za kuzuia mashambulizi ya kidijitali, ulaghai wa baruapepe (phishing), malware, na uthibitishaji wa hatua mbili (2FA).',
        instructions_en: 'STUDY INSTRUCTIONS: 1. Audit your password entropy. 2. Implement two-factor authentication on test accounts. 3. Review the digital privacy policy checklist.',
        instructions_sw: 'MAELEKEZO YA SOMO: 1. Kagua nywila zako zote na uhakikishe zina mchanganyiko salama. 2. Washa 2FA (Two-Factor Authentication) kwenye akaunti zako. 3. Soma miongozo ya ulinzi wa faragha.',
        video_format: 'youtube',
        video_url: 'https://www.youtube.com/watch?v=inWWhr5tnEA',
        education_level: 'Professional',
        subject_tag: 'IT & Usalama',
        duration_label: '24 mins',
        thumbnail_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        likes_count: 182,
      },
    ];

    const insVidWithInstr = db.prepare(
      `INSERT INTO study_videos (
         title_en, title_sw, bio_en, bio_sw, instructions_en, instructions_sw,
         video_format, video_url, tiktok_link, education_level, subject_tag,
         duration_label, thumbnail_url, likes_count, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, 'published')`
    );
    for (const iv of itVideos) {
      insVidWithInstr.run(
        iv.title_en,
        iv.title_sw,
        iv.bio_en,
        iv.bio_sw,
        iv.instructions_en,
        iv.instructions_sw,
        iv.video_format,
        iv.video_url,
        iv.education_level,
        iv.subject_tag,
        iv.duration_label,
        iv.thumbnail_url,
        iv.likes_count
      );
    }
  }

  // Update existing videos with default instructions if empty
  db.prepare(
    `UPDATE study_videos SET instructions_sw = 'Tazama video hii mwanzo hadi mwisho, kisha fanya mazoezi ya vitendo na uchukue nukuu muhimu za mtihani.', instructions_en = 'Watch this tutorial completely, take structured revision notes, and solve the practice problems.' WHERE instructions_sw = '' OR instructions_sw IS NULL`
  ).run();

  // Seed School Updates & Regional Notes ("Update za Shule Mbalimbali") inside subjects as card_kind = 'school_update'
  const schoolUpdateCount = (
    db.prepare(`SELECT COUNT(*) as c FROM subjects WHERE card_kind = 'school_update'`).get() as { c: number }
  ).c;
  if (schoolUpdateCount === 0) {
    const schoolUpdatesData = [
      {
        slug: 'school-update-feza-stem-2026',
        title_en: 'Feza Schools: Form 4 & 6 STEM Laboratory & Coding Digest',
        title_sw: 'Shule za Feza: Nukuu za Maabara za STEM na TEHAMA 2026',
        level: 'Secondary',
        school_name: 'Feza Boys & Girls High School',
        description_en: 'Official revision clinic notes covering Physics electronics, Python loops, and quantitative Chemistry calculations shared for Form 4 and Form 6 candidates.',
        description_sw: 'Muhtasari wa nukuu za marudio kutoka Shule za Feza: Saketi za Fizikia, mahesabu ya Kemia na misingi ya Python.',
        notes_en: 'Prepared by Feza STEM department: Focus on Ohm’s Law experimental graphs, Faraday’s electrolysis laws, and structured problem solving for Section C structured questions.',
        notes_sw: 'Imeandaliwa na idara ya Sayansi Feza: Zingatia grafu za majaribio ya Sheria ya Ohm, kanuni za elektrolisisi ya Faraday na mpangilio wa majibu ya Sehemu C.',
        image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        video_duration: 'Update 2026',
      },
      {
        slug: 'school-update-ilboru-pcb-2026',
        title_en: 'Ilboru High School: A-Level PCB & Organic Synthesis Guide',
        title_sw: 'Ilboru Sekondari (Arusha): Nukuu za PCB & Kemia ya Kaboni',
        level: 'Advanced',
        school_name: 'Ilboru Secondary School',
        description_en: 'Comprehensive Form 5 & 6 A-Level briefing covering reaction mechanisms, cellular respiration ATP yield, and practical titration tips.',
        description_sw: 'Muongozo wa Kidato cha 5 na 6 kutoka Ilboru Arusha kuhusu athari za kemikali za kikaboni, upumuaji wa seli na mbinu za titration.',
        notes_en: 'Key focus areas from Ilboru Academic Desk: Always balance redox half-equations in acidic medium before calculating molarity, and label stereocenters clearly in organic structures.',
        notes_sw: 'Dondoo muhimu kutoka Ilboru: Sawazisha nusu-milinganyo ya redox kabla ya kukokotoa molarity, na weka lebo wazi kwenye michoro ya kemikali.',
        image_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
        video_duration: 'Update 2026',
      },
      {
        slug: 'school-update-jangwani-languages-2026',
        title_en: 'Jangwani Girls: Essay Structure, Kiswahili Fasihi & Setbooks',
        title_sw: 'Jangwani Sekondari (DSM): Nukuu za Insha, Sarufi na Fasihi',
        level: 'Secondary',
        school_name: 'Jangwani Girls High School',
        description_en: 'Structured guide to high-scoring literary criticism, Swahili poetry analysis (vina na mizani), and clear argumentative essay writing.',
        description_sw: 'Mwongozo wa uchambuzi wa vitabu teule vya fasihi, mashairi (vina na mizani) na uandishi bora wa insha za mitihani.',
        notes_en: 'From Jangwani Languages Desk: Support every literary claim with two direct textual references, state the central theme in your thesis, and check verb-noun concord.',
        notes_sw: 'Kutoka Idara ya Lugha Jangwani: Tetea kila hoja ya fasihi kwa mifano miwili halisi kutoka kitabu teule na hakikisha upatanisho wa kisarufi.',
        image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
        video_duration: 'Update 2026',
      },
      {
        slug: 'school-update-moshi-tech-engineering-2026',
        title_en: 'Moshi Technical: Applied Physics, Networking & Hardware Notes',
        title_sw: 'Moshi Ufundi: Nukuu za Fizikia Tumizi, Kompyuta na Mitandao',
        level: 'College',
        school_name: 'Moshi Technical Secondary',
        description_en: 'Workshop notes on AC/DC circuits, OSI network layers, IPv4 subnetting, and practical engineering drawing standards.',
        description_sw: 'Nukuu za warsha kuhusu saketi za umeme AC/DC, matabaka ya mtandao (OSI), mgawanyo wa anwani za IP na uchoraji wa kihandisi.',
        notes_en: 'Technical track summary: Master power factor calculations P = VI cos(theta), TCP vs UDP socket behaviors, and standard orthographic projection views.',
        notes_sw: 'Muhtasari wa ufundi: Zingatia kanuni ya nguvu ya umeme P = VI cos(theta), tofauti kati ya TCP na UDP, na michoro ya kihandisi.',
        image_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
        video_duration: 'Update 2026',
      },
      {
        slug: 'school-update-kibaha-math-clinic-2026',
        title_en: 'Kibaha Secondary: Pure Mathematics, Calculus & Vectors Clinic',
        title_sw: 'Kibaha Sekondari (Pwani): Kliniki ya Hisabati, Kalikolasi & Vekta',
        level: 'Advanced',
        school_name: 'Kibaha Secondary School',
        description_en: 'Step-by-step worked notes on integration by parts, differential equations, matrices, and 3D vector intersections.',
        description_sw: 'Nukuu zilizofafanuliwa hatua kwa hatua kuhusu Integration, milinganyo ya tofauti, matrices na vekta za vipimo vitatu.',
        notes_en: 'Kibaha Mathematics Clinic: Remember constant C in indefinite integrals, verify determinants before inverting 3x3 matrices, and sketch boundaries on area problems.',
        notes_sw: 'Kliniki ya Hisabati Kibaha: Kumbuka kuongeza C kwenye integro isiyo na mipaka na hakikisha determinant si sufuri kabla ya kutafuta inverse matrix.',
        image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
        video_duration: 'Update 2026',
      },
      {
        slug: 'school-update-mzizima-primary-psle-2026',
        title_en: 'Mzizima Primary: Darasa la 7 PSLE Mathematics & Sayansi',
        title_sw: 'Shule ya Msingi Mzizima: Nukuu za Maandalizi ya PSLE Darasa la 7',
        level: 'Primary',
        school_name: 'Mzizima Primary Academy',
        description_en: 'Friendly primary school revision digest covering fractions, percentages, simple machines, human nutrition, and English comprehension.',
        description_sw: 'Nukuu nyepesi za Shule ya Msingi zinazohusu sehemu, asilimia, mashine rahisi, lishe bora na ufahamu wa Kiingereza.',
        notes_en: 'Primary revision checklist: Convert percentages to decimals carefully, draw force-load diagrams for levers, and practice daily 10-minute mental arithmetic.',
        notes_sw: 'Orodha ya maandalizi ya msingi: Badilisha asilimia kuwa desimali kwa makini na fanya mazoezi ya hesabu za kichwa dakika 10 kila siku.',
        image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        video_duration: 'Update 2026',
      },
      {
        slug: 'school-update-udsm-dit-university-2026',
        title_en: 'UDSM & DIT Academic Zone: AI, Databases & Research Methods',
        title_sw: 'Kanda ya Vyuo UDSM & DIT: Akili Bandia, Hifadhidata & Utafiti',
        level: 'University',
        school_name: 'UDSM & DIT Academic Zone',
        description_en: 'University lecture summaries on relational database normalization, REST API security, machine learning basics, and final-year dissertation formatting.',
        description_sw: 'Muhtasari wa mihadhara ya chuo kikuu kuhusu usanifu wa hifadhidata za SQL, usalama wa API, misingi ya AI na uandishi wa utafiti.',
        notes_en: 'University seminar digest: Enforce 3NF schema design, use parameterized SQL statements, benchmark time complexity Big-O, and cite primary sources consistently.',
        notes_sw: 'Muhtasari wa chuo: Tumia mifumo salama ya SQL (prepared statements), pima ufanisi wa algoriti na weka rejea sahihi za utafiti.',
        image_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
        video_duration: 'Update 2026',
      },
      {
        slug: 'school-update-tabora-boys-humanities-2026',
        title_en: 'Tabora Boys High School: Geography Map Reading & History Notes',
        title_sw: 'Tabora Boys: Nukuu za Usomaji Ramani, Jiografia na Historia',
        level: 'Secondary',
        school_name: 'Tabora Boys Secondary School',
        description_en: 'Topographic map grid references, bearing and distance calculations, climate graphs, and East African civic history notes.',
        description_sw: 'Mbinu za kusoma ramani za topografia, kupima umbali na mwelekeo, grafu za tabianchi na historia ya Afrika Mashariki.',
        notes_en: 'Tabora Geography Note: Always read Eastings before Northings on 6-figure grid references and convert map RF scale to ground kilometers accurately.',
        notes_sw: 'Dondoo ya Jiografia Tabora: Soma Eastings kabla ya Northings kwenye ramani na badilisha kipimo cha ramani kuwa kilomita halisi ardhini.',
        image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        video_duration: 'Update 2026',
      },
    ];

    const insertSchoolUpdate = db.prepare(
      `INSERT OR IGNORE INTO subjects (
         slug, title_en, title_sw, level, description_en, description_sw, notes_en, notes_sw,
         video_title, video_duration, image_url, is_premium, step_by_step_json, quiz_json,
         external_resources_json, card_kind, school_name, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 'school_update', ?, 'published')`
    );

    for (const su of schoolUpdatesData) {
      insertSchoolUpdate.run(
        su.slug,
        su.title_en,
        su.title_sw,
        su.level,
        su.description_en,
        su.description_sw,
        su.notes_en,
        su.notes_sw,
        su.title_en,
        su.video_duration,
        su.image_url,
        defaultSteps,
        defaultQuiz,
        defaultExternalResources,
        su.school_name
      );
    }
  }

  // Ensure existing seeded examinations have clear exam_zone names & seed TAHOSSA EXAMINATION ZONE exams
  db.prepare(`UPDATE examinations SET exam_zone = 'NECTA NATIONAL ZONE' WHERE (exam_zone IS NULL OR exam_zone = '') AND title_en LIKE '%NECTA%'`).run();
  db.prepare(`UPDATE examinations SET exam_zone = 'ELARA TECH ZONE' WHERE (exam_zone IS NULL OR exam_zone = '') AND (subject_or_category LIKE '%Tech%' OR subject_or_category LIKE '%Cyber%')`).run();
  db.prepare(`UPDATE examinations SET exam_zone = 'TAHOSSA EXAMINATION ZONE' WHERE exam_zone IS NULL OR exam_zone = ''`).run();

  const tahossaCount = (
    db.prepare(`SELECT COUNT(*) as c FROM examinations WHERE exam_zone = 'TAHOSSA EXAMINATION ZONE' AND title_en LIKE '%TAHOSSA%'`).get() as { c: number }
  ).c;
  if (tahossaCount === 0) {
    const tahossaExams = [
      {
        title_en: 'TAHOSSA EXAMINATION ZONE — Regional Mock Physics Form Four (2026)',
        title_sw: 'TAHOSSA EXAMINATION ZONE — Mtihani wa Kanda wa Fizikia Kidato cha 4 (2026)',
        exam_type: 'past_paper',
        subject_or_category: 'Physics',
        level: 'Secondary',
        exam_zone: 'TAHOSSA EXAMINATION ZONE',
        duration_minutes: 150,
        pass_score: 50,
        pdf_pages: 10,
        pdf_file_size: '1.7 MB',
        is_premium: 0,
        year: 2026,
        instructions_text: 'TAHOSSA Official Mock Instructions: Answer all questions in Section A and B, and two questions from Section C. Take g = 10 m/s^2.',
        marking_scheme_text: 'TAHOSSA Marking Guide: Full credit requires stated formula, correct substitution, and SI units.',
        questions: [
          {
            type: 'mcq',
            q_en: 'What is the SI unit of electrical resistance?',
            q_sw: 'Kipimo cha SI cha ukinzani wa umeme (resistance) ni kipi?',
            options: ['Ohm (Ω)', 'Volt (V)', 'Ampere (A)', 'Watt (W)'],
            correct: 'Ohm (Ω)',
            exp_en: 'Resistance is measured in Ohms (Ω) where R = V / I.',
            exp_sw: 'Ukinzani hupimwa kwa Ohm (Ω).',
            points: 10,
          },
          {
            type: 'short_answer',
            q_en: 'Calculate the kinetic energy (in Joules) of a 4 kg object moving at 3 m/s.',
            q_sw: 'Kokotoa nishati ya mwendo (Joules) ya kitu cha kilo 4 kinachokwenda kwa kasi ya 3 m/s.',
            options: [],
            correct: '18',
            exp_en: 'KE = 1/2 m v^2 = 0.5 × 4 × 9 = 18 J.',
            exp_sw: 'KE = 1/2 × 4 × 3^2 = 18 Joules.',
            points: 10,
          },
        ],
      },
      {
        title_en: 'TAHOSSA EXAMINATION ZONE — Regional Mock Chemistry Form Four (2026)',
        title_sw: 'TAHOSSA EXAMINATION ZONE — Mtihani wa Kanda wa Kemia Kidato cha 4 (2026)',
        exam_type: 'past_paper',
        subject_or_category: 'Chemistry',
        level: 'Secondary',
        exam_zone: 'TAHOSSA EXAMINATION ZONE',
        duration_minutes: 150,
        pass_score: 50,
        pdf_pages: 9,
        pdf_file_size: '1.5 MB',
        is_premium: 0,
        year: 2026,
        instructions_text: 'TAHOSSA Chemistry Examination Zone: Relative atomic masses H=1, C=12, O=16, Na=23, Cl=35.5.',
        marking_scheme_text: 'TAHOSSA Chemistry Marking Scheme: Chemical equations must be fully balanced with state symbols.',
        questions: [
          {
            type: 'mcq',
            q_en: 'Which gas turns lime water milky?',
            q_sw: 'Gesi ipi hubadilisha maji ya chokaa kuwa meupe kama maziwa?',
            options: ['Carbon dioxide (CO2)', 'Oxygen (O2)', 'Hydrogen (H2)', 'Nitrogen (N2)'],
            correct: 'Carbon dioxide (CO2)',
            exp_en: 'CO2 reacts with calcium hydroxide Ca(OH)2 to form insoluble white CaCO3 precipitate.',
            exp_sw: 'CO2 huunda CaCO3 nyeupe isiyoyeyuka kwenye maji ya chokaa.',
            points: 10,
          },
        ],
      },
      {
        title_en: 'TAHOSSA EXAMINATION ZONE — A-Level Geography & Map Analysis (Form 6)',
        title_sw: 'TAHOSSA EXAMINATION ZONE — Mtihani wa Jiografia na Ramani (Kidato cha 6)',
        exam_type: 'past_paper',
        subject_or_category: 'Geography',
        level: 'Advanced',
        exam_zone: 'TAHOSSA EXAMINATION ZONE',
        duration_minutes: 180,
        pass_score: 55,
        pdf_pages: 11,
        pdf_file_size: '2.1 MB',
        is_premium: 1,
        year: 2026,
        instructions_text: 'TAHOSSA ACSEE Geography: Answer question 1 on map interpretation and four essay questions.',
        marking_scheme_text: 'TAHOSSA VIP Marking Guide with contour cross-section diagrams.',
        questions: [
          {
            type: 'mcq',
            q_en: 'Which lines on a topographic map join places of equal altitude above sea level?',
            q_sw: 'Mistari ipi kwenye ramani huunganisha maeneo yenye mwinuko sawa kutoka usawa wa bahari?',
            options: ['Contour lines', 'Isobars', 'Isotherms', 'Isohyets'],
            correct: 'Contour lines',
            exp_en: 'Contours connect equal elevation; isobars connect pressure; isotherms connect temperature.',
            exp_sw: 'Contour lines huunganisha sehemu zenye urefu sawa.',
            points: 10,
          },
        ],
      },
      {
        title_en: 'TAHOSSA EXAMINATION ZONE — Primary PSLE English & Comprehension (Std 7)',
        title_sw: 'TAHOSSA EXAMINATION ZONE — Mtihani wa Kiingereza Darasa la 7 (PSLE)',
        exam_type: 'online_exam',
        subject_or_category: 'English',
        level: 'Primary',
        exam_zone: 'TAHOSSA EXAMINATION ZONE',
        duration_minutes: 90,
        pass_score: 50,
        pdf_pages: 6,
        pdf_file_size: '920 KB',
        is_premium: 0,
        year: 2026,
        instructions_text: 'TAHOSSA Primary Zone: Read each sentence carefully and select the grammatically correct answer.',
        marking_scheme_text: 'Approved Primary School English answer key.',
        questions: [
          {
            type: 'mcq',
            q_en: 'Choose the correct form: "She _____ to school every morning."',
            q_sw: 'Chagua jibu sahihi: "She _____ to school every morning."',
            options: ['walks', 'walk', 'walking', 'walked'],
            correct: 'walks',
            exp_en: 'Habitual third-person singular actions take -s in the simple present tense.',
            exp_sw: 'Kwa kawaida ya kila siku (She/He), kitenzi huongezewa -s: walks.',
            points: 10,
          },
        ],
      },
      {
        title_en: 'CSSC REGIONAL ZONE — History of East Africa & Civics (Form 4)',
        title_sw: 'CSSC REGIONAL ZONE — Mtihani wa Historia na Uraia (Kidato cha 4)',
        exam_type: 'practice_test',
        subject_or_category: 'History',
        level: 'Secondary',
        exam_zone: 'CSSC REGIONAL ZONE',
        duration_minutes: 120,
        pass_score: 50,
        pdf_pages: 7,
        pdf_file_size: '1.2 MB',
        is_premium: 0,
        year: 2026,
        instructions_text: 'CSSC Regional Joint Examination: Answer all objective questions and two historical essays.',
        marking_scheme_text: 'Clear historical dates, causes, and impacts marking scheme.',
        questions: [
          {
            type: 'mcq',
            q_en: 'In which year did Tanganyika and Zanzibar unite to form the United Republic of Tanzania?',
            q_sw: 'Tanganyika na Zanzibar ziliungana mwaka gani kuunda Jamhuri ya Muungano wa Tanzania?',
            options: ['1964', '1961', '1967', '1977'],
            correct: '1964',
            exp_en: 'The union between Tanganyika and Zanzibar occurred on 26 April 1964.',
            exp_sw: 'Muungano ulifanyika tarehe 26 Aprili 1964.',
            points: 10,
          },
        ],
      },
      {
        title_en: 'ELARA TECH ZONE — University Software Systems & Database Exam',
        title_sw: 'ELARA TECH ZONE — Mtihani wa Chuo: Mifumo ya Programu na SQL',
        exam_type: 'online_exam',
        subject_or_category: 'Computer & IT',
        level: 'University',
        exam_zone: 'ELARA TECH ZONE',
        duration_minutes: 60,
        pass_score: 70,
        pdf_pages: 8,
        pdf_file_size: '1.5 MB',
        is_premium: 0,
        year: 2026,
        instructions_text: 'University & College IT Examination: Focus on SQL joins, REST principles, and complexity.',
        marking_scheme_text: 'Verified software engineering rubric.',
        questions: [
          {
            type: 'mcq',
            q_en: 'What is the worst-case time complexity of binary search on a sorted array of n items?',
            q_sw: 'Ufanisi wa muda (time complexity) wa Binary Search kwenye orodha yenye vipengele n ni upi?',
            options: ['O(log n)', 'O(n)', 'O(n^2)', 'O(1)'],
            correct: 'O(log n)',
            exp_en: 'Binary search halves the search range every comparison, yielding O(log n).',
            exp_sw: 'Binary search hupunguza nusu ya orodha kila hatua hivyo ni O(log n).',
            points: 10,
          },
        ],
      },
    ];

    const insEx = db.prepare(
      `INSERT INTO examinations (
         title_en, title_sw, exam_type, subject_or_category, level, exam_zone, duration_minutes,
         pass_score, pdf_url, pdf_pages, pdf_file_size, is_premium, year, instructions_text, marking_scheme_text, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, 'published')`
    );
    const insExQ = db.prepare(
      `INSERT INTO questions (exam_id, question_type, question_text_en, question_text_sw, options_json, correct_answer, explanation_en, explanation_sw, points)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const te of tahossaExams) {
      const info = insEx.run(
        te.title_en,
        te.title_sw,
        te.exam_type,
        te.subject_or_category,
        te.level,
        te.exam_zone,
        te.duration_minutes,
        te.pass_score,
        te.pdf_pages,
        te.pdf_file_size,
        te.is_premium,
        te.year,
        te.instructions_text,
        te.marking_scheme_text
      );
      const exId = Number(info.lastInsertRowid);
      db.prepare(`UPDATE examinations SET pdf_url = ? WHERE id = ?`).run(`/api/exams/${exId}/download`, exId);
      for (const q of te.questions) {
        insExQ.run(exId, q.type, q.q_en, q.q_sw, JSON.stringify(q.options), q.correct, q.exp_en, q.exp_sw, q.points);
      }
    }
  }

  // Seed Registered Schools, NECTA Auto-Connected Results, Gallery Photos, Updates & Exams
  const schoolsCount = (db.prepare(`SELECT COUNT(*) as c FROM schools`).get() as { c: number }).c;
  if (schoolsCount === 0) {
    const seededSchools = [
      {
        slug: 'feza-boys-high-school',
        name: 'Feza Boys High School',
        school_number: 'S0189',
        level: 'Secondary',
        region: 'Dar es Salaam',
        district: 'Kinondoni',
        phone: '+255 22 278 0189',
        email: 'academics@fezaboys.sc.tz',
        motto: 'Excellence Through Discipline & Science',
        bio_en: 'Premier STEM & Secondary Academy in Dar es Salaam preparing O-Level and A-Level candidates in Physics, Chemistry, Biology, Mathematics & IT.',
        bio_sw: 'Shule ya Sekondari na Kidato cha 5-6 ya Sayansi na TEHAMA jijini Dar es Salaam yenye maabara za kisasa za STEM.',
        logo_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        cover_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        necta: {
          exam_name: 'NECTA CSEE National Results (S0189)',
          year: 2025,
          div1: 118,
          div2: 24,
          div3: 4,
          div4: 0,
          div0: 0,
          gpa: 1.412,
          pass_rate: 100.0,
          nat_rank: 'Top 5 National',
          reg_rank: '#1 Dar es Salaam',
          details: [
            { subject: 'Physics', grade: 'A (88%)', gpa: '1.3' },
            { subject: 'Chemistry', grade: 'A (85%)', gpa: '1.4' },
            { subject: 'Basic Mathematics', grade: 'A (82%)', gpa: '1.5' },
            { subject: 'Computer Studies', grade: 'A (94%)', gpa: '1.1' },
          ],
        },
        updates: [
          {
            title: '2026 STEM Robotics & Coding Camp Live Updates',
            caption: 'Wanafunzi wa Kidato cha 4 na 6 Feza wanakamilisha miradi ya Python, Electronics na Fizikia ya saketi kabla ya Mitihani ya Kanda ya Dar es Salaam.',
            image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
            update_type: 'news',
            likes: 184,
          },
          {
            title: 'Ratiba ya Mitihani ya Majaribio (Pre-NECTA Physics & Math)',
            caption: 'Karatasi za maandalizi ya Physics Practical na Pure Mathematics sasa zinapatikana kwenye sehemu ya Mitihani ya Shule hapo chini.',
            image_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
            update_type: 'exam',
            likes: 132,
          },
        ],
        photos: [
          { title: 'Feza STEM & Computer Lab 2026', image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg' },
          { title: 'Algorithm & Coding Workshop', image_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg' },
          { title: 'Main Science Campus Hall', image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg' },
        ],
        examKeywords: ['Physics', 'Computer'],
      },
      {
        slug: 'ilboru-secondary-school',
        name: 'Ilboru Secondary School',
        school_number: 'S0110',
        level: 'Advanced',
        region: 'Arusha',
        district: 'Arumeru',
        phone: '+255 27 254 0110',
        email: 'academics@ilborusecondary.sc.tz',
        motto: 'Elimu ni Nguvu ya Taifa',
        bio_en: 'Historic national special school in Arusha specializing in PCB, PCM, PGM, and A-Level sciences with consistent NECTA honors.',
        bio_sw: 'Shule kongwe ya kitaifa Arusha inayobobea katika tahasusi za PCB, PCM na PGM kwa Kidato cha 5 na 6.',
        logo_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
        cover_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
        necta: {
          exam_name: 'NECTA ACSEE Form Six Results (S0110)',
          year: 2025,
          div1: 196,
          div2: 38,
          div3: 6,
          div4: 0,
          div0: 0,
          gpa: 1.524,
          pass_rate: 100.0,
          nat_rank: 'Top 8 National',
          reg_rank: '#1 Arusha',
          details: [
            { subject: 'Chemistry (ACSEE)', grade: 'A (81%)', gpa: '1.5' },
            { subject: 'Biology (ACSEE)', grade: 'A (79%)', gpa: '1.6' },
            { subject: 'Physics (ACSEE)', grade: 'B+ (76%)', gpa: '1.7' },
            { subject: 'Advanced Mathematics', grade: 'A (84%)', gpa: '1.4' },
          ],
        },
        updates: [
          {
            title: 'Kliniki ya Kemia ya Kikaboni & Titration (Form 5 & 6 PCB)',
            caption: 'Idara ya Sayansi Ilboru Arusha imetoa dondoo mpya za kusawazisha milinganyo ya Redox na maandalizi ya maabara ya ACSEE.',
            image_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
            update_type: 'results',
            likes: 215,
          },
          {
            title: 'Matokeo ya TAHOSSA Arusha Mock 2026 Yametoka',
            caption: 'Hongera kwa watahiniwa wetu wa PCB na PCM kwa kufikisha wastani wa Division I kwa asilimia 91.2% kwenye mtihani wa Kanda.',
            image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
            update_type: 'results',
            likes: 164,
          },
        ],
        photos: [
          { title: 'Chemistry & Biology Laboratory', image_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg' },
          { title: 'Science Library Study Hall', image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg' },
        ],
        examKeywords: ['Chemistry', 'Biology'],
      },
      {
        slug: 'jangwani-girls-high-school',
        name: 'Jangwani Girls High School',
        school_number: 'S0204',
        level: 'Secondary',
        region: 'Dar es Salaam',
        district: 'Ilala',
        phone: '+255 22 215 0204',
        email: 'info@jangwanigirls.sc.tz',
        motto: 'Elimu Bora kwa Msichana wa Kesho',
        bio_en: 'Leading public girls secondary and high school in Dar es Salaam excelling in Sciences, HGL, HKL, Kiswahili Literature & Languages.',
        bio_sw: 'Shule ya Sekondari ya Wasichana Jangwani jijini Dar es Salaam maarufu kwa Sayansi, Lugha, Fasihi ya Kiswahili na HGL.',
        logo_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
        cover_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
        necta: {
          exam_name: 'NECTA CSEE & ACSEE Summary (S0204)',
          year: 2025,
          div1: 142,
          div2: 68,
          div3: 21,
          div4: 4,
          div0: 0,
          gpa: 1.894,
          pass_rate: 100.0,
          nat_rank: 'Top 25 National',
          reg_rank: '#4 Dar es Salaam',
          details: [
            { subject: 'Kiswahili', grade: 'A (91%)', gpa: '1.2' },
            { subject: 'English Language', grade: 'A (83%)', gpa: '1.5' },
            { subject: 'History', grade: 'B+ (75%)', gpa: '1.8' },
            { subject: 'Biology', grade: 'B+ (74%)', gpa: '1.9' },
          ],
        },
        updates: [
          {
            title: 'Semina ya Uchambuzi wa Fasihi, Mashairi na Insha 2026',
            caption: 'Idara ya Lugha Jangwani imechapisha miongozo mipya ya kujibu maswali ya Fasihi Andishi na Sarufi kwa Kidato cha 4 na 6.',
            image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
            update_type: 'news',
            likes: 198,
          },
        ],
        photos: [
          { title: 'Jangwani Reading Hall & Archives', image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg' },
          { title: 'Main Campus Academic Block', image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg' },
        ],
        examKeywords: ['Kiswahili', 'English', 'Civics'],
      },
      {
        slug: 'moshi-technical-secondary',
        name: 'Moshi Technical Secondary',
        school_number: 'S0134',
        level: 'College',
        region: 'Kilimanjaro',
        district: 'Moshi Municipal',
        phone: '+255 27 275 0134',
        email: 'principal@moshitech.sc.tz',
        motto: 'Ujuzi, Teknolojia na Ubunifu',
        bio_en: 'Technical secondary & engineering workshop academy in Kilimanjaro training students in Electrical, Civil, Mechanical & Computer Networking.',
        bio_sw: 'Shule ya Sekondari ya Ufundi Moshi (Kilimanjaro) ikijikita kwenye Umeme, Kompyuta, Mitandao na Uhandisi.',
        logo_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
        cover_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
        necta: {
          exam_name: 'NECTA Technical CSEE Results (S0134)',
          year: 2025,
          div1: 109,
          div2: 49,
          div3: 18,
          div4: 2,
          div0: 0,
          gpa: 1.945,
          pass_rate: 100.0,
          nat_rank: 'Top 3 Technical',
          reg_rank: '#2 Kilimanjaro',
          details: [
            { subject: 'Electrical Engineering', grade: 'A (86%)', gpa: '1.4' },
            { subject: 'Engineering Science', grade: 'B+ (77%)', gpa: '1.7' },
            { subject: 'Computer Networking', grade: 'A (89%)', gpa: '1.3' },
            { subject: 'Basic Mathematics', grade: 'B+ (74%)', gpa: '1.8' },
          ],
        },
        updates: [
          {
            title: 'Warsha ya Mifumo ya Mtandao (IPv4 Subnetting & AC/DC Circuits)',
            caption: 'Wanafunzi wa ufundi Moshi Tech wamekamilisha mazoezi ya vitendo ya OSI Layers na kupakia karatasi mpya za mazoezi ya kihandisi.',
            image_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
            update_type: 'news',
            likes: 151,
          },
        ],
        photos: [
          { title: 'Moshi Technical Networking Workshop', image_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg' },
          { title: 'Applied Robotics & Circuits Lab', image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg' },
        ],
        examKeywords: ['IT', 'Tech', 'Computer'],
      },
      {
        slug: 'kibaha-secondary-school',
        name: 'Kibaha Secondary School',
        school_number: 'S0119',
        level: 'Advanced',
        region: 'Pwani',
        district: 'Kibaha',
        phone: '+255 23 240 0119',
        email: 'academics@kibahasecondary.sc.tz',
        motto: 'Elimu, Kazi na Maendeleo',
        bio_en: 'National special school in Pwani region famous for Pure Mathematics, PCM, ECA, and high NECTA Division I performance.',
        bio_sw: 'Shule ya Sekondari ya Kitaifa Kibaha (Pwani) inayotambulika kwa Hisabati ya Juu, PCM, ECA na ufaulu wa juu wa NECTA.',
        logo_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
        cover_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
        necta: {
          exam_name: 'NECTA ACSEE National Results (S0119)',
          year: 2025,
          div1: 188,
          div2: 34,
          div3: 5,
          div4: 0,
          div0: 0,
          gpa: 1.486,
          pass_rate: 100.0,
          nat_rank: 'Top 6 National',
          reg_rank: '#1 Pwani',
          details: [
            { subject: 'Advanced Mathematics', grade: 'A (87%)', gpa: '1.3' },
            { subject: 'Physics', grade: 'A (82%)', gpa: '1.5' },
            { subject: 'Chemistry', grade: 'A (80%)', gpa: '1.5' },
            { subject: 'Economics', grade: 'B+ (76%)', gpa: '1.8' },
          ],
        },
        updates: [
          {
            title: 'Kliniki ya Hisabati: Integration, Matrices & Vectors (2026)',
            caption: 'Idara ya Hisabati Kibaha imefungua kambi ya maswali magumu ya Calculus na 3D Vectors kwa wanafunzi wote wa Kidato cha 5-6.',
            image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
            update_type: 'exam',
            likes: 173,
          },
        ],
        photos: [
          { title: 'Kibaha Mathematics Clinic Session', image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg' },
          { title: 'Kibaha Campus Grounds', image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg' },
        ],
        examKeywords: ['Mathematics'],
      },
      {
        slug: 'tabora-boys-secondary',
        name: 'Tabora Boys Secondary School',
        school_number: 'S0155',
        level: 'Secondary',
        region: 'Tabora',
        district: 'Tabora Municipal',
        phone: '+255 26 260 0155',
        email: 'headmaster@taboraboys.sc.tz',
        motto: 'Mwanzo Bora, Mafanikio Daima',
        bio_en: 'Centennial national special school in Tabora shaping leaders in Science, Geography, History, Mathematics and Civic Studies.',
        bio_sw: 'Shule kongwe ya kitaifa Tabora Boys yenye historia ndefu ya ufaulu bora wa NECTA katika Sayansi, Jiografia na Historia.',
        logo_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        cover_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        necta: {
          exam_name: 'NECTA CSEE Results (S0155)',
          year: 2025,
          div1: 129,
          div2: 29,
          div3: 7,
          div4: 0,
          div0: 0,
          gpa: 1.568,
          pass_rate: 100.0,
          nat_rank: 'Top 12 National',
          reg_rank: '#1 Tabora',
          details: [
            { subject: 'Geography', grade: 'A (85%)', gpa: '1.4' },
            { subject: 'History', grade: 'A (84%)', gpa: '1.4' },
            { subject: 'Basic Mathematics', grade: 'A (79%)', gpa: '1.6' },
            { subject: 'Physics', grade: 'B+ (76%)', gpa: '1.7' },
          ],
        },
        updates: [
          {
            title: 'Usomaji wa Ramani za Topografia & Maandalizi ya TAHOSSA Zone',
            caption: 'Wanafunzi wa Tabora Boys wamepata wastani mpya wa daraja A kwenye mazoezi ya Jiografia na Historia ya Afrika Mashariki.',
            image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
            update_type: 'news',
            likes: 141,
          },
        ],
        photos: [
          { title: 'Tabora Boys Historic Main Campus', image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg' },
        ],
        examKeywords: ['Geography', 'History'],
      },
      {
        slug: 'mzizima-primary-academy',
        name: 'Mzizima Primary Academy',
        school_number: 'PS0206012',
        level: 'Primary',
        region: 'Dar es Salaam',
        district: 'Kinondoni',
        phone: '+255 22 266 0612',
        email: 'primary@mzizimaacademy.sc.tz',
        motto: 'Msingi Imara kwa Kila Mtoto',
        bio_en: 'Top-performing Primary Academy preparing Darasa la 4 SFNA and Darasa la 7 PSLE candidates with interactive Mathematics, Sayansi & English.',
        bio_sw: 'Shule ya Msingi yenye maandalizi imara ya Darasa la 4 na Darasa la 7 (PSLE) katika Hisabati, Sayansi na Kiingereza.',
        logo_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        cover_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
        necta: {
          exam_name: 'NECTA PSLE Standard VII (PS0206012)',
          year: 2025,
          div1: 112,
          div2: 8,
          div3: 0,
          div4: 0,
          div0: 0,
          gpa: 1.18,
          pass_rate: 100.0,
          nat_rank: 'Grade A Center',
          reg_rank: 'Top 10 Dar PSLE',
          details: [
            { subject: 'Hisabati (PSLE)', grade: 'A (93%)', gpa: '1.1' },
            { subject: 'Sayansi na Teknolojia', grade: 'A (90%)', gpa: '1.2' },
            { subject: 'English Language', grade: 'A (91%)', gpa: '1.2' },
            { subject: 'Kiswahili', grade: 'A (94%)', gpa: '1.1' },
          ],
        },
        updates: [
          {
            title: 'Maandalizi ya Darasa la 7 PSLE 2026: Maswali ya Kila Siku',
            caption: 'Walimu wa Mzizima Primary wameweka mitihani mipya ya mazoezi ya Hisabati na Sayansi kwa wanafunzi wote wa Shule za Msingi.',
            image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
            update_type: 'exam',
            likes: 119,
          },
        ],
        photos: [
          { title: 'Primary Science & Reading Corner', image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg' },
        ],
        examKeywords: ['Primary', 'Basic'],
      },
      {
        slug: 'udsm-dit-academic-center',
        name: 'UDSM & DIT Academic Zone',
        school_number: 'U0101',
        level: 'University',
        region: 'Dar es Salaam',
        district: 'Ubungo',
        phone: '+255 22 241 0101',
        email: 'innovation@udsm-dit.ac.tz',
        motto: 'Innovation, Research & Software Engineering',
        bio_en: 'University and Polytechnic innovation hub covering Computer Science, Software Engineering, Cybersecurity, AI Systems & SQL Databases.',
        bio_sw: 'Kituo cha Vyuo Vikuu na Teknolojia kwa wanafunzi wa Computer Science, Software Engineering, AI na Cybersecurity.',
        logo_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
        cover_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        necta: {
          exam_name: 'NACTE / University Academic Assessment (U0101)',
          year: 2025,
          div1: 240,
          div2: 52,
          div3: 10,
          div4: 0,
          div0: 0,
          gpa: 4.18,
          pass_rate: 99.4,
          nat_rank: '#1 Tech Hub',
          reg_rank: '#1 Higher Ed',
          details: [
            { subject: 'Algorithms & Data Structures', grade: 'A (88%)', gpa: '4.4' },
            { subject: 'Database Engineering (SQL)', grade: 'A (86%)', gpa: '4.3' },
            { subject: 'Network Security', grade: 'B+ (81%)', gpa: '4.0' },
            { subject: 'Applied AI Systems', grade: 'A (90%)', gpa: '4.5' },
          ],
        },
        updates: [
          {
            title: 'AI & Full-Stack Software Hackathon Seminar 2026',
            caption: 'Mihadhara ya Database Normalization (3NF), API Security na Machine Learning imefunguliwa kwa wanafunzi wa vyuo vyote nchini.',
            image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
            update_type: 'news',
            likes: 229,
          },
        ],
        photos: [
          { title: 'AI & Data Systems Lab', image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg' },
          { title: 'Software Engineering Auditorium', image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg' },
        ],
        examKeywords: ['Cyber', 'AI', 'Web'],
      },
    ];

    const insSchool = db.prepare(
      `INSERT INTO schools (
         slug, name, school_number, level, region, district, phone, email, motto,
         bio_en, bio_sw, logo_url, cover_url, verified
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    );
    const insSchoolRes = db.prepare(
      `INSERT INTO school_results (
         school_id, source, exam_name, year, division_1, division_2, division_3, division_4, division_0,
         gpa, pass_rate, national_rank, regional_rank, details_json, official_url
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insSchoolUpd = db.prepare(
      `INSERT INTO school_updates (
         school_id, author_name, title, caption, image_url, update_type, likes_count
       ) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const insSchoolPhoto = db.prepare(
      `INSERT INTO school_photos (school_id, title, image_url) VALUES (?, ?, ?)`
    );

    for (const sc of seededSchools) {
      const sInfo = insSchool.run(
        sc.slug,
        sc.name,
        sc.school_number,
        sc.level,
        sc.region,
        sc.district,
        sc.phone,
        sc.email,
        sc.motto,
        sc.bio_en,
        sc.bio_sw,
        sc.logo_url,
        sc.cover_url
      );
      const schoolId = Number(sInfo.lastInsertRowid);
      const cleanNo = sc.school_number.toLowerCase();
      const examBucket = cleanNo.startsWith('ps') ? 'psle' : sc.level === 'Advanced' ? 'acsee' : 'csee';
      const nectaUrl = `https://matokeo.necta.go.tz/results/${sc.necta.year}/${examBucket}/results/${cleanNo}.htm`;

      // Seed NECTA Auto-Connected result
      insSchoolRes.run(
        schoolId,
        'NECTA',
        sc.necta.exam_name,
        sc.necta.year,
        sc.necta.div1,
        sc.necta.div2,
        sc.necta.div3,
        sc.necta.div4,
        sc.necta.div0,
        sc.necta.gpa,
        sc.necta.pass_rate,
        sc.necta.nat_rank,
        sc.necta.reg_rank,
        JSON.stringify(sc.necta.details),
        nectaUrl
      );

      // Seed Internal School Mock Result
      insSchoolRes.run(
        schoolId,
        'SCHOOL',
        `${sc.name} — Internal Mid-Term & Mock Assessment`,
        2026,
        Math.max(10, Math.round(sc.necta.div1 * 0.85)),
        Math.max(4, Math.round(sc.necta.div2 * 0.9)),
        Math.max(1, sc.necta.div3),
        0,
        0,
        Number((sc.necta.gpa + 0.08).toFixed(3)),
        99.5,
        'School Assessment',
        `${sc.region} Zone`,
        JSON.stringify(sc.necta.details),
        ''
      );

      for (const up of sc.updates) {
        insSchoolUpd.run(
          schoolId,
          `${sc.name} Academic Desk`,
          up.title,
          up.caption,
          up.image_url,
          up.update_type,
          up.likes
        );
      }

      for (const ph of sc.photos) {
        insSchoolPhoto.run(schoolId, ph.title, ph.image_url);
      }

      for (const kw of sc.examKeywords) {
        db.prepare(
          `UPDATE examinations SET school_id = ? WHERE school_id IS NULL AND (subject_or_category LIKE ? OR title_en LIKE ?)`
        ).run(schoolId, `%${kw}%`, `%${kw}%`);
      }
    }
  }

  // Seed starter Downloadable Games in Gamez Zone (always runs if table is empty)
  const existingGamesCount = (db.prepare(`SELECT COUNT(*) as c FROM it_games`).get() as { c: number }).c;
  if (existingGamesCount === 0) {
    const starterGames = [
      {
        title: 'Cyber Drift Tanzania (Offline Racing)',
        bio: 'Mchezo wa mbio za magari mjini Dar es Salaam na barabara za Afrika Mashariki ukiwa na picha safi za 3D na mode ya kucheza bila data.',
        platform: 'Android APK',
        file_size: '88 MB',
        image_url: '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg',
        download_url: 'https://itch.io/games/free/platform-android',
      },
      {
        title: 'Simba Premier Football 2026',
        bio: 'Ligi ya mpira wa miguu kwa simu na kompyuta, timu zote za Afrika Mashariki, michuano ya vikombe na udhibiti mwepesi.',
        platform: 'Android APK',
        file_size: '145 MB',
        image_url: '/src/assets/images/it_sports_match_hub_1797416880471.jpg',
        download_url: 'https://itch.io/games/free/tag-sports',
      },
      {
        title: 'NetGuard Cyber Hacker Quest (PC Edition)',
        bio: 'Mchezo wa akili na IT kwa kompyuta (PC) ambapo unalinda seva dhidi ya mashambulizi ya mtandaoni na kufungua ngazi mpya za uhandisi.',
        platform: 'PC Windows',
        file_size: '310 MB',
        image_url: '/src/assets/images/tech_cyber_network_1797103060458.jpg',
        download_url: 'https://itch.io/games/free/platform-windows',
      },
      {
        title: 'Dar City Sandbox Explorer (PC)',
        bio: 'Mchezo kamili wa PC wa kuchunguza miji ya pwani, magari ya kisasa na misheni za ujenzi katika ubora wa HD.',
        platform: 'PC Windows',
        file_size: '620 MB',
        image_url: '/src/assets/images/tech_coding_workspace_1797103057368.jpg',
        download_url: 'https://itch.io/games/free/platform-windows',
      },
    ];
    const insGame = db.prepare(
      `INSERT INTO it_games (title, bio, platform, file_size, image_url, download_url, status)
       VALUES (?, ?, ?, ?, ?, ?, 'published')`
    );
    for (const g of starterGames) {
      insGame.run(g.title, g.bio, g.platform, g.file_size, g.image_url, g.download_url);
    }
  }

  // Seed Netflix-style Movies
  const existingMoviesCount = (db.prepare(`SELECT COUNT(*) as c FROM it_movies`).get() as { c: number }).c;
  if (existingMoviesCount === 0) {
    const starterMovies = [
      {
        title: 'Code of Tomorrow',
        genre: 'Tech & Sci-Fi',
        year: 2026,
        duration: '1h 54m',
        rating: '4.9',
        synopsis_sw: 'Mhandisi kijana wa programu Afrika Mashariki anagundua mbinu mpya ya kulinda mitandao ya miji mikubwa dhidi ya wadukuzi.',
        synopsis_en: 'A young software architect races to secure East Africa’s next-generation smart grid.',
        image_url: '/src/assets/images/it_movies_cinema_hub_1797415679399.jpg',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        stream_type: 'mp4',
        action_mode: 'both',
        access_tier: 'free',
        is_featured: 1,
      },
      {
        title: 'Kilimanjaro Signal',
        genre: 'Swahili Cinema',
        year: 2025,
        duration: '1h 42m',
        rating: '4.8',
        synopsis_sw: 'Simulizi yenye msisimko kuhusu vijana wawili wanaojenga kituo cha redio na kuunganisha shule za milimani.',
        synopsis_en: 'Two determined youths build a mountain relay station connecting remote schools.',
        image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
        download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
        stream_type: 'mp4',
        action_mode: 'both',
        access_tier: 'premium',
        is_featured: 0,
      },
      {
        title: 'Inside Silicon & Fiber',
        genre: 'Documentary',
        year: 2026,
        duration: '1h 18m',
        rating: '4.7',
        synopsis_sw: 'Makala maalum inayoonesha jinsi kebo za chini ya bahari na AI zinavyobadilisha elimu na teknolojia Afrika.',
        synopsis_en: 'Deep documentary inside submarine fiber cables, cloud datacenters, and AI labs.',
        image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        stream_url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        download_url: '',
        stream_type: 'm3u8',
        action_mode: 'watch',
        access_tier: 'free',
        is_featured: 0,
      },
      {
        title: 'Midnight Firewall',
        genre: 'Action',
        year: 2025,
        duration: '2h 04m',
        rating: '4.8',
        synopsis_sw: 'Filamu ya hatua na ujasusi wa kidijitali kuhusu ulinzi wa mifumo ya benki dhidi ya shambulio la usiku.',
        synopsis_en: 'High-stakes cybersecurity thriller centered on defending global banking relays.',
        image_url: '/src/assets/images/tech_cyber_network_1797103060458.jpg',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
        download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
        stream_type: 'mp4',
        action_mode: 'both',
        access_tier: 'premium',
        is_featured: 0,
      },
      {
        title: 'Neural Horizon (AI Series)',
        genre: 'Tech & Sci-Fi',
        year: 2026,
        duration: '1h 36m',
        rating: '4.9',
        synopsis_sw: 'Safari ya wanafunzi wa chuo kikuu kuunda roboti ya kwanza yenye akili bandia inayozungumza Kiswahili.',
        synopsis_en: 'University innovators build East Africa’s first Swahili-fluent autonomous assistant.',
        image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        stream_type: 'mp4',
        action_mode: 'download',
        access_tier: 'free',
        is_featured: 0,
      },
      {
        title: 'Serengeti Dawn (4K Nature)',
        genre: 'Documentary',
        year: 2026,
        duration: '1h 25m',
        rating: '4.9',
        synopsis_sw: 'Picha adimu za uhamaji mkubwa wa wanyamapori Serengeti na uhifadhi wa mazingira Tanzania.',
        synopsis_en: 'Ultra-HD documentary capturing the great migration and conservation heroes of Tanzania.',
        image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        stream_type: 'mp4',
        action_mode: 'both',
        access_tier: 'free',
        is_featured: 0,
      },
    ];
    const insMov = db.prepare(
      `INSERT INTO it_movies (title, genre, year, duration, rating, synopsis_sw, synopsis_en, image_url, stream_url, download_url, stream_type, action_mode, access_tier, is_featured, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
    );
    for (const m of starterMovies) {
      insMov.run(m.title, m.genre, m.year, m.duration, m.rating, m.synopsis_sw, m.synopsis_en, m.image_url, m.stream_url, m.download_url, m.stream_type, m.action_mode, m.access_tier, m.is_featured);
    }
  } else {
    db.prepare(`UPDATE it_movies SET download_url = stream_url WHERE download_url = '' AND stream_type = 'mp4'`).run();
    db.prepare(`UPDATE it_movies SET access_tier = 'premium' WHERE title IN ('Kilimanjaro Signal', 'Midnight Firewall')`).run();
    db.prepare(`UPDATE it_movies SET action_mode = 'watch' WHERE title = 'Inside Silicon & Fiber'`).run();
  }

  // Seed ELARA TV MAX style Live TV Channels (supports m3u8/m3u, mpd, mp4 & free/premium tiers)
  const existingChannelsCount = (db.prepare(`SELECT COUNT(*) as c FROM it_channels`).get() as { c: number }).c;
  if (existingChannelsCount === 0) {
    const starterChannels = [
      {
        name: 'ELARA Sports 1 HD',
        category: 'Sports',
        program: 'Ligi Kuu Tanzania & Uchambuzi wa Mechi Live',
        schedule: 'Live Sasa · 1080p',
        quality: '1080p HD',
        access_tier: 'premium',
        stream_url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        stream_type: 'm3u8',
        image_url: '/src/assets/images/it_sports_match_hub_1797416880471.jpg',
      },
      {
        name: 'Tanzania Elimu TV',
        category: 'Tanzania',
        program: 'Vipindi vya Masomo, NECTA Revision & Sayansi',
        schedule: 'Live Sasa · 24/7',
        quality: 'HD',
        access_tier: 'free',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        stream_type: 'mp4',
        image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
      },
      {
        name: 'Swahili Sinema Plus',
        category: 'Entertainment',
        program: 'Filamu za Kiswahili, Tamthilia & Bongo Movie',
        schedule: 'Live Stream · DASH',
        quality: '1080p HD',
        access_tier: 'premium',
        stream_url: 'https://dash.akamaized.net/akamai/bbb_30fps/bbb_30fps.mpd',
        stream_type: 'mpd',
        image_url: '/src/assets/images/it_movies_cinema_hub_1797415679399.jpg',
      },
      {
        name: 'ELARA Tech & Coding TV',
        category: 'Tech & Science',
        program: 'AI Engineering, Cybersecurity & Full-Stack Coding Live',
        schedule: 'Live Sasa · HLS',
        quality: '4K / HD',
        access_tier: 'free',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        stream_type: 'mp4',
        image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
      },
      {
        name: 'Habari Tanzania & Dunia 24',
        category: 'Habari & News',
        program: 'Taarifa ya Habari, Uchumi na Matukio ya Afrika Mashariki',
        schedule: 'Breaking Live',
        quality: 'HD',
        access_tier: 'free',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
        stream_type: 'mp4',
        image_url: '/src/assets/images/it_channel_tv_studio_1797415678328.jpg',
      },
      {
        name: 'Kids & Discovery Lab TV',
        category: 'Tanzania',
        program: 'Vipindi vya Watoto, Sayansi ya Mazingira & Hisabati',
        schedule: 'Live 24/7',
        quality: 'HD',
        access_tier: 'free',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
        stream_type: 'mp4',
        image_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
      },
      {
        name: 'Champions Arena MAX',
        category: 'Sports',
        program: 'UEFA, Ligi Kuu & Magoli ya Wiki Live',
        schedule: 'VIP Live · 1080p',
        quality: '1080p HD',
        access_tier: 'premium',
        stream_url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        stream_type: 'm3u8',
        image_url: '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg',
      },
      {
        name: 'Bongo Music & Beats TV',
        category: 'Entertainment',
        program: 'Video Mpya za Bongo Flava, Afrobeat & Top 20',
        schedule: 'Live 24/7',
        quality: 'HD',
        access_tier: 'free',
        stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        stream_type: 'mp4',
        image_url: '/src/assets/images/it_boost_social_hub_1797416867276.jpg',
      },
    ];
    const insChan = db.prepare(
      `INSERT INTO it_channels (name, category, program, schedule, quality, access_tier, stream_url, stream_type, image_url, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
    );
    for (const ch of starterChannels) {
      insChan.run(ch.name, ch.category, ch.program, ch.schedule, ch.quality, ch.access_tier, ch.stream_url, ch.stream_type, ch.image_url);
    }
  } else {
    db.prepare(`UPDATE it_channels SET access_tier = 'premium' WHERE name IN ('ELARA Sports 1 HD', 'Azam / Swahili Sinema Plus', 'Swahili Sinema Plus', 'Champions Arena MAX')`).run();
    db.prepare(`UPDATE it_channels SET name = 'Swahili Sinema Plus' WHERE name = 'Azam / Swahili Sinema Plus'`).run();
    if (existingChannelsCount <= 6) {
      const insExtra = db.prepare(
        `INSERT INTO it_channels (name, category, program, schedule, quality, access_tier, stream_url, stream_type, image_url, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
      );
      insExtra.run(
        'Champions Arena MAX',
        'Sports',
        'UEFA, Ligi Kuu & Magoli ya Wiki Live',
        'VIP Live · 1080p',
        '1080p HD',
        'premium',
        'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
        'm3u8',
        '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg'
      );
      insExtra.run(
        'Bongo Music & Beats TV',
        'Entertainment',
        'Video Mpya za Bongo Flava, Afrobeat & Top 20',
        'Live 24/7',
        'HD',
        'free',
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        'mp4',
        '/src/assets/images/it_boost_social_hub_1797416867276.jpg'
      );
    }
  }

  // Seed Live Radio Stations across categories
  const existingRadiosCount = (db.prepare(`SELECT COUNT(*) as c FROM it_radios`).get() as { c: number }).c;
  if (existingRadiosCount === 0) {
    const starterRadios = [
      {
        name: 'ELARA Campus Groove FM',
        frequency: '98.5 FM',
        category: 'Tanzania FM',
        show_title: 'Muziki wa Kizazi Kipya, Habari za Vyuo & Mahojiano Live',
        image_url: '/src/assets/images/it_channel_tv_studio_1797415678328.jpg',
        stream_url: 'https://ice1.somafm.com/groovesalad-128-mp3',
        stream_type: 'mp3',
      },
      {
        name: 'Bongo Vibes & Afrobeat FM',
        frequency: '88.5 FM',
        category: 'Music & Vibe',
        show_title: 'Bongo Flava Hits, Amapiano & Weekend DJ Mix Live',
        image_url: '/src/assets/images/it_boost_social_hub_1797416867276.jpg',
        stream_url: 'https://ice1.somafm.com/beatblender-128-mp3',
        stream_type: 'mp3',
      },
      {
        name: 'Tech & Hacker Radio Live',
        frequency: '101.2 FM',
        category: 'Tech & Campus',
        show_title: 'Focus Coding Beats, Tech News & Startup Discussions',
        image_url: '/src/assets/images/tech_coding_workspace_1797103057368.jpg',
        stream_url: 'https://ice1.somafm.com/defcon-128-mp3',
        stream_type: 'mp3',
      },
      {
        name: 'Tanzania Habari & Jamii Radio',
        frequency: '92.9 FM',
        category: 'Habari & Jamii',
        show_title: 'Mjadala wa Asubuhi, Uchumi, Kilimo na Michezo Leo',
        image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
        stream_url: 'https://ice1.somafm.com/lush-128-mp3',
        stream_type: 'mp3',
      },
      {
        name: 'Amani Gospel & Inspiration FM',
        frequency: '94.3 FM',
        category: 'Gospel & Dini',
        show_title: 'Nyimbo za Injili, Mafundisho ya Amani & Salaam za Wasikilizaji',
        image_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
        stream_url: 'https://ice1.somafm.com/dronezone-128-mp3',
        stream_type: 'mp3',
      },
    ];
    const insRadio = db.prepare(
      `INSERT INTO it_radios (name, frequency, category, show_title, image_url, stream_url, stream_type, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'published')`
    );
    for (const r of starterRadios) {
      insRadio.run(r.name, r.frequency, r.category, r.show_title, r.image_url, r.stream_url, r.stream_type);
    }
  }

  const subjectCount = (db.prepare(`SELECT COUNT(*) as cnt FROM subjects`).get() as { cnt: number }).cnt;
  const examCount = (db.prepare(`SELECT COUNT(*) as cnt FROM examinations`).get() as { cnt: number }).cnt;
  if (subjectCount > 0 && examCount > 0) return;

  // Seed Subjects (14 core subjects across all education levels)
  const subjectsData = [
    {
      slug: 'mathematics-secondary',
      title_en: 'Mathematics',
      title_sw: 'Hisabati',
      level: 'Secondary',
      description_en: 'Algebra, quadratic equations, trigonometry, coordinate geometry, vectors, and probability for secondary learners.',
      description_sw: 'Aljebra, milinganyo ya mraba, trigonometria, jiometria ya kuratibu, vekta, na uwezekano kwa wanafunzi wa sekondari.',
      notes_en: `1. Quadratic Equations & Completing the Square\nA quadratic equation takes the standard form ax^2 + bx + c = 0 where a ≠ 0. Solutions are found via factoring, completing the square, or the quadratic formula: x = (-b ± √(b^2 - 4ac)) / 2a.\n\n2. Trigonometric Ratios in Right Triangles\nIn any right-angled triangle with angle θ:\n- sin(θ) = Opposite / Hypotenuse\n- cos(θ) = Adjacent / Hypotenuse\n- tan(θ) = Opposite / Adjacent\nIdentity: sin^2(θ) + cos^2(θ) = 1.\n\n3. Coordinate Geometry\nGradient m between (x1, y1) and (x2, y2) is m = (y2 - y1) / (x2 - x1). Perpendicular lines satisfy m1 * m2 = -1.`,
      notes_sw: `1. Milinganyo ya Mraba (Quadratic Equations)\nMlinganyo wa mraba una muundo wa ax^2 + bx + c = 0 ambapo a ≠ 0. Tunatafuta thamani ya x kwa kutumia uachishaji (factoring), kukamilisha mraba, au kanuni ya mraba: x = (-b ± √(b^2 - 4ac)) / 2a.\n\n2. Uwiano wa Trigonometria\nKatika pembetatu mraba yenye pembe θ:\n- sin(θ) = Mkondo Mkabili / Hipotenusi\n- cos(θ) = Mkondo Jirani / Hipotenusi\n- tan(θ) = Mkondo Mkabili / Mkondo Jirani\n\n3. Jiometria ya Kuratibu\nMteremko m kati ya nukta (x1, y1) na (x2, y2) ni m = (y2 - y1) / (x2 - x1).`,
      video_title: 'Solving Quadratic Systems & Trigonometric Proofs',
      video_duration: '24 mins',
      video_transcript: 'In this guided lesson, we derive the quadratic formula step by step by completing the square, then verify roots graphically on the Cartesian plane.',
      pdf_summary: 'Formula sheet covering Quadratic Discriminant, SOHCAHTOA, Sine & Cosine Rules, and Circle Theorems.',
      examples: [
        { problem: 'Solve 2x^2 - 5x - 3 = 0', solution: 'Factor as (2x + 1)(x - 3) = 0, giving x = -0.5 or x = 3.' },
        { problem: 'Find gradient through (2, 4) and (6, 12)', solution: 'm = (12 - 4) / (6 - 2) = 8 / 4 = 2.' },
      ],
      exercises: [
        'Solve x^2 + 7x + 10 = 0 using factoring.',
        'If sin(θ) = 3/5 for acute angle θ, calculate cos(θ) and tan(θ).',
        'Find the equation of a line passing through (1, 3) perpendicular to y = 2x - 5.',
      ],
    },
    {
      slug: 'physics-advanced',
      title_en: 'Physics',
      title_sw: 'Fizikia',
      level: 'Advanced',
      description_en: 'Mechanics, thermodynamics, electromagnetism, wave optics, and modern atomic physics.',
      description_sw: 'Mekaniki, joto na nishati, sumakuumeme, mawimbi na mwanga, na fizikia ya kisasa ya atomi.',
      notes_en: `1. Newton's Laws & Momentum Conservation\nImpulse J = FΔt = Δp. In an isolated system with zero net external force, total linear momentum remains constant: m1u1 + m2u2 = m1v1 + m2v2.\n\n2. Ohm's Law & Kirchhoff's Circuit Laws\nCurrent I through a metallic conductor is proportional to potential difference V (V = IR). Kirchhoff's Junction Rule conserves charge; Loop Rule conserves energy.\n\n3. Wave-Particle Duality\nPhotoelectric effect: hf = φ + K_max, where h = 6.626 × 10^-34 J·s.`,
      notes_sw: `1. Sheria za Newton na Uhifadhi wa Mwendo\nMsukumo J = FΔt = Δp. Katika mfumo uliojitenga usio na nguvu ya nje, jumla ya mwendo (momentum) hubaki thabiti.\n\n2. Sheria ya Ohm na Mizunguko ya Umeme\nMkondo wa umeme I unalingana na volteji V (V = IR). Sheria za Kirchhoff zinaeleza uhifadhi wa chaji na nishati.\n\n3. Nishati ya Fotoni\nKanuni ya athari ya mwanga na umeme: hf = φ + K_max.`,
      video_title: 'Electromagnetic Induction & Faraday Law Lab',
      video_duration: '28 mins',
      video_transcript: 'We examine changing magnetic flux through a copper solenoid and measure induced EMF using Faraday and Lenz laws.',
      pdf_summary: 'Comprehensive Physics Constants, Mechanics Kinematics Equations, and Circuit Analysis Guide.',
      examples: [
        { problem: 'A 4kg cart moving at 3 m/s collides and sticks to a stationary 2kg cart. Find final velocity.', solution: '(4×3 + 2×0) = (4+2)v => 12 = 6v => v = 2 m/s.' },
      ],
      exercises: [
        'Calculate the equivalent resistance of 6Ω and 12Ω resistors connected in parallel.',
        'A stone is thrown vertically upward at 20 m/s. Find maximum height (g = 9.8 m/s^2).',
      ],
    },
    {
      slug: 'chemistry-secondary',
      title_en: 'Chemistry',
      title_sw: 'Kemia',
      level: 'Secondary',
      description_en: 'Atomic structure, periodic trends, chemical bonding, stoichiometry, acids & bases, and organic chemistry.',
      description_sw: 'Muundo wa atomi, jedwali la elementi, vifungo vya kikemia, kipimo cha mole, asidi na besi, na kemia ogania.',
      notes_en: `1. The Mole Concept & Stoichiometry\nOne mole contains Avogadro's number (6.022 × 10^23) of particles. n = mass / molar_mass. Molarity C = n / V(dm^3).\n\n2. Chemical Bonding\nIonic bonds form by electron transfer between metals and non-metals; covalent bonds share electron pairs.\n\n3. Acids, Bases & Titration\npH = -log10[H+]. Strong acids dissociate completely in aqueous solution.`,
      notes_sw: `1. Dhana ya Mole\nMole moja ina chembe 6.022 × 10^23. Idadi ya mole n = uzito / uzito wa molekuli.\n\n2. Vifungo vya Kikemia\nVifungo vya ayoni hutokea kwa kuhamisha elektroni; vifungo vya kovalenti hushirikiana jozi za elektroni.\n\n3. Asidi na Besi\npH = -log10[H+]. Kipimo cha titration hutumika kubaini ukolezi wa asidi au besi.`,
      video_title: 'Acid-Base Titration & Molarity Calculations',
      video_duration: '21 mins',
      video_transcript: 'Learn how to standardize NaOH against oxalic acid and interpret titration curves accurately.',
      pdf_summary: 'Periodic Table Reference, Solubility Rules, and Titration Calculation Workbook.',
      examples: [
        { problem: 'Calculate moles in 18g of H2O (Molar mass = 18 g/mol).', solution: 'n = 18 / 18 = 1.0 mol.' },
      ],
      exercises: [
        'Balance the combustion equation of propane: C3H8 + O2 -> CO2 + H2O.',
        'Calculate the pH of a 0.01 M HCl solution.',
      ],
    },
    {
      slug: 'biology-secondary',
      title_en: 'Biology',
      title_sw: 'Biolojia',
      level: 'Secondary',
      description_en: 'Cell biology, genetics, human physiology, plant transport (xylem & phloem), and ecology.',
      description_sw: 'Biolojia ya seli, urithi wa vinasaba, fiziolojia ya binadamu, usafirishaji katika mimea, na ikolojia.',
      notes_en: `1. Cell Structure & Organelles\nEukaryotic cells possess membrane-bound organelles: nucleus (DNA storage), mitochondria (ATP synthesis via aerobic respiration), and chloroplasts in plants.\n\n2. Transport in Plants\nXylem vessels transport water and mineral ions upward via transpiration pull; phloem sieve tubes translocate sucrose from source leaves to sink tissues.\n\n3. Mendelian Genetics\nDominant alleles mask recessive alleles in heterozygous genotypes (Tt).`,
      notes_sw: `1. Muundo wa Seli\nSeli ina kiini (nucleus), mitokondria kwa ajili ya kutengeneza nishati (ATP), na kloroplasti katika mimea kwa usanisinuru.\n\n2. Usafirishaji Katika Mimea\nXylem husafirisha maji na chumvi za madini kutoka mizizini kwenda majani; Phloem husafirisha chakula (sukari).\n\n3. Urithi wa Vinasaba\nJeni kuu (dominant) huficha sifa ya jeni hafifu (recessive).`,
      video_title: 'Cellular Respiration & Plant Vascular Systems',
      video_duration: '22 mins',
      video_transcript: 'Visual walkthrough of glycolysis, Krebs cycle, and pressure-flow hypothesis in phloem.',
      pdf_summary: 'Labeled Cell Diagrams, Genetics Punnett Square Templates, and Physiology Summary.',
      examples: [
        { problem: 'Cross two heterozygous tall pea plants (Tt × Tt). What is the phenotypic ratio?', solution: 'Genotypes: 1 TT : 2 Tt : 1 tt. Phenotypes: 3 Tall : 1 Short.' },
      ],
      exercises: [
        'Distinguish between mitosis and meiosis in terms of chromosome number.',
        'Explain how guard cells regulate stomatal opening.',
      ],
    },
    {
      slug: 'english-language-primary',
      title_en: 'English Language',
      title_sw: 'Lugha ya Kiingereza',
      level: 'Primary',
      description_en: 'Grammar, reading comprehension, essay composition, vocabulary building, and academic communication.',
      description_sw: 'Sarufi, ufahamu wa kusoma, uandishi wa insha, msamiati, na mawasiliano ya kitaaluma.',
      notes_en: `1. Parts of Speech & Sentence Architecture\nMaster nouns, verbs, adjectives, adverbs, prepositions, and conjunctions to craft clear, active-voice sentences.\n\n2. Paragraph Coherence\nStart each body paragraph with a clear topic sentence, follow with concrete evidence, and conclude with a linking thought.`,
      notes_sw: `1. Aina za Maneno na Muundo wa Sentensi\nJifunze nomino, vitenzi, vivumishi, vielezi, na viunganishi ili kuandika sentensi sahihi.\n\n2. Mtiririko wa Aya\nAnza kila aya na sentensi kuu, fuatia na mifano, kisha hitimisha kwa ufasaha.`,
      video_title: 'Structuring Persuasive Essays & Clear Grammar',
      video_duration: '16 mins',
      video_transcript: 'Practical breakdown of thesis statements, transitions, and avoiding run-on sentences.',
      pdf_summary: 'English Tenses Chart, Punctuation Rules, and Essay Planning Checklist.',
      examples: [
        { problem: 'Convert passive to active: "The experiment was completed by the students."', solution: '"The students completed the experiment."' },
      ],
      exercises: [
        'Write a 150-word narrative paragraph describing a problem you solved using technology.',
      ],
    },
    {
      slug: 'kiswahili-sanifu-secondary',
      title_en: 'Kiswahili',
      title_sw: 'Kiswahili Sanifu',
      level: 'Secondary',
      description_en: 'Sarufi, fasihi simulizi na andishi, uandishi wa insha, methali, na ufahamu wa lugha.',
      description_sw: 'Sarufi ya Kiswahili, ngeli za nomino, fasihi simulizi na andishi, uandishi wa insha, na uhakiki wa kazi za kifasihi.',
      notes_en: `1. Ngeli za Nomino (Noun Classes)\nMfumo wa ngeli kama A-WA, KI-VI, U-I, LI-YA, na I-ZI huongoza upatanisho wa kisarufi katika sentensi.\n\n2. Fasihi Simulizi na Andishi\nFasihi simulizi huhifadhiwa kwa masimulizi (methali, vitendawili, hadithi), ilhali fasihi andishi huhifadhiwa kwa maandishi (riwaya, tamthilia, ushairi).`,
      notes_sw: `1. Ngeli za Nomino\nUpatanisho wa kisarufi ni msingi wa ufasaha wa Kiswahili. Mfano: Mtoto mmoja anasoma (A-WA); Kitabu kizuri kimepotea (KI-VI).\n\n2. Ushairi wa Kiswahili\nShairi la kimapokeo huzingatia vina, mizani (kwa kawaida mizani 16 katika mshororo), beti, na kibwagizo.`,
      video_title: 'Upatanisho wa Kisarufi na Uchambuzi wa Mashairi',
      video_duration: '19 mins',
      video_transcript: 'Tunachambua mifano ya beti za mashairi, vina vya kati na vya mwisho, pamoja na matumizi sahihi ya ngeli.',
      pdf_summary: 'Mwongozo wa Ngeli Zote za Kiswahili, Kanuni za Ushairi, na Mbinu za Insha.',
      examples: [
        { problem: 'Weka katika wingi: "Kiti kizuri kimevunjika."', solution: '"Viti vizuri vimevunjika."' },
      ],
      exercises: [
        'Tunga ubeti mmoja wa shairi la kimapokeo lenye mizani 16 kwa kila mshororo kuhusu umuhimu wa elimu.',
      ],
    },
    {
      slug: 'geography-secondary',
      title_en: 'Geography',
      title_sw: 'Jiografia',
      level: 'Secondary',
      description_en: 'Physical geography, map reading, climate systems, plate tectonics, and sustainable resource management.',
      description_sw: 'Jiografia ya maumbile, usomaji wa ramani, mifumo ya hali ya hewa, tektoniki ya mabamba, na usimamizi wa rasilimali.',
      notes_en: `1. Map Reading & Grid References\nUse six-figure grid references (Eastings first, then Northings) to locate features accurately on topographic sheets.\n\n2. Climate & Rift Valley Formation\nEast African Rift Valley formed through tensional forces causing normal faulting and block subsidence.`,
      notes_sw: `1. Usomaji wa Ramani\nTumia namba sita za gridi (Eastings kwanza, kisha Northings) kubainisha maeneo kwenye ramani ya topografia.\n\n2. Bonde la Ufa\nLilitokana na nguvu za mvutano (tensional forces) zilizosababisha kupasuka kwa tabaka la ardhi.`,
      video_title: 'Topographic Map Interpretation & Cross-Sections',
      video_duration: '20 mins',
      video_transcript: 'Step-by-step demonstration of contour intervals, gradient calculation, and drainage patterns.',
      pdf_summary: 'Map Symbols Key, Climatic Regions of Africa, and Geological Faulting Diagrams.',
      examples: [
        { problem: 'Identify drainage pattern formed on a conical volcanic mountain.', solution: 'Radial drainage pattern.' },
      ],
      exercises: [
        'Explain three economic benefits of geothermal energy in the East African Rift.',
      ],
    },
    {
      slug: 'history-civics-secondary',
      title_en: 'History & Civics',
      title_sw: 'Historia na Uraia',
      level: 'Secondary',
      description_en: 'African history, independence movements, constitutional governance, human rights, and civic leadership.',
      description_sw: 'Historia ya Afrika, harakati za ukombozi, utawala wa kikatiba, haki za binadamu, na uongozi wa kiraia.',
      notes_en: `1. Pre-Colonial African Civilizations & Trade\nLong-distance trade networks connected East African coastal city-states like Kilwa Kisiwani with the interior.\n\n2. Democratic Governance & Civic Responsibility\nSeparation of powers among Executive, Legislature, and Judiciary safeguards constitutional accountability.`,
      notes_sw: `1. Historia ya Afrika na Biashara ya Masafa Marefu\nMiji ya pwani kama Kilwa Kisiwani ilikuwa vitovu vya biashara na utamaduni wa Kiswahili.\n\n2. Utawala Bora na Katiba\nMgawanyo wa madaraka kati ya Serikali, Bunge, na Mahakama hulinda haki za raia.`,
      video_title: 'East African Independence & Constitutional Foundations',
      video_duration: '23 mins',
      video_transcript: 'Exploring key milestones from 1954 to 1964 and the pillars of modern civic participation.',
      pdf_summary: 'Timeline of African Liberation & Civic Constitution Study Notes.',
      examples: [
        { problem: 'State the three arms of government.', solution: 'Executive, Legislature (Parliament), and Judiciary.' },
      ],
      exercises: [
        'Describe two roles citizens play in promoting community accountability.',
      ],
    },
    {
      slug: 'economics-college',
      title_en: 'Economics',
      title_sw: 'Uchumi',
      level: 'College',
      description_en: 'Microeconomics, supply & demand elasticity, macroeconomic policy, GDP, inflation, and international trade.',
      description_sw: 'Uchumi mdogo, ugavi na mahitaji, sera za uchumi mkuu, pato la taifa (GDP), mfumuko wa bei, na biashara ya kimataifa.',
      notes_en: `1. Market Equilibrium & Elasticity\nPrice elasticity of demand PED = (% change in quantity demanded) / (% change in price). Goods with |PED| > 1 are elastic.\n\n2. Macroeconomic Indicators\nGDP = C + I + G + (X - M). Central banks manage inflation through interest rates and reserve requirements.`,
      notes_sw: `1. Usawa wa Soko\nBei ya usawa hutokea pale kiasi kinachohitajika kinalingana na kiasi kinachotolewa.\n\n2. Pato la Taifa (GDP)\nGDP = Matumizi (C) + Uwekezaji (I) + Matumizi ya Serikali (G) + Mauzo Nje Halisi (X - M).`,
      video_title: 'Supply-Demand Shifts & Monetary Policy Tools',
      video_duration: '25 mins',
      video_transcript: 'Analyzing real-world commodity markets and central bank interest rate transmission.',
      pdf_summary: 'Micro & Macro Economics Equations and Graph Reference.',
      examples: [
        { problem: 'If price rises 10% and quantity falls 20%, find PED.', solution: 'PED = -20% / 10% = -2.0 (Elastic demand).' },
      ],
      exercises: [
        'Explain the difference between fiscal policy and monetary policy.',
      ],
    },
    {
      slug: 'accounting-business-college',
      title_en: 'Accounting & Business Studies',
      title_sw: 'Uhasibu na Biashara',
      level: 'College',
      description_en: 'Double-entry bookkeeping, balance sheets, income statements, cash flow management, and entrepreneurship.',
      description_sw: 'Uhasibu wa maingizo mawili, mizania, taarifa za mapato, usimamizi wa fedha, na ujasiriamali.',
      notes_en: `1. The Accounting Equation\nAssets = Liabilities + Owner's Equity. Every transaction affects at least two accounts to keep the equation balanced.\n\n2. Financial Statements\nIncome Statement reports Revenue - Expenses = Net Profit over a period; Balance Sheet is a snapshot at a specific date.`,
      notes_sw: `1. Mlinganyo wa Uhasibu\nMali (Assets) = Madeni (Liabilities) + Mtaji (Equity). Kila muamala una ingizo la Debit na Credit.\n\n2. Taarifa za Kifedha\nTaarifa ya Mapato huonyesha faida au hasara, wakati Mizania huonyesha hali ya mali na madeni.`,
      video_title: 'Preparing a Trial Balance & Income Statement',
      video_duration: '26 mins',
      video_transcript: 'Walking through journal entries, ledger posting, and closing adjustments for a small enterprise.',
      pdf_summary: 'Double-Entry Cheat Sheet & Financial Statement Templates.',
      examples: [
        { problem: 'Business buys equipment for $2,000 cash. Show impact.', solution: 'Equipment (Asset) +$2,000; Cash (Asset) -$2,000. Total Assets unchanged.' },
      ],
      exercises: [
        'Prepare a simple Income Statement when Sales = $15,000, Cost of Goods Sold = $8,500, and Operating Expenses = $3,200.',
      ],
    },
    {
      slug: 'computer-studies-university',
      title_en: 'Computer Studies & Architecture',
      title_sw: 'Masomo ya Kompyuta',
      level: 'University',
      description_en: 'Boolean logic, computer organization, operating system internals, algorithms, and data structures.',
      description_sw: 'Mantiki ya Boolean, muundo wa kompyuta, mifumo endeshi, algoriti, na miundo ya data.',
      notes_en: `1. Binary & Von Neumann Architecture\nInstructions and data share memory. CPU fetches, decodes, and executes cycles synchronized by the system clock.\n\n2. Asymptotic Complexity\nBig-O notation characterizes worst-case growth: Binary Search runs in O(log n), Merge Sort in O(n log n).`,
      notes_sw: `1. Mfumo wa Namba za Binary\nKompyuta huhifadhi data zote kama 0 na 1 (bits). Kichakataji (CPU) husoma na kutekeleza maagizo kwa kasi ya saa ya mfumo.\n\n2. Ufanisi wa Algoriti (Big-O)\nBinary Search hutumia muda wa O(log n) ambapo ni haraka sana kwa orodha zilizopangwa.`,
      video_title: 'CPU Instruction Cycle & Big-O Analysis',
      video_duration: '27 mins',
      video_transcript: 'Tracing registers, ALU operations, and comparing linear vs logarithmic search performance.',
      pdf_summary: 'Logic Gates Truth Tables, Binary Conversion, and Algorithm Complexity Sheet.',
      examples: [
        { problem: 'Convert decimal 45 to 8-bit binary.', solution: '32 + 8 + 4 + 1 = 00101101.' },
      ],
      exercises: [
        'Draw the truth table for an XOR gate and explain its use in binary addition.',
      ],
    },
    {
      slug: 'general-knowledge-professional',
      title_en: 'General Knowledge & Research Methods',
      title_sw: 'Maarifa ya Jumla na Utafiti',
      level: 'Professional',
      description_en: 'Critical thinking, scientific literacy, global geography, academic writing, and research methodology.',
      description_sw: 'Fikra tunduizi, mbinu za utafiti wa kisayansi, jiografia ya dunia, na uandishi wa kitaaluma.',
      notes_en: `1. Research Design & Hypothesis Testing\nFormulate falsifiable hypotheses, distinguish correlation from causation, and evaluate primary vs secondary sources.\n\n2. Effective Communication\nSynthesize complex findings into structured executive summaries with properly cited evidence.`,
      notes_sw: `1. Mbinu za Utafiti\nTengeneza nadharia inayoweza kupimwa, chagua sampuli sahihi, na chambua data bila upendeleo.\n\n2. Uwasilishaji wa Ripoti\nWasilisha matokeo ya utafiti kwa uwazi pamoja na marejeleo sahihi.`,
      video_title: 'Designing Quantitative & Qualitative Studies',
      video_duration: '19 mins',
      video_transcript: 'How to frame research questions, select sampling methods, and verify sources.',
      pdf_summary: 'Research Proposal Outline & Citation Styles Guide.',
      examples: [
        { problem: 'Differentiate primary vs secondary data.', solution: 'Primary data is collected firsthand (surveys/experiments); secondary data comes from published analyses.' },
      ],
      exercises: [
        'Write a 2-sentence testable research hypothesis about digital study habits.',
      ],
    },
  ];

  if (subjectCount === 0) {
    const insertSubject = db.prepare(
      `INSERT INTO subjects (slug, title_en, title_sw, level, description_en, description_sw, notes_en, notes_sw, video_title, video_duration, video_transcript, pdf_summary, examples_json, exercises_json, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
    );
    for (const s of subjectsData) {
      insertSubject.run(
        s.slug,
        s.title_en,
        s.title_sw,
        s.level,
        s.description_en,
        s.description_sw,
        s.notes_en,
        s.notes_sw,
        s.video_title,
        s.video_duration,
        s.video_transcript,
        s.pdf_summary,
        JSON.stringify(s.examples),
        JSON.stringify(s.exercises)
      );
    }
  }

  // Seed Technology Academy & Professional Courses across all 7 categories (A-G)
  const coursesData = [
    {
      slug: 'computer-fundamentals-digital-literacy',
      title_en: 'Computer Fundamentals & Digital Literacy',
      title_sw: 'Misingi ya Kompyuta na Ujuzi wa Kidijitali',
      category: 'computer_studies',
      subcategory: 'Computer Fundamentals',
      level: 'Beginner',
      description_en: 'Master hardware components, operating systems, Microsoft Office productivity, file management, and safe computer maintenance.',
      description_sw: 'Jifunze vifaa vya kompyuta, mifumo endeshi, Microsoft Office, usimamizi wa faili, na matengenezo ya kompyuta.',
      image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
      project_brief_en: 'Assemble a full Office productivity portfolio: formatted report, budget spreadsheet with formulas, and slide deck.',
      project_brief_sw: 'Tengeneza ripoti ya kitaaluma, jedwali la bajeti lenye kanuni, na wasilisho la slaidi.',
      is_featured: 1,
      lessons: [
        {
          title_en: 'Hardware, CPU, RAM & Storage Architecture',
          title_sw: 'Vifaa vya Kompyuta: CPU, RAM na Uhifadhi',
          content_en: 'Every modern workstation balances compute speed (CPU clock & cores), volatile working memory (RAM), and persistent NVMe/SSD storage. Understanding these layers helps you diagnose bottlenecks and maintain systems safely.',
          content_sw: 'Kompyuta ya kisasa hutegemea ushirikiano wa kichakataji (CPU), kumbukumbu ya muda (RAM), na diski ya uhifadhi (SSD). Kuelewa sehemu hizi kunasaidia kutatua hitilafu.',
          duration_mins: 18,
          practical_code: '# Check system hardware summary on Linux/macOS/PowerShell\nuname -a\nlscpu || sysctl -n machdep.cpu.brand_string',
          exercise_prompt: 'List three differences between volatile RAM and non-volatile SSD storage.',
        },
        {
          title_en: 'Operating Systems & Office Automation',
          title_sw: 'Mifumo Endeshi na Matumizi ya Ofisi',
          content_en: 'Learn file hierarchy navigation, keyboard shortcuts, cloud document syncing, and spreadsheet functions like SUMIFS, VLOOKUP, and pivot summaries.',
          content_sw: 'Jifunze mpangilio wa mafaili, njia za mkato za kibodi, na kanuni za majedwali kama SUMIFS na VLOOKUP.',
          duration_mins: 22,
          practical_code: '=IF(B2>=60, "Pass", "Review")\n=AVERAGE(B2:B20)',
          exercise_prompt: 'Create a 5-row gradebook formula calculating total, average, and Pass/Review status.',
        },
      ],
    },
    {
      slug: 'it-networking-linux-cloud',
      title_en: 'IT Systems, Networking & Linux Administration',
      title_sw: 'Mifumo ya TEHAMA, Mtandao na Linux',
      category: 'it',
      subcategory: 'Networking & Linux',
      level: 'Intermediate',
      description_en: 'TCP/IP subnetting, DNS, routing, database management, cloud infrastructure, and essential Linux server administration.',
      description_sw: 'Mitandao ya TCP/IP, DNS, usimamizi wa hifadhidata, kompyuta ya wingu (Cloud), na uendeshaji wa seva za Linux.',
      image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
      project_brief_en: 'Configure an Nginx reverse proxy on Ubuntu Linux with UFW firewall rules and automated daily database backups.',
      project_brief_sw: 'Sanidi seva ya Nginx kwenye Ubuntu Linux pamoja na ngome ya ulinzi (UFW) na nakala rudufu za hifadhidata.',
      is_featured: 1,
      lessons: [
        {
          title_en: 'OSI Model, IPv4 Subnetting & DNS Resolution',
          title_sw: 'Mfumo wa OSI, Anwani za IP na DNS',
          content_en: 'Trace how a packet travels from browser HTTP request through TCP transport, IP routing, and Ethernet frames. Calculate CIDR masks (/24, /26) and troubleshoot DNS with dig.',
          content_sw: 'Fuatilia jinsi pakiti za mtandao zinavyosafiri kupitia itifaki za HTTP, TCP, IP, na DNS.',
          duration_mins: 25,
          practical_code: 'dig smartothro.edu A +short\nip addr show\nss -tulnp',
          exercise_prompt: 'How many usable host IP addresses are available inside a 192.168.10.0/26 subnet?',
        },
        {
          title_en: 'Linux Shell, Permissions & Systemd Services',
          title_sw: 'Amri za Linux, Ruhusa na Huduma za Seva',
          content_en: 'Manage user permissions with chmod/chown, inspect logs with journalctl, and automate tasks securely via cron.',
          content_sw: 'Simamia ruhusa za mafaili kwa chmod/chown, kagua kumbukumbu za seva, na panga kazi za moja kwa moja.',
          duration_mins: 24,
          practical_code: 'chmod 640 /etc/app/config.env\nsystemctl status nginx\ndf -h',
          exercise_prompt: 'Explain what permission mode 750 grants to owner, group, and others.',
        },
      ],
    },
    {
      slug: 'fullstack-programming-python-js',
      title_en: 'Full-Stack Programming: Python, JavaScript & SQL',
      title_sw: 'Utayarishaji Programu: Python, JavaScript na SQL',
      category: 'programming',
      subcategory: 'Web & Software Development',
      level: 'Beginner',
      description_en: 'Learn HTML, CSS, JavaScript, Python, SQL, and REST API engineering through real interactive projects.',
      description_sw: 'Jifunze HTML, CSS, JavaScript, Python, SQL, na ujenzi wa programu za wavuti kwa vitendo.',
      image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
      project_brief_en: 'Build a complete student grade & attendance tracker API using Python/Node and relational SQL queries.',
      project_brief_sw: 'Jenga mfumo wa kufuatilia mahudhurio na alama za wanafunzi kwa kutumia SQL na JavaScript.',
      is_featured: 1,
      lessons: [
        {
          title_en: 'HTML5 Semantic Markup & Modern CSS Grid',
          title_sw: 'Muundo wa HTML5 na Mpangilio wa CSS Grid',
          content_en: 'Build accessible web pages using semantic landmarks (<main>, <article>, <nav>) and responsive CSS Grid layouts that adapt from 375px phones to 1440px monitors.',
          content_sw: 'Jenga kurasa za wavuti zenye mpangilio mzuri unaofanya kazi kwenye simu na kompyuta kubwa.',
          duration_mins: 20,
          practical_code: '<section class="grid grid-cols-1 md:grid-cols-3 gap-6">\n  <article>Lesson Card</article>\n</section>',
          exercise_prompt: 'Build a responsive 3-column course grid that collapses to 1 column on mobile.',
        },
        {
          title_en: 'Python Data Structures & Clean Functions',
          title_sw: 'Miundo ya Data ya Python na Kazi',
          content_en: 'Work with lists, dictionaries, list comprehensions, and modular functions to process student records cleanly.',
          content_sw: 'Tumia orodha (lists), kamusi (dictionaries), na functions katika Python kuchakata taarifa.',
          duration_mins: 26,
          practical_code: 'def average_score(scores: list[int]) -> float:\n    return round(sum(scores) / len(scores), 2) if scores else 0.0\n\nprint(average_score([84, 91, 78]))',
          exercise_prompt: 'Write a Python function that filters all scores >= 75 from a dictionary of students.',
        },
        {
          title_en: 'Relational SQL Queries & Joins',
          title_sw: 'Maswali ya Hifadhidata za SQL na Joins',
          content_en: 'Design normalized tables and write parameterized SELECT, JOIN, GROUP BY, and aggregate queries.',
          content_sw: 'Unda majedwali ya SQL na uandike maswali ya kuunganisha taarifa (JOIN) kwa usalama.',
          duration_mins: 24,
          practical_code: 'SELECT c.title_en, COUNT(p.id) AS completions\nFROM courses c\nLEFT JOIN learning_progress p ON p.item_id = c.id AND p.completed = 1\nGROUP BY c.id;',
          exercise_prompt: 'Write an SQL query returning the top 5 students ordered by average exam percentage.',
        },
      ],
    },
    {
      slug: 'cybersecurity-ethical-labs',
      title_en: 'Cybersecurity Fundamentals & Defensive Security Labs',
      title_sw: 'Usalama Mtandaoni na Maabara ya Ulinzi',
      category: 'cybersecurity',
      subcategory: 'Network & Information Security',
      level: 'Intermediate',
      description_en: 'Information security principles, OWASP Top 10 defenses, cryptography, digital privacy, Linux hardening, and authorized lab testing.',
      description_sw: 'Misingi ya usalama wa taarifa, kuzuia mashambulizi ya wavuti (OWASP), usimbaji fiche, faragha ya kidijitali, na maabara salama.',
      image_url: '/src/assets/images/tech_academy_banner_1796459654661.jpg',
      project_brief_en: 'Perform a defensive security audit on a sample Express web API, fixing SQL injection and broken authentication checks.',
      project_brief_sw: 'Fanya ukaguzi wa kiusalama kwenye API ya mfano na uzibe mianya ya SQL injection na uthibitishaji dhaifu.',
      is_featured: 1,
      lessons: [
        {
          title_en: 'CIA Triad, Threat Modeling & Digital Privacy',
          title_sw: 'Misingi ya CIA Triad na Faragha Mtandaoni',
          content_en: 'Understand Confidentiality, Integrity, and Availability. Learn password managers, MFA/TOTP, and how TLS encrypts traffic in transit.',
          content_sw: 'Elewa Usiri (Confidentiality), Uadilifu (Integrity), na Upatikanaji (Availability) pamoja na uthibitishaji wa hatua mbili (MFA).',
          duration_mins: 22,
          practical_code: '# Verify TLS certificate chain in an authorized check\nopenssl s_client -connect example.com:443 -brief',
          exercise_prompt: 'Identify whether a ransomware attack primarily threatens Confidentiality, Integrity, or Availability (or all three).',
        },
        {
          title_en: 'Defending Web Apps: Parameterized Queries & Hashing',
          title_sw: 'Kulinda Programu za Wavuti dhidi ya Mashambulizi',
          content_en: 'Never concatenate SQL strings with user input. Use prepared statements, bcrypt/scrypt password hashing, and strict server-side authorization checks.',
          content_sw: 'Tumia prepared statements kuzuia SQL injection na algorithm za bcrypt/scrypt kuhifadhi nywila kwa usalama.',
          duration_mins: 28,
          practical_code: '// Safe parameterized query\nconst user = db.prepare("SELECT id, email FROM users WHERE email = ?").get(email);',
          exercise_prompt: 'Rewrite a vulnerable string-concatenated SQL login check into a parameterized query.',
        },
      ],
    },
    {
      slug: 'artificial-intelligence-prompt-ml',
      title_en: 'Artificial Intelligence, Machine Learning & Generative AI',
      title_sw: 'Akili Bandia (AI), Mashine Kujifunza na Generative AI',
      category: 'ai',
      subcategory: 'Generative AI & ML',
      level: 'Beginner',
      description_en: 'Introduction to AI, Machine Learning, Deep Learning, Prompt Engineering, AI automation, and practical AI projects for students and businesses.',
      description_sw: 'Utangulizi wa Akili Bandia, Machine Learning, Deep Learning, uandishi bora wa maagizo (Prompt Engineering), na miradi ya AI.',
      image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
      project_brief_en: 'Design a structured prompt engineering & evaluation rubric for an educational study assistant.',
      project_brief_sw: 'Tengeneza mfumo wa maagizo (prompts) na vipimo vya ubora kwa msaidizi wa masomo wa AI.',
      is_featured: 1,
      lessons: [
        {
          title_en: 'How Machine Learning & Neural Networks Learn',
          title_sw: 'Jinsi Machine Learning na Neural Networks Zinavyojifunza',
          content_en: 'Explore supervised vs unsupervised learning, loss functions, gradient descent, and how transformer attention powers modern large language models.',
          content_sw: 'Fahamu tofauti kati ya supervised na unsupervised learning, na jinsi mitandao ya neva (neural networks) inavyotambua mifumo.',
          duration_mins: 24,
          practical_code: '# Simple linear regression intuition in Python\ny_pred = weight * x + bias\nloss = (y_true - y_pred) ** 2',
          exercise_prompt: 'Give one real-world example of supervised classification in healthcare or agriculture.',
        },
        {
          title_en: 'Prompt Engineering & AI Automation Workflows',
          title_sw: 'Uhandisi wa Maagizo (Prompt Engineering) na Uotomatishaji',
          content_en: 'Structure effective prompts using Role, Context, Constraints, Few-Shot Examples, and Output Format to get reliable results from generative AI.',
          content_sw: 'Panga maagizo ya AI kwa kuweka Jukumu, Muktadha, Vigezo, Mifano, na Muundo wa Jibu.',
          duration_mins: 20,
          practical_code: 'Role: Secondary Physics Tutor\nTask: Explain Ohm Law using water pipe analogy\nConstraint: 120 words max, include 1 practice problem.',
          exercise_prompt: 'Write a structured few-shot prompt that converts messy study notes into 3 flashcards.',
        },
      ],
    },
    {
      slug: 'digital-creative-uiux-design',
      title_en: 'UI/UX Design, Graphic Design & Digital Business',
      title_sw: 'Ubunifu wa UI/UX, Picha na Biashara ya Kidijitali',
      category: 'digital_skills',
      subcategory: 'Design & Freelancing',
      level: 'Beginner',
      description_en: 'Master visual hierarchy, UI/UX wireframing, graphic design typography, digital marketing, content creation, and freelancing.',
      description_sw: 'Jifunze ubunifu wa UI/UX, michoro ya picha, masoko ya kidijitali, uundaji maudhui, na kazi huru mtandaoni.',
      image_url: '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
      project_brief_en: 'Design a mobile-first educational app wireframe and launch strategy for a local youth skill center.',
      project_brief_sw: 'Buni muundo wa programu ya elimu ya simu na mkakati wa masoko ya kidijitali.',
      is_featured: 0,
      lessons: [
        {
          title_en: 'Typography, Color Contrast & Design Systems',
          title_sw: 'Aina za Herufi, Rangi na Mifumo ya Ubunifu',
          content_en: 'Apply the 60-30-10 color distribution rule, ensure WCAG 4.5:1 contrast, and design 44px mobile touch targets.',
          content_sw: 'Tumia kanuni ya rangi 60-30-10 na hakikisha maandishi yanasomeka kwa urahisi kwenye simu.',
          duration_mins: 18,
          practical_code: '/* CSS Design Token Example */\n:root {\n  --brand-navy: #0B1F3A;\n  --brand-orange: #EA580C;\n}',
          exercise_prompt: 'Audit a local landing page and list three typography or contrast improvements.',
        },
      ],
    },
    {
      slug: 'advanced-tech-iot-data-science',
      title_en: 'Data Science, IoT & Robotics Engineering',
      title_sw: 'Sayansi ya Data, IoT na Roboti',
      category: 'advanced_tech',
      subcategory: 'Data Science & IoT',
      level: 'Advanced',
      description_en: 'Analyze datasets with Python, build REST APIs, connect IoT sensors, and prototype autonomous robotics logic.',
      description_sw: 'Chambua data kwa Python, jenga API za kisasa, unganisha vihisi vya IoT, na buni mifumo ya roboti.',
      image_url: '/src/assets/images/course_ai_neural_1796459654493.jpg',
      project_brief_en: 'Build a simulated IoT weather sensor pipeline that ingests temperature telemetry and detects anomalies.',
      project_brief_sw: 'Jenga mfumo wa vihisi vya hali ya hewa (IoT) unaopima joto na kutambua mabadiliko yasiyo ya kawaida.',
      is_featured: 0,
      lessons: [
        {
          title_en: 'Exploratory Data Analysis & Telemetry Pipelines',
          title_sw: 'Uchambuzi wa Data na Mifumo ya Vihisi',
          content_en: 'Clean tabular datasets, compute rolling averages, and visualize sensor trends for agriculture and energy monitoring.',
          content_sw: 'Safisha data, kokotoa wastani wa mfululizo, na chambua mwenendo wa data za vihisi.',
          duration_mins: 29,
          practical_code: 'temps = [24.1, 24.5, 25.0, 29.8, 24.9]\navg = sum(temps) / len(temps)\nanomalies = [t for t in temps if abs(t - avg) > 3]',
          exercise_prompt: 'Given hourly rainfall readings, write a snippet that detects the peak 3-hour window.',
        },
      ],
    },
  ];

  const courseCount = (db.prepare(`SELECT COUNT(*) as c FROM courses`).get() as { c: number }).c;
  if (courseCount === 0) {
    const insertCourse = db.prepare(
      `INSERT INTO courses (slug, title_en, title_sw, category, subcategory, level, description_en, description_sw, image_url, project_brief_en, project_brief_sw, is_featured, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
    );
    const insertLesson = db.prepare(
      `INSERT INTO lessons (course_id, order_index, title_en, title_sw, content_en, content_sw, duration_mins, practical_code, exercise_prompt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const c of coursesData) {
      const info = insertCourse.run(
        c.slug,
        c.title_en,
        c.title_sw,
        c.category,
        c.subcategory,
        c.level,
        c.description_en,
        c.description_sw,
        c.image_url,
        c.project_brief_en,
        c.project_brief_sw,
        c.is_featured
      );
      const courseId = Number(info.lastInsertRowid);
      c.lessons.forEach((l, idx) => {
        insertLesson.run(
          courseId,
          idx + 1,
          l.title_en,
          l.title_sw,
          l.content_en,
          l.content_sw,
          l.duration_mins,
          l.practical_code,
          l.exercise_prompt
        );
      });
    }
  }

  // Seed 12 Library Categories
  const libCategories = [
    ['academic-books', 'Academic Books', 'Vitabu vya Kitaaluma'],
    ['mathematics-books', 'Mathematics Books', 'Vitabu vya Hisabati'],
    ['science-books', 'Science Books', 'Vitabu vya Sayansi'],
    ['computer-books', 'Computer Books', 'Vitabu vya Kompyuta'],
    ['technology-books', 'Technology Books', 'Vitabu vya Teknolojia'],
    ['programming-books', 'Programming Books', 'Vitabu vya Programu'],
    ['business-books', 'Business Books', 'Vitabu vya Biashara'],
    ['novels', 'Novels & Stories', 'Riwaya na Hadithi'],
    ['motivational-books', 'Motivational Books', 'Vitabu vya Hamasa'],
    ['research-materials', 'Research Materials', 'Nyaraka za Utafiti'],
    ['dictionaries', 'Dictionaries', 'Kamusi'],
    ['general-knowledge', 'General Knowledge', 'Maarifa ya Jumla'],
  ];
  const insertLibCat = db.prepare(
    `INSERT OR IGNORE INTO library_categories (slug, name_en, name_sw) VALUES (?, ?, ?)`
  );
  for (const cat of libCategories) insertLibCat.run(cat[0], cat[1], cat[2]);

  // Seed Digital Books with real multi-chapter readable prose
  const booksData = [
    {
      title: 'Algorithms & Systems: Foundations of Computing',
      author: 'Dr. Amon Mrema',
      category_slug: 'programming-books',
      description_en: 'Clear conceptual and mathematical treatment of data structures, graph traversal, sorting, and systems design.',
      description_sw: 'Mwongozo wa kina wa miundo ya data, algoriti za grafu, upangaji wa taarifa, na usanifu wa mifumo.',
      cover_url: '/src/assets/images/book_cover_algorithms_1796459654735.jpg',
      pages: 284,
      year: 2026,
      is_featured: 1,
      chapters: [
        {
          title: 'Chapter 1: Thinking in Algorithms',
          content: 'An algorithm is a finite, unambiguous sequence of steps that transforms an input into a verified output. Before writing code, engineers analyze correctness (does it handle edge cases?) and efficiency (how do operations scale as input size n grows?).\n\nConsider searching a sorted phone directory of 1,000,000 entries. Linear scanning checks up to one million names. Binary search inspects the midpoint, eliminates half the directory at every comparison, and finishes in at most 20 steps.',
        },
        {
          title: 'Chapter 2: Graphs, Trees & Shortest Paths',
          content: 'Graphs model networks: roads connecting cities, dependencies between university courses, or packet routes across the internet. Breadth-First Search (BFS) explores neighbors level by level using a queue, guaranteeing the shortest unweighted path.',
        },
        {
          title: 'Chapter 3: Dynamic Programming & Memoization',
          content: 'When a problem decomposes into overlapping subproblems, storing previously computed sub-results turns exponential brute-force recursion into fast polynomial execution.',
        },
      ],
    },
    {
      title: 'Orbital Dynamics: Physics & Mathematics Reference',
      author: 'Prof. Neema Kai & M. Roth',
      category_slug: 'science-books',
      description_en: 'Unified compendium of classical mechanics, calculus of motion, orbital gravitation, and mathematical proofs.',
      description_sw: 'Rejea ya fizikia ya mwendo, uvutano wa sayari, na kanuni za hisabati ya juu.',
      cover_url: '/src/assets/images/book_cover_sciences_1796459655634.jpg',
      pages: 340,
      year: 2026,
      is_featured: 1,
      chapters: [
        {
          title: 'Chapter 1: Kinematics & Vector Calculus',
          content: 'Position r(t), velocity v(t) = dr/dt, and acceleration a(t) = dv/dt form the bedrock of classical mechanics. In uniform circular motion, speed remains constant while centripetal acceleration a_c = v^2 / r points continuously toward the center of curvature.',
        },
        {
          title: 'Chapter 2: Universal Gravitation & Kepler Orbits',
          content: 'Newton demonstrated that the same inverse-square law F = G(m1*m2)/r^2 governs both a falling apple and planetary orbits. Equal areas are swept in equal intervals because angular momentum L = r × p is conserved in a central force field.',
        },
      ],
    },
    {
      title: 'Mwanga wa Ubunifu: Riwaya ya Kijana na Teknolojia',
      author: 'Salma Hassan',
      category_slug: 'novels',
      description_en: 'Hadithi ya kusisimua kuhusu kijana anayetumia ujuzi wa sayansi na programu kutatua changamoto ya maji kijijini.',
      description_sw: 'Riwaya yenye mafunzo kuhusu uvumbuzi, ushirikiano wa jamii, na nguvu ya elimu katika kubadilisha maisha.',
      cover_url: '/src/assets/images/library_reading_hall_1796459656377.jpg',
      pages: 168,
      year: 2025,
      is_featured: 1,
      chapters: [
        {
          title: 'Sura ya 1: Asubuhi Mpya Mlimani',
          content: 'Jua lilipochomoza nyuma ya milima ya Usambara, Asha alifungua daftari lake la michoro. Kila siku alitembea kilomita tatu kutafuta maji safi, lakini leo alikuwa na wazo jipya alilojifunza katika klabu ya sayansi shuleni: mfumo rahisi wa vihisi vya kiwango cha maji kwenye tangi la kijiji.',
        },
        {
          title: 'Sura ya 2: Majaribio ya Kwanza',
          content: 'Kwa msaada wa mwalimu wake wa fizikia, Asha aliunganisha betri ndogo ya jua na saketi ya kupima mtiririko. Wakati taa ya kijani ilipowaka kwa mara ya kwanza, wanafunzi wenzake walishangilia kwa furaha.',
        },
      ],
    },
    {
      title: 'Kamusi ya Istilahi za TEHAMA na Sayansi (EN - SW)',
      author: 'OThroNekam+ Editorial Board',
      category_slug: 'dictionaries',
      description_en: 'Bilingual English–Kiswahili technical dictionary covering computing, physics, chemistry, and mathematics terminology.',
      description_sw: 'Kamusi ya pande mbili ya Kiingereza na Kiswahili kwa maneno ya kompyuta, fizikia, kemia, na hisabati.',
      cover_url: '',
      pages: 210,
      year: 2026,
      is_featured: 0,
      chapters: [
        {
          title: 'Sehemu A: Computing & Programming Terms',
          content: 'Algorithm — Algoriti (mtiririko wa hatua za kutatua tatizo)\nDatabase — Hifadhidata\nEncryption — Usimbaji fiche\nOperating System — Mfumo Endeshi\nArtificial Intelligence — Akili Bandia\nServer — Seva / Kompyuta Kuu',
        },
        {
          title: 'Sehemu B: Science & Mathematics Terms',
          content: 'Velocity — Kasi yenye mwelekeo\nMomentum — Mwendo kasi\nPhotosynthesis — Usanisinuru\nQuadratic Equation — Mlinganyo wa Mraba\nProbability — Uwezekano',
        },
      ],
    },
    {
      title: 'Practical Secondary Mathematics Workbook',
      author: 'J. Mwambene',
      category_slug: 'mathematics-books',
      description_en: 'Worked past paper solutions, algebraic proofs, geometry exercises, and exam strategies.',
      description_sw: 'Mazoezi ya hisabati yenye majibu yaliyochambuliwa, mbinu za mitihani, na mifano ya vitendo.',
      cover_url: '',
      pages: 196,
      year: 2026,
      is_featured: 0,
      chapters: [
        {
          title: 'Unit 1: Mastering Logarithms & Indices',
          content: 'Recall the three core laws of logarithms: log(ab) = log(a) + log(b), log(a/b) = log(a) - log(b), and log(a^k) = k·log(a). Always verify that arguments of logarithms remain strictly positive.',
        },
      ],
    },
    {
      title: 'Digital Entrepreneurship & Business Playbook',
      author: 'Grace Kileo',
      category_slug: 'business-books',
      description_en: 'Validate business ideas, manage cash flow, price digital services, and grow sustainable ventures.',
      description_sw: 'Mwongozo wa kuanzisha na kukuza biashara ya kidijitali, usimamizi wa fedha, na huduma kwa wateja.',
      cover_url: '',
      pages: 152,
      year: 2025,
      is_featured: 0,
      chapters: [
        {
          title: 'Chapter 1: Unit Economics & Cash Flow',
          content: 'Revenue is vanity until gross margin and customer acquisition cost are understood. Track weekly inflows vs fixed obligations so growth never starves working capital.',
        },
      ],
    },
  ];

  const bookCount = (db.prepare(`SELECT COUNT(*) as c FROM books`).get() as { c: number }).c;
  if (bookCount === 0) {
    const insertBook = db.prepare(
      `INSERT INTO books (title, author, category_slug, description_en, description_sw, cover_url, content_chapters_json, pdf_downloadable, pages, year, is_featured, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 'published')`
    );
    for (const b of booksData) {
      insertBook.run(
        b.title,
        b.author,
        b.category_slug,
        b.description_en,
        b.description_sw,
        b.cover_url,
        JSON.stringify(b.chapters),
        b.pages,
        b.year,
        b.is_featured
      );
    }
  }

  // Seed Examinations & Questions inside Library (Online Exams, Daily Quizzes, Past Papers, Practice Tests)
  const examsData = [
    {
      title_en: 'NECTA National Examination CSEE: Basic Mathematics (2024)',
      title_sw: 'Mtihani wa Taifa wa CSEE NECTA: Hisabati ya Msingi (2024)',
      exam_type: 'past_paper',
      subject_or_category: 'Mathematics',
      level: 'Form Four (CSEE)',
      duration_minutes: 150,
      pass_score: 50,
      pdf_url: '/api/exams/1/download',
      pdf_pages: 8,
      pdf_file_size: '1.8 MB',
      is_premium: 0,
      year: 2024,
      instructions_text: 'Jibu maswali yote katika Sehemu A na maswali manne kutoka Sehemu B. Hesabu zote zionyeshwe wazi.',
      marking_scheme_text: 'Mwongozo rasmi wa usahihishaji wa NECTA: Kila hatua ya mlinganyo inabeba alama ya kanuni (M1) na alama ya jibu (A1).',
      questions: [
        {
          type: 'mcq',
          q_en: 'What are the roots of the quadratic equation x^2 - 5x + 6 = 0?',
          q_sw: 'Mizizi ya mlinganyo wa mraba x^2 - 5x + 6 = 0 ni ipi?',
          options: ['x = 2, x = 3', 'x = -2, x = -3', 'x = 1, x = 6', 'x = -1, x = 6'],
          correct: 'x = 2, x = 3',
          exp_en: 'Factoring gives (x - 2)(x - 3) = 0, so x = 2 or x = 3.',
          exp_sw: 'Tukigawanya tunapata (x - 2)(x - 3) = 0, hivyo x = 2 au x = 3.',
          points: 10,
        },
        {
          type: 'true_false',
          q_en: 'True or False: Two lines with gradients 3 and -1/3 are perpendicular to each other.',
          q_sw: 'Kweli au Si Kweli: Mistari miwili yenye miteremko 3 na -1/3 iko wima (perpendicular).',
          options: ['True', 'False'],
          correct: 'True',
          exp_en: 'Because m1 × m2 = 3 × (-1/3) = -1, the lines are perpendicular.',
          exp_sw: 'Kwa kuwa 3 × (-1/3) = -1, mistari hiyo inakutana kwa pembe ya nyuzi 90.',
          points: 10,
        },
        {
          type: 'short_answer',
          q_en: 'Calculate the gradient of the line passing through (1, 2) and (4, 11). (Enter a number)',
          q_sw: 'Kokotoa mteremko wa mstari unaopita kwenye nukta (1, 2) na (4, 11). (Andika namba)',
          options: [],
          correct: '3',
          exp_en: 'Gradient = (11 - 2) / (4 - 1) = 9 / 3 = 3.',
          exp_sw: 'Mteremko = (11 - 2) / (4 - 1) = 9 / 3 = 3.',
          points: 10,
        },
      ],
    },
    {
      title_en: 'NECTA National Examination CSEE: Biology & Health Sciences (2024)',
      title_sw: 'Mtihani wa Taifa wa CSEE NECTA: Biolojia na Sayansi ya Afya (2024)',
      exam_type: 'past_paper',
      subject_or_category: 'Biology',
      level: 'Form Four (CSEE)',
      duration_minutes: 150,
      pass_score: 50,
      pdf_url: '/api/exams/2/download',
      pdf_pages: 6,
      pdf_file_size: '1.4 MB',
      is_premium: 0,
      year: 2024,
      instructions_text: 'Jibu maswali yote katika Sehemu A na B, na maswali mawili katika Sehemu C.',
      marking_scheme_text: 'Majibu yote yanazingatia istilahi za kibiolojia, seli na michoro sanifu ya darubini.',
      questions: [
        {
          type: 'mcq',
          q_en: 'Which organelle is universally referred to as the powerhouse of eukaryotic cells?',
          q_sw: 'Oganeli gani huitwa kinu cha nishati (powerhouse) ya seli?',
          options: ['Mitochondria', 'Ribosome', 'Nucleus', 'Chloroplast'],
          correct: 'Mitochondria',
          exp_en: 'Mitochondria produce ATP through aerobic cellular respiration.',
          exp_sw: 'Mitochondria huzalisha nishati ya ATP kupitia upumuaji wa seli.',
          points: 10,
        },
        {
          type: 'true_false',
          q_en: 'True or False: Red blood cells in adult humans lack a nucleus to maximize oxygen carrying capacity.',
          q_sw: 'Kweli au Si Kweli: Seli nyekundu za damu hazina kiini (nucleus) ili kuongeza uwezo wa kubeba oksijeni.',
          options: ['True', 'False'],
          correct: 'True',
          exp_en: 'Mature human erythrocytes lack nuclei and organelles to accommodate hemoglobin.',
          exp_sw: 'Seli nyekundu zikikomaa hazina kiini ili zibebe hemoglobin ya kutosha.',
          points: 10,
        },
      ],
    },
    {
      title_en: 'NECTA National Examination CSEE: Kiswahili Fasaha & Fasihi (2024)',
      title_sw: 'Mtihani wa Taifa wa CSEE NECTA: Kiswahili Fasaha na Fasihi (2024)',
      exam_type: 'past_paper',
      subject_or_category: 'Kiswahili',
      level: 'Kidato cha Nne',
      duration_minutes: 180,
      pass_score: 50,
      pdf_url: '/api/exams/3/download',
      pdf_pages: 6,
      pdf_file_size: '980 KB',
      is_premium: 0,
      year: 2024,
      instructions_text: 'Karatasi hii ina Sehemu A (Ufahamu na Sarufi), B (Uandishi) na C (Fasihi Simulizi na Andishi).',
      marking_scheme_text: 'Zingatia upatanisho wa kisarufi, uakifishaji fasaha, na vigezo vya ushairi (vina na mizani).',
      questions: [
        {
          type: 'mcq',
          q_en: 'Which grammatical class does the prefix "ki-" in "kiti" belong to?',
          q_sw: 'Kiambishi "ki-" katika nomino "kiti" kinaashiria ngeli ipi?',
          options: ['Ngeli ya KI-VI', 'Ngeli ya A-WA', 'Ngeli ya LI-YA', 'Ngeli ya U-I'],
          correct: 'Ngeli ya KI-VI',
          exp_en: 'Noun class KI-VI covers items forming plurals in VI (kiti - viti).',
          exp_sw: 'Kiti kiko katika ngeli ya KI-VI ambapo wingi wake ni viti.',
          points: 10,
        },
      ],
    },
    {
      title_en: '⭐ PRENIUM VIP: 2025 National Predicted Mock Exam — Physics & Chemistry (Form 4 & 6)',
      title_sw: '⭐ PRENIUM VIP: Mtihani wa Majaribio ya Taifa (Mock 2025) — Fizikia na Kemia',
      exam_type: 'past_paper',
      subject_or_category: 'Physics & Chemistry',
      level: 'Form Four / Six VIP',
      duration_minutes: 180,
      pass_score: 60,
      pdf_url: '/api/exams/4/download',
      pdf_pages: 12,
      pdf_file_size: '2.6 MB',
      is_premium: 1,
      year: 2025,
      instructions_text: 'Mtihani maalum wa majaribio uliotungwa na jopo la walimu wakuu wa sayansi kitaifa kwa mfumo mpya wa NECTA 2025/2026.',
      marking_scheme_text: 'MWONGOZO RASMI WA VIP: Uchambuzi kamili wa hatua kwa hatua, milinganyo yote ya kemikali iliyosawazishwa na chati za volteji.',
      questions: [
        {
          type: 'mcq',
          q_en: 'According to Ohm’s Law, if voltage is 12V and resistance is 4Ω, what is the current?',
          q_sw: 'Kwa mujibu wa Sheria ya Ohm, ikiwa volteji ni 12V na ukinzani ni 4Ω, mkondo ni kiasi gani?',
          options: ['3 A', '48 A', '0.33 A', '8 A'],
          correct: '3 A',
          exp_en: 'I = V / R = 12 / 4 = 3 Amperes.',
          exp_sw: 'I = V / R = 12 / 4 = 3 Amperes.',
          points: 10,
        },
        {
          type: 'mcq',
          q_en: 'What is the pH of a neutral aqueous solution at 25°C?',
          q_sw: 'Thamani ya pH kwa maji safi yasiyo na asidi wala besi ni ngapi?',
          options: ['7', '1', '14', '0'],
          correct: '7',
          exp_en: 'Pure neutral water has [H+] = 10^-7 M, giving pH = 7.',
          exp_sw: 'Maji safi yana usawa wa pH = 7.',
          points: 10,
        },
        {
          type: 'true_false',
          q_en: 'True or False: In a redox reaction, oxidation involves loss of electrons while reduction involves gain of electrons.',
          q_sw: 'Kweli au Si Kweli: Katika athari ya redox, uoksidishaji ni kupoteza elektroni na uredukshaji ni kupokea elektroni.',
          options: ['True', 'False'],
          correct: 'True',
          exp_en: 'OIL RIG mnemonic: Oxidation Is Loss, Reduction Is Gain of electrons.',
          exp_sw: 'Kumbuka: Uoksidishaji ni kupoteza elektroni, uredukshaji ni kupata elektroni.',
          points: 10,
        },
      ],
    },
    {
      title_en: '⭐ PRENIUM VIP: 2025 Advanced Mathematics & Pure Calculus Mock (Form 6 ACSEE)',
      title_sw: '⭐ PRENIUM VIP: Mtihani wa Majaribio wa Hisabati ya Juu na Kalikolasi (Kidato cha 6)',
      exam_type: 'past_paper',
      subject_or_category: 'Advanced Mathematics',
      level: 'Form Six (ACSEE)',
      duration_minutes: 180,
      pass_score: 65,
      pdf_url: '/api/exams/5/download',
      pdf_pages: 14,
      pdf_file_size: '3.2 MB',
      is_premium: 1,
      year: 2025,
      instructions_text: 'Karatasi ya kiwango cha juu cha Kidato cha 6 (Pure Math 1 & 2): Kalikolasi, Vector, Matrices na Mfululizo wa Taylor.',
      marking_scheme_text: 'Majibu kamili yaliyoandikwa kwa mkono na wahadhiri wa chuo kikuu pamoja na uthibitisho kamili wa hisabati.',
      questions: [
        {
          type: 'mcq',
          q_en: 'What is the derivative of f(x) = ln(3x^2 + 1) with respect to x?',
          q_sw: 'Mtengano (derivative) wa f(x) = ln(3x^2 + 1) kwa x ni upi?',
          options: ['6x / (3x^2 + 1)', '1 / (3x^2 + 1)', '6x', '3x / (3x^2 + 1)'],
          correct: '6x / (3x^2 + 1)',
          exp_en: 'Chain rule gives f\'(x) = (1 / (3x^2 + 1)) * d/dx(3x^2 + 1) = 6x / (3x^2 + 1).',
          exp_sw: 'Kwa kanuni ya mnyororo: f\'(x) = 6x / (3x^2 + 1).',
          points: 15,
        },
        {
          type: 'true_false',
          q_en: 'True or False: The integral of e^(2x) dx from 0 to 1 equals (e^2 - 1) / 2.',
          q_sw: 'Kweli au Si Kweli: Integro ya e^(2x) dx kuanzia 0 hadi 1 ni sawa na (e^2 - 1) / 2.',
          options: ['True', 'False'],
          correct: 'True',
          exp_en: '[1/2 e^(2x)] from 0 to 1 = 1/2 (e^2 - e^0) = (e^2 - 1) / 2.',
          exp_sw: 'Hesabu: 1/2 (e^2 - 1) ni sahihi kabisa.',
          points: 15,
        },
      ],
    },
    {
      title_en: '⭐ PRENIUM VIP: Full-Stack Web Development & Python Certification Practical Exam',
      title_sw: '⭐ PRENIUM VIP: Mtihani wa Vitendo wa Cheti cha Tehama: Python na Web Development',
      exam_type: 'online_exam',
      subject_or_category: 'Technology & IT',
      level: 'Industry / College Level',
      duration_minutes: 60,
      pass_score: 75,
      pdf_url: '/api/exams/6/download',
      pdf_pages: 10,
      pdf_file_size: '2.4 MB',
      is_premium: 1,
      year: 2025,
      instructions_text: 'Mtihani wa vitendo wa usanifu wa mifumo, SQL, React, na kanuni za kiusalama za API. Kufaulu kunakupa Cheti chenye QR Code.',
      marking_scheme_text: 'Ufunguo rasmi wa alama za miradi ya Tehama: Usafi wa msimbo, utumiaji wa parameterized SQL na uthibitishaji wa JWT.',
      questions: [
        {
          type: 'mcq',
          q_en: 'Which SQL practice prevents SQL injection vulnerabilities in full-stack applications?',
          q_sw: 'Mbinu ipi ya SQL huzuia mashambulizi ya SQL injection katika mifumo ya wavuti?',
          options: [
            'Parameterized prepared statements',
            'String concatenation with req.body',
            'Storing queries in localStorage',
            'Disabling HTTPS',
          ],
          correct: 'Parameterized prepared statements',
          exp_en: 'Prepared statements separate SQL syntax from user-supplied data parameters.',
          exp_sw: 'Prepared statements hutenganisha amri za SQL na data zinazoingizwa na mtumiaji.',
          points: 15,
        },
        {
          type: 'true_false',
          q_en: 'True or False: React useEffect dependency array must include all reactive variables used inside the effect to prevent stale closures.',
          q_sw: 'Kweli au Si Kweli: Katika React useEffect, lazima uweke viambata (dependencies) vyote vinavyotumika ili kuepuka data chakavu.',
          options: ['True', 'False'],
          correct: 'True',
          exp_en: 'React compiler and ESLint rules mandate exhaustive dependencies to ensure up-to-date state captures.',
          exp_sw: 'Ni kweli ili kuhakikisha React inasoma hali mpya ya viambata.',
          points: 15,
        },
      ],
    },
    {
      title_en: 'Daily Tech & AI Knowledge Quiz',
      title_sw: 'Jaribio la Kila Siku: Teknolojia na AI',
      exam_type: 'daily_quiz',
      subject_or_category: 'Technology & AI',
      level: 'Beginner',
      duration_minutes: 10,
      pass_score: 60,
      pdf_url: '/api/exams/7/download',
      pdf_pages: 4,
      pdf_file_size: '650 KB',
      is_premium: 0,
      year: 2026,
      instructions_text: 'Jaribio fupi la kujipima maarifa ya kila siku ya Tehama, algorithms na akili bandia.',
      marking_scheme_text: 'Majibu ya haraka ya kujifunzia.',
      questions: [
        {
          type: 'true_false',
          q_en: 'True or False: Binary search requires the input list to be sorted first.',
          q_sw: 'Kweli au Si Kweli: Algoriti ya Binary Search huhitaji orodha iwe imepangwa kwanza.',
          options: ['True', 'False'],
          correct: 'True',
          exp_en: 'Binary search relies on ordering to discard half the search space each step.',
          exp_sw: 'Binary search hutegemea mpangilio wa data ili kupunguza nusu ya orodha kila hatua.',
          points: 10,
        },
        {
          type: 'short_answer',
          q_en: 'What HTTP status code means "Unauthorized / Authentication required"?',
          q_sw: 'Namba ipi ya HTTP huashiria "Unauthorized / Uthibitishaji unahitajika"?',
          options: [],
          correct: '401',
          exp_en: '401 Unauthorized indicates missing or invalid authentication credentials.',
          exp_sw: 'Namba 401 huonyesha kuwa mtumiaji hajahakikiwa.',
          points: 10,
        },
      ],
    },
    {
      title_en: '⭐ PRENIUM VIP: Cybersecurity Defense & Network Hardening Exam',
      title_sw: '⭐ PRENIUM VIP: Mtihani wa Mazoezi wa Usalama Mtandaoni na Ulinzi wa Mtandao',
      exam_type: 'practice_test',
      subject_or_category: 'Cybersecurity',
      level: 'Intermediate VIP',
      duration_minutes: 40,
      pass_score: 70,
      pdf_url: '/api/exams/8/download',
      pdf_pages: 8,
      pdf_file_size: '1.9 MB',
      is_premium: 1,
      year: 2025,
      instructions_text: 'Mtihani wa ulinzi wa seva, utambuzi wa udukuzi, cheti cha SSL/TLS na mbinu za usalama wa mifumo ya benki.',
      marking_scheme_text: 'Mwongozo wa usalama kulingana na viwango vya kimataifa vya ISO 27001 na CompTIA Security+.',
      questions: [
        {
          type: 'mcq',
          q_en: 'Which port is used by standard HTTPS encrypted web traffic?',
          q_sw: 'Mlango (Port) upi hutumika kwa mawasiliano salama ya HTTPS?',
          options: ['443', '80', '22', '21'],
          correct: '443',
          exp_en: 'HTTPS runs over TLS on TCP port 443, whereas unencrypted HTTP uses port 80.',
          exp_sw: 'HTTPS hutumia port 443 ikiwa imesimbwa kwa TLS.',
          points: 10,
        },
        {
          type: 'true_false',
          q_en: 'True or False: Passwords should be hashed with a slow salt-based algorithm like bcrypt or scrypt.',
          q_sw: 'Kweli au Si Kweli: Nywila zinapaswa kuhifadhiwa kwa hash imara kama bcrypt au scrypt.',
          options: ['True', 'False'],
          correct: 'True',
          exp_en: 'Slow salted hashes resist brute-force and rainbow table attacks.',
          exp_sw: 'Algorithm za bcrypt na scrypt hulinda nywila dhidi ya udukuzi wa haraka.',
          points: 10,
        },
      ],
    },
  ];

  const insertExam = db.prepare(
    `INSERT INTO examinations (
      title_en, title_sw, exam_type, subject_or_category, level, duration_minutes, pass_score,
      pdf_url, pdf_pages, pdf_file_size, is_premium, year, instructions_text, marking_scheme_text, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
  );
  const insertQuestion = db.prepare(
    `INSERT INTO questions (exam_id, question_type, question_text_en, question_text_sw, options_json, correct_answer, explanation_en, explanation_sw, points)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const e of examsData) {
    const info = insertExam.run(
      e.title_en,
      e.title_sw,
      e.exam_type,
      e.subject_or_category,
      e.level,
      e.duration_minutes,
      e.pass_score,
      e.pdf_url || '',
      e.pdf_pages || 8,
      e.pdf_file_size || '1.4 MB',
      e.is_premium || 0,
      e.year || 2024,
      e.instructions_text || '',
      e.marking_scheme_text || ''
    );
    const examId = Number(info.lastInsertRowid);
    for (const q of e.questions) {
      insertQuestion.run(
        examId,
        q.type,
        q.q_en,
        q.q_sw,
        JSON.stringify(q.options),
        q.correct,
        q.exp_en,
        q.exp_sw,
        q.points
      );
    }
  }

  // Seed News Updates
  const newsData = [
    {
      title_en: 'OThroNekam+ Launches Bilingual AI & Programming Labs for 2026',
      title_sw: 'OThroNekam+ Yazindua Maabara ya AI na Programu kwa Lugha Mbili 2026',
      summary_en: 'Students can now study Python, Cybersecurity, and AI with step-by-step explanations in everyday Kiswahili and English.',
      summary_sw: 'Wanafunzi sasa wanaweza kusoma Python, Usalama Mtandaoni, na Akili Bandia kwa Kiswahili na Kiingereza cha kawaida.',
      body_en: 'Our 2026 curriculum pairs school fundamentals with hands-on technology labs. Every lesson connects theory directly to runnable code, exam practice, and verified digital certificates.',
      body_sw: 'Mtaala wetu wa 2026 unaunganisha masomo ya darasani na ujuzi wa teknolojia kwa vitendo, pamoja na vyeti vinavyoweza kuthibitishwa mtandaoni.',
      category: 'Platform Update',
    },
    {
      title_en: 'Preparing for National Science & Mathematics Examinations',
      title_sw: 'Maandalizi Bora ya Mitihani ya Taifa ya Sayansi na Hisabati',
      summary_en: 'Use timed past papers inside the Library to identify weak topics early and review worked solutions.',
      summary_sw: 'Tumia mitihani iliyopita yenye muda maalumu ndani ya Maktaba ili kubaini mada za kuimarisha mapema.',
      body_en: 'Research shows active recall through timed practice tests improves retention by more than 40% compared to passive rereading. Combine the Library exam timer with the AI Helper to clarify difficult proofs.',
      body_sw: 'Kujipima mara kwa mara kwa mitihani yenye muda huongeza uwezo wa kukumbuka dhana ngumu kwa zaidi ya asilimia 40.',
      category: 'Study Strategy',
    },
  ];
  const insertNews = db.prepare(
    `INSERT INTO news_updates (title_en, title_sw, summary_en, summary_sw, body_en, body_sw, category, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'published')`
  );
  for (const n of newsData) {
    insertNews.run(n.title_en, n.title_sw, n.summary_en, n.summary_sw, n.body_en, n.body_sw, n.category);
  }

  // Seed Announcements
  db.prepare(
    `INSERT INTO announcements (title_en, title_sw, message_en, message_sw, audience, active)
     VALUES (?, ?, ?, ?, 'all', 1)`
  ).run(
    '2026 Academic & Tech Cohort Open',
    'Usajili wa Masomo na Teknolojia 2026 Umefunguliwa',
    'Complete any Technology course or School Subject module to unlock your QR-verified OThroNekam+ certificate.',
    'Kamilisha kozi yoyote ya Teknolojia ili kupata cheti chako chenye msimbo wa QR kutoka OThroNekam+.'
  );

  // Seed Daily Learning Tips
  const tips = [
    [
      'Study in focused 25-minute intervals followed by 5 minutes of active recall without looking at your notes.',
      'Soma kwa dakika 25 kwa umakini kisha tumia dakika 5 kujikumbusha ulichosoma bila kuangalia daftari.',
      'Active Recall',
    ],
    [
      'When learning programming, type and modify every code example yourself instead of only reading it.',
      'Unapojifunza kuandika programu, andika na ujaribu kila mfano wa msimbo wewe mwenyewe badala ya kusoma tu.',
      'Coding Habit',
    ],
    [
      'Explain a tough physics or math concept out loud in Kiswahili or English—if you can teach it simply, you understand it.',
      'Eleza dhana ngumu ya fizikia au hisabati kwa sauti; ukiweza kumweleza mwenzako kwa urahisi, umeielewa.',
      'Feynman Technique',
    ],
  ];
  const insertTip = db.prepare(`INSERT INTO daily_tips (tip_en, tip_sw, category) VALUES (?, ?, ?)`);
  for (const t of tips) insertTip.run(t[0], t[1], t[2]);

  // Seed Broadcast Notification
  db.prepare(
    `INSERT INTO notifications (user_id, title_en, title_sw, message_en, message_sw, is_read)
     VALUES (NULL, ?, ?, ?, ?, 0)`
  ).run(
    'Welcome to OThroNekam+',
    'Karibu OThroNekam+',
    'Explore School Subjects, Digital Library, Examinations, and Technology Courses.',
    'Gundua Masomo ya Shule, Maktaba ya Vitabu, Mitihani, na Kozi za Teknolojia.'
  );
}
