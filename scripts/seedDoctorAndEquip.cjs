/**
 * seedDoctorAndEquip.cjs
 * ─────────────────────────────────────────────────────────────────────────────
 * SEED SCRIPT — Run this to seed doctors and additional medical tools/equipment.
 *
 * What it does:
 *   1. Connects to Firestore using the service account key.
 *   2. Seeds additional medical tools, kits, and equipment templates into medicineTemplates.
 *   3. Queries all registered centres in the database and adds mock doctors with shift schedules to them.
 *
 * Usage:
 *   node scripts/seedDoctorAndEquip.cjs
 * ─────────────────────────────────────────────────────────────────────────────
 */

const admin = require('firebase-admin');
const path  = require('path');

// Load service account
const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');
let serviceAccount;
try {
  serviceAccount = require(serviceAccountPath);
} catch (e) {
  console.error('\n❌  Service account key not found!');
  console.error('    Expected at: scripts/serviceAccountKey.json');
  console.error('    Download it from Firebase Console → Project Settings → Service Accounts\n');
  process.exit(1);
}

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

// Medical tools, kits, and equipment templates to seed
const NEW_TEMPLATES = [
  { name: 'Surgical Tray Kit (Minor Surgery)', category: 'Consumables', unit: 'Kits',    defaultReorderLevel: 30  },
  { name: 'Sphygmomanometer (BP Monitor)',     category: 'Diagnostics', unit: 'Pieces',  defaultReorderLevel: 10  },
  { name: 'Stethoscope (Dual Head)',           category: 'Diagnostics', unit: 'Pieces',  defaultReorderLevel: 15  },
  { name: 'Digital Thermometer',               category: 'Diagnostics', unit: 'Pieces',  defaultReorderLevel: 20  },
  { name: 'Fingertip Pulse Oximeter',          category: 'Diagnostics', unit: 'Pieces',  defaultReorderLevel: 25  },
  { name: 'Surgical Scissors (Straight)',       category: 'Consumables', unit: 'Pieces',  defaultReorderLevel: 40  },
  { name: 'Scalpel Blades #11',                category: 'Consumables', unit: 'Boxes',   defaultReorderLevel: 10  },
  { name: 'Sutures Silk 2-0 (Sterile)',        category: 'Consumables', unit: 'Boxes',   defaultReorderLevel: 15  },
  { name: 'Cotton Wool Roll 500g',             category: 'Consumables', unit: 'Rolls',   defaultReorderLevel: 50  },
  { name: 'Sterile Gauze Pad 10x10cm',         category: 'Consumables', unit: 'Packets', defaultReorderLevel: 100 },
];

const MOCK_DOCTORS = [
  { name: 'Kavya Priya',      specialty: 'Pediatrics',       email: 'kavya@aiarogya.com',      phone: '9876543211', shiftStart: '08:00 AM', shiftEnd: '04:00 PM', isPresent: false },
  { name: 'Srinivas Rao',     specialty: 'General Medicine', email: 'srinivas@aiarogya.com',   phone: '9876543212', shiftStart: '09:00 AM', shiftEnd: '05:00 PM', isPresent: false },
  { name: 'Anjali Sharma',    specialty: 'Gynecology',       email: 'anjali@aiarogya.com',     phone: '9876543213', shiftStart: '10:00 AM', shiftEnd: '06:00 PM', isPresent: false },
  { name: 'Ramanathan Swamy', specialty: 'Orthopedics',      email: 'ramanathan@aiarogya.com', phone: '9876543214', shiftStart: '09:00 AM', shiftEnd: '05:00 PM', isPresent: false },
];

async function seed() {
  console.log('\n🚀  AI Arogya — Doctors & Medical Equipment Seeding');
  console.log('─'.repeat(60));

  // 1. Seed New Equipment Templates
  console.log('📦  Checking and seeding medical equipment templates...');
  const templatesRef = db.collection('medicineTemplates');
  let templatesAddedCount = 0;

  for (const temp of NEW_TEMPLATES) {
    const querySnap = await templatesRef.where('name', '==', temp.name).get();
    if (querySnap.empty) {
      await templatesRef.add({
        ...temp,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
      console.log(`   + Added Template: "${temp.name}"`);
      templatesAddedCount++;
    }
  }
  console.log(`✅  Medical equipment templates check done. ${templatesAddedCount} new templates added.`);

  // 2. Query all centres and add doctors
  console.log('\n🏥  Querying registered clinics and seeding mock doctors...');
  const centresSnap = await db.collection('centres').get();
  
  if (centresSnap.empty) {
    console.log('⚠️   No clinics found in database! Register a clinic first via the Console.');
    process.exit(0);
  }

  let doctorsSeededCount = 0;
  for (const centreDoc of centresSnap.docs) {
    const centreId = centreDoc.id;
    const centreName = centreDoc.data().name;
    console.log(`\n👉  Processing facility: "${centreName}" (${centreId})`);

    const docSubRef = db.collection('centres').doc(centreId).collection('doctors');
    const existingDocsSnap = await docSubRef.get();

    // If clinic has no doctors, seed mock doctors
    if (existingDocsSnap.empty) {
      console.log(`   No doctors found. Seeding ${MOCK_DOCTORS.length} doctors...`);
      for (const mockDoc of MOCK_DOCTORS) {
        await docSubRef.add({
          ...mockDoc,
          checkInTime: null,
          checkOutTime: null,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        doctorsSeededCount++;
      }
      console.log(`   ✅ Seeded doctors for "${centreName}".`);
    } else {
      console.log(`   ℹ️   Doctors already exist for this center (${existingDocsSnap.size} found). Skipping.`);
    }
  }

  console.log('\n' + '─'.repeat(60));
  console.log(`🎉  Seeding complete successfully!`);
  console.log(`    Total templates added: ${templatesAddedCount}`);
  console.log(`    Total doctors seeded:   ${doctorsSeededCount}`);
  console.log('─'.repeat(60) + '\n');
  process.exit(0);
}

seed().catch(e => {
  console.error('\n❌  Seed failed:', e.message || e);
  process.exit(1);
});
