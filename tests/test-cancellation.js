const db = require('../src/db');
const { cancelBooking } = require('../src/cancellation');

const userId = "11111111-1111-1111-1111-111111111111";

async function testCancellation() {

    console.log("Cleaning tables...");
    await db.query("DELETE FROM payments");
    await db.query("DELETE FROM bookings");
    await db.query("DELETE FROM partners");

    const partner = await db.query(`
        INSERT INTO partners(name, city)
        VALUES('Cancel Partner', 'Hyderabad')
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
            '2026-03-03',
            '10:00',
            '11:00',
            'CONFIRMED'
        )
        RETURNING *
    `, [userId, partner.rows[0].id]);

    const bookingId = booking.rows[0].id;

    await db.query(`
        INSERT INTO payments(
            booking_id,
            provider_payment_id,
            amount,
            currency,
            status
        )
        VALUES(
            $1,
            'pay_cancel',
            200,
            'INR',
            'SUCCESS'
        )
    `, [bookingId]);

    console.log("Booking created:", bookingId);

    console.log("\nCancelling booking...");

    await cancelBooking(bookingId);

    const updatedBooking = await db.query(
        "SELECT status FROM bookings WHERE id=$1",
        [bookingId]
    );

    const payment = await db.query(
        "SELECT status FROM payments WHERE booking_id=$1",
        [bookingId]
    );

    console.log("Booking status:", updatedBooking.rows[0].status);
    console.log("Payment status:", payment.rows[0].status);

    if (
        updatedBooking.rows[0].status === "CANCELLED" &&
        payment.rows[0].status === "REFUNDED"
    )
        console.log("TEST PASSED ✅");
    else
        console.log("TEST FAILED ❌");

    process.exit();
}

testCancellation();
