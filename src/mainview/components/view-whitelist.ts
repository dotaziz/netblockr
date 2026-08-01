import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';
import { formatDate } from '../../../resources/js/utils/format.js';

export class ViewWhitelist extends BaseComponent {
  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('whitelist');
  }

  render() {
    const whitelist = store.get('whitelist') || [];

    return html`
      <section class="view view-whitelist active" id="view-whitelist">
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">Whitelist</h2>
            <p class="section-description">Domains added here will never be blocked, even if they appear in blocklists.</p>
          </div>

          <!-- Add Domain -->
          <div class="card">
            <div class="input-group">
              <input type="text" 
                     id="whitelist-input" 
                     class="input"
                     placeholder="Enter domain to whitelist (e.g., example.com)"
                     @keydown="${this.handleKeydown}">
              <input type="text" 
                     id="whitelist-reason" 
                     class="input" 
                     style="max-width: 250px;"
                     placeholder="Reason (optional)">
              <button class="btn btn-primary" @click="${this.addDomain}">Add Domain</button>
            </div>
          </div>

          <!-- Whitelist Table -->
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Added</th>
                  <th>Reason</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${whitelist.length === 0
                  ? html`
                      <tr>
                        <td colspan="4" style="text-align: center; color: var(--text-tertiary);">No domains whitelisted yet</td>
                      </tr>
                    `
                  : whitelist.map((item: any) => html`
                      <tr>
                        <td class="mono">${item.domain}</td>
                        <td>${formatDate(item.addedAt || new Date().toISOString())}</td>
                        <td>${item.reason || 'No reason specified'}</td>
                        <td>
                          <button class="btn-icon btn-danger-ghost" title="Remove" @click="${() => this.removeDomain(item.id)}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    `)}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      this.addDomain();
    }
  }

  addDomain() {
    const inputEl = this.querySelector('#whitelist-input') as HTMLInputElement;
    const reasonEl = this.querySelector('#whitelist-reason') as HTMLInputElement;
    if (!inputEl) return;

    const domain = inputEl.value.trim().toLowerCase();
    const reason = reasonEl ? reasonEl.value.trim() : '';

    if (!domain) return;

    // Basic domain validation
    if (!/^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,5}(:[0-9]{1,5})?(\/.*)?$/.test(domain)) {
      import('../../../resources/js/components/toast.js').then(({ toast }) => {
        toast.error('Please enter a valid domain name');
      });
      return;
    }

    const current = [...(store.get('whitelist') || [])];
    if (current.some((item: any) => item.domain === domain)) {
      import('../../../resources/js/components/toast.js').then(({ toast }) => {
        toast.warning('Domain is already in the whitelist');
      });
      return;
    }

    const newItem = {
      id: Date.now(),
      domain,
      addedAt: new Date().toISOString(),
      reason: reason || 'Added manually'
    };

    current.unshift(newItem);
    store.set('whitelist', current);
    store.set('hasUnsavedChanges', true);

    inputEl.value = '';
    if (reasonEl) reasonEl.value = '';

    import('../../../resources/js/components/toast.js').then(({ toast }) => {
      toast.success(`${domain} added to whitelist`);
    });
  }

  removeDomain(id: number) {
    const current = [...(store.get('whitelist') || [])];
    const idx = current.findIndex((item: any) => item.id === id);
    if (idx > -1) {
      const removed = current[idx];
      current.splice(idx, 1);
      store.set('whitelist', current);
      store.set('hasUnsavedChanges', true);

      import('../../../resources/js/components/toast.js').then(({ toast }) => {
        toast.info(`${removed.domain} removed from whitelist`);
      });
    }
  }
}
customElements.define('view-whitelist', ViewWhitelist);
