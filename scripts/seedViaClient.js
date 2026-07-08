/**
 * seedViaClient.js
 * ─────────────────────────────────────────────────────────────────────────────
 * SEED SCRIPT — Seed templates and clinic stocks directly using Client SDK Auth.
 * Bypasses GCP Service Account restrictions by authenticating as admin.
 *
 * Usage:
 *   node scripts/seedViaClient.js
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, setDoc, doc, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDdPq8rTuOAoaB4LeA5U03RQP5a0xqgYYQ",
  authDomain: "ai-arogya-a233b.firebaseapp.com",
  projectId: "ai-arogya-a233b",
  storageBucket: "ai-arogya-a233b.firebasestorage.app",
  messagingSenderId: "574941475498",
  appId: "1:574941475498:web:aeb2258a883d50d93516d3"
};

// Initialize Firebase Client
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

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
  console.log('\n🚀  Authenticating Client-side with Firestore...');
  
  try {
    const userCredential = await signInWithEmailAndPassword(auth, 'admin@aiarogya.com', 'aiarogyahealth$y$tem11');
    console.log(`✅  Super Admin Authenticated. User UID: ${userCredential.user.uid}`);
    
    console.log('📦  Processing global templates...');
    const templatesCol = collection(db, 'medicineTemplates');
    const existingTemplatesSnap = await getDocs(templatesCol);
    const existingNames = new Set(existingTemplatesSnap.docs.map(doc => doc.data().name));
    
    let addedTemplates = 0;
    for (const item of ALL_TEMPLATES) {
      if (!existingNames.has(item.name)) {
        const docId = 'temp-' + Math.random().toString(36).substring(2, 9);
        await setDoc(doc(db, 'medicineTemplates', docId), {
          name: item.name,
          category: item.category,
          unit: item.unit,
          defaultReorderLevel: item.defaultReorderLevel,
          createdAt: serverTimestamp()
        });
        console.log(`   + Created template: "${item.name}"`);
        addedTemplates++;
      }
    }
    console.log(`✅  Catalog templates check complete. Added ${addedTemplates} templates.`);

    // Fetch fresh list of templates
    const freshTemplatesSnap = await getDocs(templatesCol);
    const templateList = freshTemplatesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Seeding empty stocks for all clinics
    console.log('\n🏥  Querying clinics to initialize inventory at 0...');
    const centresSnap = await getDocs(collection(db, 'centres'));
    
    let centresUpdated = 0;
    for (const centreDoc of centresSnap.docs) {
      const centreId = centreDoc.id;
      const centreName = centreDoc.data().name;
      console.log(`👉  Processing clinic: "${centreName}"`);
      
      const stockCol = collection(db, 'centres', centreId, 'stock');
      const existingStockSnap = await getDocs(stockCol);
      const existingStockNames = new Set(existingStockSnap.docs.map(doc => doc.data().name));
      
      let allocated = 0;
      for (const temp of templateList) {
        if (!existingStockNames.has(temp.name)) {
          await setDoc(doc(db, 'centres', centreId, 'stock', temp.id), {
            name: temp.name,
            category: temp.category,
            unit: temp.unit,
            quantity: 0,
            reorderLevel: temp.defaultReorderLevel,
            lastUpdated: serverTimestamp(),
            updatedBy: 'Client Seeder Console'
          });
          allocated++;
        }
      }
      console.log(`   Added ${allocated} items at 0 quantity.`);
      centresUpdated++;
    }

    console.log(`\n🎉  Client-side seeding completed successfully!`);
    console.log(`    Clinics updated: ${centresUpdated}`);
    process.exit(0);
  } catch (err) {
    console.error('❌  Seeding failed:', err.message || err);
    process.exit(1);
  }
}

seed();
