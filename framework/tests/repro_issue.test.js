
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createApp } from '../src/index.js';
import { hString } from '../src/h.js';

// Mock localStorage
const localStorageMock = (function () {
    let store = {};
    return {
        getItem: function (key) {
            return store[key] || null;
        },
        setItem: function (key, value) {
            store[key] = value.toString();
        },
        clear: function () {
            store = {};
        },
        removeItem: function (key) {
            delete store[key];
        }
    };
})();

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock
});

// Copy from example/app.js but without try-catch to see errors
const STORAGE_KEY = 'tinyframe_demo_state_v1';
function persistState(state) {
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
}


describe('State Persistence', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    it('should persist state on initialization', () => {
        const initialState = { count: 5 };
        const mockedPersistState = vi.fn(persistState);

        const app = createApp({
            state: initialState,
            view: (state) => hString(`${state.count}`),
            onStateChange: mockedPersistState
        });

        app.mount(document.createElement('div'));

        expect(mockedPersistState).toHaveBeenCalled();
        const stored = window.localStorage.getItem(STORAGE_KEY);
        expect(stored).toBeTruthy();
        expect(JSON.parse(stored).count).toBe(5);
    });

    it('should persist state after update', () => {
        const initialState = { count: 5 };
        const mockedPersistState = vi.fn(persistState);

        const reducers = {
            'increment': (state) => ({ ...state, count: state.count + 1 })
        };

        const app = createApp({
            state: initialState,
            view: (state) => hString(`${state.count}`),
            reducers,
            onStateChange: mockedPersistState
        });

        app.mount(document.createElement('div'));
        app.dispatch('increment');

        expect(mockedPersistState).toHaveBeenCalledTimes(2); // Mount + update
        const stored = window.localStorage.getItem(STORAGE_KEY);
        expect(JSON.parse(stored).count).toBe(6);
    });
});
