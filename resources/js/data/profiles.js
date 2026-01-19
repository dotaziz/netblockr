/**
 * User Profiles Data (Dummy)
 */

export const DEFAULT_PROFILES = [
    {
        id: 'home',
        name: 'Home Network',
        description: 'Standard protection for home use',
        icon: 'home',
        isActive: true,
        isProtected: false,
        config: {
            hostsEnabled: true,
            extensions: ['porn'],
            dnsProvider: 'cloudflare',
            customDns: null
        },
        createdAt: '2026-01-10T08:00:00Z',
        updatedAt: '2026-01-18T10:30:00Z'
    },
    {
        id: 'kids',
        name: 'Kids Mode',
        description: 'Maximum protection for children',
        icon: 'users',
        isActive: false,
        isProtected: true,
        config: {
            hostsEnabled: true,
            extensions: ['fakenews', 'gambling', 'porn', 'social'],
            dnsProvider: 'cleanbrowsing-family',
            customDns: null
        },
        createdAt: '2026-01-10T08:05:00Z',
        updatedAt: '2026-01-15T14:22:00Z'
    },
    {
        id: 'work',
        name: 'Work Mode',
        description: 'Minimal blocking for productivity',
        icon: 'monitor',
        isActive: false,
        isProtected: false,
        config: {
            hostsEnabled: true,
            extensions: [],
            dnsProvider: 'system',
            customDns: null
        },
        createdAt: '2026-01-10T08:10:00Z',
        updatedAt: '2026-01-12T09:15:00Z'
    },
    {
        id: 'guest',
        name: 'Guest Network',
        description: 'Basic ad blocking for guests',
        icon: 'wifi',
        isActive: false,
        isProtected: true,
        config: {
            hostsEnabled: true,
            extensions: ['gambling'],
            dnsProvider: 'cloudflare',
            customDns: null
        },
        createdAt: '2026-01-11T16:30:00Z',
        updatedAt: '2026-01-11T16:30:00Z'
    }
];

/**
 * Get profile by ID
 * @param {string} id - Profile ID
 * @returns {object|null} - Profile data
 */
export function getProfile(id) {
    return DEFAULT_PROFILES.find(p => p.id === id) || null;
}

/**
 * Get active profile
 * @returns {object|null} - Active profile
 */
export function getActiveProfile() {
    return DEFAULT_PROFILES.find(p => p.isActive) || null;
}

export default DEFAULT_PROFILES;
