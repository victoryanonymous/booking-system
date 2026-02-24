
const db = require('./db');

async function handleWebhook(event) {
    const client = await db.connect();

    try {
        await client.query('BEGIN');

        const existing = await client.query(
            "SELECT id FROM payments WHERE provider_payment_id=$1 FOR UPDATE",
            [event.payment_id]
        );

        if (existing.rows.length === 0) {
            await client.query(
                `INSERT INTO payments
                (booking_id, provider_payment_id, amount, currency, status)
                VALUES($1,$2,$3,$4,$5)`,
                [event.booking_id, event.payment_id, event.amount, event.currency, event.status]
            );
        }

        if (event.status === "SUCCESS") {
            await client.query(
                "UPDATE bookings SET status='CONFIRMED' WHERE id=$1",
                [event.booking_id]
            );
        }

        await client.query('COMMIT');

    } catch(err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

module.exports = { handleWebhook };
