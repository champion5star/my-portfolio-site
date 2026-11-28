# Ronnie Galindo — Portfolio

A multi-page React and TypeScript portfolio, styled with CSS. Includes animated procedural artwork, responsive navigation, project search and category filters, individual project pages, experience, contact links, a contact form, and a downloadable resume. Animations respect reduced-motion preferences.

## Local development

Requires Node.js 22 or later.

```sh
npm ci
npm run dev
```

## Production

```sh
npm run build
npm run preview
```

## Docker

```sh
docker compose up --build -d
```

Open http://localhost:8080. The multi-stage Docker image builds the app and serves it with Nginx. Nginx falls back to index.html so nested project links work on refresh.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` runs quality checks on every branch push, pull requests targeting `main`, and manual runs. Only successful checks on `main` can proceed to GitHub Pages packaging and deployment. Feature branches such as `update-1` and pull requests run checks without publishing.

1. Push this project to `https://github.com/champion5star/my-portfolio-site`.
2. In the repository, open **Settings → Pages** and select **GitHub Actions** as the source.
3. Open **Actions → Portfolio CI and GitHub Pages → Run workflow**, selecting `main`, if the first push happened before Pages was enabled.
4. Use the website URL shown by the successful deployment.

The expected URL for this repository is `https://champion5star.github.io/my-portfolio-site/`. The workflow discovers the configured Pages base path, so assets and resume downloads work under the repository path. GitHub Pages builds use hash routing (for example, `/#/contact`) so page refreshes and direct links work without server rewrite rules. Local, Docker, and Sites builds retain normal URL paths.

To preview a GitHub Pages build in PowerShell:

```powershell
$env:VITE_BASE_PATH = '/my-portfolio-site/'
$env:VITE_ROUTER_MODE = 'hash'
npm run build
npm run preview
```

Clear those two variables before a normal root-path build. GitHub Pages serves the built static files; the Docker image is for hosting elsewhere. The Web3Forms contact form works independently of the host. Configure its public access key before deploying (see Contact form setup below).

## Contact form setup

1. Create a Web3Forms access key at https://web3forms.com/#start using `ronygal78412@gmail.com` as the receiving inbox. Follow the provider’s email verification instructions.
2. For local development, copy `.env.example` to `.env.local` and set `VITE_WEB3FORMS_ACCESS_KEY` to that key. Restart Vite after changing it.
3. For GitHub Pages, open the repository’s **Settings → Secrets and variables → Actions → Variables** and add `VITE_WEB3FORMS_ACCESS_KEY` as a repository variable. The workflow includes it in the build. Re-run deployment from `main` after setting or changing it.
4. Submit a real test from the deployed site and confirm the notification reaches your inbox. Automated tests check API behavior with mocks and cannot prove inbox delivery.

This is a public form access key designed for browser use, not a Gmail password or secret API credential. Do not put Gmail passwords, OAuth tokens, or private credentials in Vite variables. Without a key, the form makes no request and reports that sending is unavailable. Use Web3Forms domain restrictions if available for your plan, and retain the hidden bot-check field.

For a standalone production build, set `VITE_WEB3FORMS_ACCESS_KEY` in the build environment. For Docker, pass `--build-arg VITE_WEB3FORMS_ACCESS_KEY=YOUR_PUBLIC_FORM_KEY` to `docker build`.

## Automated tests and CI/CD

The test suite uses Vitest, React Testing Library, and JSDOM. Tests are colocated with the components and pages they exercise; shared setup and rendering helpers live in `src/test/`. `vitest.config.ts` controls test environments and coverage thresholds.

```sh
npm test                # Run tests once in browser-routing mode
npm run test:watch      # Run tests interactively while editing
npm run test:coverage   # Run tests and produce coverage reports
npm run test:pages      # Run the suite with hash routing and a repository base path
npm run test:ci         # Run coverage checks and both routing modes
npm run typecheck      # Check TypeScript, including test files
```

