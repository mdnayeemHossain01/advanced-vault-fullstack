const { Pool } = require('pg');
require('dotenv').config();

// Create a new connection pool using the variables from our .env file
const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
});

// A helpful listener to confirm our database is wired up correctly
pool.on('connect', () => {
    console.log('🔗 Connected to the PostgreSQL database.');
});

// Export a query function so our server can run SQL commands
module.exports = {
    query: (text, params) => pool.query(text, params),
};