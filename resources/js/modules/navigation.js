/**
 * Navigation Module
 * Handles sidebar navigation and view switching
 */

import { $, $$ } from '../utils/dom.js';
import store from './state.js';
import { events, EVENTS } from '../utils/events.js';

const VIEW_TITLES = {
    dashboard: { title: 'Dashboard', subtitle: 'System overview and quick controls' },
    hosts: { title: 'Hosts Blocking', subtitle: 'Block domains at the system level using Steven Black\'s unified hosts' },
    dns: { title: 'DNS Configuration', subtitle: 'Override your system DNS resolver' },
    whitelist: { title: 'Whitelist', subtitle: 'Manage allowed domains' },
    profiles: { title: 'Profiles', subtitle: 'Configuration presets for different use cases' },
    schedule: { title: 'Schedule', subtitle: 'Time-based automatic rules' },
    logs: { title: 'Activity Logs', subtitle: 'View all changes and events' },
    settings: { title: 'Settings', subtitle: 'Configure application preferences' },
    security: { title: 'Security', subtitle: 'Password protection and access control' }
};

/**
 * Initialize navigation
 */
export function initNavigation() {
    // Sidebar nav click handlers
    $$('.nav-item[data-view]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.dataset.view;
            navigateTo(view);
        });
    });
    
    // Sidebar toggle button
    const sidebarToggle = $('#sidebar-toggle');
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', toggleSidebar);
    }
    
    // Subscribe to view changes
    store.subscribe('currentView', (view) => {
        updateActiveNav(view);
        showView(view);
        updatePageTitle(view);
    });
    
    // Subscribe to sidebar state
    store.subscribe('sidebarCollapsed', (collapsed) => {
        updateSidebarState(collapsed);
    });
    
    // Initialize with current view
    const initialView = store.get('currentView');
    updateActiveNav(initialView);
    showView(initialView);
    updatePageTitle(initialView);
}

/**
 * Navigate to a view
 * @param {string} viewId - View ID
 */
export function navigateTo(viewId) {
    const currentView = store.get('currentView');
    
    if (currentView === viewId) return;
    
    // Check for unsaved changes
    if (store.get('hasUnsavedChanges')) {
        const confirmed = window.confirm('You have unsaved changes. Continue anyway?');
        if (!confirmed) return;
    }
    
    store.set('currentView', viewId);
    events.emit(EVENTS.VIEW_CHANGE, viewId);
}

/**
 * Toggle sidebar collapsed state
 */
export function toggleSidebar() {
    const collapsed = store.get('sidebarCollapsed');
    store.set('sidebarCollapsed', !collapsed);
    events.emit(EVENTS.SIDEBAR_TOGGLE, !collapsed);
}

/**
 * Update active nav item
 * @param {string} viewId - Active view ID
 */
function updateActiveNav(viewId) {
    $$('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === viewId);
    });
}

/**
 * Show the active view
 * @param {string} viewId - View ID to show
 */
function showView(viewId) {
    $$('.view').forEach(view => {
        const isActive = view.id === `view-${viewId}`;
        view.classList.toggle('active', isActive);
    });
}

/**
 * Update page title in topbar
 * @param {string} viewId - Current view ID
 */
function updatePageTitle(viewId) {
    const { title, subtitle } = VIEW_TITLES[viewId] || {};
    const titleEl = $('.page-title');
    const subtitleEl = $('.page-subtitle');
    
    if (titleEl && title) titleEl.textContent = title;
    if (subtitleEl && subtitle) subtitleEl.textContent = subtitle;
}

/**
 * Update sidebar collapsed state
 * @param {boolean} collapsed - Is collapsed
 */
function updateSidebarState(collapsed) {
    const sidebar = $('#sidebar');
    if (sidebar) {
        sidebar.classList.toggle('collapsed', collapsed);
    }
}

export default { initNavigation, navigateTo, toggleSidebar };
