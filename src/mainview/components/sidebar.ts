import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';

export class NetblockrSidebar extends BaseComponent {
  static properties = {
    currentView: { type: String },
    sidebarCollapsed: { type: Boolean }
  };

  declare currentView: string;
  declare sidebarCollapsed: boolean;

  constructor() {
    super();
    this.currentView = store.get('currentView') || 'dashboard';
    this.sidebarCollapsed = store.get('sidebarCollapsed') || false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('currentView');
    this.subscribeKey('sidebarCollapsed');
  }

  render() {
    const currentView = this.currentView;
    const sidebarCollapsed = this.sidebarCollapsed;

    const sections = [
      {
        title: 'Control',
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: html`
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
            </svg>
          `},
          { id: 'hosts', label: 'Hosts Blocking', icon: html`
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          `},
          { id: 'dns', label: 'DNS Configuration', icon: html`
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
          `},
          { id: 'whitelist', label: 'Whitelist', icon: html`
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          `}
        ]
      },
      {
        title: 'Management',
        items: [
          { id: 'profiles', label: 'Profiles', icon: html`
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          `},
          { id: 'schedule', label: 'Schedule', icon: html`
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          `},
          { id: 'logs', label: 'Activity Logs', icon: html`
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <line x1="10" y1="9" x2="8" y2="9" />
            </svg>
          `}
        ]
      },
      {
        title: 'System',
        items: [
          { id: 'settings', label: 'Settings', icon: html`
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          `},
          { id: 'security', label: 'Security', icon: html`
            <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          `}
        ]
      }
    ];

    return html`
      <aside class="sidebar ${sidebarCollapsed ? 'collapsed' : ''}" id="sidebar">
        <div class="sidebar-header">
          <div class="logo">
            <img src="icons/logo.svg" class="logo-icon" alt="NetBlockr Logo" />
            <div class="logo-text">
              <span class="logo-name">NetBlockr</span>
              <span class="logo-version">v1.0.0</span>
            </div>
          </div>
        </div>

        <nav class="sidebar-nav">
          ${sections.map(sec => html`
            <div class="nav-section">
              <span class="nav-section-title">${sec.title}</span>
              ${sec.items.map(item => html`
                <a href="#" 
                   class="nav-item ${currentView === item.id ? 'active' : ''}" 
                   @click="${(e: Event) => { e.preventDefault(); store.set('currentView', item.id); }}"
                   data-view="${item.id}" 
                   data-tooltip="${item.label}">
                  ${item.icon}
                  <span>${item.label}</span>
                </a>
              `)}
            </div>
          `)}
        </nav>

        <div class="sidebar-footer">
          <div class="admin-badge">
            <svg class="admin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <div class="admin-info">
              <span class="admin-label">Protection Mode</span>
              <span class="admin-status">Admin Active</span>
            </div>
          </div>
          <button class="sidebar-toggle" id="sidebar-toggle" title="Toggle Sidebar" @click="${this.toggleSidebar}">
            <svg class="sidebar-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>
      </aside>
    `;
  }

  toggleSidebar() {
    const isCollapsed = store.get('sidebarCollapsed') || false;
    store.set('sidebarCollapsed', !isCollapsed);
  }
}
customElements.define('netblockr-sidebar', NetblockrSidebar);
