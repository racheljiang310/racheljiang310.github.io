// Content collections: each Markdown file in src/content/<collection>/ is one entry.
// The schemas below define (and type-check) the frontmatter fields each entry can use.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { sceneNames } from './data/scenes';

const link = z.object({ label: z.string(), url: z.string().url() });
const image = z.object({ src: z.string(), alt: z.string() });
const scene = z.enum(sceneNames);

/** Projects: shown as stamps in "Projects", filterable by category. */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    /** Used for the filter chips. A new category automatically gets a new chip. */
    category: z.string(),
    /** e.g. "CMU Storage Systems · Fall 2025" */
    context: z.string(),
    /** Lower numbers show first. */
    order: z.number().default(100),
    tech: z.array(z.string()).default([]),
    links: z.array(link).default([]),
    image: image.optional(),
    /** Lettering on the project's stamp: a short name (up to about 16 letters; default: the title) and a "price". */
    stamp: z.object({ name: z.string().optional(), value: z.string().max(9).optional() }).optional(),
    /** Optional monospace art shown on the postcard, used by ORCAduino. */
    ascii: z.string().optional(),
    /** Optional 3D scene at the top of the project's own page. */
    scene: scene.optional(),
    /** Set true to hide a project without deleting it. */
    draft: z.boolean().default(false),
  }),
});

/**
 * Write-ups: the long version of a project, shown on its own page at /projects/<file name>.
 * The file name must match the project's file name in src/content/projects/
 * (e.g. writeups/orcaduino.md goes with projects/orcaduino.md). The card, title, links and tech
 * come from the project file; this file only holds the Markdown body (text, images, headings).
 * Files starting with "_" (like _TEMPLATE.md) are ignored.
 */
const writeups = defineCollection({
  loader: glob({ pattern: ['**/*.md', '!**/_*.md'], base: './src/content/writeups' }),
  schema: z.object({
    /** Optional line under the title, e.g. "How we got sub-2 µm alignment for $3,000". */
    subtitle: z.string().optional(),
    /** Set true to hide the write-up without deleting it. The postcard then shows the summary. */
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
    /** Optional 3D scene under the bullets. */
    scene: scene.optional(),
  }),
});

/** Papers: shown as postcards in "Research", each with its own page at /research/<file name>. */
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
    /** Lettering on the paper's postcard: a short name, and a few words under the headline number. */
    card: z.object({ name: z.string(), caption: z.string() }).optional(),
    /** 3D scene that is the picture on the paper's postcard. */
    scene: scene.optional(),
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

export const collections = { projects, writeups, experience, research };
