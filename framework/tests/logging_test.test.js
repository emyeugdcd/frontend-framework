
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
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

// Mock console.error
const originalConsoleError = console.error;
const consoleErrorMock = vi.fn();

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
        console.error = consoleErrorMock;
        consoleErrorMock.mockClear();
    });

    afterEach(() => {
        console.error = originalConsoleError;
    });

    it('should catch and log errors during persistence', () => {
        const circular = {};
        circular.self = circular;
        const initialState = {
            count: 5,
            quote: circular // This will cause JSON.stringify to fail
        };

        // We need to inject the failing logic into the app's onStateChange
        // In the real app, persistState calls JSON.stringify which fails.
        // We simulate this by having our onStateChange fail.

        const failingPersistState = (state) => {
            // mimic example/app.js logic which selects fields
            const toSave = {
                quote: state.quote
            };
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
        };

        const app = createApp({
            state: initialState,
            view: (state) => hString('test'),
            onStateChange: failingPersistState
        });

        app.mount(document.createElement('div'));

        expect(consoleErrorMock).toHaveBeenCalled();
        expect(consoleErrorMock.mock.calls[0][0]).toContain('onStateChange failed');
    });
});
