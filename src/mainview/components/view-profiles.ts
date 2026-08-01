import { html } from 'lit';
import { BaseComponent } from './base';
import store from '../../../resources/js/modules/state.js';

export class ViewProfiles extends BaseComponent {
  static properties = {
    isModalOpen: { type: Boolean },
    editingProfile: { type: Object }
  };

  declare isModalOpen: boolean;
  declare editingProfile: any;

  constructor() {
    super();
    this.isModalOpen = false;
    this.editingProfile = null;
  }

  connectedCallback() {
    super.connectedCallback();
    this.subscribeKey('profiles');
    this.subscribeKey('activeProfileId');
  }

  render() {
    const profiles = store.get('profiles') || [];
    const activeProfileId = store.get('activeProfileId');

    return html`
      <section class="view view-profiles active" id="view-profiles">
        <div class="section">
          <div class="section-header">
            <h2 class="section-title">Profiles</h2>
            <p class="section-description">Create and manage configuration profiles for different use cases or users.</p>
          </div>

          <!-- Add Profile -->
          <div class="card">
            <button class="btn btn-primary" @click="${this.openCreateModal}">
              <svg class="btn-icon-left" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Create New Profile
            </button>
          </div>

          <!-- Profile List -->
          <div class="profile-list">
            ${profiles.map((profile: any) => html`
              <div class="profile-card ${profile.id === activeProfileId ? 'profile-card-active' : ''}">
                <div class="profile-main">
                  <div class="profile-avatar">
                    ${this.renderProfileIcon(profile.icon)}
                  </div>
                  <div class="profile-info">
                    <div class="profile-name-row">
                      <span class="profile-name">${profile.name}</span>
                      ${profile.id === activeProfileId 
                        ? html`<span class="badge badge-active">Active</span>` 
                        : ''}
                      ${profile.isProtected 
                        ? html`
                            <span class="badge badge-locked">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                              </svg>
                              Protected
                            </span>
                          ` 
                        : ''}
                    </div>
                    <span class="profile-desc">${profile.description}</span>
                  </div>
                </div>
                <div class="profile-config">
                  <span class="config-item">
                    <span class="config-label">Hosts:</span>
                    <span class="config-value">
                      ${profile.config.hostsEnabled 
                        ? (profile.config.extensions?.length > 0 
                            ? profile.config.extensions.join(', ') 
                            : 'Base Only')
                        : 'Disabled'}
                    </span>
                  </span>
                  <span class="config-item">
                    <span class="config-label">DNS:</span>
                    <span class="config-value">${profile.config.dnsProvider || 'System default'}</span>
                  </span>
                </div>
                <div class="profile-actions">
                  ${profile.id !== activeProfileId 
                    ? html`<button class="btn btn-small btn-primary" @click="${() => this.activateProfile(profile.id)}">Activate</button>` 
                    : ''}
                  <button class="btn btn-small btn-ghost" @click="${() => this.editProfile(profile)}">Edit</button>
                  ${profile.id !== activeProfileId && !profile.isProtected
                    ? html`<button class="btn btn-small btn-danger-ghost" @click="${() => this.deleteProfile(profile.id)}">Delete</button>` 
                    : ''}
                </div>
              </div>
            `)}
          </div>
        </div>

        <!-- Create/Edit Profile Modal Overlay -->
        ${this.isModalOpen ? this.renderProfileModal() : ''}
      </section>
    `;
  }

