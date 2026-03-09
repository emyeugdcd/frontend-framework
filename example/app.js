import { createApp, createRouter, h } from '../framework/src/index.js';
import { http } from '../framework/src/http.js';

// -----------------------------
// Persistence (between sessions)
// -----------------------------
const STORAGE_KEY = 'tinyframe_demo_state_v1';

function loadPersistedState() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (err) {
    console.error('loadPersistedState failed:', err);
    return null;
  }
}

function persistState(state) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    // Keep it small + stable: do NOT persist perfItems.
    const toSave = {
      route: state.route,
      count: state.count,
      quote: state.quote,
      todos: state.todos,
      currentTodo: state.currentTodo
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch (err) {
    console.error('persistState failed:', err);
  }
}

// -----------------------------
// Router (state shared between pages)
// -----------------------------
const router = createRouter({
  mode: 'hash',
  routes: [
    { path: '/', component: () => null },
    { path: '/tasks', component: () => null },
    { path: '/users', component: () => null },
    { path: '/users/:id', component: () => null },
    { path: '/about', component: () => null },
    { path: '*', component: () => null }
  ]
});

// -----------------------------
// State
// -----------------------------
const defaultState = {
  // Current route path (shared between pages)
  route: '/',

  // Shared app state
  count: 5,
  quote: {
    content: 'Success is not final, failure is not fatal.',
    author: 'Winston Churchill'
  },

  // Todo state
  currentTodo: '',
  todos: ['Buy groceries', 'Walk the dog'],
  editingIdx: null,
  editingText: '',

  // User details (for demo of dynamic param + HTTP client)
  user: null,

  // Performance demo
  perfItems: []
};

const persisted = loadPersistedState();
const state = persisted ? { ...defaultState, ...persisted } : { ...defaultState };

// -----------------------------
// Reducers
// -----------------------------
const reducers = {
  // Router
  'route-changed': (state, route) => ({ ...state, route }),

  // Counter
  'increment': (state) => ({ ...state, count: state.count + 1 }),
  'decrement': (state) => ({ ...state, count: state.count - 1 }),

  // Todo
  'update-current-todo': (state, currentTodo) => ({ ...state, currentTodo }),
  'add-todo': (state) => {
    if (state.currentTodo.trim().length < 1) return state;
    return {
      ...state,
      currentTodo: '',
      todos: [...state.todos, state.currentTodo.trim()]
    };
  },
  'remove-todo': (state, idx) => ({
    ...state,
    todos: state.todos.filter((_, i) => i !== idx)
  }),

  // Edit Todo
  'edit-todo': (state, idx) => ({
    ...state,
    editingIdx: idx,
    editingText: state.todos[idx]
  }),
  'update-edit-text': (state, text) => ({ ...state, editingText: text }),
  'save-todo': (state) => {
    if (state.editingIdx === null) return state;
    const newTodos = [...state.todos];
    newTodos[state.editingIdx] = state.editingText;
    return {
      ...state,
      todos: newTodos,
      editingIdx: null,
      editingText: ''
    };
  },
  'cancel-edit': (state) => ({ ...state, editingIdx: null, editingText: '' }),

  // Quote
  'quote-fetched': (state, quote) => ({ ...state, quote }),

  // User fetched
  'user-fetched': (state, user) => ({ ...state, user }),
  'clear-user': (state) => ({ ...state, user: null }),

  // Performance
  'load-items': (state) => {
    const items = [];
    for (let i = 0; i < 5000; i++) items.push(`Item ${i + 1}`);
    return { ...state, perfItems: items };
  },
  'clear-items': (state) => ({ ...state, perfItems: [] })
};

// -----------------------------
// UI building blocks (reusable components)
// -----------------------------
function NavLink({ state, label, path }) {
  const isActive = state.route === path;
  return h('a', {
    href: `#${path}`,
    class: isActive ? 'active' : '',
    // Demonstrates framework event modifiers:
    // - preventDefault: stop browser from following the link normally
    // - the router controls the URL instead
    on: {
      click: {
        handler: () => router.navigate(path),
        preventDefault: true
      }
    }
  }, [label]);
}

