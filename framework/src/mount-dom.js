import { DOM_TYPES } from "./h.js";
import { setAttributes } from "./attributes.js";
import { addEventListeners } from "./events.js";

export function mountDOM(vdom, parentEl) {
    switch (vdom.type) {
        case DOM_TYPES.TEXT: {
            createTextNode(vdom, parentEl);
            break;
        }

        case DOM_TYPES.ELEMENT: {
            createElementNode(vdom, parentEl);
            break;
        }

        case DOM_TYPES.FRAGMENT: {
            vdom.children.forEach(child => mountDOM(child, parentEl));
            break;
        }

        default: {
            throw new Error(`Can't mount DOM of type: ${vdom.type}`);
        }
    }
}

// TODO: implement createTextNode()
function createTextNode(vdom, parentEl) {
    const { value } = vdom;
    const textNode = document.createTextNode(value);
    vdom.el = textNode;

    parentEl.append(textNode);
}

// TODO: implement createElementNode()

function createElementNode(vdom, parentEl) {
    const { tag, props, children } = vdom;

    const element = document.createElement(tag);
    addProps(element, props, vdom);
    vdom.el = element;

    parentEl.append(element);
    children.forEach((child) => mountDOM(child, element));
}

function addProps(el, props, vdom) {
    const { on: events, ...attrs } = props;

    vdom.listeners = addEventListeners(events, el)
    setAttributes(el, attrs);
}

// TODO: implement createFragmentNodes()

function createFragmentNodes(vdom, parentEl) {
    const { children } = vdom;
    vdom.el = parentEl

    children.forEach((child) => mountDOM(child, parentEl));
}