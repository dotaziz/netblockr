/**
 * NetBlockr State Management
 * Simple pub/sub store pattern
 */

import { events, EVENTS } from '../utils/events.js';

const initialState = {
    // App state
    currentView: 'dashboard',
    sidebarCollapsed: false,
    isLocked: false,
    isLoading: false,
    hasUnsavedChanges: false,
    
    // Protection state
    hostsEnabled: true,
    enabledExtensions: ['porn'],
    dnsMode: 'custom', // 'system' | 'custom'
    dnsProvider: 'cloudflare',
    customDns: { primary: '', secondary: '' },
    flushDnsOnChange: true,
    
    // Profile state
    activeProfileId: 'home',
    profiles: [],
    
    // Schedule state
    schedulesEnabled: false,
    schedules: [],
    
    // Whitelist
    whitelist: [],
    
    // Logs
    logs: [],
    
    // Settings
    settings: {
        startWithSystem: true,
        minimizeToTray: true,
        showNotifications: true,
        autoUpdate: true,
        updateFrequency: 'daily',
        backupBeforeChanges: true,
        preserveCustomEntries: true,
        debugLogging: false
    },
    
    // Security
    security: {
        passwordEnabled: false,
        requirePasswordToDisable: true,
        requirePasswordToChangeProfile: true,
        requirePasswordToWhitelist: false,
        lockAfterInactivity: 5, // minutes, 0 = never
        failedAttemptsBeforeLockout: 5
    },
    
    // Last update timestamp
    lastUpdate: null,

    // Whether the backend process can currently write to the hosts file.
    // Optimistic until checkPermission responds, to avoid a warning flash.
    hostsWritable: true
};

/**
 * Simple State Store with subscription support
 */
class Store {
    constructor(initial) {
        this._state = { ...initial };
        this._listeners = new Map();
        this._globalListeners = [];
    }
    
    /**
     * Get entire state (shallow copy)
     * @returns {object}
     */
    getState() {
        return { ...this._state };
    }
    
    /**
     * Get single value
     * @param {string} key - State key
     * @returns {*}
     */
    get(key) {
        return this._state[key];
    }
    
    /**
     * Set single value
     * @param {string} key - State key
     * @param {*} value - New value
     */
    set(key, value) {
        const oldValue = this._state[key];
        if (oldValue === value) return;
        
        this._state[key] = value;
        this._notify(key, value, oldValue);
    }
    
    /**
     * Update multiple values
     * @param {object} partial - Partial state object
     */
    update(partial) {
        const changes = [];
        for (const [key, value] of Object.entries(partial)) {
            const oldValue = this._state[key];
            if (oldValue !== value) {
                this._state[key] = value;
                changes.push({ key, value, oldValue });
            }
        }
        changes.forEach(({ key, value, oldValue }) => {
            this._notify(key, value, oldValue);
        });
    }
    
    /**
     * Subscribe to a specific key
     * @param {string} key - State key
     * @param {Function} callback - Callback(newValue, oldValue, key)
     * @returns {Function} - Unsubscribe function
     */
    subscribe(key, callback) {
        if (!this._listeners.has(key)) {
            this._listeners.set(key, []);
        }
        this._listeners.get(key).push(callback);
        
        return () => {
            const listeners = this._listeners.get(key);
            const index = listeners.indexOf(callback);
            if (index > -1) listeners.splice(index, 1);
        };
    }
    
    /**
     * Subscribe to all changes
     * @param {Function} callback - Callback(key, newValue, oldValue)
     * @returns {Function} - Unsubscribe function
     */
    subscribeAll(callback) {
        this._globalListeners.push(callback);
        return () => {
            const index = this._globalListeners.indexOf(callback);
            if (index > -1) this._globalListeners.splice(index, 1);
        };
    }
    
    /**
     * Notify listeners of change
     * @private
     */
    _notify(key, value, oldValue) {
        // Specific listeners
        const listeners = this._listeners.get(key) || [];
        listeners.forEach(cb => cb(value, oldValue, key));
        
        // Global listeners
        this._globalListeners.forEach(cb => cb(key, value, oldValue));
        
        // Emit global state change event
        events.emit(EVENTS.STATE_CHANGE, { key, value, oldValue });
    }
    
    /**
     * Reset to initial state
     */
    reset() {
        const oldState = { ...this._state };
        this._state = { ...initialState };
        
        for (const key of Object.keys(initialState)) {
            if (oldState[key] !== this._state[key]) {
                this._notify(key, this._state[key], oldState[key]);
            }
        }
    }
}

// Singleton instance
export const store = new Store(initialState);

export default store;
