/**
 * Custom Event Bus
 * For decoupled module communication
 */

class EventBus {
    constructor() {
        this._handlers = new Map();
    }
    
    /**
     * Subscribe to an event
     * @param {string} event - Event name
     * @param {Function} handler - Event handler
     * @returns {Function} - Unsubscribe function
     */
    on(event, handler) {
        if (!this._handlers.has(event)) {
            this._handlers.set(event, []);
        }
        this._handlers.get(event).push(handler);
        
        return () => this.off(event, handler);
    }
    
    /**
     * Subscribe to an event once
     * @param {string} event - Event name
     * @param {Function} handler - Event handler
     */
    once(event, handler) {
        const wrapper = (...args) => {
            this.off(event, wrapper);
            handler(...args);
        };
        this.on(event, wrapper);
    }
    
    /**
     * Unsubscribe from an event
     * @param {string} event - Event name
     * @param {Function} handler - Event handler
     */
    off(event, handler) {
        const handlers = this._handlers.get(event);
        if (handlers) {
            const index = handlers.indexOf(handler);
            if (index > -1) handlers.splice(index, 1);
        }
    }
    
    /**
     * Emit an event
     * @param {string} event - Event name
     * @param {...*} args - Event arguments
     */
    emit(event, ...args) {
        const handlers = this._handlers.get(event) || [];
        handlers.forEach(handler => {
            try {
                handler(...args);
            } catch (e) {
                console.error(`Error in event handler for ${event}:`, e);
            }
        });
    }
    
    /**
     * Clear all handlers for an event
     * @param {string} event - Event name
     */
    clear(event) {
        this._handlers.delete(event);
    }
    
    /**
     * Clear all handlers
     */
    clearAll() {
        this._handlers.clear();
    }
}

// Singleton instance
export const events = new EventBus();

// Event name constants
export const EVENTS = {
    // Navigation
    VIEW_CHANGE: 'view:change',
    SIDEBAR_TOGGLE: 'sidebar:toggle',
    
    // State changes
    HOSTS_TOGGLE: 'hosts:toggle',
    HOSTS_EXTENSION_TOGGLE: 'hosts:extension:toggle',
    DNS_PROVIDER_CHANGE: 'dns:provider:change',
    DNS_MODE_CHANGE: 'dns:mode:change',
    
    // Profile events
    PROFILE_ACTIVATE: 'profile:activate',
    PROFILE_CREATE: 'profile:create',
    PROFILE_UPDATE: 'profile:update',
    PROFILE_DELETE: 'profile:delete',
    
    // Schedule events
    SCHEDULE_TOGGLE: 'schedule:toggle',
    SCHEDULE_CREATE: 'schedule:create',
    SCHEDULE_UPDATE: 'schedule:update',
    SCHEDULE_DELETE: 'schedule:delete',
    
    // Whitelist events
    WHITELIST_ADD: 'whitelist:add',
    WHITELIST_REMOVE: 'whitelist:remove',
    
    // Security events
    APP_LOCK: 'app:lock',
    APP_UNLOCK: 'app:unlock',
    PASSWORD_REQUIRED: 'password:required',
    
    // Notifications
    TOAST_SHOW: 'toast:show',
    
    // Actions
    APPLY_CHANGES: 'action:apply',
    DISCARD_CHANGES: 'action:discard',
    UPDATE_BLOCKLISTS: 'action:update-blocklists',
    
    // State
    STATE_CHANGE: 'state:change',
    UNSAVED_CHANGES: 'state:unsaved'
};

export default events;
