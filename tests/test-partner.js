const db = require('../src/db');
const { assignPartner } = require('../src/partner');
const { createBooking } = require('../src/booking');

async function testPartnerAssignment() {

    console.log("Cleaning old data...");

    await db.query("DELETE FROM bookings");
    await db.query("DELETE FROM partners");

    console.log("Creating partners...");

    // Partner A (0 workload)
    const partnerA = await db.query(`
        INSERT INTO partners(name, city)
        VALUES('Partner A', 'Hyderabad')
        RETURNING *
    `);

    // Partner B (2 bookings workload)
    const partnerB = await db.query(`
        INSERT INTO partners(name, city)
        VALUES('Partner B', 'Hyderabad')
        RETURNING *
    `);

    // Partner C (different city)
    const partnerC = await db.query(`
        INSERT INTO partners(name, city)
        VALUES('Partner C', 'Bangalore')
        RETURNING *
    `);

    const partnerAId = partnerA.rows[0].id;
    const partnerBId = partnerB.rows[0].id;
    const partnerCId = partnerC.rows[0].id;

    console.log("Partners created:");
    console.log("Partner A:", partnerAId);
    console.log("Partner B:", partnerBId);
    console.log("Partner C:", partnerCId);

    console.log("\nCreating workload for Partner B...");

    // create 2 bookings for Partner B
    await createBooking(
        "11111111-1111-1111-1111-111111111111",
        partnerBId,
        "2026-02-26",
        "09:00",
        "10:00"
    );

    await createBooking(
        "22222222-2222-2222-2222-222222222222",
        partnerBId,
        "2026-02-26",
        "11:00",
        "12:00"
    );

    console.log("Partner B workload = 2 bookings");

    console.log("\nTesting partner assignment...");

    const assignedPartner = await assignPartner(
        "Hyderabad",
        "2026-02-26",
        "10:00",
        "11:00"
    );

    console.log("\nAssigned Partner:", assignedPartner.id);

    console.log("\nExpected: Partner A (lowest workload)");

    if (assignedPartner.id === partnerAId) {
        console.log("TEST PASSED ✅");
    } else {
        console.log("TEST FAILED ❌");
    }

    process.exit();
}

testPartnerAssignment();
