/**
 * Password Hashing
 *
 * SHA-256 via the Web Crypto API, so the lock password is never stored or
 * compared as plaintext. This is a lightweight deterrent proportionate to
 * the threat model documented in the Security view (a local, single-user
 * lock screen — not defense against an attacker with disk access). It is
 * not a proper password KDF: no salt, no stretching. Swap in PBKDF2 /
 * bcrypt / argon2 if this ever needs to resist offline brute force.
 */
export async function hashPassword(plain) {
    const data = new TextEncoder().encode(plain);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}
