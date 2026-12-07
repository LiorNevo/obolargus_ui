# obolargus-ui

React + TypeScript UI shell for the Obolargus platform, built on `lx_client`.
A git submodule of the parent Obolargus repository.

## Stack

- `webpack` + `ts-loader` (dev server on port 8081), `html-webpack-plugin`
- React 19
- `zustand` store, REST client in `js/api/` (`API_BASE_URL` defaults to
  `/obolargus/api`; the gateway proxies it to obolargus-server)
- Jest with `lx_client`'s type-stripping transformer and Testing Library
- ESLint 10 flat config; Storybook 10 (`@storybook/react-webpack5`)
- Build-time variables: `BASE_PATH` (default `/obolargus`),
  `API_BASE_URL` (default `/obolargus/api`), `OBOLARGUS_BUILD_ID`

## Scripts

| command | purpose |
| --- | --- |
| `pnpm start` | webpack dev server (port 8081) |
| `pnpm test` | Jest |
| `pnpm test --coverage` | Jest with coverage |
| `pnpm lint` | ESLint (`--max-warnings=0`) |
| `pnpm typecheck` | TypeScript typecheck |
| `pnpm typecheck:sw` | service-worker typecheck |
| `pnpm build` | production bundle to `dist/` |
| `pnpm verify:pwa` | verify the production service-worker output |
| `pnpm serve:prod` | serve the production build locally |
| `pnpm storybook` | Storybook dev server (port 6006) |

From the parent repo: `make test|lint PROJ=obolargus_ui`.
