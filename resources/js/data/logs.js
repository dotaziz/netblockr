/**
 * Activity Log Entries (Dummy)
 */

export const DEFAULT_LOGS = [
    {
        id: 1,
        timestamp: '2026-01-18T14:32:01Z',
        type: 'applied',
        message: 'Hosts file updated with 147,892 entries',
        user: 'Administrator'
    },
    {
        id: 2,
        timestamp: '2026-01-18T14:31:58Z',
        type: 'changed',
        message: 'DNS changed to Cloudflare (1.1.1.1)',
        user: 'Administrator'
    },
    {
        id: 3,
        timestamp: '2026-01-18T14:31:45Z',
        type: 'changed',
        message: 'Enabled Porn extension',
        user: 'Administrator'
    },
    {
        id: 4,
        timestamp: '2026-01-17T09:15:22Z',
        type: 'whitelist',
        message: 'Added example.com to whitelist',
        user: 'Administrator'
    },
    {
        id: 5,
        timestamp: '2026-01-16T18:42:10Z',
        type: 'profile',
        message: 'Switched to "Home Network" profile',
        user: 'Administrator'
    },
    {
        id: 6,
        timestamp: '2026-01-15T10:00:00Z',
        type: 'update',
        message: 'Blocklists updated from source',
        user: 'System'
    },
    {
        id: 7,
        timestamp: '2026-01-14T08:30:00Z',
        type: 'schedule',
        message: 'Schedule "Bedtime" triggered',
        user: 'System'
    },
    {
        id: 8,
        timestamp: '2026-01-13T21:00:00Z',
        type: 'applied',
        message: 'Schedule "School Hours" activated Kids Mode',
        user: 'System'
    }
];

/**
 * Log type configurations
 */
export const LOG_TYPES = {
    applied: { label: 'Applied', class: 'log-type-success' },
    changed: { label: 'Changed', class: 'log-type-info' },
    whitelist: { label: 'Whitelist', class: 'log-type-warning' },
    profile: { label: 'Profile', class: 'log-type-info' },
    update: { label: 'Update', class: 'log-type-success' },
    schedule: { label: 'Schedule', class: 'log-type-neutral' },
    error: { label: 'Error', class: 'log-type-danger' }
};

/**
 * Get log type config
 * @param {string} type - Log type
 * @returns {object} - Type config
 */
export function getLogType(type) {
    return LOG_TYPES[type] || LOG_TYPES.changed;
}

export default DEFAULT_LOGS;
