# AGENTS.md

## Architecture

Two-package repo in a single directory:

- `src/` — React 18 SPA (built with Rsbuild/Rspack, see `rsbuild.config.mjs`; migrated from CRA `react-scripts`)
- `server/` — Express 5 server (ESM, Node ≥ 22): logins, the only access path from the browser to the backend services, and serving the built React bundle

Both packages have separate `package.json` and separate `.env` files. Dependencies must be installed in both.

The browser reaches the app under the path from `REACT_APP_PUBLIC_URL` (e.g. `/ocp/`): React router basename, Rsbuild asset prefix, OAuth callback URLs and e-mail links. This value is read twice: at **build time** from the instance's `src/instances/<name>/.env` (or the root `.env`), and at **run time** by the server from the compose `environment:`. Keep both identical.

Express answers **only** under that path. Whatever sits in front of the container (gateway, nginx) may remove or add path segments, so the path that finally **reaches the container must equal `REACT_APP_PUBLIC_URL`**. With nginx, the URI after the port in `proxy_pass` replaces the matched `location` prefix:

```nginx
# a gateway in front already removed "/vocab"; nginx puts it back so the container sees /vocab/...
location / { proxy_pass http://localhost:9000/vocab/; }
# the location prefix is kept as it is (no URI after the port)
location /vocab/ { proxy_pass http://localhost:9000; }
```

If the path does not match, every request fails with `Cannot GET /` (nginx removed too much) or the HTML welcome/404 page (nginx did not route it). Containers of the old architecture serve at `/`; their nginx block must strip the prefix (`location /nfdi4ing/ { proxy_pass http://localhost:9001/; }`) and has to be changed together with the upgrade. A request for a missing file (`.js`, `.css`, images …) returns a 404 instead of `index.html`.

## Server (`server/`)

The Python backend (Flask + FastAPI) and the processing service have **no authentication of their own** and must not be exposed publicly. The Express server is the security boundary: it verifies the login JWT, checks roles, and passes the user's identity (`userId`, `token` = backend bToken) taken from the JWT — never from the client.

| Path | Purpose |
|---|---|
| `index.js` / `app.js` | Bootstrap (`lib/loadEnv.js` must be imported first) / Express app |
| `config.js` | All environment-derived settings |
| `proxy/routes.js` | **Route table**: every pass-through route with upstream mapping and auth level (`public`, `login`, `[roles]`, `{ selfOr: [roles] }`). Add new backend endpoints here. |
| `proxy/proxy.js` | Generic handler for the route table |
| `routes/*.js` | Routes with own logic: `account.js` (register, e-mail login/verification, password reset, project-access e-mail), `oauth.js`, `terms.js` (acceptance of the terms after a sign-in), `ontology.js` (visualisation, Widoco), `events.js` (SSE + GitHub webhook), `status.js` |
| `lib/auth.js` | `requireLogin`, `requireRole`, `authMiddleware` |
| `lib/terms.js` | Terms gate: a login JWT only for users who accepted the current `TERMS_VERSION`, otherwise a terms token |
| `lib/tokens.js` | All JWTs; each has a `purpose` (`login`, `email-verify`, `password-reset`, `terms`) so they are not interchangeable |
| `lib/upstream.js` | HTTP client for the backend services (`node:http`; some backend GET endpoints need a JSON body) |

Error responses keep the historical API contract: HTTP 200 with `{ "error": ... }` (missing token: `{"error":"No Token Provided"}`).

### Terms and conditions

Users must accept the terms **explicitly**; nothing is created or logged in before that. The accepted version and time are stored per user in the backend (`terms_version`, `terms_accepted_at`).

- Registration with e-mail sends the checkbox as `acceptTerms=true`; the server rejects it otherwise and passes `terms_version` to the backend, which refuses to create a user without it.
- A login (e-mail or OAuth) whose user has not accepted the current `TERMS_VERSION` gets a 15-minute **terms token** instead of a login JWT. OAuth logins never create an account: an unknown user also gets a terms token. The SPA page `/acceptTerms?token=…` shows the terms; `POST /auth/terms/accept` then creates the account or records the acceptance and returns the login JWT.
- Changing the terms text: increase `TERMS_VERSION` (server environment). Every user is asked again at the next login.

