const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';

// 1. Key Derivation (Translating Python's hashlib.scrypt)
function deriveKey(masterPassword, salt) {
    // We use the exact same parameters as your Python version to ensure compatibility
    return crypto.scryptSync(masterPassword, salt, 32, { N: 16384, r: 8, p: 1 });
}

// 2. Encryption (Translating Python's AESGCM.encrypt)
function encryptPassword(text, key) {
    const iv = crypto.randomBytes(12); // 12-byte nonce
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(text, 'utf8');
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    
    const authTag = cipher.getAuthTag(); // 16-byte authentication tag
    
    // Combine IV + Ciphertext + AuthTag exactly like the Python prototype did
    return Buffer.concat([iv, encrypted, authTag]);
}

// 3. Decryption (Translating Python's AESGCM.decrypt)
function decryptPassword(encryptedBuffer, key) {
    try {
        // Extract the pieces based on their byte lengths
        const iv = encryptedBuffer.subarray(0, 12);
        const authTag = encryptedBuffer.subarray(encryptedBuffer.length - 16);
        const encryptedText = encryptedBuffer.subarray(12, encryptedBuffer.length - 16);

        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(authTag);
        
        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        
        return decrypted.toString('utf8');
    } catch (error) {
        return null; // Decryption failed (wrong password or tampered data)
    }
}

// 4. Password Generator
function generateSecurePassword(length = 16) {
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+";
    let password = "";
    const randomValues = crypto.randomBytes(length);
    for (let i = 0; i < length; i++) {
        password += charset[randomValues[i] % charset.length];
    }
    return password;
}

// Export the functions so our other files can use them
module.exports = { 
    deriveKey, 
    encryptPassword, 
    decryptPassword, 
    generateSecurePassword 
};