const db = require('../src/db');
const { createBooking } = require('../src/booking');

const userId1 = "11111111-1111-1111-1111-111111111111";
const userId2 = "22222222-2222-2222-2222-222222222222";
const userId3 = "33333333-3333-3333-3333-333333333333";

async function testSlotBooking() {

    console.log("Cleaning tables...");
    await db.query("DELETE FROM bookings");
    await db.query("DELETE FROM partners");

    console.log("Creating partner...");

    const partner = await db.query(`
        INSERT INTO partners(name, city)
        VALUES('Test Partner', 'Hyderabad')
        RETURNING *
    `);

    const partnerId = partner.rows[0].id;

    console.log("Partner ID:", partnerId);

    console.log("\nTest 1: First booking should succeed");

    const booking1 = await createBooking(
        userId1,
        partnerId,
        "2026-03-01",
        "10:00",
        "11:00"
    );

    console.log("Booking1 created:", booking1.id);
    if (booking1) {
        console.log("Booking1 success", booking1);
    } else {
        console.log("Booking1 failed");
    }

    console.log("\nTest 2: Double booking same slot should FAIL");
    try {
        await createBooking(
            userId2,
            partnerId,
            "2026-03-01",
            "10:00",
            "11:00"
        );
        console.log("TEST FAILED ❌");
    } catch(err) {
        console.log("Expected Error:", err.message);
        console.log("TEST PASSED ✅");
    }

    console.log("\nTest 3: Different slot should succeed");
    const booking2 = await createBooking(
        userId3,
        partnerId,
        "2026-03-01",
        "11:00",
        "12:00"
    );

    console.log("Booking2 created:", booking2.id);
    if (booking2) {
        console.log("Booking2 success", booking2);
    } else {
        console.log("Booking2 failed");
    }
    process.exit();
}

testSlotBooking();
