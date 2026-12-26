import { getCollection, type CollectionEntry } from 'astro:content';

export async function getPublishedPosts(): Promise<CollectionEntry<'blog'>[]> {
  const entries = await getCollection('blog', ({ data }) => !data.draft);
  return entries.sort((a, b) => {
    const timeDiff = b.data.pubDate.getTime() - a.data.pubDate.getTime();
    if (timeDiff !== 0) return timeDiff;
    if (a.data.featured !== b.data.featured) return a.data.featured ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
}

export function countBodyWords(body: string | undefined): number {
  if (!body) return 0;
  const cleaned = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/[#>*_|\-[\]()]/g, ' ')
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function estimateReadingMinutes(body: string | undefined): number {
  const words = countBodyWords(body);
  return Math.max(2, Math.round(words / 220));
}

export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function formatDisplayDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatRfc822Date(date: Date): string {
  return date.toUTCString();
}
