
const db = require('./db');

async function cancelBooking(bookingId) {
    const client = await db.connect();

    try {
        await client.query('BEGIN');

        const booking = await client.query(
            "SELECT * FROM bookings WHERE id=$1 FOR UPDATE",
            [bookingId]
        );

        if (!booking.rows.length)
            throw new Error("Not found");

        await client.query(
            "UPDATE bookings SET status='CANCELLED' WHERE id=$1",
            [bookingId]
        );

        await client.query(
            "UPDATE payments SET status='REFUNDED' WHERE booking_id=$1",
            [bookingId]
        );

        await client.query('COMMIT');

    } catch(err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

module.exports = { cancelBooking };
