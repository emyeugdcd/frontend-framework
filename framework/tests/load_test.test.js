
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

describe('State Loading', () => {
    beforeEach(() => {
        window.localStorage.clear();
    });

    it('should initialize app with provided state', () => {
        const initialState = { count: 10 };

        // Ensure createApp uses the state passed to it
        const app = createApp({
            state: initialState,
            view: (state) => hString(`${state.count}`),
        });

        const root = document.createElement('div');
        app.mount(root);

        expect(root.textContent).toBe('10');
    });

    it('should load persisted state from localStorage if passed', () => {
        // Simulate example/app.js logic
        const STORAGE_KEY = 'test_key';
        const persisted = { count: 42 };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));

        // Logic from example/app.js loadPersistedState
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const loaded = JSON.parse(raw);

        const defaultState = { count: 0 };
        const mergedState = { ...defaultState, ...loaded };

        const app = createApp({
            state: mergedState,
            view: (state) => hString(`${state.count}`),
        });

        const root = document.createElement('div');
        app.mount(root);

        expect(root.textContent).toBe('42');
    });
});
