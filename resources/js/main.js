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

// Component imports
import { initToasts, toast } from './components/toast.js';

// Utility imports
import { load, save, KEYS } from './utils/storage.js';
import { events, EVENTS } from './utils/events.js';

/**
 * Initialize the application
 */
async function init() {
    console.log('NetBlockr initializing...');
    
    // Load persisted data or use defaults from Bun process
    await loadInitialData();

    // Initialize toasts so notifications works
    initToasts();

    // Wire up unload warning and auto-save subscriptions
    setupGlobalHandlers();

    console.log('NetBlockr initialized successfully');
}

/**
 * Load initial data from storage or defaults
 */
async function loadInitialData() {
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

    // Load security settings
    const security = load(KEYS.SECURITY);
    if (security) {
        store.update({ security });
    }
    
    // Load configuration via Electrobun RPC if available
    if (window.rpc) {
        try {
            const config = await window.rpc.request('getConfig', undefined);
            const logs = await window.rpc.request('getLogs', undefined);
            try {
                const permission = await window.rpc.request('checkPermission', undefined);
                store.set('hostsWritable', permission?.writable !== false);
            } catch (permErr) {
                console.error('checkPermission RPC error:', permErr);
            }
            store.update({
                hostsEnabled: config.hostsEnabled,
                enabledExtensions: config.enabledExtensions || [],
                dnsMode: config.dnsMode,
                dnsProvider: config.dnsProvider,
                customDns: config.customDns || { primary: '', secondary: '' },
                whitelist: config.whitelist || [],
                schedulesEnabled: config.schedulesEnabled,
                schedules: config.schedules || [],
                backupBeforeChanges: config.backupBeforeChanges !== false,
                lastUpdate: config.lastUpdate,
                logs: logs || []
            });
            // Update local storage cache
            save(KEYS.WHITELIST, config.whitelist || []);
            save(KEYS.SCHEDULES, config.schedules || []);
            return;
        } catch (e) {
            console.error("RPC loadInitialData error:", e);
        }
    }
    
    // Fallback: Apply active profile config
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
    // Warn before unload if unsaved changes
    window.addEventListener('beforeunload', (e) => {
        if (store.get('hasUnsavedChanges')) {
            e.preventDefault();
            e.returnValue = '';
        }
    });

    // Auto-save profiles and schedules on change
    store.subscribe('profiles', (profiles) => {
        save(KEYS.PROFILES, profiles);
    });
    store.subscribe('schedules', (schedules) => {
        save(KEYS.SCHEDULES, schedules);
    });
    store.subscribe('settings', (settings) => {
        save(KEYS.SETTINGS, settings);
    });
    store.subscribe('security', (security) => {
        save(KEYS.SECURITY, security);
    });
}

/**
 * Handle apply changes action
 */
async function handleApplyChanges() {
    events.emit(EVENTS.APPLY_CHANGES);

    // The Apply button's spinner/disabled state is rendered declaratively
    // by app.ts from the isLoading/hasUnsavedChanges store keys — do not
    // touch its DOM here, or it fights Lit's next re-render.
    store.set('isLoading', true);

    let applySuccess = true;
    let applyError = '';

    try {
        if (window.rpc) {
            // Save state to configuration on the Bun process side
            await window.rpc.request('saveConfig', {
                enabled: true,
                hostsEnabled: store.get('hostsEnabled'),
                enabledExtensions: store.get('enabledExtensions') || [],
                dnsMode: store.get('dnsMode'),
                dnsProvider: store.get('dnsProvider'),
                customDns: store.get('customDns') || { primary: '', secondary: '' },
                whitelist: store.get('whitelist') || [],
                schedulesEnabled: store.get('schedulesEnabled') || false,
                schedules: store.get('schedules') || [],
                backupBeforeChanges: store.get('backupBeforeChanges') !== false
            });
            
            // Perform actual hosts file and network setup modification
            const result = await window.rpc.request('applyConfig', undefined);
            applySuccess = result.success;
            applyError = result.error || 'Could not apply hosts rules.';
        }
    } catch (e) {
        console.error("RPC handleApplyChanges error:", e);
        applySuccess = false;
        applyError = 'Failed to apply changes via system bridge.';
    } finally {
        store.set('isLoading', false);
        store.set('hasUnsavedChanges', false);
        
        // Refresh logs and lastUpdate from SQLite database via RPC or fallback
        if (window.rpc) {
            try {
                const dbLogs = await window.rpc.request('getLogs', undefined);
                if (dbLogs) {
                    store.set('logs', dbLogs);
                }
                const freshConfig = await window.rpc.request('getConfig', undefined);
                if (freshConfig) {
                    store.set('lastUpdate', freshConfig.lastUpdate);
                }
            } catch (err) {
                console.error("Failed to load logs after apply:", err);
            }
        } else {
            const logs = [...store.get('logs')];
            logs.unshift({
                id: Date.now(),
                timestamp: new Date().toISOString(),
                type: applySuccess ? 'applied' : 'error',
                message: applySuccess ? 'Configuration changes applied' : `Failed to apply changes: ${applyError}`,
                user: 'Administrator'
            });
            store.set('logs', logs.slice(0, 50));
        }
        
        // Save to local storage cache
        save(KEYS.STATE, {
            hostsEnabled: store.get('hostsEnabled'),
            enabledExtensions: store.get('enabledExtensions'),
            dnsMode: store.get('dnsMode'),
            dnsProvider: store.get('dnsProvider')
        });

        if (applySuccess) {
            toast.success('Changes applied successfully');
        } else {
            toast.error(applyError);
        }
    }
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

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

export { init, store, handleApplyChanges, handleDiscardChanges };
