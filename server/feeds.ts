import { db } from './db.ts';

export const SEVEN_HOURS_MS = 7 * 60 * 60 * 1000;

interface FeedItem {
  title_en: string;
  title_sw: string;
  summary_en: string;
  summary_sw: string;
  body_en: string;
  body_sw: string;
  category: string;
  source_name: string;
  image_url: string;
  external_url: string;
  published_at: string;
}

function cleanReadableText(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function getLastFeedSyncTimestamp(): number {
  const row = db
    .prepare(`SELECT value FROM site_settings WHERE key = 'last_external_feed_sync'`)
    .get() as { value: string } | undefined;
  if (!row?.value) return 0;
  const parsed = Number(row.value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function saveLastFeedSyncTimestamp(ts: number): void {
  db.prepare(
    `INSERT INTO site_settings (key, value) VALUES ('last_external_feed_sync', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(String(ts));
}

let syncInFlight: Promise<boolean> | null = null;

async function fetchWikimediaAcademicDigest(): Promise<FeedItem[]> {
  const items: FeedItem[] = [];
  const today = new Date().toISOString().slice(0, 10);

  // Real Wikimedia Knowledge Topics rotated by 7-hour slot so content refreshes automatically every 7 hours
  const topicBank = [
    ['Mathematics', 'Quantum_mechanics', 'Photosynthesis'],
    ['Computer_science', 'Periodic_table', 'East_Africa'],
    ['Artificial_intelligence', 'Cell_(biology)', 'Electricity'],
    ['Algorithm', 'Thermodynamics', 'Economics'],
  ];
  const slotIndex = Math.floor(Date.now() / SEVEN_HOURS_MS) % topicBank.length;
  const topics = topicBank[slotIndex];

  for (const slug of topics.slice(0, 2)) {
    try {
      const resp = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(slug)}`, {
        headers: { 'User-Agent': 'OThroNekamPlusEdu/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      if (!resp.ok) continue;
      const data = (await resp.json()) as any;
      if (!data?.title || !data?.extract) continue;
      const cleanExtract = String(data.extract).trim();
      const summary = cleanExtract.slice(0, 190) + (cleanExtract.length > 190 ? '...' : '');
      const fullBodyEn = `${cleanExtract}\n\nKey Study Takeaways:\n• Core concept verified from Wikipedia Open Knowledge Encyclopedia.\n• Use OThroNekam+ Learn & Library sections to practice problems and test yourself on ${data.title}.`;
      const fullBodySw = `${data.title}: Muhtasari wa kitaaluma uliokusanywa moja kwa moja kutoka Wikipedia Open Encyclopedia.\n\n${cleanExtract}\n\nUshauri wa Masomo:\n• Tumia sehemu ya Masomo na Maktaba ndani ya OThroNekam+ kupata mifano na maswali ya ziada kuhusu mada hii.`;

      items.push({
        title_en: `Academic Spotlight: ${data.title}`,
        title_sw: `Elimu Mtandaoni: ${data.title}`,
        summary_en: summary,
        summary_sw: summary,
        body_en: fullBodyEn,
        body_sw: fullBodySw,
        category: 'Open Knowledge',
        source_name: 'Wikipedia Encyclopedia API',
        image_url:
          data.originalimage?.source ||
          data.thumbnail?.source ||
          '/src/assets/images/book_cover_sciences_1796459655634.jpg',
        external_url: data.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${slug}`,
        published_at: today,
      });
    } catch {
      // Ignore individual fetch timeout
    }
  }

  // Swahili Wikipedia Featured / Random educational summary
  try {
    const swResp = await fetch('https://sw.wikipedia.org/api/rest_v1/page/summary/Tanzania', {
      headers: { 'User-Agent': 'OThroNekamPlusEdu/1.0' },
      signal: AbortSignal.timeout(5000),
    });
    if (swResp.ok) {
      const swData = (await swResp.json()) as any;
      if (swData?.title && swData?.extract) {
        const cleanSw = String(swData.extract).trim();
        const shortSw = cleanSw.slice(0, 190) + (cleanSw.length > 190 ? '...' : '');
        items.push({
          title_en: `Kiswahili Knowledge Digest: ${swData.title}`,
          title_sw: `Maarifa ya Kiswahili: ${swData.title}`,
          summary_en: shortSw,
          summary_sw: shortSw,
          body_en: `${cleanSw}\n\nSource: Swahili Wikipedia Open API.`,
          body_sw: `${cleanSw}\n\nChanzo rasmi: Wikipedia ya Kiswahili (API ya Bure). Endelea kusoma mada za Jiografia, Historia na Uraia kwenye sehemu ya Masomo.`,
          category: 'Historia & Jiografia',
          source_name: 'Swahili Wikipedia API',
          image_url:
            swData.thumbnail?.source || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg',
          external_url: swData.content_urls?.desktop?.page || 'https://sw.wikipedia.org',
          published_at: today,
        });
      }
    }
  } catch {
    // Ignore timeout
  }

  return items;
}

async function fetchDevToEducationFeeds(): Promise<FeedItem[]> {
  const items: FeedItem[] = [];
  const tags = ['education', 'python'];
  const slotTag = tags[Math.floor(Date.now() / SEVEN_HOURS_MS) % tags.length];

  try {
    const listResp = await fetch(`https://dev.to/api/articles?tag=${slotTag}&top=7&per_page=3`, {
      headers: { 'User-Agent': 'OThroNekamPlusEdu/1.0' },
      signal: AbortSignal.timeout(5000),
    });
    if (!listResp.ok) return items;
    const list = (await listResp.json()) as any[];

    for (const meta of list.slice(0, 2)) {
      let bodyText = String(meta.description || '');
      try {
        const detailResp = await fetch(`https://dev.to/api/articles/${meta.id}`, {
          headers: { 'User-Agent': 'OThroNekamPlusEdu/1.0' },
          signal: AbortSignal.timeout(4500),
        });
        if (detailResp.ok) {
          const detail = (await detailResp.json()) as any;
          if (detail?.body_markdown) {
            bodyText = cleanReadableText(String(detail.body_markdown)).slice(0, 2600);
          }
        }
      } catch {
        // Fallback to description
      }

      const summary =
        String(meta.description || bodyText).slice(0, 185) +
        (String(meta.description || bodyText).length > 185 ? '...' : '');
      const pubDate = String(meta.published_at || new Date().toISOString()).slice(0, 10);

      items.push({
        title_en: String(meta.title || 'Technology & Learning Update'),
        title_sw: `Teknolojia & Elimu: ${String(meta.title || 'Makala Mpya')}`,
        summary_en: summary,
        summary_sw: summary,
        body_en: `${bodyText}\n\nAuthor: ${meta.user?.name || 'DEV Educator'} · Source: DEV.to Open Education API`,
        body_sw: `Makala ya Elimu na Teknolojia (Mwandishi: ${meta.user?.name || 'DEV Educator'}):\n\n${bodyText}\n\nChanzo: DEV.to Education API (Husasishwa kila baada ya masaa 7).`,
        category: 'Teknolojia & Masomo',
        source_name: 'DEV Education API',
        image_url:
          meta.cover_image ||
          meta.social_image ||
          '/src/assets/images/tech_academy_banner_1796459654661.jpg',
        external_url: String(meta.url || 'https://dev.to'),
        published_at: pubDate,
      });
    }
  } catch {
    // Offline or network timeout — fail safely
  }

  return items;
}

export async function syncExternalEducationalFeeds(force = false): Promise<boolean> {
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    try {
      const lastSync = getLastFeedSyncTimestamp();
      const existingExtCount = (
        db.prepare(`SELECT COUNT(*) as c FROM news_updates WHERE is_external = 1`).get() as { c: number }
      ).c;

      if (!force && existingExtCount > 0 && Date.now() - lastSync < SEVEN_HOURS_MS) {
        return false;
      }

      const [wikiItems, devItems] = await Promise.all([
        fetchWikimediaAcademicDigest(),
        fetchDevToEducationFeeds(),
      ]);

      const combined = [...devItems, ...wikiItems];
      if (combined.length > 0) {
        const tx = db.transaction(() => {
          db.prepare(`DELETE FROM news_updates WHERE is_external = 1`).run();
          const insert = db.prepare(
            `INSERT INTO news_updates (
               title_en, title_sw, summary_en, summary_sw, body_en, body_sw,
               category, source_name, image_url, external_url, is_external, live_status, published_at, status
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'live', ?, 'published')`
          );
          for (const item of combined) {
            insert.run(
              item.title_en,
              item.title_sw,
              item.summary_en,
              item.summary_sw,
              item.body_en,
              item.body_sw,
              item.category,
              item.source_name,
              item.image_url,
              item.external_url,
              item.published_at
            );
          }
          saveLastFeedSyncTimestamp(Date.now());
        });
        tx();
        return true;
      }
      return false;
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

export function ensureFreshFeedsInBackground(): void {
  const lastSync = getLastFeedSyncTimestamp();
  const existingExtCount = (
    db.prepare(`SELECT COUNT(*) as c FROM news_updates WHERE is_external = 1`).get() as { c: number }
  ).c;

  if (existingExtCount === 0 || Date.now() - lastSync >= SEVEN_HOURS_MS) {
    void syncExternalEducationalFeeds(false);
  }
}

export function startPeriodicFeedSync(): void {
  // Initial non-blocking sync on server startup
  ensureFreshFeedsInBackground();
  // Auto-refresh every 7 hours
  setInterval(() => {
    void syncExternalEducationalFeeds(true);
  }, SEVEN_HOURS_MS);
}
