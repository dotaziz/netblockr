/**
 * Modal/Dialog Component
 */

import { $, createElement } from '../utils/dom.js';

let activeModal = null;

/**
 * Show a modal dialog
 * @param {object} options - Modal options
 * @returns {object} - Modal control object with close method
 */
export function showModal(options = {}) {
    const {
        title = 'Confirm',
        message = '',
        content = null, // Custom content (DOM element)
        confirmText = 'Confirm',
        cancelText = 'Cancel',
        confirmClass = 'btn-primary',
        dangerous = false,
        showCancel = true,
        onConfirm = () => {},
        onCancel = () => {}
    } = options;
    
    // Close existing modal
    if (activeModal) {
        closeModal();
    }
    
    const overlay = createElement('div', { class: 'dialog-overlay' });
    const dialog = createElement('div', { class: 'dialog' });
    
    dialog.innerHTML = `
        <div class="dialog-header">
            <h3 class="dialog-title">${title}</h3>
        </div>
        <div class="dialog-body">
            ${content ? '' : `<p class="dialog-text">${message}</p>`}
        </div>
        <div class="dialog-footer">
            ${showCancel ? `<button class="btn btn-ghost dialog-cancel">${cancelText}</button>` : ''}
            <button class="btn ${dangerous ? 'btn-danger-ghost' : confirmClass} dialog-confirm">${confirmText}</button>
        </div>
    `;
    
    if (content) {
        const body = dialog.querySelector('.dialog-body');
        body.innerHTML = '';
        body.appendChild(content);
    }
    
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    
    // Animate in
    requestAnimationFrame(() => {
        overlay.classList.add('active');
    });
    
    // Event handlers
    const confirmBtn = dialog.querySelector('.dialog-confirm');
    const cancelBtn = dialog.querySelector('.dialog-cancel');
    
    confirmBtn.addEventListener('click', () => {
        onConfirm();
        closeModal();
    });
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            onCancel();
            closeModal();
        });
    }
    
    // Close on overlay click
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            onCancel();
            closeModal();
        }
    });
    
    // Close on Escape
    const escHandler = (e) => {
        if (e.key === 'Escape') {
            onCancel();
            closeModal();
        }
    };
    document.addEventListener('keydown', escHandler);
    
    activeModal = { overlay, dialog, escHandler };
    
    // Focus confirm button
    confirmBtn.focus();
    
    return { close: closeModal };
}

/**
 * Close the active modal
 */
export function closeModal() {
    if (!activeModal) return;
    
    const { overlay, escHandler } = activeModal;
    
    overlay.classList.remove('active');
    
    setTimeout(() => {
        if (overlay.parentNode) {
            overlay.remove();
        }
    }, 250);
    
    document.removeEventListener('keydown', escHandler);
    activeModal = null;
}

/**
 * Show a password prompt dialog
 * @param {Function} onSubmit - Callback with password
 * @returns {object} - Modal control object
 */
export function showPasswordPrompt(onSubmit) {
    const content = createElement('div', { class: 'password-prompt' });
    content.innerHTML = `
        <p class="dialog-text">Enter your administrator password to continue.</p>
        <div class="form-field">
            <input type="password" class="input password-input" placeholder="Password" autofocus>
        </div>
    `;
    
    const input = content.querySelector('.password-input');
    
    // Submit on Enter
    setTimeout(() => {
        input.focus();
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                onSubmit(input.value);
                closeModal();
            }
        });
    }, 100);
    
    return showModal({
        title: 'Authentication Required',
        content,
        confirmText: 'Authenticate',
        onConfirm: () => {
            onSubmit(input.value);
        }
    });
}

/**
 * Show a confirmation dialog
 * @param {string} message - Confirmation message
 * @param {Function} onConfirm - Confirm callback
 * @param {object} options - Additional options
 */
export function confirm(message, onConfirm, options = {}) {
    return showModal({
        title: options.title || 'Confirm',
        message,
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        dangerous: options.dangerous || false,
        onConfirm
    });
}

export default { showModal, closeModal, showPasswordPrompt, confirm };
