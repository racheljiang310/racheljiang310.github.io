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
    projects/*.md           one file per project card  (Projects and Just for fun sections)
    experience/*.md         one file per job           (Experience timeline)
    research/*.md           one file per paper         (Research section)
  content.config.ts         the "schema": which fields each content file may have, type-checked at build
  data/site.ts              name, links, resume, stats band, education, skills, nav
  styles/global.css         all styles; colors are CSS variables at the top
  layouts/Base.astro        <head>, fonts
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
   section: projects             # or "fun" for the Just for fun section
   draft: false                  # true hides it without deleting it
   ---
   - First bullet about what you built.
   - Second bullet with the result.
   ```

2. Run `npm run dev` to check it, then commit and open a PR.

If you misspell a field or leave out a required one, `npm run build` fails with a message
naming the file and field, so mistakes don't reach the live site.

Jobs (`src/content/experience/`) and papers (`src/content/research/`) work the same way. Their fields
are listed in `src/content.config.ts`.

## Common edits

| To change...                       | Edit                                     |
| ---------------------------------- | ---------------------------------------- |
| a project, job or paper            | its file in `src/content/`               |
| links, resume, stats, skills       | `src/data/site.ts`                       |
| the About me text                  | `src/components/About.astro`             |
| headline text and hero buttons     | `src/components/Hero.astro`              |
| colors or fonts                    | top of `src/styles/global.css`, `src/layouts/Base.astro` |
| section order, or add a section    | `src/pages/index.astro`                  |
| the resume                         | replace `public/Rachel_Jiang_Resume.pdf` |

To add a new kind of section, make a component in `src/components/` (copy `Education.astro` or wrap
your markup in `<Section id="..." title="...">`), import it in `src/pages/index.astro`, and add its id to
`nav` in `src/data/site.ts`.

## Old site

The previous Rust/Vercel homepage is kept on the `old-rust-site` branch.