function CounterCard(state, emit) {
  return h('div', { class: 'card' }, [
    h('h2', {}, ['Reactive State']),
    h('p', { class: 'counter-display' }, ['Counter: ' + state.count]),
    h('div', { class: 'btn-group' }, [
      h('button', { on: { click: () => emit('increment') } }, ['+ Increment']),
      h('button', { on: { click: () => emit('decrement') } }, ['- Decrement'])
    ])
  ]);
}

function QuoteCard(state, emit) {
  return h('div', { class: 'card' }, [
    h('h2', {}, ['API Data']),
    h('p', { class: 'quote-text' }, ['Quote of the day:']),
    h('p', {}, ['"' + state.quote.content + '"']),
    h('p', {}, ['- ' + state.quote.author]),
    h('button', {
      class: 'btn-primary',
      on: {
        click: () => {
          http.get('https://dummyjson.com/quotes/random')
            .then((response) => {
              emit('quote-fetched', { content: response.data.quote, author: response.data.author });
            })
            .catch((err) => console.error('quote fetch error', err));
        }
      }
    }, ['→ Fetch New Quote'])
  ]);
}

function TodoCard(state, emit) {
  return h('div', { class: 'card' }, [
    h('h2', {}, ['Task List']),

    // Demonstrates form submission handling + preventDefault
    h('form', {
      class: 'todo-input-group',
      on: {
        submit: [(e) => emit('add-todo'), { preventDefault: true }]
      }
    }, [
      h('input', {
        id: 'todo-input',
        value: state.currentTodo,
        placeholder: 'Add Task',
        on: { input: (e) => emit('update-current-todo', e.target.value) }
      }),
      h('button', { class: 'btn-primary', style: { width: 'auto' }, type: 'submit' }, ['Add'])
    ]),

    h('ul', { class: 'todo-list' }, state.todos.map((todo, i) => {
      if (state.editingIdx === i) {
        return h('li', { class: 'todo-item editing' }, [
          h('input', {
            id: 'edit-todo-input',
            value: state.editingText,
            on: { input: (e) => emit('update-edit-text', e.target.value) }
          }),
          h('button', { class: 'btn-sm btn-success', on: { click: () => emit('save-todo') } }, ['Save']),
          h('button', { class: 'btn-sm btn-secondary', on: { click: () => emit('cancel-edit') } }, ['Cancel'])
        ]);
      }
      return h('li', { class: 'todo-item' }, [
        h('span', { on: { dblclick: () => emit('edit-todo', i) } }, ['- ' + todo]),
        h('button', { class: 'btn-sm', on: { click: () => emit('remove-todo', i) } }, ['Done'])
      ]);
    }))
  ]);
}

function PerformanceCard(state, emit) {
  return h('div', { class: 'card' }, [
    h('h2', {}, ['Performance Test']),
    h('div', { class: 'todo-input-group' }, [
      h('button', { class: 'btn-primary', on: { click: () => emit('load-items') } }, ['Load 5000 Items']),
      h('button', {
        class: 'btn-primary',
        style: { width: 'auto', background: 'white', color: 'var(--primary)', border: '1px solid var(--primary)' },
        on: { click: () => emit('clear-items') }
      }, ['Clear'])
    ]),
    h('p', {}, [
      state.perfItems.length > 0
        ? `Loaded ${state.perfItems.length} items`
        : 'Loads a big list to highlight mount/destroy performance.'
    ]),
    state.perfItems.length > 0
      ? h('ul', { style: { maxHeight: '200px', overflowY: 'auto' } },
        state.perfItems.map((item) => h('li', {}, [item]))
      )
      : null
  ]);
}

// -----------------------------
// Pages (shared state between pages)
// -----------------------------
function HomePage(state, emit) {
  return h('div', { class: 'dashboard' }, [
    CounterCard(state, emit),
    QuoteCard(state, emit),
    PerformanceCard(state, emit)
  ]);
}

function TasksPage(state, emit) {
  return h('div', { class: 'dashboard' }, [
    TodoCard(state, emit),
    // Shared state shown on another card to prove it’s shared
    h('div', { class: 'card' }, [
      h('h2', {}, ['Shared State Snapshot']),
      h('p', {}, [`Counter is currently: ${state.count}`]),
      h('p', {}, [`You have ${state.todos.length} todos.`]),
      h('button', { class: 'btn-primary', on: { click: () => emit('increment') } }, ['Increment Counter From Tasks'])
    ])
  ]);
}

