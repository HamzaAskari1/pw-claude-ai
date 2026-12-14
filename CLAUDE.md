# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Conduit — an Angular 18 implementation of the RealWorld (Medium-style) blogging app. This repo is a practice target for **test automation** students at Bondar Academy, so the UI's markup, routes and behavior are what tests are written against; avoid gratuitous changes to DOM structure, CSS classes, or route paths.

## Commands

Node `^18.13.0 || ^20.9.0`.

- `npm install`
- `npm start` — dev server at http://localhost:4200
- `npm run build` — production build into `dist/`
- `npm test` — Karma/Jasmine (`ng test`). There are currently no `*.spec.ts` files. To run a single spec: `npx ng test --include src/app/path/to/file.spec.ts`
- `npm run lint` exists in package.json but no `lint` target is configured in `angular.json`, so it will fail.
- Formatting: Prettier, enforced by a Husky pre-commit hook running `lint-staged` on `*.{ts,html,css,json,md}`. Code style is double quotes with trailing commas.

Docker: multi-stage build (node build → nginx serving `dist/` on port 8080, config in `nginx.conf`).

## Architecture

Standalone-component Angular app (no NgModules), bootstrapped from `src/main.ts` with `src/app/app.config.ts`.

- **Backend**: there is no local backend or environment config. `core/interceptors/api.interceptor.ts` prefixes every `HttpClient` request URL with `https://conduit-api.bondaracademy.com/api`, so services call relative paths like `/articles`. Interceptor order: `api` → `token` (adds `Authorization: Token <jwt>`) → `error` (rethrows `err.error`, so subscribers receive the API's `{ errors: {...} }` body, not an `HttpErrorResponse`).
- **Auth**: JWT stored in `localStorage["jwtToken"]` (`JwtService`). `UserService` holds the current user in a `BehaviorSubject` and exposes `currentUser` / `isAuthenticated` observables. An `APP_INITIALIZER` calls `GET /user` on startup if a token exists. Route guards in `app.routes.ts` are inline functions over `UserService.isAuthenticated`. The `*ifAuthenticated` structural directive shows/hides template content by auth state (duplicated in `core/auth/` and `shared/directives/`).
- **Routing**: all routes are lazy (`loadComponent` / `loadChildren`) and import modules **without `.then(...)`**, so routed components and `profile.routes.ts` must use `export default`.
- **Layout**: `core/` holds app-wide pieces (auth pages, header/footer, interceptors, shared models like `LoadingState`). `features/{article,profile,settings}` each contain `pages/`, `components/`, `services/`, `models/`. `shared/` has `list-errors` component and the `markdown` pipe (uses `marked`).
- **Conventions**: new control flow (`@if`/`@for`), `inject()` + `takeUntilDestroyed(destroyRef)` for subscriptions, many components use inline templates. Article list loading is tracked with the `LoadingState` enum.
