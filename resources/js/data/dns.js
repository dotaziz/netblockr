/**
 * DNS Providers Data
 */

export const DNS_PROVIDERS = {
    system: {
        id: 'system',
        name: 'System Default',
        description: 'DNS provided by your network or ISP',
        primary: null,
        secondary: null
    },
    cloudflare: {
        id: 'cloudflare',
        name: 'Cloudflare',
        description: 'Fast and privacy-focused DNS',
        primary: '1.1.1.1',
        secondary: '1.0.0.1'
    },
    'cloudflare-family': {
        id: 'cloudflare-family',
        name: 'Cloudflare Family',
        description: 'Blocks malware and adult content',
        primary: '1.1.1.3',
        secondary: '1.0.0.3',
        badge: 'Filtered'
    },
    google: {
        id: 'google',
        name: 'Google',
        description: 'Google Public DNS',
        primary: '8.8.8.8',
        secondary: '8.8.4.4'
    },
    quad9: {
        id: 'quad9',
        name: 'Quad9',
        description: 'Security-focused with threat blocking',
        primary: '9.9.9.9',
        secondary: '149.112.112.112',
        badge: 'Security'
    },
    opendns: {
        id: 'opendns',
        name: 'OpenDNS',
        description: 'Cisco Umbrella home DNS',
        primary: '208.67.222.222',
        secondary: '208.67.220.220'
    },
    'opendns-family': {
        id: 'opendns-family',
        name: 'OpenDNS FamilyShield',
        description: 'Pre-configured to block adult content',
        primary: '208.67.222.123',
        secondary: '208.67.220.123',
        badge: 'Family'
    },
    'cleanbrowsing-family': {
        id: 'cleanbrowsing-family',
        name: 'CleanBrowsing Family',
        description: 'Blocks adult content, proxies, and VPNs',
        primary: '185.228.168.168',
        secondary: '185.228.169.168',
        badge: 'Family'
    },
    adguard: {
        id: 'adguard',
        name: 'AdGuard DNS',
        description: 'Blocks ads and trackers at DNS level',
        primary: '94.140.14.14',
        secondary: '94.140.15.15',
        badge: 'Ad Block'
    },
    custom: {
        id: 'custom',
        name: 'Custom',
        description: 'Enter your own DNS servers',
        primary: '',
        secondary: '',
        isCustom: true
    }
};

/**
 * Get provider by ID
 * @param {string} id - Provider ID
 * @returns {object|null} - Provider data
 */
export function getProvider(id) {
    return DNS_PROVIDERS[id] || null;
}

/**
 * Format DNS display string
 * @param {object} provider - Provider object
 * @returns {string} - Formatted display string
 */
export function formatDnsDisplay(provider) {
    if (!provider || !provider.primary) {
        return 'System Default';
    }
    
    if (provider.secondary) {
        return `${provider.primary} / ${provider.secondary}`;
    }
    
    return provider.primary;
}

/**
 * Get all providers as array
 * @returns {object[]} - Array of providers
 */
export function getAllProviders() {
    return Object.values(DNS_PROVIDERS);
}

export default DNS_PROVIDERS;
