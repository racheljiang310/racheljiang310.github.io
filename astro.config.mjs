// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // A user site (username.github.io) is served from the domain root, so no `base` is needed.
  site: 'https://racheljiang310.github.io',
  // React is only used by the 3D scenes in src/scenes/.
  integrations: [react()],
});
