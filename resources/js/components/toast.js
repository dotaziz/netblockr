/**
 * Toast Notification Component
 */

import { createElement } from '../utils/dom.js';
import { events, EVENTS } from '../utils/events.js';

const TOAST_DURATION = 3000;
const TOAST_CONTAINER_ID = 'toast-container';

let container = null;

/**
 * Initialize toast system
 */
export function initToasts() {
    // Create container if not exists
    if (!document.getElementById(TOAST_CONTAINER_ID)) {
        container = createElement('div', { 
            id: TOAST_CONTAINER_ID,
            class: 'toast-container'
        });
        document.body.appendChild(container);
    } else {
        container = document.getElementById(TOAST_CONTAINER_ID);
    }
    
    // Listen for toast events
    events.on(EVENTS.TOAST_SHOW, showToast);
}

/**
 * Show a toast notification
 * @param {object|string} options - Toast options or message string
 * @returns {Element} - Toast element
 */
export function showToast(options = {}) {
    const {
        message,
        type = 'info', // 'info' | 'success' | 'warning' | 'error'
        duration = TOAST_DURATION,
        action = null // { label: 'Undo', onClick: () => {} }
    } = typeof options === 'string' ? { message: options } : options;
    
    const toast = createElement('div', { class: `toast toast-${type}` });
    
    const iconMap = {
        info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
        success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`,
        warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
        error: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`
    };
    
    toast.innerHTML = `
        <span class="toast-icon">${iconMap[type]}</span>
        <span class="toast-message">${message}</span>
        ${action ? `<button class="toast-action">${action.label}</button>` : ''}
        <button class="toast-close">&times;</button>
    `;
    
    if (!container) {
        initToasts();
    }
    
    container.appendChild(toast);
    
    // Animate in
    requestAnimationFrame(() => {
        toast.classList.add('toast-visible');
    });
    
    // Action handler
    if (action) {
        toast.querySelector('.toast-action').addEventListener('click', () => {
            action.onClick();
            removeToast(toast);
        });
    }
    
    // Close button
    toast.querySelector('.toast-close').addEventListener('click', () => {
        removeToast(toast);
    });
    
    // Auto-remove
    if (duration > 0) {
        setTimeout(() => removeToast(toast), duration);
    }
    
    return toast;
}

/**
 * Remove a toast
 * @param {Element} toast - Toast element
 */
function removeToast(toast) {
    if (!toast || !toast.parentNode) return;
    
    toast.classList.remove('toast-visible');
    toast.classList.add('toast-hiding');
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.remove();
        }
    }, 200);
}

// Convenience functions
export const toast = {
    info: (message, options = {}) => showToast({ ...options, message, type: 'info' }),
    success: (message, options = {}) => showToast({ ...options, message, type: 'success' }),
    warning: (message, options = {}) => showToast({ ...options, message, type: 'warning' }),
    error: (message, options = {}) => showToast({ ...options, message, type: 'error' })
};

export default toast;
