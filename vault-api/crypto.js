const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';

// 1. Key Derivation — scrypt (memory-hard, brute-force resistant)
function deriveKey(masterPassword, salt) {
    return crypto.scryptSync(masterPassword, salt, 32, { N: 16384, r: 8, p: 1 });
}

// 2. Encryption — AES-256-GCM with random 96-bit IV per encryption
function encryptPassword(text, key) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    let encrypted = cipher.update(text, 'utf8');
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    const authTag = cipher.getAuthTag(); // 128-bit GCM authentication tag

    // Layout: [12B IV][ciphertext][16B auth tag]
    return Buffer.concat([iv, encrypted, authTag]);
}

// 3. Decryption — verifies auth tag before returning plaintext
function decryptPassword(encryptedBuffer, key) {
    try {
        const iv = encryptedBuffer.subarray(0, 12);
        const authTag = encryptedBuffer.subarray(encryptedBuffer.length - 16);
        const encryptedText = encryptedBuffer.subarray(12, encryptedBuffer.length - 16);

        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(authTag);

        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        return decrypted.toString('utf8');
    } catch {
        return null; // Wrong key or tampered data
    }
}

// 4. Cryptographically secure password generator
// Uses rejection sampling to eliminate modulo bias
function generateSecurePassword(length = 20) {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+';
    const charsetLen = charset.length;
    // Discard bytes >= this value to avoid modulo bias
    const maxValid = 256 - (256 % charsetLen);

    let password = '';
    while (password.length < length) {
        const buf = crypto.randomBytes(length * 2);
        for (let i = 0; i < buf.length && password.length < length; i++) {
            if (buf[i] < maxValid) {
                password += charset[buf[i] % charsetLen];
            }
        }
    }
    return password;
}

module.exports = { deriveKey, encryptPassword, decryptPassword, generateSecurePassword };