## Instances

One codebase serves several deployments ("instances", e.g. the Ontology Curation Portal and the Vocabulary Development Support Tool). An instance differs only in settings, texts, theme and switched-off features, never in code, so there are **no per-instance branches**.

- `src/instances/<name>/` holds only what differs from `src/instances/default/`. `@instance/<file>` resolves to the instance folder first and falls back to `default` (see `rsbuild.config.mjs`), so adding a file to an instance folder overrides the default one.
- `config.js` (`portalName`, `features.*`, `documentationGroups`, `newTermsDays`) switches parts of the app on or off. Use a switch instead of commenting code out: `import instance from '@instance/config'`. Instances extend the default config, see `src/instances/vdst/config.js`. `material-theme.json` is the colour theme.
- The instance is chosen at **build time** by `build.args.INSTANCE` in the compose file (it sets `REACT_APP_INSTANCE`). Server-side texts (e-mails) use `PORTAL_NAME` from the instance's compose `environment:`.
- Settings: the browser app's build-time `.env` is `src/instances/<name>/.env` (git-ignored). Runtime settings of the server are **not** in this repo: values that are not sensitive are written in `all-services/docker-compose.yml`, sensitive ones (secrets, mail host and user, keys) in `all-services/env/<instance>/frontend.env` and `env/shared/frontend.env`, loaded with `env_file:` (see `all-services/env/README.md`; blueprint of all variables: `server/.env.example`). `docker build --build-arg INSTANCE=<name> .` builds that instance (it also sets `REACT_APP_INSTANCE`), see `src/instances/README.md`. Without `INSTANCE` the build uses `./.env`, as in local development: set `REACT_APP_INSTANCE=vdst` there to try an instance with `npm run start_client`.

To add an instance: create `src/instances/<name>/config.js` (and files to override), put its `.env` into the same folder, add a service to the compose file and a copy of `all-services/env/_template`. The dependency layer is shared, so an extra instance costs one React build.

## Setup

1. Install both packages:
   ```sh
   sh install_dependencies.sh
   # equivalent to: npm install && (cd server && npm install)
   ```

2. Create root `.env` from `.env.example`.

3. Create `server/.env` from `server/.env.example`.

Both `.env` files are required; the server will not start correctly without `server/.env`.

## Commands

Run from the repo root unless noted.

| Purpose | Command |
|---|---|
| Build React + start Express | `npm start` (runs `npm run build && (cd server && npm start)`) |
| Dev server (hot reload, React only) | `npm run start_client` (note underscore, not hyphen) |
| Production build only | `npm run build` |
| Lint | `npm run lint` |
| Lint with autofix | `npm run lint:fix` |
| Preview production build | `npm run preview` |
| Start server only (restarts on changes) | `npm start` inside `server/` |
| Bundle analysis | `npm run analyze` |
| Generate docs | `npm run docs` |

`npm run start-client` (hyphen) does **not** exist — the script is `start_client` (underscore).

The server starts on port `9000` by default (set via `APPLICATION_PORT` in `server/.env`).

## Code Style

- Prettier settings (`.prettierrc`): `printWidth: 150`, `singleQuote: true`, `tabWidth: 4`. Prettier is pinned to 1.x; a newer major formats differently and would reformat most files.
- ESLint uses the root `.eslintrc.json` (`extends: react-app`). Because that file exists, the `eslintConfig` block in `package.json` (prettier plugin, `react/prop-types`, `import/no-anonymous-default-export`, `prefer-const`, `no-var`, JSX formatting rules) is **ignored** by ESLint; follow those rules anyway.
- `package.json` declares a husky + lint-staged pre-commit hook (`eslint --fix` on `src/**/*.{js,jsx}`), but neither package is installed, so the hook does not run. Run `npm run lint` yourself.

