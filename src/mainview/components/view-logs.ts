import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';
import { formatDate } from '../../../resources/js/utils/format.js';

export class ViewLogs extends BaseComponent {
  static properties = {
    filterType: { type: String },
    timeRange: { type: String }
  };

  declare filterType: string;
  declare timeRange: string;

  constructor() {
    super();
    this.filterType = 'all';
    this.timeRange = 'all';
  }

  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('logs');
  }

  render() {
    const logs = store.get('logs') || [];
    const filteredLogs = this.applyFilters(logs);

    return html`
      <section class="view view-logs active" id="view-logs">
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">Activity Logs</h2>
            <p class="section-description">View all changes and events in NetBlockr.</p>
          </div>

          <!-- Filters -->
          <div class="card">
            <div class="filter-row">
              <div class="filter-group">
                <label class="filter-label">Filter by type</label>
                <select class="select" .value="${this.filterType}" @change="${this.handleFilterTypeChange}">
                  <option value="all">All events</option>
                  <option value="applied">Configuration changes</option>
                  <option value="profile">Profile switches</option>
                  <option value="update">Blocklist updates</option>
                  <option value="whitelist">Whitelist events</option>
                  <option value="error">Errors</option>
                </select>
              </div>
              <div class="filter-group">
                <label class="filter-label">Time range</label>
                <select class="select" .value="${this.timeRange}" @change="${this.handleTimeRangeChange}">
                  <option value="all">All time</option>
                  <option value="24h">Last 24 hours</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>
              </div>
              <button class="btn btn-ghost" @click="${this.exportLogs}">Export Logs</button>
            </div>
          </div>

          <!-- Logs Table -->
          <div class="table-container">
            <table class="table table-logs">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Event</th>
                  <th>Details</th>
                  <th>User</th>
                </tr>
              </thead>
              <tbody>
                ${filteredLogs.length === 0
                  ? html`
                      <tr>
                        <td colspan="4" style="text-align: center; color: var(--text-tertiary);">No activity logs match the filters</td>
                      </tr>
                    `
                  : filteredLogs.map((log: any) => html`
                      <tr>
                        <td class="mono">${formatDate(log.timestamp)}</td>
                        <td>
                          <span class="log-type log-type-${this.getLogTypeClass(log.type)}">
                            ${log.type.toUpperCase()}
                          </span>
                        </td>
                        <td>${log.message}</td>
                        <td>${log.user || 'System'}</td>
                      </tr>
                    `)}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  handleFilterTypeChange(e: Event) {
    this.filterType = (e.target as HTMLSelectElement).value;
    this.requestUpdate();
  }

  handleTimeRangeChange(e: Event) {
    this.timeRange = (e.target as HTMLSelectElement).value;
    this.requestUpdate();
  }

  getLogTypeClass(type: string) {
    const map: Record<string, string> = {
      applied: 'success',
      changed: 'info',
      whitelist: 'warning',
      profile: 'neutral',
      update: 'success',
      schedule: 'info',
      error: 'danger'
    };
    return map[type] || 'neutral';
  }

  applyFilters(logs: any[]) {
    return logs.filter((log: any) => {
      // Type Filter
      if (this.filterType !== 'all' && log.type !== this.filterType) {
        return false;
      }

      // Time Range Filter
      if (this.timeRange !== 'all') {
        const logTime = new Date(log.timestamp).getTime();
        const now = Date.now();
        const diffMs = now - logTime;

        if (this.timeRange === '24h' && diffMs > 24 * 60 * 60 * 1000) return false;
        if (this.timeRange === '7d' && diffMs > 7 * 24 * 60 * 60 * 1000) return false;
        if (this.timeRange === '30d' && diffMs > 30 * 24 * 60 * 60 * 1000) return false;
      }

      return true;
    });
  }

  async exportLogs() {
    const { toast } = await import('../../../resources/js/components/toast.js');

    const logs = this.applyFilters(store.get('logs') || []);
    if (logs.length === 0) {
      toast.warning('No logs match the current filters.');
      return;
    }

    const escapeCsv = (value: string) => `"${String(value).replace(/"/g, '""')}"`;
    const header = ['Time', 'Type', 'Details', 'User'];
    const rows = logs.map((log: any) => [
      formatDate(log.timestamp),
      log.type,
      log.message,
      log.user || 'System',
    ]);
    const csv = [header, ...rows].map(row => row.map(escapeCsv).join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `netblockr-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    toast.success(`Exported ${logs.length} log entr${logs.length === 1 ? 'y' : 'ies'}.`);
  }
}
customElements.define('view-logs', ViewLogs);
