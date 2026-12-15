const API = 'https://graph.facebook.com/v27.0';
const UPLOAD = 'https://rupload.facebook.com/ig-api-upload/v27.0';

export interface PublishInput {
  slug: string;
  token: string;
  userId: string;
  video: Uint8Array;
  caption: string;
  permalink: string;
  fetch?: typeof fetch;
  log?: (message: string) => void;
  sleep?: (ms: number) => Promise<void>;
  pollIntervalMs?: number;
  timeoutMs?: number;
}

export type PublishResult =
  | { ok: true; mediaId: string; existing?: boolean }
  | { ok: false; error: string; quota?: boolean };

interface JsonRecord {
  id?: string;
  status_code?: string;
  data?: Array<{ id?: string; caption?: string; quota_usage?: number; config?: { quota_total?: number } }>;
  paging?: { next?: string };
  error?: { message?: string };
}

function redact(message: string, token: string): string {
  return token ? message.split(token).join('[redacted]') : message;
}

async function readJson(response: Response, token: string): Promise<JsonRecord> {
  const text = await response.text();
  if (!response.ok) {
    throw new Error(redact(`${response.status} ${text}`, token));
  }
  return text ? (JSON.parse(text) as JsonRecord) : {};
}

/** Uploads one Reel with the pinned v27.0 resumable flow. Never logs the token. */
export async function publishReel(input: PublishInput): Promise<PublishResult> {
  const token = input.token.trim();
  const userId = input.userId.trim();
  if (!token) return { ok: false, error: 'INSTAGRAM_ACCESS_TOKEN is missing' };
  if (!userId) return { ok: false, error: 'INSTAGRAM_USER_ID is missing' };

  const fetchImpl = input.fetch ?? fetch;
  const log = input.log ?? (() => {});
  const sleep = input.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  const headers = { Authorization: `Bearer ${token}` };

  const request = async (url: string, init?: RequestInit): Promise<JsonRecord> => {
    log(`${init?.method ?? 'GET'} ${url}`);
    const response = await fetchImpl(url, { ...init, headers: { ...headers, ...init?.headers } });
    return readJson(response, token);
  };

  try {
    const limit = await request(`${API}/${userId}/content_publishing_limit`);
    const row = limit.data?.[0];
    const total = row?.config?.quota_total;
    if (total != null && (row?.quota_usage ?? 0) >= total) {
      return { ok: false, quota: true, error: `Instagram publishing quota is exhausted for ${input.slug}` };
    }

    let pageUrl: string | null = `${API}/${userId}/media?fields=id,caption&limit=50`;
    for (let page = 0; pageUrl && page < 10; page += 1) {
      const listing = await request(pageUrl);
      for (const item of listing.data ?? []) {
        if (item.id && item.caption?.includes(input.permalink)) {
          log(`Found an existing post for ${input.slug}`);
          return { ok: true, mediaId: item.id, existing: true };
        }
      }
      pageUrl = listing.paging?.next ?? null;
    }

    const created = await request(`${API}/${userId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        media_type: 'REELS',
        upload_type: 'resumable',
        share_to_feed: 'true',
        caption: input.caption,
      }),
    });
    const containerId = created.id;
    if (!containerId) return { ok: false, error: `Instagram did not return a container for ${input.slug}` };

    log(`Uploading Reel bytes for ${input.slug}`);
    const uploaded = await fetchImpl(`${UPLOAD}/${containerId}`, {
      method: 'POST',
      headers: {
        Authorization: `OAuth ${token}`,
        offset: '0',
        file_size: String(input.video.byteLength),
      },
      body: input.video,
    });
    if (!uploaded.ok) {
      const detail = redact(await uploaded.text(), token);
      return { ok: false, error: `Instagram rejected the upload for ${input.slug}: ${detail}` };
    }

    const deadline = Date.now() + (input.timeoutMs ?? 5 * 60 * 1000);
    let status = '';
    while (Date.now() <= deadline) {
      const polled = await request(`${API}/${containerId}?fields=status_code`);
      status = polled.status_code ?? '';
      if (status === 'FINISHED') break;
      if (status === 'ERROR') return { ok: false, error: `Instagram could not process the Reel for ${input.slug}` };
      await sleep(input.pollIntervalMs ?? 2000);
    }
    if (status !== 'FINISHED') {
      return { ok: false, error: `Instagram did not finish processing the Reel for ${input.slug}` };
    }

    const published = await request(`${API}/${userId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ creation_id: containerId }),
    });
    if (!published.id) return { ok: false, error: `Instagram did not confirm a post for ${input.slug}` };
    log(`Posted ${input.slug} as ${published.id}`);
    return { ok: true, mediaId: published.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: redact(message, token) };
  }
}
