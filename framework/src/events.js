/**
 * Events
 *
 * This module provides real framework-level behavior on top of the DOM:
 *  - ✅ Delegated events: one native listener per event type attached to the app root
 *  - ✅ Event modifiers: preventDefault / stopPropagation / stopImmediatePropagation / once / capture
 *  - ✅ Backwards compatible with: on: { click: (e) => ... }
 *
 * Why delegation matters:
 *  - fewer native listeners
 *  - works naturally with re-rendering (nodes are destroyed/recreated)
 */

const LISTENER_KEY = '__tanikolanh_listeners__';

let delegationRoot = null;
/** @type {Map<string, { fn: Function, capture: boolean }>} */
const rootListeners = new Map();

// Some events don't bubble; listen in capture so delegation still works.
const CAPTURE_EVENTS = new Set(['focus', 'blur']);

export function setEventDelegationRoot(rootEl) {
    delegationRoot = rootEl;
}

export function clearEventDelegationRoot() {
    if (!delegationRoot) return;

    for (const [eventName, meta] of rootListeners.entries()) {
        delegationRoot.removeEventListener(eventName, meta.fn, meta.capture);
    }
    rootListeners.clear();
    delegationRoot = null;
}

function ensureRootListener(eventName) {
    if (!delegationRoot) return false;
    if (rootListeners.has(eventName)) return true;

    const capture = CAPTURE_EVENTS.has(eventName);
    const fn = (e) => dispatchDelegated(eventName, e);

    delegationRoot.addEventListener(eventName, fn, capture);
    rootListeners.set(eventName, { fn, capture });
    return true;
}

function getComposedPath(e) {
    if (typeof e.composedPath === 'function') return e.composedPath();

    // Fallback for older browsers
    const path = [];
    let node = e.target;
    while (node) {
        path.push(node);
        if (node === delegationRoot) break;
        node = node.parentNode;
    }
    return path;
}

function dispatchDelegated(eventName, e) {
    const path = getComposedPath(e);

    // Bubble-like order: target -> ... -> root
    for (const node of path) {
        if (!node || node === window || node === document) continue;

        const store = node[LISTENER_KEY];
        const handlers = store && store[eventName];
        if (!handlers || handlers.length === 0) {
            if (node === delegationRoot) break;
            continue;
        }

        // Copy to avoid issues if handlers mutate during iteration
        for (const descriptor of [...handlers]) {
            const { handler, options } = descriptor;

            if (options?.preventDefault) e.preventDefault();
            if (options?.stopImmediatePropagation) e.stopImmediatePropagation();
            if (options?.stopPropagation) e.stopPropagation();

            handler(e);

            if (options?.once) {
                removeDescriptors(node, eventName, [descriptor]);
            }

            // If propagation was stopped, don't continue to parent handlers
            if (e.cancelBubble) break;
        }

        if (e.cancelBubble) break;
        if (node === delegationRoot) break;
    }
}

function normalizeListenerSpec(spec) {
    // Function
    if (typeof spec === 'function') {
        return [{ handler: spec, options: {} }];
    }

    // Tuple: [fn, options]
    if (
        Array.isArray(spec) &&
        spec.length === 2 &&
        typeof spec[0] === 'function' &&
        spec[1] &&
        typeof spec[1] === 'object'
    ) {
        return [{ handler: spec[0], options: { ...spec[1] } }];
    }

    // Array of handlers/tuples/objects
    if (Array.isArray(spec)) {
        return spec.flatMap(normalizeListenerSpec);
    }

    // Object: { handler, preventDefault, stopPropagation, ... }
    if (spec && typeof spec === 'object' && typeof spec.handler === 'function') {
        const { handler, ...options } = spec;
        return [{ handler, options }];
    }

    throw new Error(`Invalid event listener spec: ${String(spec)}`);
}

function addDescriptors(el, eventName, descriptors) {
    if (!el[LISTENER_KEY]) el[LISTENER_KEY] = {};
    if (!el[LISTENER_KEY][eventName]) el[LISTENER_KEY][eventName] = [];
    el[LISTENER_KEY][eventName].push(...descriptors);
}

function removeDescriptors(el, eventName, descriptorsToRemove) {
    const store = el[LISTENER_KEY];
    if (!store || !store[eventName]) return;

    const removeSet = new Set(descriptorsToRemove);
    store[eventName] = store[eventName].filter((d) => !removeSet.has(d));

    if (store[eventName].length === 0) delete store[eventName];
    if (Object.keys(store).length === 0) delete el[LISTENER_KEY];
}

/**
 * Backwards compatible alias.
 * In delegated mode we do not call el.addEventListener per element.
 */
export function addEventListener(eventName, handler, el, options = {}) {
    // Delegated mode (preferred)
    if (ensureRootListener(eventName)) {
        const descriptor = { handler, options };
        addDescriptors(el, eventName, [descriptor]);
        return descriptor;
    }

    // Fallback direct mode (if delegation root wasn't set)
    const wrapped = (e) => {
        if (options?.preventDefault) e.preventDefault();
        if (options?.stopImmediatePropagation) e.stopImmediatePropagation();
        if (options?.stopPropagation) e.stopPropagation();
        handler(e);
    };
    el.addEventListener(eventName, wrapped, options?.capture);
    return { handler, wrapped, options };
}

/**
 * listeners: { click: fn | {handler, preventDefault,...} | [fn, opts] | [ ... ] }
 */
export function addEventListeners(listeners = {}, el) {
    const added = {};
    if (!listeners) return added;

    for (const [eventName, spec] of Object.entries(listeners)) {
        const descriptors = normalizeListenerSpec(spec);

        // Delegated mode
        if (ensureRootListener(eventName)) {
            addDescriptors(el, eventName, descriptors);
            added[eventName] = descriptors;
            continue;
        }

        // Direct mode fallback
        added[eventName] = descriptors.map((d) => addEventListener(eventName, d.handler, el, d.options));
    }

    return added;
}

export function removeEventListeners(listeners = {}, el) {
    if (!listeners || !el) return;

    for (const [eventName, stored] of Object.entries(listeners)) {
        const arr = Array.isArray(stored) ? stored : [stored];

        // Delegated mode
        if (delegationRoot) {
            removeDescriptors(el, eventName, arr);
            continue;
        }

        // Direct mode
        for (const d of arr) {
            if (d?.wrapped) {
                el.removeEventListener(eventName, d.wrapped, d.options?.capture);
            } else if (typeof d === 'function') {
                el.removeEventListener(eventName, d);
            }
        }
    }
}
