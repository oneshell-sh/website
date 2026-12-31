import type { CollectionEntry } from 'astro:content';
import { BENCH_META } from './benchmarks';
import { BLOOD_META } from './blood';
import type { FaqItem } from './faq';
import { SITE } from './site';

export const SAME_AS_URLS = [
  'https://github.com/oneshell-sh',
  'https://github.com/oneshell-sh/osh',
  'https://github.com/oneshell-sh/osh-blood',
  'https://crates.io/crates/osh',
] as const;

export interface BreadcrumbEntry {
  readonly name: string;
  readonly path: string;
}

export function normalizeCanonicalUrl(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  const normalized = trimmed === '' ? '/' : trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return new URL(normalized, SITE.url).href;
}

export function organizationJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE.name,
    url: SITE.url,
    logo: new URL('/logo.png', SITE.url).href,
    sameAs: [...SAME_AS_URLS],
  };
}

export function websiteJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    alternateName: SITE.shortName,
    url: SITE.url,
    description: SITE.description,
    publisher: {
      '@type': 'Organization',
      name: SITE.name,
      url: SITE.url,
    },
  };
}

export function softwareAppJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `${SITE.name} (${SITE.shortName})`,
    url: SITE.url,
    codeRepository: SITE.repoUrl,
    downloadUrl: SITE.releasesUrl,
    softwareVersion: SITE.version,
    programmingLanguage: 'Rust',
    license: [
      'https://opensource.org/licenses/MIT',
      'https://opensource.org/licenses/Apache-2.0',
    ],
    operatingSystem: 'Linux, macOS',
    applicationCategory: 'DeveloperApplication',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description: SITE.description,
  };
}

export function breadcrumbJsonLd(items: readonly BreadcrumbEntry[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: normalizeCanonicalUrl(item.path),
    })),
  };
}

export function faqJsonLd(items: readonly FaqItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function bloodAppJsonLd(description: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'OneShell Blood',
    url: normalizeCanonicalUrl('/blood'),
    codeRepository: BLOOD_META.oshRepoUrl,
    downloadUrl: BLOOD_META.releaseUrl,
    softwareVersion: BLOOD_META.versionLabel,
    programmingLanguage: 'Blood',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Linux (x86-64, ARM64), macOS (Apple Silicon)',
    license: [
      'https://opensource.org/licenses/MIT',
      'https://opensource.org/licenses/Apache-2.0',
    ],
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description,
  };
}

export function benchmarkDatasetJsonLd(): Record<string, unknown> {
  const summaryUrl = new URL('/benchmarks-summary.json', SITE.url).href;
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'OneShell (osh) shell benchmark summary',
    description:
      `Aggregated median timings comparing osh ${BENCH_META.oshVersion} (performance) against zsh 5.9.3, bash 5.3, and dash, plus osh-blood ${BLOOD_META.versionLabel} against Rust osh ${BENCH_META.oshVersion}.`,
    url: normalizeCanonicalUrl('/benchmarks'),
    license: 'https://opensource.org/licenses/MIT',
    creator: {
      '@type': 'Organization',
      name: SITE.name,
      url: SITE.url,
    },
    distribution: [
      {
        '@type': 'DataDownload',
        encodingFormat: 'application/json',
        contentUrl: summaryUrl,
      },
    ],
  };
}

export function blogCollectionJsonLd(
  posts: readonly CollectionEntry<'blog'>[],
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'OneShell Blog',
    description:
      'Engineering notes, benchmarks, formal verification writeups, and release posts for OneShell (osh).',
    url: normalizeCanonicalUrl('/blog'),
    publisher: {
      '@type': 'Organization',
      name: SITE.name,
      url: SITE.url,
      logo: {
        '@type': 'ImageObject',
        url: new URL('/logo.png', SITE.url).href,
      },
    },
    blogPost: posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.data.title,
      url: normalizeCanonicalUrl(`/blog/${post.id}`),
      datePublished: post.data.pubDate.toISOString(),
      dateModified: (post.data.updatedDate ?? post.data.pubDate).toISOString(),
      description: post.data.description,
    })),
  };
}

export function blogPostingJsonLd(
  post: CollectionEntry<'blog'>,
  countWords: number,
): Record<string, unknown> {
  const canonicalUrl = normalizeCanonicalUrl(`/blog/${post.id}`);
  const imageUrl = new URL(post.data.ogImage, SITE.url).href;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.data.title,
    description: post.data.description,
    datePublished: post.data.pubDate.toISOString(),
    dateModified: (post.data.updatedDate ?? post.data.pubDate).toISOString(),
    author: {
      '@type': 'Organization',
      name: post.data.author,
      url: SITE.url,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE.name,
      url: SITE.url,
      logo: {
        '@type': 'ImageObject',
        url: new URL('/logo.png', SITE.url).href,
      },
    },
    image: [imageUrl],
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    url: canonicalUrl,
    keywords: post.data.tags.join(', '),
    articleSection: post.data.section,
    wordCount: countWords,
  };
}