The tests cover all page routes and project detail routes, missing-page recovery, navigation state, skip navigation, category and text filtering, reset behavior, contact-form validation and submission state, contact API success, failure, retry, and duplicate-submit protection, direct route loading, and resume paths. Contact API calls are mocked in tests: no messages are sent to Web3Forms or email recipients. Inbox delivery requires a separate manual check with a configured access key.

CI checks formatting, TypeScript, both test modes, coverage thresholds, and production builds for both hosting modes. The coverage report is available as a `coverage-report` artifact for 14 days, and locally at `coverage/index.html`. Minimum coverage is 80% for lines and statements and 75% for functions and branches; falling below a threshold fails CI.

The deployment jobs depend on passing quality checks. They discover the configured Pages base path, build the site, upload the `dist` artifact, and publish it using the built-in GitHub token. No personal access token or email credentials are needed in repository secrets. The deploy job alone receives Pages write and OIDC permissions. Configure **Settings → Pages → Source → GitHub Actions** once in GitHub. To prevent merging failing code, add the **Quality checks** status as a required check in the repository’s branch rules.

## Content

- Contact details and navigation: `src/data/site.ts`
- Projects: `src/data/projects.ts`
- Skills and professional experience: `src/data/profile.ts`, `src/data/experience.ts`
- Route definitions: `src/routes/AppRoutes.tsx`
- Pages: `src/pages/`
- Shared layout, sections, and UI: `src/components/`
- Route effects and project filtering: `src/hooks/`
- Shared TypeScript models: `src/types/`
- CSS entry point: `src/styles/index.css` (imports the focused stylesheets in cascade order)
- Downloadable resume: `public/ronnie-galindo-resume.pdf`

Project artwork is illustrative, generated directly in CSS. No repository screenshots or fabricated product demos are used. The contact form sends messages through Web3Forms and stays on the contact page. It shows success only after the API accepts the submission and preserves the message on errors. The recipient is configured by the Web3Forms access key, not by the email constant in the source. Header and footer contact actions route to this form. Google Fonts are optional and have local font fallbacks.

## Source structure

`main.tsx` only mounts React and loads CSS. `App.tsx` selects browser or hash routing, and `AppRoutes.tsx` maps URLs to page components within the shared `SiteLayout`. Each page composes reusable components and reads content from data modules. UI state and browser effects live in focused hooks or in the component that owns the interaction.

The header, footer, logo, links, project cards, tags, contact form, experience entries, animated artwork, and home-page sections each have their own component. CSS files separate base rules, layout, artwork, pages, forms, animations, and responsive overrides; their import order preserves the existing cascade.

Run `npm run format` to format source files and `npm run format:check` to check formatting. Run `npm run build` for TypeScript and production build validation.

## Interactive AI globe

The home-page globe uses geographic land outlines, an orthographic Earth projection, raised connection paths, traveling signals, and pulsing hubs. Visitors can drag or use arrow keys to rotate, select a hub, focus on a region, filter language/vision/automation connections, and pause or resume motion. The network is illustrative; it does not display live usage, client locations, or measured AI adoption.

- UI and SVG rendering: `src/components/globe/`
- Geographic projection and connection paths: `src/lib/globeGeometry.ts`
- Frame scheduling, motion preferences, and visibility handling: `src/hooks/useGlobeMotion.ts`
- Hubs, connections, regions, and capability descriptions: `src/data/aiNetwork.ts`
- Styles: `src/styles/ai-globe.css`

Motion stops when the globe is offscreen or the tab is hidden. Reduced-motion preferences disable automatic movement while preserving manual controls. Geometry, gestures, capability filters, regional exploration, pause/resume, and animation cleanup have automated tests in both routing modes.

Map geometry is bundled locally from [world-atlas](https://github.com/topojson/world-atlas), using Natural Earth’s 110m land dataset; no map service, API key, or visitor-time data fetch is required. The world-atlas license is included in `public/world-map-license.txt`. Run `npm run globe:map` to regenerate the checked-in geometry with `scripts/generate-globe-map.mjs`.
