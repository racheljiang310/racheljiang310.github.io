import { getCollection, type CollectionEntry } from 'astro:content';
import type { CardInfo } from '../stamps/postcard';

/** Papers, sorted by `order`. */
export async function getPapers() {
  return (await getCollection('research')).sort((a, b) => a.data.order - b.data.order);
}

/** URL of a paper's page. */
export const paperUrl = (id: string) => `/research/${id}/`;

/** What is printed on a paper's postcard. */
export const cardInfo = ({ id, data }: CollectionEntry<'research'>): CardInfo => ({
  id,
  name: data.card?.name ?? data.title.split(':')[0],
  value: data.highlight.value,
  caption: data.card?.caption,
});
