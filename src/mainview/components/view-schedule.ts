import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';
import { HOSTS_CONFIG } from '../../../resources/js/data/hosts.js';

const ALL_DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export class ViewSchedule extends BaseComponent {
  static properties = {
    isModalOpen: { type: Boolean },
    editingSchedule: { type: Object },
    modalActionType: { type: String },
    modalDays: { type: Object },
  };

  declare isModalOpen: boolean;
  declare editingSchedule: any;
  declare modalActionType: 'category' | 'profile';
  declare modalDays: Set<string>;

  constructor() {
    super();
    this.isModalOpen = false;
    this.editingSchedule = null;
    this.modalActionType = 'category';
    this.modalDays = new Set();
  }

  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('schedules');
    this.subscribeKey('schedulesEnabled');
    this.subscribeKey('profiles');
  }

  render() {
    const schedules = store.get('schedules') || [];
    const schedulesEnabled = store.get('schedulesEnabled') || false;

    return html`
      <section class="view view-schedule active" id="view-schedule">
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">Scheduled Blocking</h2>
            <p class="section-description">Automatically switch profiles or enable/disable blocking based on time.</p>
          </div>

          <!-- Master Toggle -->
          <div class="card card-highlight">
            <div class="card-row">
              <div class="card-info">
                <span class="card-title">Enable Scheduled Rules</span>
                <span class="card-desc">Automatically apply time-based blocking rules</span>
              </div>
              <label class="toggle toggle-large">
                <input type="checkbox" .checked="${schedulesEnabled}" @change="${this.toggleSchedules}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>
          </div>

          <!-- Add Schedule -->
          <div class="card">
            <button class="btn btn-primary" @click="${this.openCreateModal}">
              <svg class="btn-icon-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Add Schedule Rule
            </button>
          </div>

          <!-- Schedule List -->
          <div class="schedule-list" style="opacity: ${schedulesEnabled ? '1' : '0.5'}; pointer-events: ${schedulesEnabled ? 'auto' : 'none'};">
            ${schedules.length === 0 ? html`
              <p class="section-description">No schedule rules yet. Add one above to automatically switch profiles or block a category during specific hours.</p>
            ` : schedules.map((schedule: any) => html`
              <div class="schedule-card">
                <div class="schedule-header">
                  <span class="schedule-name">${schedule.name}</span>
                  <label class="toggle">
                    <input type="checkbox"
                           .checked="${schedule.enabled}"
                           ?disabled="${!schedulesEnabled}"
                           @change="${(e: Event) => this.toggleSchedule(schedule.id, (e.target as HTMLInputElement).checked)}">
                    <span class="toggle-track">
                      <span class="toggle-knob"></span>
                    </span>
                  </label>
                </div>
                <div class="schedule-details">
                  <div class="schedule-time">
                    <svg class="schedule-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>${schedule.startTime} — ${schedule.endTime}</span>
                  </div>
                  <div class="schedule-days">
                    ${ALL_DAYS.map(day => html`
                      <span class="day ${schedule.days.includes(day) ? 'active' : ''}">
                        ${day.charAt(0).toUpperCase()}
                      </span>
                    `)}
                  </div>
                  <div class="schedule-action">
                    <span class="action-label">Action:</span>
                    <span class="action-value">
                      ${schedule.action.type === 'profile'
                        ? `Switch to "${this.resolveProfileName(schedule.action.profileId)}" profile`
                        : `Block "${schedule.action.category}" category`}
                    </span>
                  </div>
                </div>
                <div class="schedule-actions">
                  <button class="btn btn-small btn-ghost" @click="${() => this.openEditModal(schedule)}">Edit</button>
                  <button class="btn btn-small btn-danger-ghost" @click="${() => this.deleteSchedule(schedule.id)}">Delete</button>
                </div>
              </div>
            `)}
          </div>
        </div>

        ${this.isModalOpen ? this.renderScheduleModal() : ''}
      </section>
    `;
  }

  resolveProfileName(profileId: string) {
    const profiles = store.get('profiles') || [];
    return profiles.find((p: any) => p.id === profileId)?.name || profileId;
  }

  renderScheduleModal() {
    const s = this.editingSchedule;
    const isEdit = !!s;
    const profiles = store.get('profiles') || [];
    const extensions = Object.values(HOSTS_CONFIG.extensions) as any[];

    return html`
      <div class="dialog-overlay active" @click="${(e: Event) => { if (e.target === e.currentTarget) this.closeModal(); }}">
        <div class="dialog" style="max-width: 480px; max-height: 90vh; overflow-y: auto;">
          <div class="dialog-header dialog-header-row">
            <h3 class="dialog-title">${isEdit ? 'Edit Schedule' : 'Add Schedule Rule'}</h3>
            <button class="dialog-close" title="Close" @click="${this.closeModal}">&times;</button>
          </div>
          <div class="dialog-body" style="display: flex; flex-direction: column; gap: var(--space-md);">
            <div class="form-field">
              <label class="form-label">Rule Name</label>
              <input type="text" id="s-name" class="input" placeholder="e.g. Bedtime" .value="${s?.name || ''}">
            </div>

            <div class="input-group">
              <div class="form-field" style="flex: 1;">
                <label class="form-label">Start Time</label>
                <input type="time" id="s-start" class="input" .value="${s?.startTime || '21:00'}">
              </div>
              <div class="form-field" style="flex: 1;">
                <label class="form-label">End Time</label>
                <input type="time" id="s-end" class="input" .value="${s?.endTime || '06:00'}">
              </div>
            </div>

            <div class="form-field">
              <label class="form-label">Repeat On</label>
              <div class="schedule-days">
                ${ALL_DAYS.map(day => html`
                  <span class="day ${this.modalDays.has(day) ? 'active' : ''}" @click="${() => this.toggleModalDay(day)}">
                    ${day.charAt(0).toUpperCase()}
                  </span>
                `)}
              </div>
            </div>

            <div class="form-field">
              <label class="form-label">Action</label>
              <div class="radio-group">
                <label class="radio-card">
                  <input type="radio" name="s-action-type"
                         .checked="${this.modalActionType === 'category'}"
                         @change="${() => { this.modalActionType = 'category'; }}">
                  <span class="radio-indicator"></span>
                  <div class="radio-content">
                    <span class="radio-title">Block a Category</span>
                    <span class="radio-desc">Temporarily add a blocklist category during this window</span>
                  </div>
                </label>
                <label class="radio-card">
                  <input type="radio" name="s-action-type"
                         .checked="${this.modalActionType === 'profile'}"
                         @change="${() => { this.modalActionType = 'profile'; }}">
                  <span class="radio-indicator"></span>
                  <div class="radio-content">
                    <span class="radio-title">Switch to Profile</span>
                    <span class="radio-desc">Apply a saved profile's settings during this window</span>
                  </div>
                </label>
              </div>
            </div>

            ${this.modalActionType === 'category' ? html`
              <div class="form-field">
                <label class="form-label">Category</label>
                <select id="s-category" class="select" style="width: 100%;" .value="${s?.action?.category || extensions[0]?.id}">
                  ${extensions.map(ext => html`<option value="${ext.id}">${ext.name}</option>`)}
                </select>
              </div>
            ` : profiles.length === 0 ? html`
              <p class="setting-desc">No profiles yet — create one in the Profiles tab first.</p>
            ` : html`
              <div class="form-field">
                <label class="form-label">Profile</label>
                <select id="s-profile" class="select" style="width: 100%;" .value="${s?.action?.profileId || profiles[0].id}">
                  ${profiles.map((p: any) => html`<option value="${p.id}">${p.name}</option>`)}
                </select>
              </div>
            `}
          </div>
          <div class="dialog-footer">
            <button class="btn btn-ghost" @click="${this.closeModal}">Cancel</button>
            <button class="btn btn-primary" @click="${this.saveScheduleModal}">Save Schedule</button>
          </div>
        </div>
      </div>
    `;
  }

  openCreateModal() {
    this.editingSchedule = null;
    this.modalActionType = 'category';
    this.modalDays = new Set(['mon', 'tue', 'wed', 'thu', 'fri']);
    this.isModalOpen = true;
  }

  openEditModal(schedule: any) {
    this.editingSchedule = schedule;
    this.modalActionType = schedule.action.type === 'profile' ? 'profile' : 'category';
    this.modalDays = new Set(schedule.days || []);
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.editingSchedule = null;
  }

  toggleModalDay(day: string) {
    const next = new Set(this.modalDays);
    if (next.has(day)) next.delete(day); else next.add(day);
    this.modalDays = next;
  }

  saveScheduleModal() {
    const nameEl = this.querySelector('#s-name') as HTMLInputElement;
    const startEl = this.querySelector('#s-start') as HTMLInputElement;
    const endEl = this.querySelector('#s-end') as HTMLInputElement;

    const name = nameEl?.value.trim();
    const startTime = startEl?.value;
    const endTime = endEl?.value;

    import('../../../resources/js/components/toast.js').then(({ toast }) => {
      if (!name || !startTime || !endTime) {
        toast.error('Please fill in the rule name, start time, and end time.');
        return;
      }
      if (this.modalDays.size === 0) {
        toast.error('Select at least one day.');
        return;
      }

      let action: any;
      if (this.modalActionType === 'category') {
        const categoryEl = this.querySelector('#s-category') as HTMLSelectElement;
        action = { type: 'category', category: categoryEl.value };
      } else {
        const profileEl = this.querySelector('#s-profile') as HTMLSelectElement;
        const profiles = store.get('profiles') || [];
        const profile = profiles.find((p: any) => p.id === profileEl?.value);
        if (!profile) {
          toast.error('Please select a profile.');
          return;
        }
        action = {
          type: 'profile',
          profileId: profile.id,
          // Snapshot the profile's settings now — the daemon can't look
          // profiles up itself, since profiles only ever live client-side.
          profileConfig: {
            hostsEnabled: profile.config.hostsEnabled !== false,
            extensions: profile.config.extensions || [],
            dnsProvider: profile.config.dnsProvider || 'cloudflare',
            dnsMode: profile.config.dnsProvider === 'system' ? 'system' : 'custom'
          }
        };
      }

      const schedules = [...(store.get('schedules') || [])];
      if (this.editingSchedule) {
        const idx = schedules.findIndex((sc: any) => sc.id === this.editingSchedule.id);
        if (idx > -1) {
          schedules[idx] = { ...schedules[idx], name, startTime, endTime, days: [...this.modalDays], action };
        }
      } else {
        schedules.push({
          id: name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Date.now(),
          name,
          enabled: true,
          startTime,
          endTime,
          days: [...this.modalDays],
          action,
          createdAt: new Date().toISOString()
        });
      }

      store.set('schedules', schedules);
      store.set('hasUnsavedChanges', true);
      toast.success(this.editingSchedule ? `Schedule "${name}" updated.` : `Schedule "${name}" created.`);
      this.closeModal();
    });
  }

  toggleSchedules(e: Event) {
    const checked = (e.target as HTMLInputElement).checked;
    store.set('schedulesEnabled', checked);
    store.set('hasUnsavedChanges', true);

    import('../../../resources/js/components/toast.js').then(({ toast }) => {
      toast[checked ? 'success' : 'info'](
        checked ? 'Scheduled rules enabled' : 'Scheduled rules disabled'
      );
    });
  }

  toggleSchedule(id: string, checked: boolean) {
    const schedules = store.get('schedules') || [];
    const idx = schedules.findIndex((s: any) => s.id === id);
    if (idx > -1) {
      schedules[idx].enabled = checked;
      store.set('schedules', [...schedules]);
      store.set('hasUnsavedChanges', true);

      import('../../../resources/js/components/toast.js').then(({ toast }) => {
        toast.success(`Schedule "${schedules[idx].name}" ${checked ? 'enabled' : 'disabled'}`);
      });
    }
  }

  deleteSchedule(id: string) {
    const schedules = store.get('schedules') || [];
    const target = schedules.find((s: any) => s.id === id);
    if (!target) return;

    import('../../../resources/js/components/modal.js').then(({ confirm }) => {
      confirm(`Delete schedule "${target.name}"? This cannot be undone.`, () => {
        const current = [...(store.get('schedules') || [])];
        const idx = current.findIndex((s: any) => s.id === id);
        if (idx > -1) {
          current.splice(idx, 1);
          store.set('schedules', current);
          store.set('hasUnsavedChanges', true);

          import('../../../resources/js/components/toast.js').then(({ toast }) => {
            toast.info(`Schedule "${target.name}" deleted.`);
          });
        }
      }, { title: 'Delete Schedule', confirmText: 'Delete', dangerous: true });
    });
  }
}
customElements.define('view-schedule', ViewSchedule);
