/**
 * Whitelisted Domains Data (Dummy)
 */

export const DEFAULT_WHITELIST = [
    {
        id: 1,
        domain: 'example.com',
        addedAt: '2026-01-15T10:30:00Z',
        reason: 'Required for work'
    },
    {
        id: 2,
        domain: 'cdn.jsdelivr.net',
        addedAt: '2026-01-12T14:22:00Z',
        reason: 'Developer tools'
    },
    {
        id: 3,
        domain: 'analytics.google.com',
        addedAt: '2026-01-10T09:15:00Z',
        reason: 'Work analytics dashboard'
    },
    {
        id: 4,
        domain: 'fonts.googleapis.com',
        addedAt: '2026-01-08T11:45:00Z',
        reason: 'Web fonts required'
    },
    {
        id: 5,
        domain: 'api.stripe.com',
        addedAt: '2026-01-05T16:20:00Z',
        reason: 'Payment processing'
    }
];

/**
 * Check if domain is whitelisted
 * @param {string} domain - Domain to check
 * @returns {boolean} - Is whitelisted
 */
export function isWhitelisted(domain) {
    return DEFAULT_WHITELIST.some(w => w.domain === domain);
}

/**
 * Get whitelist entry by domain
 * @param {string} domain - Domain to find
 * @returns {object|null} - Whitelist entry
 */
export function getEntry(domain) {
    return DEFAULT_WHITELIST.find(w => w.domain === domain) || null;
}

export default DEFAULT_WHITELIST;