function AboutPage(state, emit) {
  return h('div', { class: 'dashboard' }, [
    // Clickable wrapper to demonstrate stopPropagation
    h('div', {
      class: 'card',
      on: {
        click: () => emit('increment')
      }
    }, [
      h('h2', {}, ['About + Event Bubbling Demo']),
      h('p', {}, ['Clicking this card increments the counter (bubbling target).']),
      h('p', {}, [`Counter: ${state.count}`]),
      h('p', {}, [`Todos: ${state.todos.length}`]),
      h('p', {}, [`Last quote author: ${state.quote.author}`]),
      h('button', {
        class: 'btn-primary',
        // Prevent the click from bubbling up to the card
        on: {
          click: [{ handler: () => emit('decrement'), stopPropagation: true }]
        }
      }, ['Decrement Without Bubbling'])
    ]),


  ]);
}

function UsersList(state, emit) {
  // Simple static list with links to demonstrate dynamic params
  const users = [1, 2, 3, 4, 5];
  return h('div', { class: 'card' }, [
    h('h2', {}, ['Users']),
    h('p', {}, ['Select a user to view details (fetched via HTTP):']),
    h('ul', {}, users.map((id) => h('li', {}, [
      h('a', {
        href: `#/users/${id}`,
        on: { click: { handler: () => router.navigate(`/users/${id}`), preventDefault: true } }
      }, [`User ${id}`])
    ])))
  ]);
}

function UserDetailPage(state, emit) {
  const pathParts = state.route.split('/');
  const id = pathParts[2];

  // If we don't have the user or it's a different id, fetch it
  if (id && (!state.user || String(state.user.id) !== String(id))) {
    http.get(`https://jsonplaceholder.typicode.com/users/${id}`)
      .then((res) => {
        // JSONPlaceholder returns JSON body directly
        emit('user-fetched', res.data || res);
      })
      .catch((err) => {
        console.error('Failed to fetch user', err);
        emit('clear-user');
      });
  }

  if (!state.user) {
    return h('div', { class: 'card' }, [
      h('h2', {}, ['User']),
      h('p', {}, ['Loading...'])
    ]);
  }

  return h('div', { class: 'card' }, [
    h('h2', {}, [`${state.user.name}`]),
    h('p', {}, [`Email: ${state.user.email}`]),
    h('p', {}, [`Phone: ${state.user.phone}`]),
    h('p', {}, [`Company: ${state.user.company?.name || 'N/A'}`]),
    h('button', { class: 'btn-primary', on: { click: () => router.navigate('/users') } }, ['Back to users'])
  ]);
}

function NotFoundPage(state, emit) {
  return h('div', { class: 'card' }, [
    h('h2', {}, ['404']),
    h('p', {}, [`No page matches: ${state.route}`]),
    h('button', { class: 'btn-primary', on: { click: () => router.navigate('/') } }, ['Go Home'])
  ]);
}

// -----------------------------
// Main App View
// -----------------------------
function App(state, emit) {
  let page;
  if (state.route === '/') page = HomePage(state, emit);
  else if (state.route === '/tasks') page = TasksPage(state, emit);
  else if (state.route === '/about') page = AboutPage(state, emit);
  else if (state.route === '/users') page = UsersList(state, emit);
  else if (state.route && state.route.startsWith('/users/')) page = UserDetailPage(state, emit);
  else page = NotFoundPage(state, emit);

  return h('div', { id: 'app-wrapper' }, [
    h('header', {}, [
      h('h1', {}, ['TinyFrame Demo App']),
      h('div', { class: 'subtitle' }, ['A small demo using our custom JavaScript framework']),
      h('nav', {}, [
        NavLink({ state, label: 'Home', path: '/' }),
        NavLink({ state, label: 'Tasks', path: '/tasks' }),
        NavLink({ state, label: 'Users', path: '/users' }),
        NavLink({ state, label: 'About', path: '/about' })
      ])
    ]),
    h('div', { class: 'container' }, [
      page
    ])
  ]);
}

const app = createApp({
  state,
  reducers,
  view: App,
  onStateChange: persistState
});

// Wire routing into state updates
router.onNavigate(({ path }) => {
  app.dispatch('route-changed', path);
});

app.mount(document.getElementById('app'));
router.start();
