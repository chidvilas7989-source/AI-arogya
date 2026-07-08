/**
 * seedExpandedInventory.cjs
 * ─────────────────────────────────────────────────────────────────────────────
 * SEED SCRIPT — Seed 50 Medicines and 36 Tools/Equipment templates to Firestore
 * and provision randomized stock quantities for all registered clinics.
 *
 * Usage:
 *   node scripts/seedExpandedInventory.cjs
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

// 50 Medications (Tablets)
const MEDICINES = [
  // 1. Analgesics & Pain Relievers
  { name: 'Paracetamol', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 1000 },
  { name: 'Ibuprofen', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 1000 },
  { name: 'Diclofenac', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 800 },
  { name: 'Aceclofenac', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 800 },
  { name: 'Naproxen', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 600 },
  { name: 'Aspirin', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 1000 },
  { name: 'Tramadol', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 400 },
  { name: 'Pregabalin', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 400 },
  { name: 'Gabapentin', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 400 },
  { name: 'Tapentadol', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Nimesulide', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Ketorolac', category: 'Analgesics', unit: 'Tablets', defaultReorderLevel: 300 },

  // 2. Antibiotics & Anti-Infectives
  { name: 'Amoxicillin', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Amox+Clav (Amoxicillin + Clavulanic Acid)', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Azithromycin', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 400 },
  { name: 'Doxycycline', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Ciprofloxacin', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Levofloxacin', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Ofloxacin', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Cefixime', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Cefuroxime', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 400 },
  { name: 'Linezolid', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 200 },
  { name: 'Metronidazole', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Clarithromycin', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Roxithromycin', category: 'Antibiotics', unit: 'Tablets', defaultReorderLevel: 300 },

  // 3. Antihistamines & Anti-Allergics
  { name: 'Cetirizine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Levocetirizine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Loratadine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Fexofenadine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Hydroxyzine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Promethazine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 200 },
  { name: 'Cinnarizine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 200 },
  { name: 'Meclizine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 200 },
  { name: 'Montelukast', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Chlorpheniramine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Desloratadine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Ebastine', category: 'Antihistamines', unit: 'Tablets', defaultReorderLevel: 200 },

  // 4. Gastrointestinal & Antacids
  { name: 'Pantoprazole', category: 'Gastrointestinal', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Omeprazole', category: 'Gastrointestinal', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Rabeprazole', category: 'Gastrointestinal', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Domperidone', category: 'Gastrointestinal', unit: 'Tablets', defaultReorderLevel: 400 },
  { name: 'Ondansetron', category: 'Gastrointestinal', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Ranitidine', category: 'Gastrointestinal', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Metoclopramide', category: 'Gastrointestinal', unit: 'Tablets', defaultReorderLevel: 300 },

  // 5. Cardiovascular & Chronic Care
  { name: 'Amlodipine', category: 'Cardiovascular', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Telmisartan', category: 'Cardiovascular', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Atorvastatin', category: 'Cardiovascular', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Metformin', category: 'Cardiovascular', unit: 'Tablets', defaultReorderLevel: 500 },
  { name: 'Glimepiride', category: 'Cardiovascular', unit: 'Tablets', defaultReorderLevel: 300 },
  { name: 'Losartan', category: 'Cardiovascular', unit: 'Tablets', defaultReorderLevel: 300 },
];

// 36 Tools & Equipment
const TOOLS = [
  // 1. Diagnostic Tools
  { name: 'Stethoscope', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 15 },
  { name: 'Sphygmomanometer (BP monitor)', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 15 },
  { name: 'Thermometer', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 20 },
  { name: 'Pulse oximeter', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 25 },
  { name: 'Glucometer', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 15 },
  { name: 'Otoscope', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 10 },
  { name: 'Ophthalmoscope', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 10 },
  { name: 'Reflex hammer', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 15 },
  { name: 'Tuning fork', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 10 },
  { name: 'ECG machine', category: 'Diagnostics', unit: 'Pieces', defaultReorderLevel: 5 },

  // 2. Surgical Instruments
  { name: 'Scalpel', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 30 },
  { name: 'Surgical scissors', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 30 },
  { name: 'Forceps', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 30 },
  { name: 'Hemostats', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 30 },
  { name: 'Needle holder', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 30 },
  { name: 'Retractors', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 30 },
  { name: 'Suction tip', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 20 },
  { name: 'Bone cutter', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 10 },
  { name: 'Curette', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 15 },
  { name: 'Speculum', category: 'Surgical Tools', unit: 'Pieces', defaultReorderLevel: 20 },

  // 3. Hospital Equipment
  { name: 'Hospital bed', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 10 },
  { name: 'Patient monitor', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 5 },
  { name: 'Defibrillator', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 4 },
  { name: 'Infusion pump', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 8 },
  { name: 'Syringe pump', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 8 },
  { name: 'Ventilator', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 3 },
  { name: 'Anesthesia machine', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 3 },
  { name: 'Electrosurgical unit', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 3 },
  { name: 'Ultrasound machine', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 2 },
  { name: 'X-ray machine', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 2 },
  { name: 'CT scanner', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 1 },
  { name: 'MRI scanner', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 1 },
  { name: 'Autoclave', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 4 },
  { name: 'Wheelchair', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 10 },
  { name: 'Stretcher', category: 'Equipment', unit: 'Pieces', defaultReorderLevel: 8 },

  // 4. Support Items
  { name: 'Syringes', category: 'Consumables', unit: 'Pieces', defaultReorderLevel: 500 },
  { name: 'IV cannula', category: 'Consumables', unit: 'Pieces', defaultReorderLevel: 200 },
  { name: 'IV stand', category: 'Consumables', unit: 'Pieces', defaultReorderLevel: 30 },
  { name: 'Catheter', category: 'Consumables', unit: 'Pieces', defaultReorderLevel: 50 },
  { name: 'Bandages', category: 'Consumables', unit: 'Rolls', defaultReorderLevel: 300 },
  { name: 'Gauze', category: 'Consumables', unit: 'Packets', defaultReorderLevel: 500 },
  { name: 'Surgical gloves', category: 'Consumables', unit: 'Pairs', defaultReorderLevel: 500 },
  { name: 'Face mask', category: 'Consumables', unit: 'Pieces', defaultReorderLevel: 1000 },
  { name: 'PPE kit', category: 'Consumables', unit: 'Kits', defaultReorderLevel: 100 },
  { name: 'Sterilization tray', category: 'Consumables', unit: 'Pieces', defaultReorderLevel: 20 },
];

const ALL_TEMPLATES = [...MEDICINES, ...TOOLS];

async function seed() {
  console.log('\n🚀  AI Arogya — Expanded Inventory Database Seeding');
  console.log('─'.repeat(70));

  // 1. Seed Medicine and Supply Templates
  console.log('📦  Processing 86 global inventory templates...');
  const templatesRef = db.collection('medicineTemplates');
  const templateMap = new Map(); // name -> docId

  // Add/Update templates
  for (const item of ALL_TEMPLATES) {
    const q = await templatesRef.where('name', '==', item.name).get();
    let docId;
    if (q.empty) {
      const docRef = await templatesRef.add({
        ...item,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      docId = docRef.id;
      console.log(`   + Added Template: "${item.name}"`);
    } else {
      docId = q.docs[0].id;
      await templatesRef.doc(docId).update({
        category: item.category,
        unit: item.unit,
        defaultReorderLevel: item.defaultReorderLevel,
      });
      console.log(`   ~ Updated Template: "${item.name}"`);
    }
    templateMap.set(item.name, { id: docId, ...item });
  }
  console.log('✅  Global medicineTemplates seeding complete.');

  // 2. Provision Local Stock for Clinics
  console.log('\n🏥  Querying healthcare clinics to allocate stock...');
  const centresSnap = await db.collection('centres').get();
  if (centresSnap.empty) {
    console.log('⚠️   No centres found! Register clinics first.');
    process.exit(0);
  }

  for (const centreDoc of centresSnap.docs) {
    const centreId = centreDoc.id;
    const centreName = centreDoc.data().name;
    console.log(`\n👉  Initializing stock for clinic: "${centreName}" (${centreId})`);

    const stockRef = db.collection('centres').doc(centreId).collection('stock');
    const existingStock = await stockRef.get();
    const existingNames = new Set(existingStock.docs.map(d => d.data().name));

    const batch = db.batch();
    let allocatedCount = 0;

    for (const [name, temp] of templateMap.entries()) {
      if (!existingNames.has(name)) {
        const itemRef = stockRef.doc(temp.id);
        
        // All stock initially set to 0 as requested by the user
        let qty = 0;

        batch.set(itemRef, {
          name: temp.name,
          category: temp.category,
          unit: temp.unit,
          quantity: qty,
          reorderLevel: temp.defaultReorderLevel,
          lastUpdated: admin.firestore.FieldValue.serverTimestamp(),
          updatedBy: 'System Pre-Seed',
        });
        allocatedCount++;
      }
    }

    if (allocatedCount > 0) {
      await batch.commit();
      console.log(`   ✅ Pre-populated ${allocatedCount} items in clinic stock.`);
    } else {
      console.log(`   ℹ️   All items already provisioned in stock.`);
    }
  }

  console.log('\n' + '─'.repeat(70));
  console.log(`🎉  Database expanded inventory seed completed successfully!`);
  console.log(`    Total templates created/updated: ${ALL_TEMPLATES.length}`);
  console.log('─'.repeat(70) + '\n');
  process.exit(0);
}

seed().catch(e => {
  console.error('\n❌  Seed failed:', e.message || e);
  process.exit(1);
});
