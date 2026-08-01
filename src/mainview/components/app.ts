import { html } from 'lit';
import { BaseComponent } from './base';
import { store, handleApplyChanges, handleDiscardChanges } from '../../../resources/js/main.js';

// Import all sub-components so they register
import './sidebar';
import './topbar';
import './view-dashboard';
import './view-hosts';
import './view-dns';
import './view-whitelist';
import './view-profiles';
import './view-schedule';
import './view-logs';
import './view-settings';
import './view-security';

export class NetblockrApp extends BaseComponent {
  static properties = {
    currentView: { type: String },
    sidebarCollapsed: { type: Boolean },
    isLocked: { type: Boolean },
    isLoading: { type: Boolean },
    hasUnsavedChanges: { type: Boolean },
    hostsWritable: { type: Boolean },
    permissionWarningDismissed: { type: Boolean }
  };

  declare currentView: string;
  declare sidebarCollapsed: boolean;
  declare isLocked: boolean;
  declare isLoading: boolean;
  declare hasUnsavedChanges: boolean;
  declare hostsWritable: boolean;
  declare permissionWarningDismissed: boolean;

  constructor() {
    super();
    this.currentView = store.get('currentView') || 'dashboard';
    this.sidebarCollapsed = store.get('sidebarCollapsed') || false;
    this.isLocked = store.get('isLocked') || false;
    this.isLoading = store.get('isLoading') || false;
    this.hasUnsavedChanges = store.get('hasUnsavedChanges') || false;
    this.hostsWritable = store.get('hostsWritable') !== false;
    this.permissionWarningDismissed = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('currentView');
    this.subscribeKey('sidebarCollapsed');
    this.subscribeKey('isLocked');
    this.subscribeKey('isLoading');
    this.subscribeKey('hasUnsavedChanges');
    this.subscribeKey('hostsWritable');
  }

  render() {
    const currentView = store.get('currentView') || 'dashboard';
    const sidebarCollapsed = store.get('sidebarCollapsed') || false;
    const isLocked = store.get('isLocked') || false;
    const isLoading = store.get('isLoading') || false;
    const hasUnsavedChanges = store.get('hasUnsavedChanges') || false;
    const hostsWritable = store.get('hostsWritable') !== false;

    return html`
      <div class="app ${sidebarCollapsed ? 'sidebar-collapsed' : ''}">
        <!-- Sidebar Component -->
        <netblockr-sidebar></netblockr-sidebar>

        <!-- Main Content Area -->
        <main class="main">
          <!-- Topbar Component -->
          <netblockr-topbar></netblockr-topbar>

          ${!hostsWritable && !this.permissionWarningDismissed ? html`
            <div class="info-box info-box-warning" style="margin: var(--space-lg) var(--space-xl) 0;">
              <svg class="info-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <div class="info-content" style="flex: 1;">
                <span class="info-title">Administrator privileges required</span>
                <span class="info-text">NetBlockr can't currently write to the system hosts file. Run it with elevated privileges (e.g. <code class="mono">sudo</code>), or install the background service from <code class="mono">packaging/</code> so changes are applied by a properly-privileged daemon instead of this window.</span>
              </div>
              <button class="btn-icon" title="Dismiss" @click="${() => { this.permissionWarningDismissed = true; }}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          ` : ''}

          <!-- Current Active View -->
          <div class="content">
            ${this.renderView(currentView)}
          </div>

          <!-- Footer Actions (persistent) -->
          <footer class="main-footer">
            <div class="footer-left">
              <span class="footer-text">Changes affect all applications on this system</span>
            </div>
            <div class="footer-actions">
              <button class="btn btn-ghost" 
                      ?disabled="${!hasUnsavedChanges}" 
                      @click="${this.discardChanges}">
                Discard Changes
              </button>
              <button class="btn btn-primary" 
                      ?disabled="${!hasUnsavedChanges || isLoading}" 
                      @click="${this.applyChanges}">
                ${isLoading ? html`<span class="spinner"></span> Applying...` : 'Apply Changes'}
              </button>
            </div>
          </footer>
        </main>
      </div>

      <!-- Lock Screen Overlay -->
      <div class="lock-overlay ${isLocked ? 'active' : ''}">
        <div class="lock-dialog">
          <div class="lock-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h2 class="lock-title">NetBlockr is Locked</h2>
          <p class="lock-desc">Enter your password to continue</p>
          <div class="lock-form">
            <input type="password" id="unlock-pass" class="input input-large" placeholder="Enter password" @keydown="${this.handleUnlockKeydown}">
            <button class="btn btn-primary btn-large" @click="${this.unlockApp}">Unlock</button>
          </div>
        </div>
      </div>
    `;
  }

  renderView(view: string) {
    switch (view) {
      case 'dashboard': return html`<view-dashboard></view-dashboard>`;
      case 'hosts': return html`<view-hosts></view-hosts>`;
      case 'dns': return html`<view-dns></view-dns>`;
      case 'whitelist': return html`<view-whitelist></view-whitelist>`;
      case 'profiles': return html`<view-profiles></view-profiles>`;
      case 'schedule': return html`<view-schedule></view-schedule>`;
      case 'logs': return html`<view-logs></view-logs>`;
      case 'settings': return html`<view-settings></view-settings>`;
      case 'security': return html`<view-security></view-security>`;
      default: return html`<view-dashboard></view-dashboard>`;
    }
  }

  applyChanges() {
    handleApplyChanges();
  }

  discardChanges() {
    handleDiscardChanges();
  }

  handleUnlockKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      this.unlockApp();
    }
  }

  async unlockApp() {
    const input = this.querySelector('#unlock-pass') as HTMLInputElement;
    const password = input ? input.value : '';

    const security = store.get('security') || {};

    if (security.passwordEnabled) {
      // security.password is a SHA-256 hash once the user has set a custom
      // password (see view-security.ts); until then it's unset and the
      // documented default 'admin' applies.
      const { hashPassword } = await import('../../../resources/js/utils/crypto.js');
      const isCorrect = security.password
        ? (await hashPassword(password)) === security.password
        : password === 'admin';

      if (!isCorrect) {
        const { toast } = await import('../../../resources/js/components/toast.js');
        toast.error('Incorrect password!');
        return;
      }
    }

    store.set('isLocked', false);
    if (input) input.value = '';

    const { toast } = await import('../../../resources/js/components/toast.js');
    toast.success('Application unlocked successfully!');
  }
}
customElements.define('netblockr-app', NetblockrApp);
