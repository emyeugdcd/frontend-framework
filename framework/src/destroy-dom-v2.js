import { removeEventListeners } from './events.js';
import { DOM_TYPES } from './h.js';


export function destroyDOM(vdom) {
    console.log('destroyDOM v2');
    const { type } = vdom;

    switch (type) {
        case DOM_TYPES.TEXT: {
            removeTextNode(vdom);
            break;
        }
        case DOM_TYPES.ELEMENT: {
            removeElementNode(vdom);
            break;
        }

        case DOM_TYPES.FRAGMENT: {
            removeFragmentNodes(vdom);
            break;
        }

        default: {
            throw new Error(`Can't destroy DOM of type: ${type}`);
        }
    }
    delete vdom.el;
}

// TODO: implement removeTextNode()
function removeTextNode(vdom) {
    const { el } = vdom;
    if (el) {
        el.remove();
    }
}

// TODO: implement removeElementNode()
function removeElementNode(vdom) {
    const { el, children, listeners } = vdom;

    if (el) {
        el.remove();
    } else {
        console.warn('Attempted to destroy vdom with no element:', vdom);
        return; // Stop processing if no element
    }
    children.forEach(destroyDOM)

    if (listeners) {
        removeEventListeners(listeners, el)
        delete vdom.listeners
    }
}


// TODO: implement removeFragmentNodes()

function removeFragmentNodes(vdom) {
    const { children } = vdom;
    children.forEach(destroyDOM)
}