  renderProfileIcon(icon: string) {
    switch (icon) {
      case 'home':
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>`;
      case 'users':
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>`;
      case 'monitor':
      default:
        return html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></svg>`;
    }
  }

  renderProfileModal() {
    const isEdit = !!this.editingProfile;
    const profileData = this.editingProfile || {
      name: '',
      description: '',
      icon: 'monitor',
      config: {
        hostsEnabled: true,
        extensions: [],
        dnsProvider: 'cloudflare'
      }
    };

    return html`
      <div class="dialog-overlay active" @click="${(e: Event) => { if (e.target === e.currentTarget) this.closeModal(); }}">
        <div class="dialog" style="max-width: 500px; max-height: 90vh; overflow-y: auto;">
          <div class="dialog-header dialog-header-row">
            <h3 class="dialog-title">${isEdit ? 'Edit Profile' : 'Create Profile'}</h3>
            <button class="dialog-close" title="Close" @click="${this.closeModal}">&times;</button>
          </div>
          <div class="dialog-body" style="display: flex; flex-direction: column; gap: var(--space-md);">
            <div class="form-field">
              <label class="form-label">Profile Name</label>
              <input type="text" id="p-name" class="input" placeholder="e.g. Work, Kids Mode" .value="${profileData.name || ''}">
            </div>
            <div class="form-field">
              <label class="form-label">Description</label>
              <input type="text" id="p-desc" class="input" placeholder="e.g. Strict block during office hours" .value="${profileData.description || ''}">
            </div>

            <div class="form-field">
              <label class="form-label">Avatar Icon</label>
              <select id="p-icon" class="select" .value="${profileData.icon || 'monitor'}" style="width: 100%;">
                <option value="monitor">Monitor / Work</option>
                <option value="home">Home / Leisure</option>
                <option value="users">Users / Kids</option>
              </select>
            </div>

            <div class="setting-item">
              <div class="setting-info">
                <span class="setting-title">Enable Hosts Blocking</span>
                <span class="setting-desc">Use local hosts-level filters</span>
              </div>
              <label class="toggle">
                <input type="checkbox" id="p-hosts-enabled" .checked="${profileData.config.hostsEnabled !== false}">
                <span class="toggle-track">
                  <span class="toggle-knob"></span>
                </span>
              </label>
            </div>

            <div class="form-field">
              <label class="form-label">DNS Resolver</label>
              <select id="p-dns" class="select" .value="${profileData.config.dnsProvider || 'cloudflare'}" style="width: 100%;">
                <option value="system">System Default</option>
                <option value="cloudflare">Cloudflare (1.1.1.1)</option>
                <option value="google">Google DNS (8.8.8.8)</option>
                <option value="quad9">Quad9 (9.9.9.9)</option>
              </select>
            </div>

            <div class="form-field">
              <label class="form-label">Blocker Extensions</label>
              <div class="checkbox-grid">
                <label class="checkbox-item">
                  <input type="checkbox" id="p-ext-porn" .checked="${profileData.config.extensions?.includes('porn')}"> Pornography
                </label>
                <label class="checkbox-item">
                  <input type="checkbox" id="p-ext-gambling" .checked="${profileData.config.extensions?.includes('gambling')}"> Gambling
                </label>
                <label class="checkbox-item">
                  <input type="checkbox" id="p-ext-fakenews" .checked="${profileData.config.extensions?.includes('fakenews')}"> Fake News
                </label>
                <label class="checkbox-item">
                  <input type="checkbox" id="p-ext-social" .checked="${profileData.config.extensions?.includes('social')}"> Social Media
                </label>
              </div>
            </div>
          </div>
          <div class="dialog-footer">
            <button class="btn btn-ghost" @click="${this.closeModal}">Cancel</button>
            <button class="btn btn-primary" @click="${this.saveProfile}">Save Profile</button>
          </div>
        </div>
      </div>
    `;
  }

  openCreateModal() {
    this.editingProfile = null;
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.editingProfile = null;
  }

  editProfile(profile: any) {
    this.editingProfile = profile;
    this.isModalOpen = true;
  }

  saveProfile() {
    const nameEl = this.querySelector('#p-name') as HTMLInputElement;
    const descEl = this.querySelector('#p-desc') as HTMLInputElement;
    const iconEl = this.querySelector('#p-icon') as HTMLSelectElement;
    const hostsEnabledEl = this.querySelector('#p-hosts-enabled') as HTMLInputElement;
    const dnsEl = this.querySelector('#p-dns') as HTMLSelectElement;

    if (!nameEl || !descEl) return;

    const name = nameEl.value.trim();
    const description = descEl.value.trim();
    if (!name) {
      import('../../../resources/js/components/toast.js').then(({ toast }) => {
        toast.error('Profile name is required');
      });
      return;
    }

    // Extensions collection
    const extensions: string[] = [];
    if ((this.querySelector('#p-ext-porn') as HTMLInputElement)?.checked) extensions.push('porn');
    if ((this.querySelector('#p-ext-gambling') as HTMLInputElement)?.checked) extensions.push('gambling');
    if ((this.querySelector('#p-ext-fakenews') as HTMLInputElement)?.checked) extensions.push('fakenews');
    if ((this.querySelector('#p-ext-social') as HTMLInputElement)?.checked) extensions.push('social');

    const profileConfig = {
      hostsEnabled: hostsEnabledEl ? hostsEnabledEl.checked : true,
      extensions,
      dnsProvider: dnsEl ? dnsEl.value : 'cloudflare'
    };

    const currentProfiles = [...(store.get('profiles') || [])];

    if (this.editingProfile) {
      // Edit mode
      const idx = currentProfiles.findIndex((p: any) => p.id === this.editingProfile.id);
      if (idx > -1) {
        currentProfiles[idx] = {
          ...this.editingProfile,
          name,
          description,
          icon: iconEl ? iconEl.value : 'monitor',
          config: profileConfig
        };
        
        // If editing active profile, update active configs in store
        const activeProfileId = store.get('activeProfileId');
        if (this.editingProfile.id === activeProfileId) {
          store.update({
            hostsEnabled: profileConfig.hostsEnabled,
            enabledExtensions: profileConfig.extensions,
            dnsProvider: profileConfig.dnsProvider,
            dnsMode: profileConfig.dnsProvider === 'system' ? 'system' : 'custom',
            hasUnsavedChanges: true
          });
        }
      }
    } else {
      // Create mode
      const newId = name.toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Date.now();
      const newProfile = {
        id: newId,
        name,
        description,
        icon: iconEl ? iconEl.value : 'monitor',
        isProtected: false,
        config: profileConfig
      };
      currentProfiles.push(newProfile);
    }

    store.set('profiles', currentProfiles);
    
    import('../../../resources/js/components/toast.js').then(({ toast }) => {
      toast.success(this.editingProfile ? 'Profile updated successfully!' : 'New profile created!');
    });

    this.closeModal();
  }

  activateProfile(id: string) {
    const profiles = store.get('profiles') || [];
    const profile = profiles.find((p: any) => p.id === id);
    if (!profile) return;

    store.update({
      activeProfileId: id,
      hostsEnabled: profile.config.hostsEnabled,
      enabledExtensions: profile.config.extensions || [],
      dnsProvider: profile.config.dnsProvider || 'cloudflare',
      dnsMode: profile.config.dnsProvider === 'system' ? 'system' : 'custom',
      hasUnsavedChanges: true
    });

    import('../../../resources/js/components/toast.js').then(({ toast }) => {
      toast.success(`Profile "${profile.name}" activated. Apply changes to commit.`);
    });
  }

  deleteProfile(id: string) {
    const profiles = store.get('profiles') || [];
    const target = profiles.find((p: any) => p.id === id);
    if (!target) return;

    import('../../../resources/js/components/modal.js').then(({ confirm }) => {
      confirm(`Delete profile "${target.name}"? This cannot be undone.`, () => {
        const current = [...(store.get('profiles') || [])];
        const idx = current.findIndex((p: any) => p.id === id);
        if (idx > -1) {
          current.splice(idx, 1);
          store.set('profiles', current);

          import('../../../resources/js/components/toast.js').then(({ toast }) => {
            toast.info(`Profile "${target.name}" deleted.`);
          });
        }
      }, { title: 'Delete Profile', confirmText: 'Delete', dangerous: true });
    });
  }
}
customElements.define('view-profiles', ViewProfiles);
