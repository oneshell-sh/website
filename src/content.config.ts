import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(10).max(70),
    description: z.string().min(55).max(175),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    author: z.string().default('OneShell Team'),
    section: z.enum(['Release', 'Engineering', 'Experiments']),
    tags: z.array(z.string()).min(1),
    ogImage: z.string().startsWith('/'),
    ogImageAlt: z.string().min(10),
    tldr: z.string().min(20),
    keyFacts: z.array(z.string()).min(2),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
