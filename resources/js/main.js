/**
 * NetBlockr - Main Entry Point
 * Initializes all modules and sets up the application
 */

// Data imports
import { DEFAULT_PROFILES } from './data/profiles.js';
import { DEFAULT_SCHEDULES } from './data/schedules.js';
import { DEFAULT_WHITELIST } from './data/whitelist.js';
import { DEFAULT_LOGS } from './data/logs.js';

// Module imports
import store from './modules/state.js';
import { initNavigation } from './modules/navigation.js';
import { initHosts } from './modules/hosts.js';
import { initDns } from './modules/dns.js';
import { initDashboard } from './modules/dashboard.js';

// Component imports
import { initToggles } from './components/toggle.js';
import { initToasts, toast } from './components/toast.js';

// Utility imports
import { load, save, KEYS } from './utils/storage.js';
import { events, EVENTS } from './utils/events.js';
import { $ } from './utils/dom.js';

/**
 * Initialize the application
 */
function init() {
    console.log('NetBlockr initializing...');
    
    // Load persisted data or use defaults
    loadInitialData();
    
    // Initialize components
    initToggles();
    initToasts();
    
    // Initialize feature modules
    initNavigation();
    initDashboard();
    initHosts();
    initDns();
    
    // Setup global event handlers
    setupGlobalHandlers();
    
    // Detect OS
    detectOS();
    
    console.log('NetBlockr initialized successfully');
}

/**
 * Load initial data from storage or defaults
 */
function loadInitialData() {
    // Load profiles
    const profiles = load(KEYS.PROFILES, DEFAULT_PROFILES);
    store.set('profiles', profiles);
    
    // Load schedules
    const schedules = load(KEYS.SCHEDULES, DEFAULT_SCHEDULES);
    store.set('schedules', schedules);
    
    // Load whitelist
    const whitelist = load(KEYS.WHITELIST, DEFAULT_WHITELIST);
    store.set('whitelist', whitelist);
    
    // Load logs
    store.set('logs', DEFAULT_LOGS);
    
    // Load settings
    const settings = load(KEYS.SETTINGS);
    if (settings) {
        store.update({ settings });
    }
    
    // Apply active profile config
    const activeProfile = profiles.find(p => p.isActive);
    if (activeProfile) {
        store.update({
            activeProfileId: activeProfile.id,
            hostsEnabled: activeProfile.config.hostsEnabled,
            enabledExtensions: activeProfile.config.extensions || [],
            dnsProvider: activeProfile.config.dnsProvider
        });
    }
}

/**
 * Setup global event handlers
 */
function setupGlobalHandlers() {
    // Apply changes button
    const applyBtn = $('.footer-actions .btn-primary');
    if (applyBtn) {
        applyBtn.addEventListener('click', handleApplyChanges);
    }
    
    // Discard changes button
    const discardBtn = $('.footer-actions .btn-ghost');
    if (discardBtn) {
        discardBtn.addEventListener('click', handleDiscardChanges);
    }
    
    // Track unsaved changes for button state
    store.subscribe('hasUnsavedChanges', (hasChanges) => {
        const applyBtn = $('.footer-actions .btn-primary');
        const discardBtn = $('.footer-actions .btn-ghost');
        
        if (applyBtn) applyBtn.disabled = !hasChanges;
        if (discardBtn) discardBtn.disabled = !hasChanges;
    });
    
    // Warn before unload if unsaved changes
    window.addEventListener('beforeunload', (e) => {
        if (store.get('hasUnsavedChanges')) {
            e.preventDefault();
            e.returnValue = '';
        }
    });
}

/**
 * Handle apply changes action
 */
function handleApplyChanges() {
    events.emit(EVENTS.APPLY_CHANGES);
    
    // Simulate applying changes
    store.set('isLoading', true);
    
    const applyBtn = $('.footer-actions .btn-primary');
    if (applyBtn) {
        applyBtn.innerHTML = '<span class="spinner"></span> Applying...';
        applyBtn.disabled = true;
    }
    
    setTimeout(() => {
        store.set('isLoading', false);
        store.set('hasUnsavedChanges', false);
        
        // Add to logs
        const logs = [...store.get('logs')];
        logs.unshift({
            id: Date.now(),
            timestamp: new Date().toISOString(),
            type: 'applied',
            message: 'Configuration changes applied',
            user: 'Administrator'
        });
        store.set('logs', logs.slice(0, 50)); // Keep last 50
        
        // Save to storage
        save(KEYS.STATE, {
            hostsEnabled: store.get('hostsEnabled'),
            enabledExtensions: store.get('enabledExtensions'),
            dnsMode: store.get('dnsMode'),
            dnsProvider: store.get('dnsProvider')
        });
        
        if (applyBtn) {
            applyBtn.innerHTML = 'Apply Changes';
        }
        
        toast.success('Changes applied successfully');
    }, 1500);
}

/**
 * Handle discard changes action
 */
function handleDiscardChanges() {
    if (!store.get('hasUnsavedChanges')) return;
    
    // Reload from storage
    loadInitialData();
    store.set('hasUnsavedChanges', false);
    
    events.emit(EVENTS.DISCARD_CHANGES);
    toast.info('Changes discarded');
}

/**
 * Detect operating system
 */
function detectOS() {
    const osEl = $('.os-badge span');
    if (!osEl) return;
    
    // Check for Neutralino
    if (typeof Neutralino !== 'undefined') {
        Neutralino.os.getInfo().then(info => {
            let osName = info.name || 'Unknown';
            if (osName.toLowerCase().includes('linux')) osName = 'Linux';
            else if (osName.toLowerCase().includes('darwin') || osName.toLowerCase().includes('mac')) osName = 'macOS';
            else if (osName.toLowerCase().includes('win')) osName = 'Windows';
            
            osEl.textContent = osName;
        }).catch(() => {
            osEl.textContent = detectOSFallback();
        });
    } else {
        osEl.textContent = detectOSFallback();
    }
}

/**
 * Fallback OS detection
 * @returns {string}
 */
function detectOSFallback() {
    const platform = navigator.platform.toLowerCase();
    if (platform.includes('linux')) return 'Linux';
    if (platform.includes('mac')) return 'macOS';
    if (platform.includes('win')) return 'Windows';
    return 'Unknown';
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Also handle Neutralino ready event
if (typeof Neutralino !== 'undefined') {
    Neutralino.events.on('ready', () => {
        console.log('Neutralino ready');
    });
}

export { init, store };
