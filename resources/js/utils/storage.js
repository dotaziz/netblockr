/**
 * Storage Utilities
 * Mock persistence layer using localStorage
 */

const STORAGE_PREFIX = 'netblockr_';

/**
 * Save data to storage
 * @param {string} key - Storage key
 * @param {*} data - Data to save
 * @returns {boolean} - Success
 */
export function save(key, data) {
    try {
        const serialized = JSON.stringify(data);
        localStorage.setItem(STORAGE_PREFIX + key, serialized);
        return true;
    } catch (e) {
        console.error('Storage save error:', e);
        return false;
    }
}

/**
 * Load data from storage
 * @param {string} key - Storage key
 * @param {*} defaultValue - Default value if not found
 * @returns {*} - Loaded data or default
 */
export function load(key, defaultValue = null) {
    try {
        const serialized = localStorage.getItem(STORAGE_PREFIX + key);
        if (serialized === null) return defaultValue;
        return JSON.parse(serialized);
    } catch (e) {
        console.error('Storage load error:', e);
        return defaultValue;
    }
}

/**
 * Remove data from storage
 * @param {string} key - Storage key
 */
export function remove(key) {
    localStorage.removeItem(STORAGE_PREFIX + key);
}

/**
 * Check if key exists  
 * @param {string} key - Storage key
 * @returns {boolean}
 */
export function has(key) {
    return localStorage.getItem(STORAGE_PREFIX + key) !== null;
}

/**
 * Clear all NetBlockr storage
 */
export function clear() {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(STORAGE_PREFIX));
    keys.forEach(k => localStorage.removeItem(k));
}

/**
 * Get all stored keys
 * @returns {string[]}
 */
export function getKeys() {
    return Object.keys(localStorage)
        .filter(k => k.startsWith(STORAGE_PREFIX))
        .map(k => k.slice(STORAGE_PREFIX.length));
}

// Storage keys constants
export const KEYS = {
    STATE: 'state',
    PROFILES: 'profiles',
    SCHEDULES: 'schedules',
    WHITELIST: 'whitelist',
    SETTINGS: 'settings',
    SECURITY: 'security',
    LAST_UPDATE: 'last_update'
};

export default { save, load, remove, has, clear, getKeys, KEYS };
