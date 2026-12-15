// Content collections: each Markdown file in src/content/<collection>/ is one entry.
// The schemas below define (and type-check) the frontmatter fields each entry can use.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const link = z.object({ label: z.string(), url: z.string().url() });
const image = z.object({ src: z.string(), alt: z.string() });

/** Projects: shown as cards in "Projects" (filterable by category) or "Just for fun". */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    /** Used for the filter chips. A new category automatically gets a new chip. */
    category: z.string(),
    /** e.g. "CMU Storage Systems · Fall 2025" */
    context: z.string(),
    /** Which section the card appears in. */
    section: z.enum(['projects', 'fun']).default('projects'),
    /** Lower numbers show first. */
    order: z.number().default(100),
    tech: z.array(z.string()).default([]),
    links: z.array(link).default([]),
    image: image.optional(),
    /** Optional monospace art, used by the ORCAduino card. */
    ascii: z.string().optional(),
    /** Set true to hide a project without deleting it. */
    draft: z.boolean().default(false),
  }),
});

/** Jobs in the "Experience" timeline. */
const experience = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/experience' }),
  schema: z.object({
    company: z.string(),
    role: z.string(),
    period: z.string(),
    location: z.string(),
    order: z.number(),
  }),
});

/** Papers in the "Research" section. */
const research = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/research' }),
  schema: z.object({
    title: z.string(),
    status: z.string(),
    url: z.string().url().optional(),
    lab: z.string(),
    order: z.number(),
    /** Big headline number, e.g. { value: "$3,000", label: "stepper with ..." } */
    highlight: z.object({ value: z.string(), label: z.string() }),
    image: image.optional(),
    links: z.array(link).default([]),
    note: z.string().optional(),
    /** Optional bar chart (log scale) comparing models on one metric. */
    comparison: z
      .object({
        caption: z.string(),
        unit: z.string(),
        rows: z.array(
          z.object({ name: z.string(), detail: z.string(), value: z.number(), mine: z.boolean().default(false) }),
        ),
      })
      .optional(),
  }),
});

export const collections = { projects, experience, research };
