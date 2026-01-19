/**
 * Toggle Switch Component
 */

import { $ } from '../utils/dom.js';

/**
 * Initialize toggle switches
 */
export function initToggles() {
    // Delegate toggle events
    document.addEventListener('change', (e) => {
        if (e.target.matches('.toggle input[type="checkbox"]')) {
            handleToggleChange(e.target);
        }
    });
}

/**
 * Handle toggle change
 * @param {HTMLInputElement} input - Toggle input
 */
function handleToggleChange(input) {
    const toggle = input.closest('.toggle');
    const isChecked = input.checked;
    
    // Add visual feedback
    toggle.classList.add('toggle-animating');
    setTimeout(() => toggle.classList.remove('toggle-animating'), 200);
    
    // Dispatch custom event with context
    const event = new CustomEvent('toggle:change', {
        bubbles: true,
        detail: {
            checked: isChecked,
            name: input.name,
            value: input.value,
            id: input.id
        }
    });
    
    toggle.dispatchEvent(event);
}

/**
 * Set toggle state programmatically
 * @param {string|Element} selectorOrEl - CSS selector or element
 * @param {boolean} checked - Checked state
 */
export function setToggleState(selectorOrEl, checked) {
    const toggle = typeof selectorOrEl === 'string' 
        ? $(selectorOrEl) 
        : selectorOrEl;
        
    if (toggle) {
        const input = toggle.querySelector ? toggle.querySelector('input') : toggle;
        if (input && input.type === 'checkbox') {
            input.checked = checked;
        }
    }
}

/**
 * Get toggle state
 * @param {string|Element} selectorOrEl - CSS selector or element
 * @returns {boolean}
 */
export function getToggleState(selectorOrEl) {
    const toggle = typeof selectorOrEl === 'string' 
        ? $(selectorOrEl) 
        : selectorOrEl;
        
    if (toggle) {
        const input = toggle.querySelector ? toggle.querySelector('input') : toggle;
        if (input && input.type === 'checkbox') {
            return input.checked;
        }
    }
    return false;
}

export default { initToggles, setToggleState, getToggleState };
