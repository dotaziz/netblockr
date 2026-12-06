import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';
import { formatNumber, formatRelativeTime } from '../../../resources/js/utils/format.js';
import { getTotalDomains } from '../../../resources/js/data/hosts.js';
import { getProvider } from '../../../resources/js/data/dns.js';
import type { LogEntry } from '../../shared/rpc';

type DnsProvider = { name: string; primary: string | null; secondary: string | null };

export class ViewDashboard extends BaseComponent {
  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('hostsEnabled');
    this.subscribeKey('enabledExtensions');
    this.subscribeKey('dnsProvider');
    this.subscribeKey('dnsMode');
    this.subscribeKey('profiles');
    this.subscribeKey('activeProfileId');
    this.subscribeKey('logs');
    this.subscribeKey('lastUpdate');
  }

  render() {
    const hostsEnabled = store.get('hostsEnabled');
    const extensions = store.get('enabledExtensions') || [];
    const dnsProvider = store.get('dnsProvider');
    const dnsMode = store.get('dnsMode');
    const profiles = store.get('profiles') || [];
    const activeProfileId = store.get('activeProfileId');
    const logs = store.get('logs')?.slice(0, 5) || [];
    const lastUpdate = store.get('lastUpdate');
    const updateTimeStr = lastUpdate ? formatRelativeTime(lastUpdate) : 'Just now';

    const activeProfile = profiles.find((p: { id: string }) => p.id === activeProfileId) || {
      name: 'Default',
      description: 'Standard protection'
    };

    const totalDomains = hostsEnabled ? getTotalDomains(extensions) : 0;
    const isDnsCustom = dnsMode === 'custom';
    const dnsInfo = getProvider(dnsProvider) as DnsProvider | undefined;

    return html`
      <section class="view view-dashboard active" id="view-dashboard">
        <!-- Status Cards -->
        <div class="status-grid">
          <div class="status-card status-card-primary">
            <div class="status-card-header">
              <span class="status-card-title">Protection Status</span>
              <span class="status-indicator ${hostsEnabled ? 'status-active' : 'status-neutral'}">
                <span class="status-dot"></span>
                ${hostsEnabled ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div class="status-card-body">
              <div class="status-metric">
                <span class="metric-value">${extensions.length}</span>
                <span class="metric-label">Active extensions</span>
              </div>
              <div class="status-metric">
                <span class="metric-value">${formatNumber(totalDomains)}</span>
                <span class="metric-label">Domains blocked</span>
              </div>
            </div>
          </div>

          <div class="status-card">
            <div class="status-card-header">
              <span class="status-card-title">DNS Override</span>
              <span class="status-indicator ${isDnsCustom ? 'status-active' : 'status-neutral'}">
                <span class="status-dot"></span>
                ${isDnsCustom ? 'Custom' : 'System'}
              </span>
            </div>
            <div class="status-card-body">
              <div class="dns-display">
                ${isDnsCustom && dnsInfo
                  ? html`
                      <span class="dns-primary">${dnsInfo.primary}</span>
                      <span class="dns-secondary">${dnsInfo.secondary || ''}</span>
                    `
                  : html`<span class="dns-primary">System Default</span>`}
              </div>
            </div>
          </div>

          <div class="status-card">
            <div class="status-card-header">
              <span class="status-card-title">Active Profile</span>
              <span class="status-indicator status-neutral">
                <span class="status-dot"></span>
                Active
              </span>
            </div>
            <div class="status-card-body">
              <div class="profile-display">
                <span class="profile-name">${activeProfile.name}</span>
                <span class="profile-desc">${activeProfile.description}</span>
              </div>
            </div>
          </div>

          <div class="status-card">
            <div class="status-card-header">
              <span class="status-card-title">Last Updated</span>
            </div>
            <div class="status-card-body">
              <div class="update-display">
                <span class="update-time">${updateTimeStr}</span>
                <button class="btn btn-small btn-ghost" @click="${this.handleUpdateNow}">Update Now</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Controls -->
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">Quick Controls</h2>
            <p class="section-description">Toggle protection features without navigating away</p>
          </div>

          <div class="quick-controls">
            <div class="control-card">
              <div class="control-header">
                <div class="control-info">
                  <span class="control-title">Hosts Blocking</span>
                  <span class="control-desc">Block domains via hosts file</span>
                </div>
                <label class="toggle">
                  <input type="checkbox" .checked="${hostsEnabled}" @change="${this.toggleHosts}">
                  <span class="toggle-track">
                    <span class="toggle-knob"></span>
                  </span>
                </label>
              </div>
              <div class="control-tags">
                <span class="tag ${extensions.includes('porn') ? 'tag-active' : ''}">Porn</span>
                <span class="tag ${extensions.includes('gambling') ? 'tag-active' : ''}">Gambling</span>
                <span class="tag ${extensions.includes('fakenews') ? 'tag-active' : ''}">Fakenews</span>
                <span class="tag ${extensions.includes('social') ? 'tag-active' : ''}">Social</span>
              </div>
            </div>

            <div class="control-card">
              <div class="control-header">
                <div class="control-info">
                  <span class="control-title">DNS Override</span>
                  <span class="control-desc">Use custom DNS servers</span>
                </div>
                <label class="toggle">
                  <input type="checkbox" .checked="${isDnsCustom}" @change="${this.toggleDns}">
                  <span class="toggle-track">
                    <span class="toggle-knob"></span>
                  </span>
                </label>
              </div>
              <div class="control-detail">
                <span class="detail-label">Current:</span>
                <span class="detail-value mono">${isDnsCustom ? (dnsInfo?.name || 'Custom') : 'System Default'}</span>
              </div>
            </div>

            <div class="control-card">
              <div class="control-header">
                <div class="control-info">
                  <span class="control-title">Scheduled Blocking</span>
                  <span class="control-desc">Time-based rules</span>
                </div>
                <label class="toggle">
                  <input type="checkbox" .checked="${store.get('schedulesEnabled') || false}" @change="${this.toggleSchedule}">
                  <span class="toggle-track">
                    <span class="toggle-knob"></span>
                  </span>
                </label>
              </div>
              <div class="control-detail">
                <span class="detail-label">Status:</span>
                <span class="detail-value">${store.get('schedulesEnabled') ? 'Schedules Active' : 'No active schedules'}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Recent Activity -->
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">Recent Activity</h2>
            <a href="#" class="link" @click="${(e: Event) => { e.preventDefault(); store.set('currentView', 'logs'); }}">View all</a>
          </div>

          <div class="activity-list">
            ${logs.length === 0
              ? html`
                  <div class="empty-state">
                    <p>No recent activity logs available</p>
                  </div>
                `
              : logs.map((log: LogEntry, index: number) => html`
                  <div class="activity-item" style="animation-delay: ${index * 50}ms">
                    <div class="activity-icon activity-icon-${this.getLogIconType(log.type)}">
                      ${this.getLogIcon(log.type)}
                    </div>
                    <div class="activity-content">
                      <span class="activity-text">${log.message}</span>
                      <span class="activity-time">${formatRelativeTime(log.timestamp)}</span>
                    </div>
                  </div>
                `)}
          </div>
        </div>
      </section>
    `;
  }

  async handleUpdateNow() {
    const { toast } = await import('../../../resources/js/components/toast.js');

    if (!window.rpc) {
      toast.error('Not connected to the backend.');
      return;
    }

    toast.info('Checking for blocklist updates...');
    try {
      const result = await window.rpc.request('applyConfig', undefined);
      if (result.success) {
        const [config, logs] = await Promise.all([
          window.rpc.request('getConfig', undefined),
          window.rpc.request('getLogs', undefined),
        ]);
        if (config) store.set('lastUpdate', config.lastUpdate);
        if (logs) store.set('logs', logs);
        toast.success('Blocklists are up to date!');
      } else {
        toast.error(result.error || 'Failed to update blocklists.');
      }
    } catch (e: any) {
      toast.error(`Failed to reach the backend: ${e?.message || e}`);
    }
  }

  toggleHosts(e: Event) {
    const checked = (e.target as HTMLInputElement).checked;
    store.set('hostsEnabled', checked);
    store.set('hasUnsavedChanges', true);
  }

  toggleDns(e: Event) {
    const checked = (e.target as HTMLInputElement).checked;
    store.set('dnsMode', checked ? 'custom' : 'system');
    store.set('hasUnsavedChanges', true);
  }

  toggleSchedule(e: Event) {
    const checked = (e.target as HTMLInputElement).checked;
    store.set('schedulesEnabled', checked);
  }

  getLogIconType(type: string) {
    const map: Record<string, string> = {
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

  getLogIcon(type: string) {
    switch (type) {
      case 'applied':
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`;
      case 'whitelist':
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>`;
      case 'profile':
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
      case 'update':
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`;
      case 'schedule':
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
      case 'error':
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
      default:
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`;
    }
  }
}
customElements.define('view-dashboard', ViewDashboard);
