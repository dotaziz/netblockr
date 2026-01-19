/**
 * Steven Black Hosts Configuration
 * Data module for hosts blocking
 */

export const HOSTS_CONFIG = {
    base: {
        id: 'unified',
        name: 'Unified Hosts',
        description: 'Adware + Malware',
        domains: 73824,
        locked: true,
        sources: [
            { name: 'AdAway', url: 'https://adaway.org', license: 'CC BY 3.0' },
            { name: 'MVPS', url: 'https://winhelp2002.mvps.org', license: 'CC BY-NC-SA 4.0' },
            { name: 'Dan Pollock', url: 'https://someonewhocares.org', license: 'Non-commercial' },
            { name: 'URLHaus', url: 'https://urlhaus.abuse.ch', license: 'CC0' },
            { name: 'yoyo.org', url: 'https://pgl.yoyo.org/adservers', license: 'Open' },
            { name: 'hostsVN', url: 'https://github.com/bigdargon/hostsVN', license: 'MIT' },
            { name: 'KADhosts', url: 'https://github.com/PolishFiltersTeam/KADhosts', license: 'CC BY-SA 4.0' }
        ]
    },
    extensions: {
        fakenews: {
            id: 'fakenews',
            name: 'Fakenews',
            description: 'Misinformation and clickbait sources',
            domains: 2188,
            withBase: 76476
        },
        gambling: {
            id: 'gambling',
            name: 'Gambling',
            description: 'Online casinos and betting platforms',
            domains: 5851,
            withBase: 80127
        },
        porn: {
            id: 'porn',
            name: 'Porn',
            description: 'Adult content websites',
            domains: 76477,
            withBase: 150046
        },
        social: {
            id: 'social',
            name: 'Social',
            description: 'Facebook, Instagram, TikTok, Twitter, etc.',
            domains: 3243,
            withBase: 77502
        }
    },
    // Pre-calculated domain counts for all combinations
    combinations: {
        '': 73824,
        'fakenews': 76476,
        'gambling': 80127,
        'porn': 150046,
        'social': 77502,
        'fakenews-gambling': 82315,
        'fakenews-porn': 152234,
        'fakenews-social': 79690,
        'gambling-porn': 155885,
        'gambling-social': 83341,
        'porn-social': 153258,
        'fakenews-gambling-porn': 158073,
        'fakenews-gambling-social': 85529,
        'fakenews-porn-social': 155446,
        'gambling-porn-social': 159097,
        'fakenews-gambling-porn-social': 161285
    }
};

/**
 * Get the GitHub raw URL for the hosts file based on selected extensions
 * @param {string[]} extensions - Array of extension IDs (alphabetically sorted)
 * @returns {string} - URL to the hosts file
 */
export function getHostsUrl(extensions = []) {
    const baseUrl = 'https://raw.githubusercontent.com/StevenBlack/hosts/master';
    
    if (!extensions || extensions.length === 0) {
        return `${baseUrl}/hosts`;
    }
    
    // Sort alphabetically (required by Steven Black's naming convention)
    const sorted = [...extensions].sort();
    const path = sorted.join('-');
    
    return `${baseUrl}/alternates/${path}/hosts`;
}

/**
 * Get total domain count for a combination of extensions
 * @param {string[]} extensions - Array of extension IDs
 * @returns {number} - Total domains blocked
 */
export function getTotalDomains(extensions = []) {
    if (!extensions || extensions.length === 0) {
        return HOSTS_CONFIG.base.domains;
    }
    
    const sorted = [...extensions].sort();
    const key = sorted.join('-');
    
    return HOSTS_CONFIG.combinations[key] || HOSTS_CONFIG.base.domains;
}

/**
 * Get extension info by ID
 * @param {string} id - Extension ID
 * @returns {object|null} - Extension data
 */
export function getExtension(id) {
    return HOSTS_CONFIG.extensions[id] || null;
}

export default HOSTS_CONFIG;
