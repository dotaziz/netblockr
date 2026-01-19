/**
 * DNS Module
 * Manages DNS configuration
 */

import { $, $$ } from '../utils/dom.js';
import store from './state.js';
import { events, EVENTS } from '../utils/events.js';
import { DNS_PROVIDERS, getProvider } from '../data/dns.js';
import { toast } from '../components/toast.js';

/**
 * Initialize DNS module
 */
export function initDns() {
    // Mode radio buttons
    $$('input[name="dns-mode"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            setDnsMode(e.target.value);
        });
    });
    
    // Provider radio buttons
    $$('.provider-card input[type="radio"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            setDnsProvider(e.target.value);
        });
    });
    
    // Custom DNS inputs
    const customPrimary = $('#custom-dns-primary');
    const customSecondary = $('#custom-dns-secondary');
    
    if (customPrimary) {
        customPrimary.addEventListener('input', (e) => {
            updateCustomDns('primary', e.target.value);
        });
    }
    
    if (customSecondary) {
        customSecondary.addEventListener('input', (e) => {
            updateCustomDns('secondary', e.target.value);
        });
    }
    
    // Flush toggle
    const flushToggle = $('#flush-dns-toggle');
    if (flushToggle) {
        flushToggle.checked = store.get('flushDnsOnChange');
        flushToggle.addEventListener('change', (e) => {
            store.set('flushDnsOnChange', e.target.checked);
        });
    }
    
    // Subscribe to state
    store.subscribe('dnsMode', updateDnsModeUI);
    store.subscribe('dnsProvider', updateDnsProviderUI);
    
    // Initialize UI
    updateDnsModeUI(store.get('dnsMode'));
    updateDnsProviderUI(store.get('dnsProvider'));
}

/**
 * Set DNS mode
 * @param {string} mode - 'system' | 'custom'
 */
export function setDnsMode(mode) {
    store.set('dnsMode', mode);
    store.set('hasUnsavedChanges', true);
    
    events.emit(EVENTS.DNS_MODE_CHANGE, mode);
    
    toast.info(mode === 'system' ? 'Using system DNS' : 'Using custom DNS');
}

/**
 * Set DNS provider
 * @param {string} providerId - Provider ID
 */
export function setDnsProvider(providerId) {
    store.set('dnsProvider', providerId);
    store.set('hasUnsavedChanges', true);
    
    const provider = getProvider(providerId);
    events.emit(EVENTS.DNS_PROVIDER_CHANGE, provider);
    
    if (provider && provider.name !== 'Custom') {
        toast.success(`DNS set to ${provider.name}`);
    }
}

/**
 * Update custom DNS values
 * @param {string} field - 'primary' | 'secondary'
 * @param {string} value - IP address
 */
function updateCustomDns(field, value) {
    const current = store.get('customDns');
    store.set('customDns', { ...current, [field]: value });
    store.set('hasUnsavedChanges', true);
}

/**
 * Update DNS mode UI
 * @param {string} mode - Current mode
 */
function updateDnsModeUI(mode) {
    $$('input[name="dns-mode"]').forEach(radio => {
        radio.checked = radio.value === mode;
    });
    
    // Show/hide provider section
    const providerSection = $('.provider-grid')?.closest('.subsection');
    if (providerSection) {
        providerSection.style.display = mode === 'system' ? 'none' : '';
    }
}

/**
 * Update DNS provider UI
 * @param {string} providerId - Current provider
 */
function updateDnsProviderUI(providerId) {
    $$('.provider-card input[type="radio"]').forEach(radio => {
        radio.checked = radio.value === providerId;
    });
    
    // Update custom inputs visibility
    const customInputs = $('.custom-inputs');
    if (customInputs) {
        customInputs.style.display = providerId === 'custom' ? '' : 'none';
    }
    
    // Update dashboard display
    updateDashboardDns(providerId);
}

/**
 * Update DNS display in dashboard
 * @param {string} providerId - Provider ID
 */
function updateDashboardDns(providerId) {
    const dnsDisplay = $('.dns-display');
    if (!dnsDisplay) return;
    
    const mode = store.get('dnsMode');
    if (mode === 'system') {
        dnsDisplay.innerHTML = `<span class="dns-primary">System Default</span>`;
        return;
    }
    
    const provider = getProvider(providerId);
    if (provider && provider.primary) {
        dnsDisplay.innerHTML = `
            <span class="dns-primary">${provider.primary}</span>
            ${provider.secondary ? `<span class="dns-secondary">${provider.secondary}</span>` : ''}
        `;
    } else if (providerId === 'custom') {
        const customDns = store.get('customDns');
        dnsDisplay.innerHTML = `
            <span class="dns-primary">${customDns.primary || 'Not set'}</span>
            ${customDns.secondary ? `<span class="dns-secondary">${customDns.secondary}</span>` : ''}
        `;
    }
}

/**
 * Get current DNS state
 * @returns {object}
 */
export function getDnsState() {
    const mode = store.get('dnsMode');
    const providerId = store.get('dnsProvider');
    const customDns = store.get('customDns');
    
    if (mode === 'system') {
        return { mode, provider: null, primary: null, secondary: null };
    }
    
    if (providerId === 'custom') {
        return { mode, provider: 'custom', ...customDns };
    }
    
    const provider = getProvider(providerId);
    return {
        mode,
        provider: providerId,
        primary: provider?.primary,
        secondary: provider?.secondary
    };
}

export default { initDns, setDnsMode, setDnsProvider, getDnsState };
