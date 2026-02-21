const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const db = require('./db');
const { deriveKey, encryptPassword, decryptPassword, generateSecurePassword } = require('./crypto');

const app = express();

// Middleware
app.use(cors()); // Allows our future frontend to make requests
app.use(express.json()); // Allows our API to read JSON bodies

// --- Helper: Authenticate & Derive Key ---
async function authenticateAndGetKey(masterPassword) {
    const { rows } = await db.query('SELECT salt, canary FROM vault_config WHERE id = 1');
    if (rows.length === 0) throw new Error("Vault not initialized.");
    
    const salt = Buffer.from(rows[0].salt, 'hex');
    const encryptedCanary = Buffer.from(rows[0].canary, 'hex');
    
    const key = deriveKey(masterPassword, salt);
    const verification = decryptPassword(encryptedCanary, key);
    
    if (verification !== 'vault_is_verified!') throw new Error("Invalid master password.");
    return key;
}

// --- REST API Endpoints ---

// 1. Initialize a new vault (Only used the very first time)
app.post('/api/init', async (req, res) => {
    try {
        const { masterPassword } = req.body;
        const { rows } = await db.query('SELECT * FROM vault_config WHERE id = 1');
        if (rows.length > 0) return res.status(400).json({ error: "Vault already exists!" });

        const salt = crypto.randomBytes(16);
        const key = deriveKey(masterPassword, salt);
        const canary = encryptPassword("vault_is_verified!", key);

        await db.query(
            'INSERT INTO vault_config (id, salt, canary) VALUES (1, $1, $2)',
            [salt.toString('hex'), canary.toString('hex')]
        );
        res.json({ message: "Vault successfully initialized!" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 2. Add or Generate a password
app.post('/api/passwords', async (req, res) => {
    try {
        const { masterPassword, service, password } = req.body;
        const key = await authenticateAndGetKey(masterPassword);
        
        // If no password is provided, generate a secure one!
        const passwordToSave = password || generateSecurePassword();
        const encrypted = encryptPassword(passwordToSave, key);

        await db.query(
            'INSERT INTO passwords (service, encrypted_password) VALUES ($1, $2) ON CONFLICT (service) DO UPDATE SET encrypted_password = EXCLUDED.encrypted_password',
            [service, encrypted.toString('hex')]
        );

        res.json({ 
            message: `Password for ${service} secured in database.`, 
            generatedPassword: password ? null : passwordToSave 
        });
    } catch (error) {
        res.status(401).json({ error: error.message });
    }
});

// 3. Retrieve a decrypted password
app.post('/api/passwords/get', async (req, res) => {
    try {
        const { masterPassword, service } = req.body;
        const key = await authenticateAndGetKey(masterPassword);
        
        const { rows } = await db.query('SELECT encrypted_password FROM passwords WHERE service = $1', [service]);
        if (rows.length === 0) return res.status(404).json({ error: "Service not found." });

        const encryptedBuffer = Buffer.from(rows[0].encrypted_password, 'hex');
        const decrypted = decryptPassword(encryptedBuffer, key);

        res.json({ service: service, password: decrypted });
    } catch (error) {
        res.status(401).json({ error: error.message });
    }
});

// Start the server
const PORT = process.env.PORT || 5000;

// --- GET ALL SAVED SERVICES ---
app.get('/api/passwords/list', async (req, res) => {
    try {
        // Just grab the names, sort them alphabetically
        const result = await pool.query('SELECT service FROM passwords ORDER BY service ASC');
        const services = result.rows.map(row => row.service);
        res.json({ services });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error while fetching services." });
    }
});
app.listen(PORT, () => {
    console.log(`🚀 Advanced Vault API is running on http://localhost:${PORT}`);
});