
const db = require('./db');

async function createBooking(userId, partnerId, date, startTime, endTime) {
    const client = await db.connect();

    try {
        await client.query('BEGIN');

        // Check if the slot is already booked by the same partner for the same date
        const check = await client.query(
            `SELECT id FROM bookings
             WHERE partner_id=$1 AND booking_date=$2
             AND slot_start=$3 AND slot_end=$4
             FOR UPDATE`,
            [partnerId, date, startTime, endTime]
        );
        console.log("Check:", check.rows);
        // const check = await client.query(
        //     `SELECT id FROM bookings
        //      WHERE partner_id = $1
        //      AND booking_date = $2
        //      AND slot_start < $4
        //      AND slot_end > $3
        //      FOR UPDATE`,
        //     [partnerId, date, startTime, endTime]
        // );
        // console.log("Overlap check:", check.rows);        

        if (check.rows.length > 0) {
            throw new Error("Slot already booked");
        }

        const result = await client.query(
            `INSERT INTO bookings(user_id, partner_id, booking_date, slot_start, slot_end, status)
             VALUES($1,$2,$3,$4,$5,'CONFIRMED')
             RETURNING *`,
            [userId, partnerId, date, startTime, endTime]
        );

        await client.query('COMMIT');
        return result.rows[0];

    } catch(err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

module.exports = { createBooking };
