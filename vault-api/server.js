const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const db = require('./db');
const { deriveKey, encryptPassword, decryptPassword, generateSecurePassword } = require('./crypto');

const app = express();

// ── Security: restrict to localhost only ──────────────────────────────────────
app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: ['GET', 'POST', 'DELETE'],
}));

// ── Security: body size cap (prevents large payload attacks) ──────────────────
app.use(express.json({ limit: '16kb' }));

// ── Security: basic hardening headers ────────────────────────────────────────
app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    next();
});

// ── Rate limiter: brute-force protection on all auth endpoints ────────────────
// Tracks failed attempts per IP. Locks out for 15 min after 10 failures.
const failedAttempts = new Map(); // ip → { count, lockedUntil }

function checkRateLimit(ip) {
    const now = Date.now();
    const record = failedAttempts.get(ip) || { count: 0, lockedUntil: 0 };

    if (record.lockedUntil > now) {
        const remaining = Math.ceil((record.lockedUntil - now) / 60000);
        throw new Error(`Too many failed attempts. Try again in ${remaining} minute(s).`);
    }
    return record;
}

function recordFailure(ip) {
    const record = failedAttempts.get(ip) || { count: 0, lockedUntil: 0 };
    record.count += 1;
    if (record.count >= 10) {
        record.lockedUntil = Date.now() + 15 * 60 * 1000; // 15 min lockout
        record.count = 0;
    }
    failedAttempts.set(ip, record);
}

function recordSuccess(ip) {
    failedAttempts.delete(ip);
}

// ── Helper: Authenticate & return encryption key ──────────────────────────────
function authenticateAndGetKey(masterPassword, ip) {
    checkRateLimit(ip);
    const data = db.load();
    if (!data.vault_config) throw new Error("Vault not initialized.");

    const salt = Buffer.from(data.vault_config.salt, 'hex');
    const encryptedCanary = Buffer.from(data.vault_config.canary, 'hex');
    const key = deriveKey(masterPassword, salt);

    if (decryptPassword(encryptedCanary, key) !== 'vault_is_verified!') {
        recordFailure(ip);
        throw new Error("Invalid master password.");
    }
    recordSuccess(ip);
    return key;
}

function encryptField(value, key) {
    if (!value) return null;
    return encryptPassword(value, key).toString('hex');
}

function decryptField(hex, key) {
    if (!hex) return null;
    return decryptPassword(Buffer.from(hex, 'hex'), key);
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Initialize vault
// ─────────────────────────────────────────────────────────────────────────────
app.post('/api/init', (req, res) => {
    try {
        const { masterPassword } = req.body;
        if (!masterPassword || masterPassword.length < 8) {
            return res.status(400).json({ error: "Master password must be at least 8 characters." });
        }
        const data = db.load();
        if (data.vault_config) return res.status(400).json({ error: "Vault already initialized." });

        const salt = crypto.randomBytes(16);
        const key = deriveKey(masterPassword, salt);
        const canary = encryptPassword("vault_is_verified!", key);

        data.vault_config = {
            salt: salt.toString('hex'),
            canary: canary.toString('hex'),
            version: 2,
            createdAt: new Date().toISOString(),
        };
        db.save(data);
        res.json({ message: "Vault successfully initialized!" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Verify master password (used by login screen — no data returned)
// ─────────────────────────────────────────────────────────────────────────────
app.post('/api/verify', (req, res) => {
    try {
        const { masterPassword } = req.body;
        const ip = req.ip;
        authenticateAndGetKey(masterPassword, ip);
        res.json({ valid: true });
    } catch (error) {
        const status = error.message.includes("Too many") ? 429 : 401;
        res.status(status).json({ error: error.message });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. List all entries (metadata only — no decryption, no auth needed)
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/passwords/list', (_req, res) => {
    try {
        const data = db.load();
        const entries = Object.values(data.passwords).map(e => ({
            id: e.id,
            service: e.service,
            username_set: !!e.username,
            category: e.category || 'General',
            url: e.url || null,
            updatedAt: e.updatedAt,
            createdAt: e.createdAt,
        }));
        entries.sort((a, b) => a.service.localeCompare(b.service));
        res.json({ entries });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Get unique categories
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/passwords/categories', (_req, res) => {
    try {
        const data = db.load();
        const cats = [...new Set(
            Object.values(data.passwords).map(e => e.category || 'General')
        )].sort();
        res.json({ categories: cats });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. Add or update an entry (requires master password)
// ─────────────────────────────────────────────────────────────────────────────
app.post('/api/passwords', (req, res) => {
    try {
        const { masterPassword, id, service, password, notes, category, url } = req.body;
        const key = authenticateAndGetKey(masterPassword, req.ip);
        const data = db.load();

        const now = new Date().toISOString();
        const entryId = id || crypto.randomUUID();
        const existing = data.passwords[entryId];

        const passwordToSave = password || (!id ? generateSecurePassword() : null);

        data.passwords[entryId] = {
            id: entryId,
            service: (service || existing?.service || '').trim(),
            password: passwordToSave ? encryptField(passwordToSave, key) : existing?.password,
            notes: notes !== undefined ? encryptField(notes, key) : existing?.notes,
            category: category || existing?.category || 'General',
            url: url !== undefined ? (url || null) : existing?.url,
            createdAt: existing?.createdAt || now,
            updatedAt: now,
        };

        db.save(data);
        res.json({
            message: `Password for ${service} secured.`,
            id: entryId,
            generatedPassword: !password && !id ? passwordToSave : null,
        });
    } catch (error) {
        const status = error.message.includes("Too many") ? 429 : 401;
        res.status(status).json({ error: error.message });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. Get a single decrypted entry (requires master password)
// ─────────────────────────────────────────────────────────────────────────────
app.post('/api/passwords/get', (req, res) => {
    try {
        const { masterPassword, id } = req.body;
        const key = authenticateAndGetKey(masterPassword, req.ip);
        const data = db.load();

        const entry = data.passwords[id];
        if (!entry) return res.status(404).json({ error: "Entry not found." });

        res.json({
            id: entry.id,
            service: entry.service,
            password: decryptField(entry.password, key),
            notes: decryptField(entry.notes, key),
            category: entry.category,
            url: entry.url,
            createdAt: entry.createdAt,
            updatedAt: entry.updatedAt,
        });
    } catch (error) {
        const status = error.message.includes("Too many") ? 429 : 401;
        res.status(status).json({ error: error.message });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. Delete an entry (requires master password)
// ─────────────────────────────────────────────────────────────────────────────
app.delete('/api/passwords/:id', (req, res) => {
    try {
        const { masterPassword } = req.body;
        authenticateAndGetKey(masterPassword, req.ip);
        const data = db.load();

        if (!data.passwords[req.params.id]) {
            return res.status(404).json({ error: "Entry not found." });
        }
        delete data.passwords[req.params.id];
        db.save(data);
        res.json({ message: "Entry deleted." });
    } catch (error) {
        const status = error.message.includes("Too many") ? 429 : 401;
        res.status(status).json({ error: error.message });
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. Generate a secure password preview
// ─────────────────────────────────────────────────────────────────────────────
app.post('/api/generate-password', (_req, res) => {
    res.json({ password: generateSecurePassword() });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`\n  Advanced Vault API`);
    console.log(`  Running on http://localhost:${PORT}`);
    console.log(`  CORS restricted to localhost:3000\n`);
});
