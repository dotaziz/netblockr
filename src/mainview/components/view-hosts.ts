import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';
import { HOSTS_CONFIG, getHostsUrl, getTotalDomains } from '../../../resources/js/data/hosts.js';
import { formatNumber } from '../../../resources/js/utils/format.js';

export class ViewHosts extends BaseComponent {
  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('hostsEnabled');
    this.subscribeKey('enabledExtensions');
  }

  render() {
    const hostsEnabled = store.get('hostsEnabled');
    const extensions = store.get('enabledExtensions') || [];
    const totalDomains = hostsEnabled ? getTotalDomains(extensions) : 0;
    const url = hostsEnabled ? getHostsUrl(extensions) : 'N/A';

    const activeText = hostsEnabled
      ? extensions.length > 0
        ? `Unified + ${extensions.map((e: string) => HOSTS_CONFIG.extensions[e as keyof typeof HOSTS_CONFIG.extensions]?.name || e).join(' + ')}`
        : 'Unified (Base only)'
      : 'Disabled';

    return html`
      <section class="view view-hosts active" id="view-hosts">
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">Hosts File Blocking</h2>
            <p class="section-description">Block domains at the system level using Steven Black's unified hosts. Changes affect all browsers and applications.</p>
          </div>

          <!-- Master Toggle -->
          <div class="card card-highlight">
            <div class="card-row">
              <div class="card-info">
                <span class="card-title">Enable Hosts Blocking</span>
                <span class="card-desc">Requires administrator privileges to modify system hosts file</span>
              </div>
              <label class="toggle toggle-large">
                <input type="checkbox" id="hosts-master-toggle" .checked="${hostsEnabled}" @change="${this.toggleMaster}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>
            <div class="card-meta">
              <span class="meta-item">
                <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                /etc/hosts
              </span>
              <span class="meta-item">
                <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                Admin required
              </span>
            </div>
          </div>

          <!-- Base Protection -->
          <div class="subsection" style="opacity: ${hostsEnabled ? '1' : '0.5'}; pointer-events: ${hostsEnabled ? 'auto' : 'none'};">
            <h3 class="subsection-title">Base Protection</h3>
            <p class="subsection-desc">Always included when hosts blocking is enabled</p>

            <div class="base-card">
              <div class="base-header">
                <span class="base-check">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <div class="base-info">
                  <span class="base-title">Unified Hosts — Adware + Malware</span>
                  <span class="badge badge-locked">Always On</span>
                </div>
              </div>
              <p class="base-desc">Core protection against ads, tracking, malware, and phishing domains. This is the foundation of all blocking.</p>
              <span class="base-count">~73,824 domains</span>
              <div class="base-sources">
                <span class="source-label">Sources:</span>
                <span class="source-list">AdAway, MVPS, Dan Pollock, URLHaus, someonewhocares, yoyo.org, hostsVN, KADhosts, Mitchell Krog's Badd Boyz, Tiuxo, UncheckyAds</span>
              </div>
            </div>
          </div>

          <!-- Optional Extensions -->
          <div class="subsection" style="opacity: ${hostsEnabled ? '1' : '0.5'}; pointer-events: ${hostsEnabled ? 'auto' : 'none'};">
            <h3 class="subsection-title">Optional Extensions</h3>
            <p class="subsection-desc">Select additional categories to block on top of the base protection</p>

            <div class="extension-grid">
              ${Object.values(HOSTS_CONFIG.extensions).map(ext => html`
                <label class="extension-card">
                  <input type="checkbox" 
                         value="${ext.id}" 
                         .checked="${extensions.includes(ext.id)}" 
                         ?disabled="${!hostsEnabled}"
                         @change="${(e: Event) => this.toggleExtension(ext.id, (e.target as HTMLInputElement).checked)}">
                  <div class="extension-content">
                    <div class="extension-header">
                      <span class="extension-check">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                      <span class="extension-name">${ext.name}</span>
                    </div>
                    <span class="extension-desc">${ext.description}</span>
                    <span class="extension-count">+${formatNumber(ext.domains)} domains</span>
                  </div>
                </label>
              `)}
            </div>
          </div>

          <!-- Quick Presets -->
          <div class="subsection" style="opacity: ${hostsEnabled ? '1' : '0.5'}; pointer-events: ${hostsEnabled ? 'auto' : 'none'};">
            <h3 class="subsection-title">Quick Presets</h3>
            <div class="preset-buttons">
              <button class="btn btn-ghost btn-small" ?disabled="${!hostsEnabled}" @click="${() => this.applyPreset('basic')}">Basic Protection</button>
              <button class="btn btn-ghost btn-small" ?disabled="${!hostsEnabled}" @click="${() => this.applyPreset('family')}">Family Safe</button>
              <button class="btn btn-ghost btn-small" ?disabled="${!hostsEnabled}" @click="${() => this.applyPreset('maximum')}">Maximum Block</button>
              <button class="btn btn-ghost btn-small" ?disabled="${!hostsEnabled}" @click="${() => this.applyPreset('reset')}">Reset</button>
            </div>
            <div class="preset-desc">
              <span class="preset-hint">Basic: Base only (~73,824) | Family: +Porn +Gambling (~155,885) | Maximum: All extensions (~161,285)</span>
            </div>
          </div>

          <!-- Summary Panel -->
          <div class="summary-panel">
            <div class="summary-header">
              <svg class="summary-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <span class="summary-title">Configuration Summary</span>
            </div>
            <div class="summary-body">
              <div class="summary-row">
                <span class="summary-label">Active:</span>
                <span class="summary-value" id="summary-active">${activeText}</span>
              </div>
              <div class="summary-row">
                <span class="summary-label">Total domains:</span>
                <span class="summary-value summary-count" id="summary-count">~${formatNumber(totalDomains)}</span>
              </div>
              <div class="summary-row summary-row-url">
                <span class="summary-label">Source URL:</span>
                <code class="summary-url" id="summary-url">${url}</code>
              </div>
            </div>
          </div>

          <!-- Source Info -->
          <div class="info-box">
            <svg class="info-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <div class="info-content">
              <span class="info-title">About Steven Black's Hosts</span>
              <span class="info-text">A well-maintained, consolidated hosts file with base extensions for fakenews, social media, gambling, and adult content. Updated regularly from multiple reputable sources under various open licenses.</span>
              <a href="https://github.com/StevenBlack/hosts" class="info-link" target="_blank">github.com/StevenBlack/hosts</a>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  toggleMaster(e: Event) {
    const checked = (e.target as HTMLInputElement).checked;
    store.set('hostsEnabled', checked);
    store.set('hasUnsavedChanges', true);
  }

  toggleExtension(extId: string, checked: boolean) {
    const current = [...(store.get('enabledExtensions') || [])];
    if (checked && !current.includes(extId)) {
      current.push(extId);
    } else if (!checked) {
      const idx = current.indexOf(extId);
      if (idx > -1) current.splice(idx, 1);
    }
    store.set('enabledExtensions', current);
    store.set('hasUnsavedChanges', true);
  }

  applyPreset(preset: string) {
    let extensions: string[] = [];
    switch (preset) {
      case 'basic':
        extensions = [];
        break;
      case 'family':
        extensions = ['gambling', 'porn'];
        break;
      case 'maximum':
        extensions = ['fakenews', 'gambling', 'porn', 'social'];
        break;
      case 'reset':
        extensions = [];
        store.set('hostsEnabled', true);
        break;
    }
    store.set('enabledExtensions', extensions);
    store.set('hasUnsavedChanges', true);
  }
}
customElements.define('view-hosts', ViewHosts);
