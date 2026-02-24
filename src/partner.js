
const db = require('./db');

async function assignPartner(city, date, startTime, endTime) {
    const result = await db.query(
        `SELECT p.id, COUNT(b.id) workload
         FROM partners p
         LEFT JOIN bookings b ON p.id=b.partner_id
         AND b.status IN ('PENDING','CONFIRMED')
         WHERE p.city=$1
         AND p.id NOT IN (
             SELECT partner_id FROM bookings
             WHERE booking_date=$2
             AND slot_start=$3
             AND slot_end=$4
         )
         GROUP BY p.id
         ORDER BY workload ASC
         LIMIT 1`,
        [city, date, startTime, endTime]
    );

    return result.rows[0];
}

module.exports = { assignPartner };
