
const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    user: 'vinaymaggidi',
    password: '',
    database: 'booking_system',
    port: 5432
});

module.exports = pool;
