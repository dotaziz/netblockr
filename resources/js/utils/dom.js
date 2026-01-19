/**
 * DOM Utilities
 */

/**
 * Query selector shorthand
 * @param {string} selector - CSS selector
 * @param {Element} context - Context element
 * @returns {Element|null}
 */
export const $ = (selector, context = document) => context.querySelector(selector);

/**
 * Query selector all shorthand (returns array)
 * @param {string} selector - CSS selector
 * @param {Element} context - Context element
 * @returns {Element[]}
 */
export const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];

/**
 * Create element with attributes and children
 * @param {string} tag - HTML tag name
 * @param {object} attrs - Attributes object
 * @param {(string|Element)[]} children - Child elements or text
 * @returns {Element}
 */
export function createElement(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    
    for (const [key, value] of Object.entries(attrs)) {
        if (key === 'class' || key === 'className') {
            el.className = value;
        } else if (key === 'data') {
            for (const [dataKey, dataValue] of Object.entries(value)) {
                el.dataset[dataKey] = dataValue;
            }
        } else if (key === 'style' && typeof value === 'object') {
            Object.assign(el.style, value);
        } else if (key.startsWith('on') && typeof value === 'function') {
            el.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (key === 'html') {
            el.innerHTML = value;
        } else {
            el.setAttribute(key, value);
        }
    }
    
    children.forEach(child => {
        if (typeof child === 'string') {
            el.appendChild(document.createTextNode(child));
        } else if (child instanceof Node) {
            el.appendChild(child);
        }
    });
    
    return el;
}

/**
 * Remove all children from element
 * @param {Element} el - Element to clear
 */
export function clearChildren(el) {
    while (el.firstChild) {
        el.removeChild(el.firstChild);
    }
}

/**
 * Toggle class on element
 * @param {Element} el - Element
 * @param {string} className - Class name
 * @param {boolean} [force] - Force add/remove
 */
export function toggleClass(el, className, force) {
    if (force !== undefined) {
        el.classList.toggle(className, force);
    } else {
        el.classList.toggle(className);
    }
}

/**
 * Add animation class and remove on completion
 * @param {Element} el - Element
 * @param {string} animationClass - Animation class
 */
export function animateIn(el, animationClass = 'fade-in') {
    el.classList.add(animationClass);
    el.addEventListener('animationend', () => {
        el.classList.remove(animationClass);
    }, { once: true });
}

/**
 * Show element
 * @param {Element} el - Element
 */
export function show(el) {
    el.style.display = '';
    el.removeAttribute('hidden');
}

/**
 * Hide element
 * @param {Element} el - Element
 */
export function hide(el) {
    el.style.display = 'none';
}

/**
 * Get/set data attribute
 * @param {Element} el - Element
 * @param {string} key - Data key
 * @param {*} [value] - Value to set
 * @returns {string|undefined}
 */
export function data(el, key, value) {
    if (value === undefined) {
        return el.dataset[key];
    }
    el.dataset[key] = value;
}
