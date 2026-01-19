/**
 * Dashboard Module
 * Quick controls and overview
 */

import { $, $$ } from '../utils/dom.js';
import store from './state.js';
import { events, EVENTS } from '../utils/events.js';
import { formatNumber, formatRelativeTime } from '../utils/format.js';
import { getTotalDomains } from '../data/hosts.js';
import { getProvider } from '../data/dns.js';

/**
 * Initialize dashboard
 */
export function initDashboard() {
    // Quick control toggles
    setupQuickControls();
    
    // Subscribe to state changes
    store.subscribe('hostsEnabled', updateDashboardStatus);
    store.subscribe('enabledExtensions', updateDashboardStatus);
    store.subscribe('dnsProvider', updateDashboardStatus);
    store.subscribe('dnsMode', updateDashboardStatus);
    store.subscribe('activeProfileId', updateDashboardStatus);
    store.subscribe('logs', renderRecentActivity);
    
    // Initial render
    updateDashboardStatus();
    renderRecentActivity();
}

/**
 * Setup quick control handlers
 */
function setupQuickControls() {
    // Hosts quick toggle (in dashboard control cards)
    document.addEventListener('toggle:change', (e) => {
        const { id, checked } = e.detail;
        
        if (id === 'hosts-quick-toggle') {
            store.set('hostsEnabled', checked);
            store.set('hasUnsavedChanges', true);
            events.emit(EVENTS.HOSTS_TOGGLE, checked);
        }
        
        if (id === 'dns-quick-toggle') {
            store.set('dnsMode', checked ? 'custom' : 'system');
            store.set('hasUnsavedChanges', true);
            events.emit(EVENTS.DNS_MODE_CHANGE, checked ? 'custom' : 'system');
        }
        
        if (id === 'schedule-quick-toggle') {
            store.set('schedulesEnabled', checked);
            events.emit(EVENTS.SCHEDULE_TOGGLE, checked);
        }
    });
}

/**
 * Update dashboard status cards
 */
function updateDashboardStatus() {
    const hostsEnabled = store.get('hostsEnabled');
    const extensions = store.get('enabledExtensions');
    const dnsProvider = store.get('dnsProvider');
    const dnsMode = store.get('dnsMode');
    const profiles = store.get('profiles');
    const activeProfileId = store.get('activeProfileId');
    
    // Protection status indicator
    const protectionStatus = $('.status-card-primary .status-indicator');
    if (protectionStatus) {
        protectionStatus.className = `status-indicator ${hostsEnabled ? 'status-active' : 'status-neutral'}`;
        protectionStatus.innerHTML = `
            <span class="status-dot"></span>
            ${hostsEnabled ? 'Active' : 'Inactive'}
        `;
    }
    
    // Domain count
    const total = hostsEnabled ? getTotalDomains(extensions) : 0;
    const domainMetric = $('.status-card-primary .metric-value');
    if (domainMetric) {
        domainMetric.textContent = formatNumber(total);
    }
    
    // DNS status in card
    const dnsStatusIndicator = $$('.status-card')[1]?.querySelector('.status-indicator');
    if (dnsStatusIndicator) {
        const isCustom = dnsMode === 'custom';
        dnsStatusIndicator.className = `status-indicator ${isCustom ? 'status-active' : 'status-neutral'}`;
        dnsStatusIndicator.innerHTML = `
            <span class="status-dot"></span>
            ${isCustom ? 'Custom' : 'System'}
        `;
    }
    
    // DNS display
    const dnsDisplay = $$('.status-card')[1]?.querySelector('.dns-display');
    if (dnsDisplay) {
        if (dnsMode === 'system') {
            dnsDisplay.innerHTML = `<span class="dns-primary">System Default</span>`;
        } else {
            const provider = getProvider(dnsProvider);
            if (provider?.primary) {
                dnsDisplay.innerHTML = `
                    <span class="dns-primary">${provider.primary}</span>
                    <span class="dns-secondary">${provider.secondary || ''}</span>
                `;
            }
        }
    }
    
    // Profile card
    const activeProfile = profiles?.find(p => p.id === activeProfileId);
    if (activeProfile) {
        const profileName = $$('.status-card')[2]?.querySelector('.profile-name');
        const profileDesc = $$('.status-card')[2]?.querySelector('.profile-desc');
        if (profileName) profileName.textContent = activeProfile.name;
        if (profileDesc) profileDesc.textContent = activeProfile.description;
    }
    
    // Update extension tags in control cards
    updateExtensionTags(extensions);
}

/**
 * Update extension tag states
 * @param {string[]} enabledExtensions - Enabled extension IDs
 */
function updateExtensionTags(enabledExtensions) {
    $$('.control-tags .tag').forEach(tag => {
        const ext = tag.dataset.extension;
        if (ext) {
            tag.classList.toggle('tag-active', enabledExtensions.includes(ext));
        }
    });
}

/**
 * Render recent activity list
 */
function renderRecentActivity() {
    const logs = store.get('logs')?.slice(0, 5) || [];
    const container = $('.activity-list');
    
    if (!container) return;
    
    container.innerHTML = logs.map((log, index) => `
        <div class="activity-item" style="animation-delay: ${index * 50}ms">
            <div class="activity-icon activity-icon-${getLogIconType(log.type)}">
                ${getLogIcon(log.type)}
            </div>
            <div class="activity-content">
                <span class="activity-text">${log.message}</span>
                <span class="activity-time">${formatRelativeTime(log.timestamp)}</span>
            </div>
        </div>
    `).join('');
}

/**
 * Get log icon type for styling
 * @param {string} type - Log type
 * @returns {string}
 */
function getLogIconType(type) {
    const map = {
        applied: 'success',
        changed: 'info',
        whitelist: 'warning',
        profile: 'info',
        update: 'success',
        schedule: 'info',
        error: 'warning'
    };
    return map[type] || 'info';
}

/**
 * Get log icon SVG
 * @param {string} type - Log type
 * @returns {string}
 */
function getLogIcon(type) {
    const icons = {
        applied: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`,
        changed: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`,
        whitelist: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>`,
        profile: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
        update: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
        schedule: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
        error: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
    };
    return icons[type] || icons.changed;
}

export default { initDashboard, updateDashboardStatus, renderRecentActivity };
