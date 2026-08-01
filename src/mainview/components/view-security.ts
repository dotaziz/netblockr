import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';

export class ViewSecurity extends BaseComponent {
  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('security');
  }

  render() {
    const security = store.get('security') || {};

    return html`
      <section class="view view-security active" id="view-security">
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">Security</h2>
            <p class="section-description">Protect NetBlockr settings with a password to prevent unauthorized changes.</p>
          </div>

          <!-- Password Protection Toggle -->
          <div class="card card-highlight">
            <div class="card-row">
              <div class="card-info">
                <span class="card-title">Password Protection</span>
                <span class="card-desc">Require password to modify settings or disable blocking</span>
              </div>
              <label class="toggle toggle-large">
                <input type="checkbox" 
                       .checked="${security.passwordEnabled}" 
                       @change="${(e: Event) => this.toggleSecurity('passwordEnabled', (e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>
          </div>

          <!-- Password Settings -->
          <div class="settings-group" style="opacity: ${security.passwordEnabled ? '1' : '0.5'}; pointer-events: ${security.passwordEnabled ? 'auto' : 'none'};">
            <h3 class="settings-group-title">Password Settings</h3>

            <div class="setting-item setting-item-vertical">
              <div class="setting-info">
                <span class="setting-title">Change password</span>
                <span class="setting-desc">Update your administrator password</span>
              </div>
              <div class="password-form">
                <div class="form-field">
                  <label class="form-label">Current password</label>
                  <input type="password" id="current-pass" class="input" placeholder="Enter current password" ?disabled="${!security.passwordEnabled}">
                </div>
                <div class="form-field">
                  <label class="form-label">New password</label>
                  <input type="password" id="new-pass" class="input" placeholder="Enter new password" ?disabled="${!security.passwordEnabled}">
                </div>
                <div class="form-field">
                  <label class="form-label">Confirm new password</label>
                  <input type="password" id="confirm-pass" class="input" placeholder="Confirm new password" ?disabled="${!security.passwordEnabled}">
                </div>
                <button class="btn btn-primary" ?disabled="${!security.passwordEnabled}" @click="${this.updatePassword}">Update Password</button>
              </div>
            </div>
          </div>

          <!-- Protection Options -->
          <div class="settings-group" style="opacity: ${security.passwordEnabled ? '1' : '0.5'}; pointer-events: ${security.passwordEnabled ? 'auto' : 'none'};">
            <h3 class="settings-group-title">Protection Options</h3>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Require password to disable blocking</span>
                <span class="setting-desc">Prevent blocking from being turned off without password</span>
              </div>
              <label class="toggle">
                <input type="checkbox" 
                       .checked="${security.requirePasswordToDisable}" 
                       ?disabled="${!security.passwordEnabled}"
                       @change="${(e: Event) => this.toggleSecurity('requirePasswordToDisable', (e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Require password to change profiles</span>
                <span class="setting-desc">Prevent profile switching without password</span>
              </div>
              <label class="toggle">
                <input type="checkbox" 
                       .checked="${security.requirePasswordToChangeProfile}" 
                       ?disabled="${!security.passwordEnabled}"
                       @change="${(e: Event) => this.toggleSecurity('requirePasswordToChangeProfile', (e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Require password to whitelist domains</span>
                <span class="setting-desc">Prevent adding whitelist entries without password</span>
              </div>
              <label class="toggle">
                <input type="checkbox" 
                       .checked="${security.requirePasswordToWhitelist}" 
                       ?disabled="${!security.passwordEnabled}"
                       @change="${(e: Event) => this.toggleSecurity('requirePasswordToWhitelist', (e.target as HTMLInputElement).checked)}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Lock application after inactivity</span>
                <span class="setting-desc">Automatically lock after period of inactivity</span>
              </div>
              <select class="select" 
                      .value="${security.lockAfterInactivity || '5'}" 
                      ?disabled="${!security.passwordEnabled}"
                      @change="${(e: Event) => this.updateSecurityField('lockAfterInactivity', (e.target as HTMLSelectElement).value)}">
                <option value="0">Never</option>
                <option value="1">After 1 minute</option>
                <option value="5">After 5 minutes</option>
                <option value="15">After 15 minutes</option>
                <option value="30">After 30 minutes</option>
              </select>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Failed attempts before lockout</span>
                <span class="setting-desc">Number of wrong passwords before temporary lockout</span>
              </div>
              <select class="select" 
                      .value="${security.failedAttemptsBeforeLockout || '5'}" 
                      ?disabled="${!security.passwordEnabled}"
                      @change="${(e: Event) => this.updateSecurityField('failedAttemptsBeforeLockout', (e.target as HTMLSelectElement).value)}">
                <option value="3">3 attempts</option>
                <option value="5">5 attempts</option>
                <option value="10">10 attempts</option>
              </select>
            </div>
          </div>

          <!-- Security Info -->
          <div class="info-box info-box-warning">
            <svg class="info-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <div class="info-content">
              <span class="info-title">Important</span>
              <span class="info-text">If you forget your password, you will need to reinstall NetBlockr or manually edit configuration files. Make sure to remember your password or store it securely.</span>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  toggleSecurity(key: string, value: boolean) {
    const current = { ...(store.get('security') || {}) };
    current[key] = value;
    store.set('security', current);
    store.set('hasUnsavedChanges', true);
  }

  updateSecurityField(key: string, value: string) {
    const current = { ...(store.get('security') || {}) };
    current[key] = value;
    store.set('security', current);
    store.set('hasUnsavedChanges', true);
  }

  async updatePassword() {
    const currentPass = (this.querySelector('#current-pass') as HTMLInputElement)?.value || '';
    const newPass = (this.querySelector('#new-pass') as HTMLInputElement)?.value;
    const confirmPass = (this.querySelector('#confirm-pass') as HTMLInputElement)?.value;

    const security = store.get('security') || {};
    const { toast } = await import('../../../resources/js/components/toast.js');
    const { hashPassword } = await import('../../../resources/js/utils/crypto.js');

    // security.password is a SHA-256 hash once a custom password has been
    // set; until then the documented default 'admin' is the current one.
    const currentIsCorrect = security.password
      ? (await hashPassword(currentPass)) === security.password
      : currentPass === 'admin';

    if (!currentIsCorrect) {
      toast.error('Incorrect current password!');
      return;
    }
    if (!newPass || newPass !== confirmPass) {
      toast.error('New passwords do not match!');
      return;
    }

    const current = { ...security, password: await hashPassword(newPass) };
    store.set('security', current);
    toast.success('Password updated successfully!');

    // Clear inputs
    if (this.querySelector('#current-pass')) (this.querySelector('#current-pass') as HTMLInputElement).value = '';
    if (this.querySelector('#new-pass')) (this.querySelector('#new-pass') as HTMLInputElement).value = '';
    if (this.querySelector('#confirm-pass')) (this.querySelector('#confirm-pass') as HTMLInputElement).value = '';
  }
}
customElements.define('view-security', ViewSecurity);
