import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export interface OlostepSearchItem {
  title: string;
  url: string;
  snippet: string;
  markdownContent: string;
  keyTakeaways: string[];
}

export interface OlostepSearchResult {
  query: string;
  items: OlostepSearchItem[];
  creditsConsumed: number;
  provider: 'olostep';
}

export interface OlostepExtractResult {
  title: string;
  url: string;
  snippet: string;
  markdownContent: string;
  keyTakeaways: string[];
  creditsConsumed: number;
  provider: 'olostep';
}

const REQUEST_TIMEOUT_MS = 20000;
const MAX_RETRIES = 2;

function extractKeyTakeaways(markdown: string, fallbackSnippet: string): string[] {
  const lines = markdown
    .split('\n')
    .map((l) => l.replace(/^[-*#>\d.\s]+/, '').trim())
    .filter((l) => l.length > 24 && l.length < 220 && !l.startsWith('http'));

  const unique = Array.from(new Set(lines)).slice(0, 4);
  if (unique.length > 0) {
    return unique;
  }
  return fallbackSnippet ? [fallbackSnippet] : [];
}

function summarizeMarkdown(markdown: string, fallback: string): string {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return fallback;
  return cleaned.length > 320 ? `${cleaned.slice(0, 317)}...` : cleaned;
}

async function fetchOlostepWithRetry(
  endpoint: string,
  body: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (!env.isOlostepConfigured) {
    throw new AppError(
      503,
      'Olostep API is not configured. Add a valid OLOSTEP_API_KEY in backend/.env to enable live educational web research.',
      'OLOSTEP_NOT_CONFIGURED'
    );
  }

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${env.OLOSTEP_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.OLOSTEP_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (response.status === 401 || response.status === 403) {
        throw new AppError(
          502,
          'Olostep authentication failed. Verify your OLOSTEP_API_KEY.',
          'OLOSTEP_AUTH_ERROR'
        );
      }

      if (response.status === 429) {
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
        throw new AppError(
          429,
          'Olostep API rate or credit limit reached. Please try again later.',
          'OLOSTEP_RATE_LIMIT'
        );
      }

      if (response.status >= 500 && attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }

      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) {
        const msg =
          typeof data.message === 'string'
            ? data.message
            : `Olostep request failed (${response.status})`;
        throw new AppError(502, msg, 'OLOSTEP_UPSTREAM_ERROR');
      }

      return data;
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof AppError) {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }
    }
  }

  throw new AppError(
    502,
    `Unable to reach Olostep API after retries: ${lastError?.message ?? 'Unknown error'}`,
    'OLOSTEP_NETWORK_ERROR'
  );
}

export async function searchEducationalResources(params: {
  query: string;
  subjectName?: string;
  grade?: string;
  limit?: number;
}): Promise<OlostepSearchResult> {
  const scopedQuery = [params.query, params.subjectName, params.grade, 'educational explanation']
    .filter(Boolean)
    .join(' ');

  const raw = await fetchOlostepWithRetry('/searches', {
    query: scopedQuery,
    limit: params.limit ?? 3,
    scrape_options: {
      formats: ['markdown'],
    },
  });

  const resultBlock = (raw.result as Record<string, unknown> | undefined) ?? {};
  const rawLinks = Array.isArray(resultBlock.links)
    ? (resultBlock.links as Array<Record<string, unknown>>)
    : [];

  const items: OlostepSearchItem[] = rawLinks
    .filter((item) => typeof item.url === 'string' && item.url.startsWith('http'))
    .slice(0, params.limit ?? 3)
    .map((item) => {
      const url = String(item.url);
      const title = String(item.title || url);
      const description = String(item.description || '');
      const markdown = String(item.markdown_content || description || '');
      const truncatedMarkdown =
        markdown.length > 5000 ? `${markdown.slice(0, 5000)}\n\n...[truncated]` : markdown;

      return {
        title,
        url,
        snippet: summarizeMarkdown(truncatedMarkdown, description || title),
        markdownContent: truncatedMarkdown || description || title,
        keyTakeaways: extractKeyTakeaways(truncatedMarkdown, description),
      };
    });

  return {
    query: params.query,
    items,
    creditsConsumed: Number(raw.credits_consumed ?? 0),
    provider: 'olostep',
  };
}

export async function extractEducationalUrl(urlToScrape: string): Promise<OlostepExtractResult> {
  const parsed = new URL(urlToScrape);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new AppError(400, 'Only HTTP/HTTPS public URLs are supported', 'INVALID_URL');
  }

  const raw = await fetchOlostepWithRetry('/scrapes', {
    url_to_scrape: urlToScrape,
    formats: ['markdown'],
  });

  const resultBlock = (raw.result as Record<string, unknown> | undefined) ?? {};
  const pageMetadata = (resultBlock.page_metadata as Record<string, unknown> | undefined) ?? {};
  const markdown = String(resultBlock.markdown_content || resultBlock.text_content || '');
  const truncatedMarkdown =
    markdown.length > 6000 ? `${markdown.slice(0, 6000)}\n\n...[truncated]` : markdown;
  const title = String(pageMetadata.title || parsed.hostname);

  return {
    title,
    url: urlToScrape,
    snippet: summarizeMarkdown(truncatedMarkdown, title),
    markdownContent: truncatedMarkdown || title,
    keyTakeaways: extractKeyTakeaways(truncatedMarkdown, title),
    creditsConsumed: Number(raw.credits_consumed ?? 0),
    provider: 'olostep',
  };
}
