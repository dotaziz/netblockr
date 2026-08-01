import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';

const viewTitles: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'System overview and quick controls' },
  hosts: { title: 'Hosts Blocking', subtitle: 'Manage domain blocklists and filters' },
  dns: { title: 'DNS Configuration', subtitle: 'Configure custom DNS and override system resolver' },
  whitelist: { title: 'Whitelist', subtitle: 'Manage allowed domains that bypass blocklists' },
  profiles: { title: 'Profiles', subtitle: 'Manage and switch between protection profiles' },
  schedule: { title: 'Schedule', subtitle: 'Configure time-based blocking schedules' },
  logs: { title: 'Activity Logs', subtitle: 'Monitor recent actions and system events' },
  settings: { title: 'Settings', subtitle: 'Configure application preferences' },
  security: { title: 'Security', subtitle: 'Manage password protection and locks' },
};

export class NetblockrTopbar extends BaseComponent {
  static properties = {
    osName: { type: String },
    currentView: { type: String }
  };

  declare osName: string;
  declare currentView: string;

  constructor() {
    super();
    this.osName = 'Linux';
    this.currentView = store.get('currentView') || 'dashboard';
  }

  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('currentView');
    this.subscribeKey('isLocked');

    if (window.rpc) {
      window.rpc.request('getSystemInfo', undefined).then(sysInfo => {
        let name = sysInfo.platform || 'Unknown';
        if (name.toLowerCase().includes('linux')) this.osName = 'Linux';
        else if (name.toLowerCase().includes('darwin') || name.toLowerCase().includes('mac')) this.osName = 'macOS';
        else if (name.toLowerCase().includes('win')) this.osName = 'Windows';
        this.requestUpdate();
      });
    }
  }

  render() {
    const currentView = store.get('currentView') || 'dashboard';
    const isLocked = store.get('isLocked');
    const viewInfo = viewTitles[currentView] || { title: 'Dashboard', subtitle: '' };

    return html`
      <header class="topbar">
        <div class="topbar-left">
          <h1 class="page-title">${viewInfo.title}</h1>
          <span class="page-subtitle">${viewInfo.subtitle}</span>
        </div>
        <div class="topbar-right">
          <div class="system-info">
            <span class="os-badge">
              <svg class="os-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                <line x1="8" y1="21" x2="16" y2="21" />
                <line x1="12" y1="17" x2="12" y2="21" />
              </svg>
              ${this.osName}
            </span>
          </div>
          <button class="btn-icon" title="Notifications">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span class="notification-dot"></span>
          </button>
          <button class="btn-icon btn-lock ${isLocked ? 'active' : ''}" 
                  title="${isLocked ? 'Unlock Application' : 'Lock Application'}"
                  @click="${() => store.set('isLocked', !isLocked)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </button>
        </div>
      </header>
    `;
  }
}
customElements.define('netblockr-topbar', NetblockrTopbar);
