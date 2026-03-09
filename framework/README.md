# Framework (Runtime Package)

This is the core runtime package for tanikolanh-fe-fwk. It contains the virtual DOM, app lifecycle management, routing, HTTP client, and DOM utilities.

## Core Modules

### Virtual DOM & Rendering

- **`h.js`** — Virtual DOM element factory
  - `h(tag, props, ...children)` — creates a VDOM node
  - `hFragment(...children)` — creates a fragment (multiple root nodes)
  - `hString(text)` — wraps text nodes

- **`mount-dom.js`** — Mounts/patches VDOM to real DOM
  - `mountDOM(vdom, parent, prevVdom)` — creates or updates DOM from VDOM

- **`destroy-dom.js`** — Cleans up DOM and removes event listeners
  - `destroyDOM(vdom)` — recursively destroys DOM nodes

- **`attributes.js`** — Handles DOM attributes and properties
  - Sets/removes classes, attributes, properties on elements

- **`events.js`** — Event delegation and listener management
  - Attaches listeners, manages event cleanup

### App & State Management

- **`app.js`** — App lifecycle and reducer pattern
  - `createApp({ reducers, initialState })` — creates app instance with dispatch-based state updates
  - Provides `mount()` and `unmount()` lifecycle hooks

- **`dispatcher.js`** — Event dispatcher for app-level events
  - Central event bus for app communication

### Routing

- **`router.js`** — Hash and history-based routing
  - `createRouter({ routes, mode })` — creates router (mode: `'hash'` or `'history'`)
  - `navigate(path)` — programmatic navigation
  - `onNavigate(callback)` — listen for route changes
  - Supports dynamic params (`:id`) and wildcard (`*`) for 404 routes
  - Auto-extracts route params into an object

### HTTP Client

- **`http.js`** — Fetch wrapper with convenience methods
  - `createHTTPClient({ baseURL, headers, timeout })` — creates HTTP client
  - Methods: `get()`, `post()`, `put()`, `patch()`, `delete()`, `request()`
  - Auto JSON parsing and timeout via AbortController
  - Query param support via `params` option

### Utils

- **`utils/arrays.js`** — Array helpers (filter, map, reduce, etc.)

## Entry Point

- **`index.js`** — Main export; exports all public APIs
  - `h`, `hFragment`, `hString`, `createApp`, `createRouter`, `Router`, `createHTTPClient`, `http`, `destroyDOM`, `attributes`, `events`, etc.

## Testing

Tests are located in `__tests__/`:

- `router.test.js` — Router navigation, params extraction, wildcard handling
- `http.test.js` — HTTP client URL building, headers, JSON parsing

Run tests from the `packages/runtime` directory:

```bash
npm test
```

## Development

The package uses:

- **Vitest** — test runner with jsdom environment (for DOM tests)
- **Rollup** — bundling (dev dependency)
- **ES modules** — all code uses `import`/`export` syntax

Build or develop:

```bash
# install dependencies
npm install

# run tests
npm test

# lint (if configured)
npm run lint
```
