const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = path.join(__dirname, 'vault.json');

function load() {
    if (!fs.existsSync(DB_PATH)) {
        return { vault_config: null, passwords: {} };
    }
    const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));

    // --- Migration: v1 (flat hex strings keyed by service name) → v2 (UUID-keyed entry objects) ---
    if (data.vault_config && !data.vault_config.version) {
        const migrated = {};
        const now = new Date().toISOString();
        for (const [service, value] of Object.entries(data.passwords || {})) {
            if (typeof value === 'string') {
                const id = crypto.randomUUID();
                migrated[id] = {
                    id,
                    service,
                    password: value,
                    notes: null,
                    category: 'General',
                    url: null,
                    createdAt: now,
                    updatedAt: now,
                };
            } else {
                migrated[value.id] = value;
            }
        }
        data.passwords = migrated;
        data.vault_config.version = 2;
        save(data);
        console.log('Migrated vault.json from v1 → v2');
    }

    return data;
}

function save(data) {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

module.exports = { load, save };
