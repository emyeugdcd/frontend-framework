# TinyFrame — Documentation & Best Practices

This document explains how to build applications with TinyFrame (the small educational frontend framework included in this repository). It covers installation, getting started, architecture and design principles, public APIs, example usage patterns and best practices.

---

## Getting Started

1. Clone the repo and serve the project root with a local HTTP server (ES modules require HTTP/S):

```bash
git clone https://gitea.kood.tech/nikolaondoja/frontend-framework
cd frontend-framework
python3 -m http.server 8080
# or: npx http-server -p 8080
```

2. Open an example in the browser:

- http://localhost:8080/example/index.html

3. The example demonstrates routing, state management, and HTTP client usage. Use the nav links to explore pages and the Users demo to test dynamic routes.

---

## Installation

The framework is intentionally dependency-light. To run tests or tooling, install Node dependencies in the repository root:

```bash
npm install
```

Run tests for the runtime package:

```bash
cd packages/runtime
npm test
```

---

## Core Concepts & API

TinyFrame focuses on a handful of small, composable primitives:

- Virtual DOM factory: `h(tag, props, ...children)`
- App lifecycle: `createApp({ state, reducers, view, onStateChange })`
- Router: `createRouter({ routes, mode })` with `navigate()` and `onNavigate()` hooks
- HTTP client: `createHTTPClient({ baseURL, headers, timeout })` or use the default `http`

Import from the framework entry (examples import from `framework/src/index.js`):

```javascript
import { createApp, createRouter, h } from '../framework/src/index.js';
import { http } from '../framework/src/http.js';
```

### `createApp()`

- `state`: initial application state object
- `reducers`: an object mapping action names to pure reducer functions `(state, payload) => newState`
- `view`: render function `(state, emit) => vdom` where `emit(action, payload)` dispatches an action
- `onStateChange`: optional callback called whenever state changes (useful for persistence)

Best practices:
- Keep reducers pure and small. Avoid side effects inside reducers.
- Only store UI-serializable state for persistence.

### `h()` and components

`h()` creates virtual DOM nodes. Components are plain functions that return `h()` trees.

Example component:

```javascript
function CounterCard(state, emit) {
  return h('div', {}, [
    h('p', {}, ['Count: ' + state.count]),
    h('button', { on: { click: () => emit('increment') } }, ['+'])
  ]);
}
```

Event handlers are attached via `on` in the props, e.g. `on: { click: handler }`.

### Router

Create a router with a list of route definitions. Supports dynamic params and a wildcard route for 404:

```javascript
const router = createRouter({
  mode: 'hash', // 'history' also supported
  routes: [
    { path: '/', component: HomeComponent },
    { path: '/users/:id', component: UserComponent },
    { path: '*', component: NotFound }
  ]
});

router.onNavigate(({ path, route, params }) => {
  // update app state or render logic
});

router.start();
```

Best practices:
- Use `hash` mode for static file hosting (no server rewrite rules).
- When using `history` mode, ensure your static server rewrites unknown paths to `index.html`.
- Avoid performing heavy work directly in route handlers — update state and let view rendering handle DOM updates.

### HTTP client

Use the default `http` client or create a configured client with `createHTTPClient({ baseURL })`.

Example:

```javascript
http.get('https://jsonplaceholder.typicode.com/users/1')
  .then(res => console.log(res.data || res))
  .catch(err => console.error(err));
```

Best practices:
- Use `timeout` to avoid hanging requests in development.
- Handle non-JSON responses gracefully (the client attempts JSON then falls back to text).
- In components, prefer to trigger requests in response to user actions or when entering a route; avoid starting many concurrent requests on every re-render.

---

## Architecture & Design Principles

TinyFrame is designed for clarity and education rather than production-ready features. The core principles are:

- Small surface area: a minimal set of primitives (VDOM factory, app lifecycle, router, HTTP client).
- Explicit state management: reducers are plain functions that transform state; there is no hidden magic.
- Declarative views: components are pure functions of state and emit actions via `emit`.
- Opt-in side effects: network requests and persistence live outside reducers; call them from components or effect-handlers in response to state changes.
- Browser-first compatibility: ES modules and runtime use browser-friendly APIs; examples rely on a simple HTTP server for local development.

Tradeoffs:
- No virtual DOM diff optimization beyond the simple mount/patch implementation included.
- No built-in middleware pipeline for side effects — keep side-effects in components or small helper modules.

---

## Examples & Patterns

### Routing + Dynamic Params

- Define routes with `:param` placeholders.
- Listen to `router.onNavigate()` and store the active path in the app state. Use `state.route` to render conditionally or extract params from the router state.

### HTTP + UI

- Use `http.get()` for reads and `http.post()` for writes. Wrap responses in try/catch and present user-facing errors.
- Cache or memoize results where appropriate; avoid re-fetching the same resource on every render.

### Persistence

- Persist only small, serializable slices of state (e.g., form inputs, user preferences, not big lists or ephemeral performance data).
- On app boot, merge persisted state with defaults carefully.

---

## Example walkthrough (the included `example/` app)

- `example/app.js` demonstrates:
  - `createApp()` with reducers and `onStateChange` persistence
  - `createRouter()` in `hash` mode with dynamic `/users/:id` route
  - `http` usage to fetch quotes and user details

Open `example/index.html` in the browser via a local HTTP server and navigate the demo.

---

## Testing and Debugging

- Use `Vitest` (configured in `packages/runtime`) to run unit tests for router and HTTP client.
- When debugging runtime issues in the browser:
  - Confirm your server serves files (ES modules require HTTP/S).
  - Ensure module import paths include `.js` extensions when referencing files served directly to the browser.
  - Use the browser network panel to inspect fetch requests and CORS errors.

