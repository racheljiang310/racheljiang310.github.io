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
  components/               reusable pieces (Sidebar, ThemeToggle, Postcard, Piece, Postmark, JobRow, Section, ...)
  content/
    projects/*.md           one file per project: a stamp in the deck, and its postcard page
    experience/*.md         one file per job           (Experience timeline)
    research/*.md           one file per paper: a postcard in the deck, and its own page
    writeups/*.md           optional long write-up shown on /projects/<name>/
  pages/projects/[slug].astro  the layout of a project's own page
  pages/research/[slug].astro  the layout of a paper's own page
  content.config.ts         the "schema": which fields each content file may have, type-checked at build
  data/site.ts              name, links, resume, stats band, education, skills, nav
  data/photos.ts            the Photography gallery list
  scenes/*.jsx              the 3D scenes (React Three Fiber); kit.jsx holds what they share
  stamps/art.ts             the picture on each project's stamp
  stamps/postcard.ts        the picture on each paper's postcard
  styles/theme.css          THEME: fonts, accent colors, light/dark colors, corner radius
  styles/global.css         layout and component styles, grouped by section
  layouts/Base.astro        <head>
public/                     files served as-is: images (public/img), resume PDF
```

The idea: **components are the classes, content files are the instances.**
`Piece.astro` defines how a stamp looks once; each file in `src/content/projects/`
declares one project. `Projects.astro` loads them all with `getProjects()` and deals them into the deck.

## Add a new project

1. Create `src/content/projects/my-project.md`:

   ```md
   ---
   title: My project
   category: Embedded            # becomes a filter chip; a new category adds a new chip
   context: Personal · 2027      # the small grey line under the title
   order: 3                      # lower shows first
   stamp: { name: My Project, value: 5 V }   # optional: short name and "price" printed on the stamp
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

## Draw its stamp

A new project gets a plain sun-over-water stamp. To give it its own picture, add an entry named after the
project's file to `ART` in `src/stamps/art.ts`: a background color, a lettering color and some SVG shapes.
The same drawing is used in the 3D deck, the list and the postcard.

The deck itself is `src/scenes/StampDeck.jsx`; without 3D graphics the page shows the front stamp flat.

Papers are large postcards (`src/components/Postcard.astro`) with a live 3D scene as the picture. In the paper's
file, `scene:` picks the scene and `card:` sets the lettering. Colors and the small version used in lists are in
`src/stamps/postcard.ts`.

## Give a project its own page

Every stamp opens that project's postcard at `/projects/<name>/`. Without a write-up,
the postcard shows the project's summary and a "write-up coming soon" note; add a write-up to replace that
with a longer description and photos.

1. Copy `src/content/writeups/_TEMPLATE.md` to `src/content/writeups/<name>.md`, where `<name>` is
   the project's file name in `src/content/projects/` (e.g. `orcaduino.md` for `projects/orcaduino.md`).
   The build fails with a clear message if the names don't match.
2. Write the body in Markdown: paragraphs, `## Headings`, lists, links, code blocks.
   The rest of the postcard (stamp, title, context, links, tech, photo) comes from the project file, so
   there's nothing to repeat. Optional frontmatter: `subtitle` (a line under the title) and
   `draft: true` (falls back to the summary).
3. Photos: put them in a folder named after the project next to the write-up, e.g.
   `src/content/writeups/orcaduino/board.jpg`, and add them with
   `![What the photo shows](./orcaduino/board.jpg)`. They're resized and compressed at build time.
   An `*italic line*` directly under a photo (no blank line between) becomes its caption.
4. `npm run dev`, open http://localhost:4321/projects/orcaduino/ to check it.

Postcard styles are the `.postcard` and `.prose` rules in `src/styles/global.css`, and they use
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
| sidebar intro line and links       | `tagline` and `nav` in `src/data/site.ts` |
| contact boxes and their ink stamps | `src/components/Contact.astro`, icons in `InkSeal.astro` |
| colors or fonts                    | `src/styles/theme.css` (see below)       |
| photos in the gallery              | `src/data/photos.ts` + files in `public/img/photos/` |
| section order, or add a section    | `src/pages/index.astro`                  |
| the resume                         | replace `public/Rachel_Jiang_Resume.pdf` |

To add a new kind of section, make a component in `src/components/` that wraps your markup in
`<Section id="..." title="...">`, import it in `src/pages/index.astro`, and add its id to `nav` in
`src/data/site.ts` so it shows in the sidebar.

## 3D scenes

Seven interactive scenes are built with [React Three Fiber](https://r3f.docs.pmnd.rs) in `src/scenes/`.
Their names are `booster`, `satellites`, `stepper`, `alignment`, `chip`, `spikes` and `live-or-die`.

- **On a job, project or paper:** add `scene: alignment` (any name above) to its file in `src/content/`, or delete
  that line to remove it. On a project it shows on the project's own page; on a paper it is the picture on its postcard.
- **Beside a section heading:** `<Section ... scene="booster">`.
- **In About:** `chip` is the headshot (`headshot` in `src/data/site.ts`, a 4:5 photo) as the top layer of a chip. If 3D
  can't start, the plain photo shows instead. `.about-top` in `global.css` sizes it.
- **In Education:** the `satellites` globe is placed in `Education.astro`; `.horizon` in `global.css` sizes it.
- **On the Live or Die page:** `live-or-die` is a small playable version of the game. Its rules are in
  `src/scenes/liveordie/game.js`, and the animated field guide under it is `src/components/FieldGuide.astro`. The sprites
  (`public/img/live-or-die-sprites.png`) are the team's own art from the game's repository, under its MIT licence.
- **Anywhere else:** `<Scene name="booster" />` from `src/components/Scene.astro`.

Scenes load just before they scroll into view and pause off screen. The 3D library is about 330 KB
compressed and shared by all of them.

## Change the theme

Colors and fonts live in **`src/styles/theme.css`**:

- **Light and dark mode.** Every color is written `light-dark(LIGHT, DARK)`. The site follows the
  visitor's system setting, and the button at the bottom of the sidebar switches modes (the choice is
  remembered in their browser).
- **Colors.** `--carbon`, `--steel`, `--slate`, `--powder` and `--platinum` are the palette. The roles below
  them (`--bg`, `--ink`, `--acc`, `--btn-bg`, ...) pick from it for each mode, and `--tint-1` to `--tint-4`
  color the tech tags.
- **Fonts.** Swap the Google Fonts `@import` URL, then change `--font-display` (headings) and
  `--font-body` (text). `--head-weight`, `--body-weight` (paragraphs) and `--strong-weight` (bold words)
  set how heavy text is; `--head-tracking` sets how tight headings are.
- **Casing.** Headings use Outfit in ALL CAPS (`--head-case: uppercase`, with `--head-tracking` for letter
  spacing); write them normally in the files. Other text shows exactly as written, in sentence case.
  Set `--head-case: none` to show headings as written.
- **Motion.** `--ease` is the easing curve for button, link and theme-switch transitions.
- **Shape.** `--radius` sets panel corners and `--radius-sm` sets image corners.

Layout and component styles are in `src/styles/global.css`, grouped by section.

## Sizing

Text, spacing, stamps and 3D scenes all grow and shrink with the window. Sizes in `src/styles/global.css` are in
`rem`, and the `html { font-size: ... }` rule at the top sets how fast a `rem` grows (16px at 1440px wide, about 22px
at 2560px). Change that one rule to make the whole site larger or smaller, and use `rem` rather than `px` for new sizes.

## Add photos

Put JPEGs in `public/img/photos/` (about 1600px on the long side), then add a line per photo in
`src/data/photos.ts`:

```ts
{ src: '/img/photos/pittsburgh.jpg', alt: 'Pittsburgh skyline at dusk', caption: 'Pittsburgh, 2026' },
```

The placeholder disappears as soon as the list has a photo.

## Old site

The previous Rust/Vercel homepage is kept on the `old-rust-site` branch.
