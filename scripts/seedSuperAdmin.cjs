/**
 * seedSuperAdmin.js
 * ─────────────────────────────────────────────────────────────────────────────
 * ONE-TIME SETUP SCRIPT — Run this ONCE after deploying to a new Firebase project.
 *
 * What it does:
 *   1. Creates the super admin user in Firebase Authentication
 *   2. Writes the super admin profile to Firestore → users/{uid}
 *   3. Seeds essential medicine templates into Firestore
 *
 * Prerequisites:
 *   1. Download your Firebase Service Account Key:
 *      Firebase Console → Project Settings → Service Accounts → Generate new private key
 *      Save as: scripts/serviceAccountKey.json
 *
 *   2. Install firebase-admin (only needed for this script):
 *      npm install --save-dev firebase-admin
 *
 * Usage:
 *   node scripts/seedSuperAdmin.js
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

const admin = require('firebase-admin');
const path  = require('path');

// ── Load service account ──────────────────────────────────────────────────────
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

// ── Initialize Firebase Admin ─────────────────────────────────────────────────
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const auth = admin.auth();
const db   = admin.firestore();

// ── Configuration ─────────────────────────────────────────────────────────────
const SUPER_ADMIN_EMAIL    = 'admin@aiarogya.com';
const SUPER_ADMIN_PASSWORD = 'aiarogyahealth$y$tem11';
const SUPER_ADMIN_NAME     = 'System Administrator';
const DISTRICT_ID          = 'district-chittoor';

// Initial medicine templates to seed
const MEDICINE_TEMPLATES = [
  { name: 'Paracetamol 500mg',             category: 'Analgesics',     unit: 'Tablets',  defaultReorderLevel: 1000 },
  { name: 'Amoxicillin 250mg',             category: 'Antibiotics',    unit: 'Capsules', defaultReorderLevel: 500  },
  { name: 'Metronidazole 400mg',           category: 'Antibiotics',    unit: 'Tablets',  defaultReorderLevel: 300  },
  { name: 'ORS Sachet',                    category: 'Rehydration',    unit: 'Sachets',  defaultReorderLevel: 500  },
  { name: 'IV Normal Saline 500ml',        category: 'Fluids',         unit: 'Bottles',  defaultReorderLevel: 100  },
  { name: 'IV Ringer Lactate 500ml',       category: 'Fluids',         unit: 'Bottles',  defaultReorderLevel: 100  },
  { name: 'Chlorpheniramine 4mg',          category: 'Antihistamines', unit: 'Tablets',  defaultReorderLevel: 300  },
  { name: 'Oxytocin Injection 10IU',       category: 'Obstetrics',     unit: 'Vials',    defaultReorderLevel: 50   },
  { name: 'Magnesium Sulfate Injection',   category: 'Obstetrics',     unit: 'Vials',    defaultReorderLevel: 50   },
  { name: 'Hepatitis B Vaccine',           category: 'Vaccines',       unit: 'Vials',    defaultReorderLevel: 100  },
  { name: 'BCG Vaccine',                   category: 'Vaccines',       unit: 'Vials',    defaultReorderLevel: 50   },
  { name: 'DPT Vaccine',                   category: 'Vaccines',       unit: 'Vials',    defaultReorderLevel: 80   },
  { name: 'Albendazole 400mg',             category: 'Antiparasitic',  unit: 'Tablets',  defaultReorderLevel: 500  },
  { name: 'Iron-Folic Acid Tablet',        category: 'Nutritional',    unit: 'Tablets',  defaultReorderLevel: 1000 },
  { name: 'Cotrimoxazole 480mg',           category: 'Antibiotics',    unit: 'Tablets',  defaultReorderLevel: 300  },
  { name: 'Amlodipine 5mg',               category: 'Cardiovascular', unit: 'Tablets',  defaultReorderLevel: 300  },
  { name: 'Metformin 500mg',              category: 'Antidiabetic',   unit: 'Tablets',  defaultReorderLevel: 500  },
  { name: 'Atenolol 50mg',               category: 'Cardiovascular', unit: 'Tablets',  defaultReorderLevel: 200  },
  { name: 'Glibenclamide 5mg',            category: 'Antidiabetic',   unit: 'Tablets',  defaultReorderLevel: 200  },
  { name: 'Surgical Gloves (L)',          category: 'Consumables',    unit: 'Pairs',    defaultReorderLevel: 200  },
  { name: 'Surgical Mask N95',            category: 'Consumables',    unit: 'Pieces',   defaultReorderLevel: 500  },
  { name: 'IV Cannula 18G',              category: 'Consumables',    unit: 'Pieces',   defaultReorderLevel: 200  },
  { name: 'Disposable Syringe 5ml',      category: 'Consumables',    unit: 'Pieces',   defaultReorderLevel: 500  },
  { name: 'Urine Test Strip',            category: 'Diagnostics',    unit: 'Strips',   defaultReorderLevel: 200  },
  { name: 'Blood Glucose Strip',         category: 'Diagnostics',    unit: 'Strips',   defaultReorderLevel: 300  },
];

// ── Main Seed Function ────────────────────────────────────────────────────────
async function seed() {
  console.log('\n🚀  AI Arogya — Super Admin Seed Script');
  console.log('─'.repeat(50));

  // ── Step 1: Create / retrieve Firebase Auth user ──────────────────────────
  let uid;
  try {
    const existing = await auth.getUserByEmail(SUPER_ADMIN_EMAIL);
    uid = existing.uid;
    console.log(`✅  Firebase Auth user already exists (uid: ${uid})`);
    // Update password to ensure it matches
    await auth.updateUser(uid, { password: SUPER_ADMIN_PASSWORD, displayName: SUPER_ADMIN_NAME });
    console.log(`   Password refreshed.`);
  } catch (e) {
    if (e.code === 'auth/user-not-found') {
      const newUser = await auth.createUser({
        email:       SUPER_ADMIN_EMAIL,
        password:    SUPER_ADMIN_PASSWORD,
        displayName: SUPER_ADMIN_NAME,
        emailVerified: true,
      });
      uid = newUser.uid;
      console.log(`✅  Firebase Auth user created (uid: ${uid})`);
    } else {
      throw e;
    }
  }

  // ── Step 2: Write Firestore profile ──────────────────────────────────────
  await db.collection('users').doc(uid).set({
    email:             SUPER_ADMIN_EMAIL,
    name:              SUPER_ADMIN_NAME,
    role:              'super_admin',
    centreId:          null,
    districtId:        DISTRICT_ID,
    preferredLanguage: 'en',
    createdAt:         admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });

  console.log(`✅  Firestore profile written → users/${uid}`);

  // ── Step 3: Seed medicine templates ──────────────────────────────────────
  const templatesRef = db.collection('medicineTemplates');
  const existing     = await templatesRef.get();

  if (existing.empty) {
    console.log(`\n📦  Seeding ${MEDICINE_TEMPLATES.length} medicine templates...`);
    const batch = db.batch();
    MEDICINE_TEMPLATES.forEach(t => {
      const ref = templatesRef.doc();
      batch.set(ref, { ...t, createdAt: admin.firestore.FieldValue.serverTimestamp() });
    });
    await batch.commit();
    console.log(`✅  Medicine templates seeded.`);
  } else {
    console.log(`ℹ️   Medicine templates already exist (${existing.size} found). Skipping seed.`);
  }

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(50));
  console.log('🎉  Seed complete!\n');
  console.log('   Super Admin Login Credentials:');
  console.log(`   Email    : ${SUPER_ADMIN_EMAIL}`);
  console.log(`   Password : ${SUPER_ADMIN_PASSWORD}`);
  console.log(`   Firebase UID : ${uid}`);
  console.log('\n   You can now log in at your hosted Firebase URL.\n');

  process.exit(0);
}

seed().catch(e => {
  console.error('\n❌  Seed failed:', e.message || e);
  process.exit(1);
});
