import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';
import { formatDateTime } from '../../../resources/js/utils/format.js';

export class ViewSettings extends BaseComponent {
  static properties = {
    settings: { type: Object },
    lastUpdate: { type: String },
    backupBeforeChanges: { type: Boolean },
  };

  declare settings: Record<string, any>;
  declare lastUpdate: string | null;
  declare backupBeforeChanges: boolean;

  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('settings');
    this.subscribeKey('lastUpdate');
    this.subscribeKey('backupBeforeChanges');
  }

  render() {
    const settings = store.get('settings') || {};
    const lastUpdate = store.get('lastUpdate');
    const backupBeforeChanges = store.get('backupBeforeChanges') !== false;

    return html`
      <section class="view view-settings active" id="view-settings">
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">Settings</h2>
            <p class="section-description">Configure application behavior and preferences.</p>
          </div>

          <!-- General Settings -->
          <div class="settings-group">
            <h3 class="settings-group-title">General</h3>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Start with system</span>
                <span class="setting-desc">Launch NetBlockr when the computer starts (Linux only for now)</span>
              </div>
              <label class="toggle">
                <input type="checkbox"
                       .checked="${settings.startWithSystem}"
                       @change="${(e: Event) => this.toggleAutostart((e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Minimize to system tray</span>
                <span class="setting-desc">Keep running in background when window is closed</span>
              </div>
              <label class="toggle">
                <input type="checkbox"
                       .checked="${settings.minimizeToTray}"
                       @change="${(e: Event) => this.toggleSetting('minimizeToTray', (e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Show notifications</span>
                <span class="setting-desc">Display system notifications for important events</span>
              </div>
              <label class="toggle">
                <input type="checkbox"
                       .checked="${settings.showNotifications}"
                       @change="${(e: Event) => this.toggleSetting('showNotifications', (e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>
          </div>

          <!-- Updates -->
          <div class="settings-group">
            <h3 class="settings-group-title">Blocklist Updates</h3>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Auto-update blocklists</span>
                <span class="setting-desc">Automatically download latest blocklists</span>
              </div>
              <label class="toggle">
                <input type="checkbox"
                       .checked="${settings.autoUpdate}"
                       @change="${(e: Event) => this.toggleSetting('autoUpdate', (e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Update frequency</span>
                <span class="setting-desc">How often to check for blocklist updates</span>
              </div>
              <select class="select"
                      .value="${settings.updateFrequency || 'daily'}"
                      @change="${(e: Event) => this.updateSettingField('updateFrequency', (e.target as HTMLSelectElement).value)}">
                <option value="6h">Every 6 hours</option>
                <option value="12h">Every 12 hours</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Last updated</span>
                <span class="setting-desc">${lastUpdate ? formatDateTime(lastUpdate) : 'Never'}</span>
              </div>
              <button class="btn btn-ghost" @click="${this.updateNow}">Update Now</button>
            </div>
          </div>

          <!-- Backup & Restore -->
          <div class="settings-group">
            <h3 class="settings-group-title">Backup & Restore</h3>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Backup hosts file before changes</span>
                <span class="setting-desc">Create automatic backups before modifying hosts</span>
              </div>
              <label class="toggle">
                <input type="checkbox"
                       .checked="${backupBeforeChanges}"
                       @change="${(e: Event) => this.toggleBackup((e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Export configuration</span>
                <span class="setting-desc">Save all settings and profiles to a file</span>
              </div>
              <button class="btn btn-ghost" @click="${this.exportConfig}">Export</button>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Import configuration</span>
                <span class="setting-desc">Load settings and profiles from a file</span>
              </div>
              <button class="btn btn-ghost" @click="${this.importConfig}">Import</button>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Restore original hosts file</span>
                <span class="setting-desc">Remove all NetBlockr entries from hosts file</span>
              </div>
              <button class="btn btn-danger-ghost" @click="${this.restoreOriginal}">Restore Original</button>
            </div>
          </div>

          <!-- Advanced -->
          <div class="settings-group">
            <h3 class="settings-group-title">Advanced</h3>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Hosts file location</span>
                <span class="setting-desc mono">/etc/hosts</span>
              </div>
              <button class="btn btn-ghost" @click="${this.changeHostsLocation}">Change</button>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Preserve custom entries</span>
                <span class="setting-desc">Always on — NetBlockr only ever touches its own managed block, so entries you added yourself are never removed</span>
              </div>
              <label class="toggle">
                <input type="checkbox" checked disabled title="Always enabled: NetBlockr never touches entries it didn't add">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Debug logging</span>
                <span class="setting-desc">Enable verbose logging for troubleshooting</span>
              </div>
              <label class="toggle">
                <input type="checkbox"
                       .checked="${settings.debugLogging}"
                       @change="${(e: Event) => this.toggleSetting('debugLogging', (e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  toggleSetting(key: string, value: boolean) {
    const current = { ...(store.get('settings') || {}) };
    current[key] = value;
    store.set('settings', current);
    store.set('hasUnsavedChanges', true);
  }

  updateSettingField(key: string, value: string) {
    const current = { ...(store.get('settings') || {}) };
    current[key] = value;
    store.set('settings', current);
    store.set('hasUnsavedChanges', true);
  }

  toggleBackup(checked: boolean) {
    // A top-level store key (not nested under `settings`) so it actually
    // flows through saveConfig to the backend, which is what makes the
    // hosts-file backup real rather than a decorative preference.
    store.set('backupBeforeChanges', checked);
    store.set('hasUnsavedChanges', true);
  }

  async toggleAutostart(checked: boolean) {
    const { toast } = await import('../../../resources/js/components/toast.js');

    if (!window.rpc) {
      toast.error('Not connected to the backend.');
      this.requestUpdate();
      return;
    }

    try {
      const result = await window.rpc.request('setAutostart', { enabled: checked });
      if (result.success) {
        this.toggleSetting('startWithSystem', checked);
        toast.success(checked ? 'NetBlockr will now start on login.' : 'Removed from startup applications.');
      } else {
        toast.error(result.error || 'Could not update autostart.');
        this.requestUpdate();
      }
    } catch (e: any) {
      toast.error(`Failed to reach the backend: ${e?.message || e}`);
      this.requestUpdate();
    }
  }

  async updateNow() {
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
        toast.success('Blocklists updated!');
      } else {
        toast.error(result.error || 'Failed to update blocklists.');
      }
    } catch (e: any) {
      toast.error(`Failed to reach the backend: ${e?.message || e}`);
    }
  }

  async exportConfig() {
    const { toast } = await import('../../../resources/js/components/toast.js');

    let backendConfig: any = null;
    if (window.rpc) {
      try {
        backendConfig = await window.rpc.request('getConfig', undefined);
      } catch {
        // fall back to whatever's currently in the store below
      }
    }

    const bundle = {
      exportedAt: new Date().toISOString(),
      version: 1,
      config: backendConfig || {
        hostsEnabled: store.get('hostsEnabled'),
        enabledExtensions: store.get('enabledExtensions'),
        dnsMode: store.get('dnsMode'),
        dnsProvider: store.get('dnsProvider'),
        customDns: store.get('customDns'),
        whitelist: store.get('whitelist'),
        schedulesEnabled: store.get('schedulesEnabled'),
        schedules: store.get('schedules'),
        backupBeforeChanges: store.get('backupBeforeChanges'),
      },
      profiles: store.get('profiles') || [],
      settings: store.get('settings') || {},
      // Security settings are intentionally excluded from export — a
      // config file is the kind of thing that gets emailed around or
      // dropped in a shared folder, and it shouldn't carry the lock
      // password (hashed or not) along with it.
    };

    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `netblockr-config-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    toast.success('Configuration exported.');
  }

  importConfig() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;

      const { toast } = await import('../../../resources/js/components/toast.js');
      try {
        const text = await file.text();
        const bundle = JSON.parse(text);

        if (!bundle || typeof bundle !== 'object' || !bundle.config) {
          toast.error('That file doesn\'t look like a NetBlockr configuration export.');
          return;
        }

        store.update({
          hostsEnabled: bundle.config.hostsEnabled,
          enabledExtensions: bundle.config.enabledExtensions || [],
          dnsMode: bundle.config.dnsMode,
          dnsProvider: bundle.config.dnsProvider,
          customDns: bundle.config.customDns || { primary: '', secondary: '' },
          whitelist: bundle.config.whitelist || [],
          schedulesEnabled: bundle.config.schedulesEnabled || false,
          schedules: bundle.config.schedules || [],
          backupBeforeChanges: bundle.config.backupBeforeChanges !== false,
          profiles: bundle.profiles || store.get('profiles') || [],
          settings: bundle.settings || store.get('settings') || {},
          hasUnsavedChanges: true,
        });

        toast.success('Configuration imported. Review it, then click Apply Changes to save it.');
      } catch (e) {
        toast.error('Could not read that file — is it valid JSON?');
      }
    });
    input.click();
  }

  async restoreOriginal() {
    const { toast } = await import('../../../resources/js/components/toast.js');

    if (!window.rpc) {
      toast.error('Not connected to the backend.');
      return;
    }

    toast.warning('Restoring original hosts file...');
    try {
      const result = await window.rpc.request('restoreOriginalHosts', undefined);
      if (result.success) {
        const logs = await window.rpc.request('getLogs', undefined);
        if (logs) store.set('logs', logs);
        toast.success('Original hosts file restored — NetBlockr entries removed.');
      } else {
        toast.error(result.error || 'Failed to restore the hosts file.');
      }
    } catch (e: any) {
      toast.error(`Failed to reach the backend: ${e?.message || e}`);
    }
  }

  changeHostsLocation() {
    import('../../../resources/js/components/toast.js').then(({ toast }) => {
      toast.info('Feature restricted to custom builds.');
    });
  }
}
customElements.define('view-settings', ViewSettings);
