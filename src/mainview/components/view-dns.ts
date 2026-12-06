import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';
import { DNS_PROVIDERS } from '../../../resources/js/data/dns.js';

export class ViewDns extends BaseComponent {
  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('dnsMode');
    this.subscribeKey('dnsProvider');
    this.subscribeKey('customDns');
    this.subscribeKey('flushDnsOnChange');
  }

  render() {
    const dnsMode = store.get('dnsMode') || 'custom';
    const dnsProvider = store.get('dnsProvider') || 'cloudflare';
    const customDns = store.get('customDns') || { primary: '', secondary: '' };
    const flushDnsOnChange = store.get('flushDnsOnChange') !== false;

    const isCustomMode = dnsMode === 'custom';

    return html`
      <section class="view view-dns active" id="view-dns">
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">DNS Configuration</h2>
            <p class="section-description">Override your system's DNS resolver. Changes apply to all network connections on this device.</p>
          </div>

          <!-- DNS Mode Selection -->
          <div class="card">
            <div class="radio-group">
              <label class="radio-card">
                <input type="radio" 
                       name="dns-mode" 
                       value="system" 
                       .checked="${dnsMode === 'system'}"
                       @change="${() => this.changeDnsMode('system')}">
                <span class="radio-indicator"></span>
                <div class="radio-content">
                  <span class="radio-title">Use System Default</span>
                  <span class="radio-desc">DNS provided by your network or ISP</span>
                </div>
              </label>
              <label class="radio-card">
                <input type="radio" 
                       name="dns-mode" 
                       value="custom" 
                       .checked="${dnsMode === 'custom'}"
                       @change="${() => this.changeDnsMode('custom')}">
                <span class="radio-indicator"></span>
                <div class="radio-content">
                  <span class="radio-title">Use Custom DNS Provider</span>
                  <span class="radio-desc">Override with a trusted DNS resolver</span>
                </div>
              </label>
            </div>
          </div>

          <!-- DNS Provider Selection -->
          <div class="subsection" style="opacity: ${isCustomMode ? '1' : '0.5'}; pointer-events: ${isCustomMode ? 'auto' : 'none'};">
            <h3 class="subsection-title">Select DNS Provider</h3>

            <div class="provider-grid">
              ${Object.entries(DNS_PROVIDERS).map(([key, provider]) => html`
                <label class="provider-card">
                  <input type="radio" 
                         name="dns-provider" 
                         value="${key}" 
                         .checked="${dnsProvider === key}"
                         ?disabled="${!isCustomMode}"
                         @change="${() => this.changeDnsProvider(key)}">
                  <div class="provider-content">
                    <div class="provider-header">
                      <span class="provider-indicator"></span>
                      <span class="provider-name">${provider.name}</span>
                      ${'type' in provider && provider.type ? html`<span class="provider-badge">${provider.type}</span>` : ''}
                    </div>
                    <span class="provider-ips">${provider.primary}, ${provider.secondary || ''}</span>
                    <span class="provider-desc">${provider.description || ''}</span>
                  </div>
                </label>
              `)}

              <!-- Custom Provider Input -->
              <label class="provider-card provider-card-custom">
                <input type="radio" 
                       name="dns-provider" 
                       value="custom" 
                       .checked="${dnsProvider === 'custom'}"
                       ?disabled="${!isCustomMode}"
                       @change="${() => this.changeDnsProvider('custom')}">
                <div class="provider-content">
                  <div class="provider-header">
                    <span class="provider-indicator"></span>
                    <span class="provider-name">Custom DNS</span>
                  </div>
                  <div class="custom-inputs">
                    <input type="text" 
                           class="input input-mono" 
                           placeholder="Primary DNS"
                           .value="${customDns.primary || ''}"
                           ?disabled="${!isCustomMode || dnsProvider !== 'custom'}"
                           @input="${(e: Event) => this.updateCustomDns('primary', (e.target as HTMLInputElement).value)}">
                    <input type="text" 
                           class="input input-mono" 
                           placeholder="Secondary DNS"
                           .value="${customDns.secondary || ''}"
                           ?disabled="${!isCustomMode || dnsProvider !== 'custom'}"
                           @input="${(e: Event) => this.updateCustomDns('secondary', (e.target as HTMLInputElement).value)}">
                  </div>
                </div>
              </label>
            </div>
          </div>

          <!-- DNS Flush Option -->
          <div class="card">
            <div class="card-row">
              <div class="card-info">
                <span class="card-title">Flush DNS Cache After Changes</span>
                <span class="card-desc">Clear cached DNS records when applying new settings</span>
              </div>
              <label class="toggle">
                <input type="checkbox" .checked="${flushDnsOnChange}" @change="${this.toggleFlushDns}">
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

  changeDnsMode(mode: 'system' | 'custom') {
    store.set('dnsMode', mode);
    store.set('hasUnsavedChanges', true);
  }

  changeDnsProvider(provider: string) {
    store.set('dnsProvider', provider);
    store.set('hasUnsavedChanges', true);
  }

  updateCustomDns(field: 'primary' | 'secondary', value: string) {
    const current = { ...(store.get('customDns') || { primary: '', secondary: '' }) };
    current[field] = value;
    store.set('customDns', current);
    store.set('hasUnsavedChanges', true);
  }

  toggleFlushDns(e: Event) {
    const checked = (e.target as HTMLInputElement).checked;
    store.set('flushDnsOnChange', checked);
    store.set('hasUnsavedChanges', true);
  }
}
customElements.define('view-dns', ViewDns);
