const db = require('../src/db');
const { handleWebhook } = require('../src/payment');

const userId = "11111111-1111-1111-1111-111111111111";

async function testPaymentWebhook() {

    console.log("Cleaning tables...");
    await db.query("DELETE FROM payments");
    await db.query("DELETE FROM bookings");
    await db.query("DELETE FROM partners");

    const partner = await db.query(`
        INSERT INTO partners(name, city)
        VALUES('Payment Partner', 'Hyderabad')
        RETURNING *
    `);

    const booking = await db.query(`
        INSERT INTO bookings(
            user_id,
            partner_id,
            booking_date,
            slot_start,
            slot_end,
            status
        )
        VALUES(
            $1,
            $2,
            '2026-03-02',
            '10:00',
            '11:00',
            'PENDING'
        )
        RETURNING *
    `, [userId, partner.rows[0].id]);

    const bookingId = booking.rows[0].id;

    console.log("Booking created:", bookingId);

    const webhook = {
        payment_id: "pay_123",
        booking_id: bookingId,
        amount: 100,
        currency: "INR",
        status: "SUCCESS"
    };
    console.log("\nTest 1: First webhook");
    await handleWebhook(webhook);
    console.log("Payment inserted");

    console.log("\nTest 2: Duplicate webhook");
    await handleWebhook(webhook);
    console.log("Duplicate handled safely");
    const payments = await db.query(
        "SELECT * FROM payments WHERE provider_payment_id='pay_123'"
    );
    console.log("Payment count:", payments.rows.length);
    if (payments.rows.length === 1) {
        console.log("TEST PASSED ✅");
    } else {
        console.log("TEST FAILED ❌");
    }

    process.exit();
}

testPaymentWebhook();
