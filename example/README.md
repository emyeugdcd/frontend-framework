# Example App

This folder contains a small demo app that exercises the framework features:

- Routing (hash mode) with dynamic params
- HTTP client usage (fetching quotes and user data)
- Reactive state via `createApp()` reducers
- Simple persistence using `localStorage`

## Run the example

Serve the repository root with a local HTTP server (required for ES module imports):

```bash
python3 -m http.server 8080
# or: npx http-server -p 8080
```

Open the demo in your browser:

http://localhost:8080/example/index.html

## What to try

- Use the nav to switch between Home, Tasks, Users and About.
- On Home: click "Fetch New Quote" to test the HTTP client.
- On Users: pick a user and view the fetched details (dynamic route `/users/:id`).
- On Tasks: add, edit, and remove todos; state persists between reloads.

## Notes

- The demo uses `#/users/1` style links (hash router). If you switch router mode to `history`, you must serve the app from a server that rewrites routes to the same HTML file.
