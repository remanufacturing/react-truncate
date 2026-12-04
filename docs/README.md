# React Truncate documentation

The bilingual website at https://truncate.js.org uses Blackwork Docs, Next.js,
Tailwind CSS and Pagefind. The integration follows the Blackwork docs starter
generated with Create Preset. It consumes published packages, without local
links to the Blackwork or Create Preset repositories.

The docs workspace uses Tailwind 4. The repository root retains Tailwind 3 for
the existing ESLint Tailwind plugin; it does not participate in the docs build.

## Development

Use Node.js 22 and the pnpm version pinned in the repository root.
Run these commands from the repository root:

```bash
pnpm install
pnpm build:lib
pnpm dev
```

Development runs at http://localhost:4321. Build the library again after changing
its source; the examples consume the workspace package's compiled entry point.

## Build, verify and preview

```bash
pnpm build:docs:e2e
pnpm -F docs lint
pnpm test:e2e:docs:preview
pnpm -F docs start
```

The static build and search index are written to `docs/dist`. The preview runs
at http://localhost:4321. Use the static preview to check search; the development
server does not generate Pagefind assets. The E2E suite starts its own static
server on port 4175 and stops it after testing.

`pnpm test:e2e:docs` also rebuilds the library and website before testing. Tests
cover both languages, the original public paths, canonical metadata, links and
anchors, language switching, search, installation tabs, code disclosure, mobile
navigation, theme persistence and the interactive truncation examples.

## Content and configuration

- `src/contents/en` and `src/contents/zh`: original documentation and homepage
  content. English stays at `/`; Chinese stays under `/zh/`.
- `content.config.ts`: locale definitions and shared navigation order. Keep the
  existing `/guides/*` and `/reference/*` paths, including trailing slashes.
- `docs.config.ts`: site metadata, translated shell labels and MDX components.
- `site.config.ts`: shared site identity and canonical origin.
- `src/components`: documentation widgets and live client-side examples.
- `src/search`: localized Blackwork search dialog.
- `public`: existing favicon, logo, social preview and `CNAME`.

Register MDX components in `docs.config.ts` instead of importing them inside
MDX. Use client boundaries for interactive widgets and keep article content
server-rendered. Example containers intentionally use `not-prose` so article
typography does not change the text-measurement results.

The existing GitHub Pages workflow still consumes `docs/dist`. Local build and
preview commands do not publish or deploy the website.

## Search and AI discovery

The production build runs `scripts/build-discovery.ts` after the static export
and search indexing. It uses the same Blackwork content registry and MDX sources
as the website, and generates these files in `docs/dist`:

- `robots.txt`: public crawling rules and the sitemap location.
- `sitemap.xml`: canonical HTML pages with available language alternates.
- `llms.txt`: package identity, version, installation, and bilingual document links.
- `llms-full.txt`: all English and Chinese documentation in one text file.
- `index.md` beside each HTML page, including `/index.md` and `/zh/index.md`.
  Each HTML page advertises its Markdown version with a `text/markdown` alternate.

Markdown conversion preserves code fences, API tables, links, and the contents
of every installation tab and code disclosure. Interactive widgets link back to
the HTML page; shared About content is expanded from `@re-dev/about`. Dynamic
repository statistics are omitted. New MDX components and expressions require an explicit
conversion so that the build fails instead of silently losing documentation.

These generated files are available in the static preview, not `next dev`.
Do not edit build output or maintain a second copy of the documentation. Run
`pnpm test:e2e:docs:preview` after building to verify discovery URLs, Markdown
content, canonical metadata, and bilingual sitemap coverage. `llms.txt` provides
an optional entry point for supporting agents; search visibility still depends
on the public HTML documentation and search engine indexing.
