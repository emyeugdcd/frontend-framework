import { destroyDOM } from './destroy-dom-v2.js';
import { Dispatcher } from './dispatcher.js';
import { mountDOM } from './mount-dom.js';
import { clearEventDelegationRoot, setEventDelegationRoot } from './events.js';

/**
 * createApp bootstraps a stateful view with reducers and lifecycle helpers.
 * An optional onStateChange callback lets host code persist state or sync with other systems.
 */

export function createApp({ state, view, reducers = {}, onStateChange } = {}) {
    let parentEl = null;
    let vdom = null;

    const dispatcher = new Dispatcher();
    const subscriptions = [dispatcher.afterEveryCommand(renderAndNotify)];

    function emit(eventName, payload) {
        dispatcher.dispatch(eventName, payload);
    }

    for (const actionName in reducers) {
        const reducer = reducers[actionName];

        const subs = dispatcher.subscribe(actionName, (payload) => {
            state = reducer(state, payload);
        });
        subscriptions.push(subs);
    }

    function renderAndNotify() {
        const activeElement = document.activeElement;
        const activeId = activeElement && activeElement.id;
        const selectionStart = activeElement ? activeElement.selectionStart : null;
        const selectionEnd = activeElement ? activeElement.selectionEnd : null;

        if (vdom) {
            destroyDOM(vdom);
        }
        vdom = view(state, emit);
        mountDOM(vdom, parentEl);

        if (activeId) {
            const newActiveElement = document.getElementById(activeId);
            if (newActiveElement) {
                newActiveElement.focus();
                if (selectionStart !== null && selectionEnd !== null) {
                    newActiveElement.setSelectionRange(selectionStart, selectionEnd);
                }
            }
        }

        if (typeof onStateChange === 'function') {
            try {
                onStateChange(state);
            } catch (err) {
                console.error('onStateChange failed:', err);
            }
        }
    }

    return {
        mount(_parentEl) {
            parentEl = _parentEl;
            // Enable event delegation: attach one native listener per event type to the app root.
            setEventDelegationRoot(parentEl);
            renderAndNotify();
        },

        unmount() {
            destroyDOM(vdom);
            vdom = null;
            subscriptions.forEach((unsubscribe) => unsubscribe());
            clearEventDelegationRoot();
        },

        dispatch: emit,
        getState() {
            return state;
        }
    };
}
