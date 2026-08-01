/**
 * Schedule Rules Data (Dummy)
 */

export const DEFAULT_SCHEDULES = [
    {
        id: 'school-hours',
        name: 'School Hours',
        enabled: true,
        startTime: '08:00',
        endTime: '15:00',
        days: ['mon', 'tue', 'wed', 'thu', 'fri'],
        action: {
            type: 'profile',
            profileId: 'kids',
            // Snapshot of the 'kids' profile's config (see data/profiles.js)
            // so the daemon can apply it without needing to know about
            // frontend-only profile records.
            profileConfig: {
                hostsEnabled: true,
                extensions: ['fakenews', 'gambling', 'porn', 'social'],
                dnsProvider: 'cleanbrowsing-family',
                dnsMode: 'custom'
            }
        },
        createdAt: '2026-01-12T10:00:00Z'
    },
    {
        id: 'bedtime',
        name: 'Bedtime',
        enabled: true,
        startTime: '21:00',
        endTime: '06:00',
        days: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
        action: {
            // Was 'block-category', which the scheduler doesn't recognize
            // (it only checks for 'profile' | 'category') — this schedule
            // silently did nothing when triggered.
            type: 'category',
            category: 'social'
        },
        createdAt: '2026-01-12T10:05:00Z'
    },
    {
        id: 'weekend-relaxed',
        name: 'Weekend Relaxed',
        enabled: false,
        startTime: '10:00',
        endTime: '22:00',
        days: ['sat', 'sun'],
        action: {
            type: 'profile',
            profileId: 'home',
            profileConfig: {
                hostsEnabled: true,
                extensions: ['porn'],
                dnsProvider: 'cloudflare',
                dnsMode: 'custom'
            }
        },
        createdAt: '2026-01-14T15:30:00Z'
    }
];

/**
 * Day abbreviation mapping
 */
export const DAYS = {
    sun: { short: 'S', full: 'Sunday', index: 0 },
    mon: { short: 'M', full: 'Monday', index: 1 },
    tue: { short: 'T', full: 'Tuesday', index: 2 },
    wed: { short: 'W', full: 'Wednesday', index: 3 },
    thu: { short: 'T', full: 'Thursday', index: 4 },
    fri: { short: 'F', full: 'Friday', index: 5 },
    sat: { short: 'S', full: 'Saturday', index: 6 }
};

/**
 * Get schedule by ID
 * @param {string} id - Schedule ID
 * @returns {object|null} - Schedule data
 */
export function getSchedule(id) {
    return DEFAULT_SCHEDULES.find(s => s.id === id) || null;
}

/**
 * Get active schedules
 * @returns {object[]} - Enabled schedules
 */
export function getActiveSchedules() {
    return DEFAULT_SCHEDULES.filter(s => s.enabled);
}

export default DEFAULT_SCHEDULES;
