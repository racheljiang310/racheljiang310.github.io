# Rachel Jiang · Portfolio

Source for **https://racheljiang310.github.io**, built with [Astro](https://docs.astro.build).
Every push to `main` builds the site and deploys it to GitHub Pages (see `.github/workflows/deploy.yml`).

## Run it locally

Needs Node 22 or newer.

```bash
npm install
npm run dev       # live-reloading preview at http://localhost:4321
npm run build     # production build into dist/ (CI runs this too)
```

## Where things live

```
src/
  pages/index.astro         the page: which sections appear, in what order
  components/               reusable pieces (ProjectCard, PaperCard, JobRow, Section, Button, ...)
  content/
    projects/*.md           one file per project card (Projects section)
    experience/*.md         one file per job           (Experience timeline)
    research/*.md           one file per paper         (Research section)
    writeups/*.md           optional long write-up per project, shown at /projects/<name>/
  pages/projects/[slug].astro  the layout of a project's own page
  content.config.ts         the "schema": which fields each content file may have, type-checked at build
  data/site.ts              name, links, resume, stats band, education, skills, nav
  data/photos.ts            the Photography gallery list
  styles/theme.css          THEME: fonts, the 5-color palette, and which color each part uses
  styles/global.css         layout and component styles (reads everything from theme.css)
  layouts/Base.astro        <head>
public/                     files served as-is: images (public/img), resume PDF
```

The idea: **components are the classes, content files are the instances.**
`ProjectCard.astro` defines how a project looks once; each file in `src/content/projects/`
declares one project. `Projects.astro` loads them all with `getCollection('projects')` and
renders a `<ProjectCard>` for each.

## Add a new project

1. Create `src/content/projects/my-project.md`:

   ```md
   ---
   title: My project
   category: Embedded            # becomes a filter chip; a new category adds a new chip
   context: Personal · 2027      # the small grey line at the top of the card
   order: 3                      # lower shows first
   tech: [C++, Zephyr]
   links:
     - { label: View code on GitHub, url: "https://github.com/racheljiang310/my-project" }
   image:                        # optional
     src: /img/my-project.jpg    # put the file in public/img/
     alt: What the photo shows
   draft: false                  # true hides it without deleting it
   ---
   - First bullet about what you built.
   - Second bullet with the result.
   ```

2. Run `npm run dev` to check it, then commit and open a PR.

If you misspell a field or leave out a required one, `npm run build` fails with a message
naming the file and field, so mistakes don't reach the live site.

## Give a project its own page

Any project card can open a page with a longer write-up and photos. A card with a write-up
becomes clickable (with a "Read the full write-up →" cue); cards without one stay as they are.

1. Copy `src/content/writeups/_TEMPLATE.md` to `src/content/writeups/<name>.md`, where `<name>` is
   the project's file name in `src/content/projects/` (e.g. `orcaduino.md` for `projects/orcaduino.md`).
   The build fails with a clear message if the names don't match.
2. Write the body in Markdown: paragraphs, `## Headings`, lists, links, code blocks.
   The page header (title, context, links, tech, cover photo) comes from the project file, so
   there's nothing to repeat. Optional frontmatter: `subtitle` (a line under the title) and
   `draft: true` (hides the page and un-links the card).
3. Photos: put them in a folder named after the project next to the write-up, e.g.
   `src/content/writeups/orcaduino/board.jpg`, and add them with
   `![What the photo shows](./orcaduino/board.jpg)`. They're resized and compressed at build time.
   An `*italic line*` directly under a photo (no blank line between) becomes its caption.
4. `npm run dev`, open http://localhost:4321/projects/orcaduino/ to check it.

Page styles are the `.writeup` and `.prose` rules at the end of `src/styles/global.css`, and they use
the theme colors and fonts like everything else.

Jobs (`src/content/experience/`) and papers (`src/content/research/`) work the same way. Their fields
are listed in `src/content.config.ts`.

## Common edits

| To change...                       | Edit                                     |
| ---------------------------------- | ---------------------------------------- |
| a project, job or paper            | its file in `src/content/`               |
| a project's long write-up page     | `src/content/writeups/<name>.md`         |
| links, resume, stats, skills       | `src/data/site.ts`                       |
| the About me text                  | `src/components/About.astro`             |
| headline text and hero buttons     | `src/components/Hero.astro`              |
| colors or fonts                    | `src/styles/theme.css` (see below)       |
| photos in the gallery              | `src/data/photos.ts` + files in `public/img/photos/` |
| section order, or add a section    | `src/pages/index.astro`                  |
| the resume                         | replace `public/Rachel_Jiang_Resume.pdf` |

To add a new kind of section, make a component in `src/components/` (copy `Education.astro` or wrap
your markup in `<Section id="..." title="...">`), import it in `src/pages/index.astro`, and add its id to
`nav` in `src/data/site.ts`.

## Change the theme

Everything about colors and fonts lives in **`src/styles/theme.css`**:

1. **Palette.** Replace the five `--palette-1` … `--palette-5` hex codes, ordered darkest to lightest
   (on coolors.co, the hex codes are in the URL). The whole site, including the hero wafer, light and
   dark mode, and tints, follows these five colors.
2. **Fonts.** Swap the Google Fonts `@import` URL at the top for one that loads your fonts, then
   change the names in `--font-display` (headings) and `--font-body` (text).
3. **Fine-tuning (optional).** The "Roles" block maps palette colors to page parts, such as `--bg`,
   `--ink`, `--acc` and `--band`. `light-dark(A, B)` means A in light mode and B in dark mode.

Run `npm run dev` and the page updates as you save.

## Add photos

Put JPEGs in `public/img/photos/` (about 1600px on the long side), then add a line per photo in
`src/data/photos.ts`:

```ts
{ src: '/img/photos/pittsburgh.jpg', alt: 'Pittsburgh skyline at dusk', caption: 'Pittsburgh, 2026' },
```

The placeholder disappears as soon as the list has a photo.

## Old site

The previous Rust/Vercel homepage is kept on the `old-rust-site` branch.
