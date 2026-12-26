import type { APIRoute } from 'astro';
import { formatRfc822Date, getPublishedPosts } from '../data/blog';
import { normalizeCanonicalUrl } from '../data/seo';
import { SITE } from '../data/site';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();
  const feedUrl = new URL('/rss.xml', SITE.url).href;
  const blogUrl = normalizeCanonicalUrl('/blog');
  const lastBuild = posts[0]?.data.updatedDate ?? posts[0]?.data.pubDate ?? new Date();

  const itemsXml = posts
    .map((post) => {
      const link = normalizeCanonicalUrl(`/blog/${post.id}`);
      const categories = post.data.tags
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join('\n');
      return [
        '    <item>',
        `      <title>${escapeXml(post.data.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${formatRfc822Date(post.data.pubDate)}</pubDate>`,
        `      <description>${escapeXml(post.data.description)}</description>`,
        categories,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>OneShell (osh) Blog</title>',
    `    <link>${escapeXml(blogUrl)}</link>`,
    `    <description>${escapeXml('Engineering notes, release posts, JIT internals, and formal verification writeups for OneShell (osh).')}</description>`,
    '    <language>en-us</language>',
    `    <lastBuildDate>${formatRfc822Date(lastBuild)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    itemsXml,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
};