All components must declare `PropTypes`.

## Module Resolution

`jsconfig.json` sets `baseUrl: "src"` — imports resolve from `src/` without relative paths. E.g. `import Foo from 'components/Foo'` resolves to `src/components/Foo`.

## State Management

Redux 4 (`createStore`) with `redux-thunk` and `redux-persist` (8-hour TTL, `auth` slice excluded from persistence except `redirectRoute`). Redux DevTools are enabled when the browser extension is present. The router is not stored in Redux: `src/store.js` creates the browser `history` (v4, basename `REACT_APP_PUBLIC_URL`), which `src/index.js` wraps for Matomo and passes to `App` (React Router 5 + `react-router-config`). Server data of the vocabulary tool is cached with TanStack Query v4.

## Dependencies

Packages are on their latest version that works without code changes. The following are held back on purpose; upgrading them needs code changes (do it together with the listed work):

| Package | Kept at | Blocker |
|---|---|---|
| `react`, `react-dom` | 18 | `ReactDOM.render` in `src/index.js`; 19 removes it |
| `@mui/*`, `material-react-table` | MUI 5, MRT 2 | MUI 6+ has breaking API changes; MRT 3 needs MUI 6 |
| `@tanstack/react-query` | 4 | v5 drops positional `useQuery(key, fn)` (used in `InformationHub.jsx`, `VocabularyMainTable.jsx`) |
| `redux`, `redux-thunk`, `react-redux` | 4, 2, 8 | thunk 3 has no default export (`store.js`); react-redux 9 needs redux 5 |
| `react-router`, `react-router-dom`, `history` | 5, 5, 4 | v6+ removes the v5 API and `react-router-config` |
| `react-dnd`, `react-dnd-html5-backend` | 10 | v11+ removes the default `HTML5Backend` export |
| `reactstrap`, `bootstrap` | 8, 4 | reactstrap 9 needs Bootstrap 5 (markup and SCSS changes) |
| `marked` | 13 | v14 removes the positional renderer signatures (`ChangesTimeline.jsx`) |
| `apexcharts`, `react-apexcharts` | 4, 1 | apexcharts ≥ 5.3 is dual-licensed (free only below $2M revenue); react-apexcharts 2 needs apexcharts ≥ 5.6 |
| `@fortawesome/*` | 6 | v7 makes icons fixed-width by default (layout change) |
| `eslint`, `prettier`, `eslint-plugin-prettier` | 8, 1, 3 | ESLint 9 needs a flat config; newer Prettier reformats the code |

`npm install` warns that `react-popper` (from reactstrap 8) does not list React 18 as a peer; it works. The build warns about a dynamic `date-fns-tz` require inside `react-datepicker`; it is optional and harmless.

## Environment Variables

React env vars must be prefixed `REACT_APP_`. They are injected at **build time** by Rsbuild (`loadEnv` + `source.define` in `rsbuild.config.mjs`). Changing them requires a rebuild. `NODE_ENV` in `.env` is ignored; the mode comes from the command (`rsbuild dev` / `rsbuild build`).

Key root `.env` vars: `REACT_APP_PUBLIC_URL`, `REACT_APP_EXPRESS_BACKEND_URL`, `REACT_APP_API_URL`, `REACT_APP_DISABLE_REGISTER_AND_OAUTH`.

Key `server/.env` vars: OAuth credentials (GitHub, GitLab, Google, SAP, LinkedIn), `JWT_SECRET`, `APPLICATION_PORT`, `CALLBACK_URL`, `REDIRECT_URL`, `BACKEND_SERVER_URL`, `BACKEND_FASTAPI_SERVER_URL`, `PROCESSING_SERVER_URL`, `MAIL_*`. `server/.env` is loaded with `process.loadEnvFile`; variables already set (docker compose) take precedence.

## CI

GitHub Actions (`build.yml`) runs a SonarQube scan on push to `main` and on PRs. No build or test step in CI — only static analysis.
