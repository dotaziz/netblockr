/**
 * Hosts Module
 * Manages hosts blocking functionality
 */

import { $, $$ } from '../utils/dom.js';
import store from './state.js';
import { events, EVENTS } from '../utils/events.js';
import { HOSTS_CONFIG, getHostsUrl, getTotalDomains } from '../data/hosts.js';
import { formatNumber } from '../utils/format.js';
import { toast } from '../components/toast.js';

/**
 * Initialize hosts module
 */
export function initHosts() {
    // Master toggle
    const masterToggle = $('#hosts-master-toggle');
    if (masterToggle) {
        masterToggle.checked = store.get('hostsEnabled');
        masterToggle.addEventListener('change', (e) => {
            toggleHostsBlocking(e.target.checked);
        });
    }
    
    // Extension checkboxes
    $$('.extension-card input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            toggleExtension(e.target.value, e.target.checked);
        });
    });
    
    // Preset buttons
    $$('.preset-buttons button[data-preset]').forEach(btn => {
        btn.addEventListener('click', () => {
            applyPreset(btn.dataset.preset);
        });
    });
    
    // Subscribe to state changes
    store.subscribe('hostsEnabled', updateHostsUI);
    store.subscribe('enabledExtensions', updateExtensionsUI);
    
    // Initialize UI
    updateHostsUI(store.get('hostsEnabled'));
    updateExtensionsUI(store.get('enabledExtensions'));
    updateSummary();
}

/**
 * Toggle hosts blocking on/off
 * @param {boolean} enabled - Enable state
 */
export function toggleHostsBlocking(enabled) {
    store.set('hostsEnabled', enabled);
    store.set('hasUnsavedChanges', true);
    
    events.emit(EVENTS.HOSTS_TOGGLE, enabled);
    updateSummary();
    
    toast[enabled ? 'success' : 'info'](
        enabled ? 'Hosts blocking enabled' : 'Hosts blocking disabled'
    );
}

/**
 * Toggle an extension
 * @param {string} extensionId - Extension ID
 * @param {boolean} enabled - Enable state
 */
export function toggleExtension(extensionId, enabled) {
    const current = [...store.get('enabledExtensions')];
    
    if (enabled && !current.includes(extensionId)) {
        current.push(extensionId);
    } else if (!enabled) {
        const index = current.indexOf(extensionId);
        if (index > -1) current.splice(index, 1);
    }
    
    store.set('enabledExtensions', current);
    store.set('hasUnsavedChanges', true);
    
    events.emit(EVENTS.HOSTS_EXTENSION_TOGGLE, { extensionId, enabled });
    updateSummary();
}

/**
 * Apply a preset configuration
 * @param {string} preset - Preset name
 */
export function applyPreset(preset) {
    let extensions = [];
    
    switch (preset) {
        case 'basic':
            extensions = [];
            break;
        case 'family':
            extensions = ['gambling', 'porn'];
            break;
        case 'maximum':
            extensions = ['fakenews', 'gambling', 'porn', 'social'];
            break;
        case 'reset':
            extensions = [];
            store.set('hostsEnabled', true);
            break;
    }
    
    store.set('enabledExtensions', extensions);
    store.set('hasUnsavedChanges', true);
    
    updateExtensionsUI(extensions);
    updateSummary();
    
    toast.success(`Applied "${preset}" preset`);
}

/**
 * Update hosts toggle UI
 * @param {boolean} enabled - Enabled state
 */
function updateHostsUI(enabled) {
    const toggle = $('#hosts-master-toggle');
    if (toggle) toggle.checked = enabled;
    
    // Disable/enable extension selection
    $$('.extension-card').forEach(card => {
        const input = card.querySelector('input');
        if (input) input.disabled = !enabled;
        card.style.opacity = enabled ? '1' : '0.5';
        card.style.pointerEvents = enabled ? 'auto' : 'none';
    });
    
    // Update preset buttons
    $$('.preset-buttons button').forEach(btn => {
        btn.disabled = !enabled;
    });
}

/**
 * Update extension checkboxes
 * @param {string[]} extensions - Enabled extensions
 */
function updateExtensionsUI(extensions) {
    $$('.extension-card input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = extensions.includes(checkbox.value);
    });
}

/**
 * Update the summary panel
 */
function updateSummary() {
    const extensions = store.get('enabledExtensions');
    const hostsEnabled = store.get('hostsEnabled');
    
    const totalDomains = hostsEnabled ? getTotalDomains(extensions) : 0;
    const url = hostsEnabled ? getHostsUrl(extensions) : 'N/A';
    
    // Update summary display
    const countEl = $('#summary-count');
    const urlEl = $('#summary-url');
    const activeEl = $('#summary-active');
    
    if (countEl) {
        countEl.classList.add('updating');
        countEl.textContent = `~${formatNumber(totalDomains)}`;
        setTimeout(() => countEl.classList.remove('updating'), 300);
    }
    
    if (urlEl) {
        urlEl.textContent = url;
    }
    
    if (activeEl) {
        const activeText = hostsEnabled
            ? extensions.length > 0
                ? `Unified + ${extensions.map(e => HOSTS_CONFIG.extensions[e]?.name || e).join(' + ')}`
                : 'Unified (Base only)'
            : 'Disabled';
        activeEl.textContent = activeText;
    }
}

/**
 * Get current hosts state
 * @returns {object}
 */
export function getHostsState() {
    return {
        enabled: store.get('hostsEnabled'),
        extensions: store.get('enabledExtensions'),
        totalDomains: getTotalDomains(store.get('enabledExtensions')),
        url: getHostsUrl(store.get('enabledExtensions'))
    };
}

export default { initHosts, toggleHostsBlocking, toggleExtension, applyPreset, getHostsState };
