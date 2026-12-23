import { getCollection, type CollectionEntry } from 'astro:content';
import type { StampInfo } from '../stamps/stamp';

/** Visible projects, sorted by `order`. */
export async function getProjects() {
  return (await getCollection('projects', (p) => !p.data.draft)).sort((a, b) => a.data.order - b.data.order);
}

/**
 * Visible write-ups, each paired with its project. Fails the build if a write-up's file name
 * doesn't match a project, so a typo can't silently produce an orphan page.
 */
export async function getWriteups() {
  const projects = await getCollection('projects');
  const writeups = await getCollection('writeups', (w) => !w.data.draft);
  return writeups.flatMap((writeup) => {
    const project = projects.find((p) => p.id === writeup.id);
    if (!project) {
      throw new Error(
        `src/content/writeups/${writeup.id}.md has no matching project. ` +
          `Name it after a file in src/content/projects/ (e.g. ${projects[0]?.id ?? 'my-project'}.md).`,
      );
    }
    return project.data.draft ? [] : [{ project, writeup }];
  });
}

/**
 * Every visible project with its write-up, if it has one. Every project gets a page;
 * the write-up adds the long description, otherwise the page shows the card's summary.
 */
export async function getProjectPages() {
  const writeups = await getWriteups();
  return (await getProjects()).map((project) => ({
    project,
    writeup: writeups.find((w) => w.project.id === project.id)?.writeup,
  }));
}

/** URL of a project's page. */
export const projectUrl = (id: string) => `/projects/${id}/`;

/** What is printed on a project's stamp. */
export const stampInfo = ({ id, data }: CollectionEntry<'projects'>): StampInfo => ({
  id,
  name: data.stamp?.name ?? data.title,
  value: data.stamp?.value,
});
