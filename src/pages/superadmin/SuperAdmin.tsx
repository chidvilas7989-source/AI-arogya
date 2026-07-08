import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { db } from '../../services/firebase';
import {
  collection, getDocs, doc, setDoc, deleteDoc, serverTimestamp, getDoc, updateDoc
} from 'firebase/firestore';
import {
  Shield, Activity, Settings, PlusCircle,
  UserPlus, Trash2, CheckCircle, AlertTriangle,
  Stethoscope, Clock, Briefcase, ShoppingBag, Plus, Database, Check, X, Edit2, Sparkles
} from 'lucide-react';
import {
  getMedicineTemplates, addMedicineTemplate, registerUserWithoutSignout,
  addDoctor, removeDoctor, updateDoctor, subscribeAllReorderRequests,
  fulfillReorderRequest, ReorderRequest, Doctor, subscribeStock, addStockItem, StockItem, evaluateStockAlert
} from '../../services/firestoreService';

interface LocalUser {
  uid: string;
  email: string;
  name: string;
  role: 'super_admin' | 'district_admin' | 'staff';
  centreId: string | null;
  districtId: string;
}

interface LocalCentre {
  id: string;
  name: string;
  type: 'PHC' | 'CHC';
  districtId: string;
  lat: number;
  lng: number;
  languages: string[];
}

interface GlobalDoctor {
  id: string;
  name: string;
  specialty: string;
  email: string;
  phone: string;
  isPresent: boolean;
  centreId: string;
  centreName: string;
  shiftStart?: string;
  shiftEnd?: string;
}

// 50 Medications (Tablets) and 36 Tools & Equipment
const ALL_TEMPLATES = [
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

  // 6. Diagnostic Tools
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

  // 7. Surgical Instruments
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

  // 8. Hospital Equipment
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

  // 9. Support Items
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

const SuperAdmin: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';

  const [activeTab, setActiveTab] = useState<'clinics' | 'staff' | 'doctors' | 'medicines' | 'reorders'>('clinics');

  // Clinics management state
  const [centres, setCentres] = useState<LocalCentre[]>([]);
  const [cName, setCName] = useState('');
  const [cType, setCType] = useState<'PHC' | 'CHC'>('PHC');
  const [cLat, setCLat] = useState('13.5');
  const [cLng, setCLng] = useState('78.9');
  const [cMsg, setCMsg] = useState('');

  // Staff management state
  const [users, setUsers] = useState<LocalUser[]>([]);
  const [sName, setSName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sPassword, setSPassword] = useState('');
  const [sRole, setSRole] = useState<'staff' | 'district_admin' | 'super_admin'>('staff');
  const [sCentreId, setSCentreId] = useState('');
  const [sMsg, setSMsg] = useState('');

  // Medicines templates state
  const [medTemplates, setMedTemplates] = useState<any[]>([]);
  const [mName, setMName] = useState('');
  const [mCategory, setMCategory] = useState('Tablet');
  const [mUnit, setMUnit] = useState('Tablets');
  const [mReorder, setMReorder] = useState('500');
  const [mMsg, setMMsg] = useState('');

  // Global Doctors state
  const [doctorsList, setDoctorsList] = useState<GlobalDoctor[]>([]);
  const [dName, setDName] = useState('');
  const [dSpecialty, setDSpecialty] = useState('');
  const [dEmail, setDEmail] = useState('');
  const [dPhone, setDPhone] = useState('');
  const [dCentreId, setDCentreId] = useState('');
  const [dShiftStart, setDShiftStart] = useState('09:00 AM');
  const [dShiftEnd, setDShiftEnd] = useState('05:00 PM');
  const [dMsg, setDMsg] = useState('');

  // Edit Shift Modal for Doctor
  const [editShiftDoc, setEditShiftDoc] = useState<GlobalDoctor | null>(null);
  const [editShiftStart, setEditShiftStart] = useState('');
  const [editShiftEnd, setEditShiftEnd] = useState('');

  // Reorder requests state
  const [reordersList, setReordersList] = useState<ReorderRequest[]>([]);

  // Clinic Stock allocation modal state
  const [manageStockCentre, setManageStockCentre] = useState<LocalCentre | null>(null);
  const [centreStock, setCentreStock] = useState<StockItem[]>([]);
  const [allocMedId, setAllocMedId] = useState('');
  const [allocQty, setAllocQty] = useState('1000');
  const [allocReorder, setAllocReorder] = useState('500');
  const [allocMsg, setAllocMsg] = useState('');

  // Stock Editing Inside Modal
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [editStockQty, setEditStockQty] = useState(0);
  const [savingStock, setSavingStock] = useState(false);

  // Medicine template editing states
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editTemplateName, setEditTemplateName] = useState('');
  const [editTemplateCategory, setEditTemplateCategory] = useState('');
  const [editTemplateUnit, setEditTemplateUnit] = useState('');
  const [editTemplateReorder, setEditTemplateReorder] = useState('500');
  const [savingTemplate, setSavingTemplate] = useState(false);

  const [modalUnitTab, setModalUnitTab] = useState('All');



  // Loading flags
  const [loadingData, setLoadingData] = useState(false);

  const loadAllData = async () => {
    setLoadingData(true);
    try {
      // 1. Fetch Centres
      const centresSnap = await getDocs(collection(db, 'centres'));
      const fetchedCentres = centresSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as LocalCentre));
      setCentres(fetchedCentres);

      // 2. Fetch Users
      const usersSnap = await getDocs(collection(db, 'users'));
      const fetchedUsers = usersSnap.docs.map(doc => ({ uid: doc.id, ...doc.data() } as LocalUser));
      setUsers(fetchedUsers);

      // 3. Fetch Medicine Templates
      const templates = await getMedicineTemplates();
      setMedTemplates(templates);

      // 4. Fetch Doctors
      const docsArr: GlobalDoctor[] = [];
      for (const centre of fetchedCentres) {
        const docSnap = await getDocs(collection(db, 'centres', centre.id, 'doctors'));
        docSnap.docs.forEach(d => {
          const data = d.data();
          docsArr.push({
            id: d.id,
            name: data.name,
            specialty: data.specialty,
            email: data.email || '',
            phone: data.phone || '',
            isPresent: !!data.isPresent,
            centreId: centre.id,
            centreName: centre.name,
            shiftStart: data.shiftStart || '09:00 AM',
            shiftEnd: data.shiftEnd || '05:00 PM',
          });
        });
      }
      setDoctorsList(docsArr);
    } catch (e) {
      console.error('Error fetching admin details:', e);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Listen to reorders
  useEffect(() => {
    const unsub = subscribeAllReorderRequests(setReordersList);
    return unsub;
  }, []);

  // Listen to clinic stock when clinic stock modal opens
  useEffect(() => {
    if (!manageStockCentre) return;
    const unsub = subscribeStock(manageStockCentre.id, setCentreStock);
    return unsub;
  }, [manageStockCentre]);

  // ─── Clinic Operations (Create / Delete) ──────────────────────────────────
  const handleCreateClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName) return;
    setCMsg('');
    try {
      const docId = 'clinic-' + Math.random().toString(36).substring(2, 9);
      await setDoc(doc(db, 'centres', docId), {
        name: cName,
        type: cType,
        lat: Number(cLat),
        lng: Number(cLng),
        districtId: 'district-chittoor',
        languages: ['en', 'te'],
        createdAt: serverTimestamp(),
      });

      // Initialize beds metadata
      await setDoc(doc(db, 'centres', docId, 'metadata', 'beds'), {
        generalOccupied: 0, generalTotal: 15,
        icuOccupied: 0, icuTotal: 2,
        maternityOccupied: 0, maternityTotal: 4,
        updatedAt: serverTimestamp()
      });

      setCMsg('✅ Facility registered successfully.');
      setCName('');
      await loadAllData();
    } catch (e: any) {
      setCMsg(`❌ Error: ${e.message}`);
    }
  };

  const handleDeleteClinic = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this clinic node?")) return;
    setCMsg('');
    try {
      await deleteDoc(doc(db, 'centres', id));
      await deleteDoc(doc(db, 'centres', id, 'metadata', 'beds'));
      setCMsg('🗑️ Clinic node deleted successfully.');
      await loadAllData();
    } catch (e: any) {
      setCMsg(`❌ Delete failed: ${e.message}`);
    }
  };

  // ─── Staff Operations (Create / Delete) ───────────────────────────────────
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName || !sEmail || !sPassword) return;
    setSMsg('');
    try {
      await registerUserWithoutSignout(
        sEmail,
        sPassword,
        sName,
        sRole,
        sCentreId || null,
        'district-chittoor'
      );
      setSMsg(`✅ Registered "${sName}" under role "${sRole}" without session logout!`);
      setSName('');
      setSEmail('');
      setSPassword('');
      setSCentreId('');
      await loadAllData();
    } catch (e: any) {
      setSMsg(`❌ Error: ${e.message}`);
    }
  };

  const handleDeleteStaff = async (uid: string) => {
    if (uid === 'super-admin-uid' || uid === profile?.uid) {
      alert("Cannot delete the current administrator session.");
      return;
    }
    if (!window.confirm("Are you sure you want to delete this staff account?")) return;
    setSMsg('');
    try {
      await deleteDoc(doc(db, 'users', uid));
      setSMsg('🗑️ Staff account deleted successfully.');
      await loadAllData();
    } catch (e: any) {
      setSMsg(`❌ Delete failed: ${e.message}`);
    }
  };

  // ─── Medicine Operations (Create / Delete) ────────────────────────────────
  const handleCreateMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName) return;
    setMMsg('');
    try {
      await addMedicineTemplate({
        name: mName,
        category: mCategory,
        unit: mUnit,
        defaultReorderLevel: Number(mReorder),
      });
      setMMsg(`✅ Medicine "${mName}" cataloged.`);
      setMName('');
      await loadAllData();
    } catch (e: any) {
      setMMsg(`❌ Error: ${e.message}`);
    }
  };

  const handleDeleteMedicine = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this medicine template?")) return;
    setMMsg('');
    try {
      await deleteDoc(doc(db, 'medicineTemplates', id));
      setMMsg('🗑️ Medicine template deleted successfully.');
      await loadAllData();
    } catch (e: any) {
      setMMsg(`❌ Delete failed: ${e.message}`);
    }
  };

  const handleSaveTemplate = async (id: string) => {
    setSavingTemplate(true);
    try {
      const docRef = doc(db, 'medicineTemplates', id);
      await updateDoc(docRef, {
        name: editTemplateName,
        category: editTemplateCategory,
        unit: editTemplateUnit,
        defaultReorderLevel: Number(editTemplateReorder) || 0
      });
      setEditingTemplateId(null);
      await loadAllData();
    } catch (err: any) {
      alert(`Failed to save template: ${err.message}`);
    } finally {
      setSavingTemplate(false);
    }
  };

  // ─── Doctor Operations ──────────────────────────────────────────────────
  const handleRegisterDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dName || !dSpecialty || !dCentreId) {
      setDMsg('❌ Doctor name, department, and centre are required.');
      return;
    }
    setDMsg('');
    try {
      await addDoctor(dCentreId, {
        name: dName,
        specialty: dSpecialty,
        email: dEmail,
        phone: dPhone,
        isPresent: false,
        checkInTime: null,
        checkOutTime: null,
        shiftStart: dShiftStart,
        shiftEnd: dShiftEnd,
      } as any);
      setDMsg('✅ Doctor registered successfully!');
      setDName('');
      setDSpecialty('');
      setDEmail('');
      setDPhone('');
      setDCentreId('');
      await loadAllData();
    } catch (err: any) {
      setDMsg(`❌ Error: ${err.message}`);
    }
  };

  const handleUpdateDoctorShift = async () => {
    if (!editShiftDoc) return;
    try {
      await updateDoctor(editShiftDoc.centreId, editShiftDoc.id, {
        shiftStart: editShiftStart,
        shiftEnd: editShiftEnd,
      });
      setEditShiftDoc(null);
      await loadAllData();
    } catch (err: any) {
      alert(`Error updating shift: ${err.message}`);
    }
  };

  const handleRemoveDoctor = async (centreId: string, docId: string) => {
    if (!window.confirm('Remove this doctor from clinic roster database?')) return;
    try {
      await removeDoctor(centreId, docId);
      await loadAllData();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  // ─── Reorder Request Fulfillment ───────────────────────────────────────
  const handleFulfillReorder = async (req: ReorderRequest) => {
    if (!profile) return;
    if (!window.confirm(`Fulfill restocking request of ${req.quantityRequested} ${req.unit} for ${req.centreName}?`)) return;
    try {
      await fulfillReorderRequest(req, profile.name);
      alert('✅ Reorder fulfilled successfully. Clinic inventory restocked!');
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  // ─── Clinic Stock Provisioning ──────────────────────────────────────────
  const handleAllocateStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageStockCentre || !allocMedId) return;
    setAllocMsg('');
    const template = medTemplates.find(t => t.id === allocMedId);
    if (!template) return;
    
    try {
      const stockRef = doc(db, 'centres', manageStockCentre.id, 'stock', template.id);
      await setDoc(stockRef, {
        name: template.name,
        category: template.category,
        unit: template.unit,
        quantity: Number(allocQty),
        reorderLevel: Number(allocReorder),
        lastUpdated: serverTimestamp(),
        updatedBy: profile?.name || 'System Administrator',
      });
      setAllocMsg(`✅ Allocated ${allocQty} ${template.unit} of ${template.name} successfully.`);
      setAllocMedId('');
      setAllocQty('1000');
    } catch (err: any) {
      setAllocMsg(`❌ Error: ${err.message}`);
    }
  };

  const handleSaveCentreStockQty = async (itemId: string) => {
    if (!manageStockCentre) return;
    setSavingStock(true);
    try {
      const stockRef = doc(db, 'centres', manageStockCentre.id, 'stock', itemId);
      await updateDoc(stockRef, {
        quantity: editStockQty,
        lastUpdated: serverTimestamp(),
        updatedBy: profile?.name || 'System Administrator',
      });
      
      const snap = await getDoc(stockRef);
      if (snap.exists()) {
        const item = { id: itemId, ...snap.data() } as StockItem;
        await evaluateStockAlert(manageStockCentre.id, manageStockCentre.name, 'district-chittoor', item);
      }
      
      setEditingStockId(null);
    } catch (err: any) {
      alert(`Error saving quantity: ${err.message}`);
    } finally {
      setSavingStock(false);
    }
  };

  const handleDeleteCentreStockItem = async (itemId: string) => {
    if (!manageStockCentre) return;
    if (!window.confirm('Delete this stock item allocation? This resets local clinic inventory for this item.')) return;
    try {
      await deleteDoc(doc(db, 'centres', manageStockCentre.id, 'stock', itemId));
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  return (
    <div className="fade-in">
      
      {/* Page Header */}
      <div className="page-header" style={{ flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 className="page-title">Management Console</h1>
          <p className="page-subtitle">Configure system credentials, register healthcare centers, staff roles, doctor shifts, and medicine catalogs</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'var(--teal-light)', color: 'var(--teal-dark)',
            border: '1px solid var(--teal-mid)', borderRadius: 8,
            padding: '6px 12px', fontSize: '0.8rem', fontWeight: 600
          }}>
            <Shield size={14} />
            Super Admin Node
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border)', marginBottom: 24, overflowX: 'auto', paddingBottom: 1 }}>
        {[
          { id: 'clinics', label: 'Manage Clinics', icon: Activity },
          { id: 'staff', label: 'Manage Staff Incharges', icon: UserPlus },
          { id: 'doctors', label: 'Manage Roster Doctors', icon: Stethoscope },
          { id: 'medicines', label: 'Medicine Templates', icon: Settings },
          { id: 'reorders', label: 'Reorder Requests', icon: ShoppingBag },
        ].map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 16px', background: active ? 'var(--teal-light)' : 'transparent',
                color: active ? 'var(--teal-dark)' : 'var(--text-secondary)',
                border: 'none', borderBottom: active ? '2px solid var(--teal)' : '2px solid transparent',
                fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
                transition: 'all 0.15s ease', whiteSpace: 'nowrap'
              }}
            >
              <Icon size={16} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ─── TAB CONTENT: CLINICS ─── */}
      {activeTab === 'clinics' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          <div className="card" style={{ padding: 24, height: 'fit-content' }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 16, fontWeight: 700 }}>
              Register Health Facility
            </h2>

            {cMsg && (
              <div className={`alert-banner ${cMsg.startsWith('✅') ? 'alert-success' : 'alert-danger'}`} style={{ marginBottom: 16 }}>
                <span>{cMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateClinic} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="input-group">
                <label className="input-label">Facility Name</label>
                <input type="text" className="input" placeholder="e.g. Tirupati Town CHC" value={cName} onChange={e => setCName(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Facility Classification</label>
                <select className="select" value={cType} onChange={e => setCType(e.target.value as any)}>
                  <option value="PHC">Primary Health Center (PHC)</option>
                  <option value="CHC">Community Health Center (CHC)</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="input-group">
                  <label className="input-label">Latitude</label>
                  <input type="number" step="0.0001" className="input" value={cLat} onChange={e => setCLat(e.target.value)} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Longitude</label>
                  <input type="number" step="0.0001" className="input" value={cLng} onChange={e => setCLng(e.target.value)} required />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: 6 }}>
                Register Clinic Node
              </button>
            </form>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 16, fontWeight: 700 }}>
              Registered Network Nodes ({centres.length})
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Name</th>
                    <th>Coords</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {centres.length === 0 ? (
                    <tr><td colSpan={4} className="empty-state">No clinics registered yet.</td></tr>
                  ) : (
                    centres.map(c => (
                      <tr key={c.id}>
                        <td><span className={`badge ${c.type === 'CHC' ? 'badge-info' : 'badge-success'}`}>{c.type}</span></td>
                        <td style={{ fontWeight: 600 }}>{c.name}</td>
                        <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.lat.toFixed(3)}, {c.lng.toFixed(3)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => setManageStockCentre(c)}
                              className="btn btn-secondary btn-sm"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <Database size={12} /> Stock
                            </button>
                            <button onClick={() => handleDeleteClinic(c.id)} className="btn btn-danger btn-sm" style={{ padding: 6 }}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB CONTENT: STAFF ─── */}
      {activeTab === 'staff' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          <div className="card" style={{ padding: 24, height: 'fit-content' }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 16, fontWeight: 700 }}>
              Provision Staff Account
            </h2>

            {sMsg && (
              <div className={`alert-banner ${sMsg.startsWith('✅') ? 'alert-success' : 'alert-danger'}`} style={{ marginBottom: 16 }}>
                <span>{sMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateStaff} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="input-group">
                <label className="input-label">Staff Member Name</label>
                <input type="text" className="input" placeholder="e.g. Sister Mary K." value={sName} onChange={e => setSName(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Sign In Email</label>
                <input type="email" className="input" placeholder="staff@arogya.in" value={sEmail} onChange={e => setSEmail(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Auth Password</label>
                <input type="password" className="input" placeholder="••••••••" value={sPassword} onChange={e => setSPassword(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">System Access Level (Role)</label>
                <select className="select" value={sRole} onChange={e => setSRole(e.target.value as any)}>
                  <option value="staff">Clinical Staff (PHC/CHC level)</option>
                  <option value="district_admin">District Officer (District level)</option>
                  <option value="super_admin">Central Administrator</option>
                </select>
              </div>
              {sRole === 'staff' && (
                <div className="input-group">
                  <label className="input-label">Assign to Health Center</label>
                  <select className="select" value={sCentreId} onChange={e => setSCentreId(e.target.value)} required={sRole === 'staff'}>
                    <option value="">-- Choose Clinic --</option>
                    {centres.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              <button type="submit" className="btn btn-primary" style={{ marginTop: 6 }}>
                Provision Access Account
              </button>
            </form>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 16, fontWeight: 700 }}>
              Authorized Personnel Roster ({users.length})
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr><td colSpan={3} className="empty-state">No staff accounts registered.</td></tr>
                  ) : (
                    users.map(u => (
                      <tr key={u.uid}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{u.name}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{u.email}</div>
                        </td>
                        <td><span className={`badge ${u.role === 'super_admin' ? 'badge-danger' : u.role === 'district_admin' ? 'badge-navy' : 'badge-info'}`}>{u.role}</span></td>
                        <td style={{ textAlign: 'right' }}>
                          <button onClick={() => handleDeleteStaff(u.uid)} className="btn btn-danger btn-sm" style={{ padding: 6 }} disabled={u.uid === 'super-admin-uid' || u.uid === profile?.uid}>
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB CONTENT: DOCTORS ─── */}
      {activeTab === 'doctors' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          {/* Add Doctor form */}
          <div className="card" style={{ padding: 24, height: 'fit-content' }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 16, fontWeight: 700 }}>
              Register Physician Node
            </h2>
            {dMsg && <div className="alert-banner alert-info" style={{ marginBottom: 16 }}>{dMsg}</div>}
            <form onSubmit={handleRegisterDoctor} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="input-group">
                <label className="input-label">Physician Name</label>
                <input type="text" className="input" placeholder="e.g. Dr. Kavya Priya" value={dName} onChange={e => setDName(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Assigned Clinic Center</label>
                <select className="select" value={dCentreId} onChange={e => setDCentreId(e.target.value)} required>
                  <option value="">-- Select Clinic --</option>
                  {centres.map(c => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Department / Specialty</label>
                <input type="text" className="input" placeholder="e.g. General Medicine" value={dSpecialty} onChange={e => setDSpecialty(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Sign In Email</label>
                <input type="email" className="input" placeholder="kavya@aiarogya.com" value={dEmail} onChange={e => setDEmail(e.target.value)} />
              </div>
              <div className="input-group">
                <label className="input-label">Phone Contact</label>
                <input type="text" className="input" placeholder="9876543210" value={dPhone} onChange={e => setDPhone(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="input-group">
                  <label className="input-label">Shift Start</label>
                  <input type="text" className="input" placeholder="09:00 AM" value={dShiftStart} onChange={e => setDShiftStart(e.target.value)} />
                </div>
                <div className="input-group">
                  <label className="input-label">Shift End</label>
                  <input type="text" className="input" placeholder="05:00 PM" value={dShiftEnd} onChange={e => setDShiftEnd(e.target.value)} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: 6 }}>
                Register Doctor
              </button>
            </form>
          </div>

          {/* Doctors List */}
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 16, fontWeight: 700 }}>
              Physicians Directory ({doctorsList.length})
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Doctor Name</th>
                    <th>Clinic</th>
                    <th>Dept</th>
                    <th>Shift hours</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {doctorsList.length === 0 ? (
                    <tr><td colSpan={5} className="empty-state">No doctors cataloged.</td></tr>
                  ) : (
                    doctorsList.map(doc => (
                      <tr key={doc.id}>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--navy)' }}>Dr. {doc.name}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{doc.email || 'No email'}</div>
                        </td>
                        <td>{doc.centreName}</td>
                        <td style={{ fontSize: '0.8rem' }}>{doc.specialty}</td>
                        <td style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--teal-dark)' }}>
                          {doc.shiftStart} - {doc.shiftEnd}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button
                              onClick={() => {
                                setEditShiftDoc(doc);
                                setEditShiftStart(doc.shiftStart || '09:00 AM');
                                setEditShiftEnd(doc.shiftEnd || '05:00 PM');
                              }}
                              className="btn btn-secondary btn-sm"
                              title="Edit Shift hours"
                            >
                              <Clock size={12} /> Shift
                            </button>
                            <button
                              onClick={() => handleRemoveDoctor(doc.centreId, doc.id)}
                              className="btn btn-danger btn-sm"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB CONTENT: MEDICINES ─── */}
      {activeTab === 'medicines' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          <div className="card" style={{ padding: 24, height: 'fit-content' }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 16, fontWeight: 700 }}>
              Catalog New Medicine Type
            </h2>

            {mMsg && (
              <div className="alert-banner alert-success" style={{ marginBottom: 16 }}>
                <span>{mMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateMedicine} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="input-group">
                <label className="input-label">Medicine Generic Name</label>
                <input type="text" className="input" placeholder="e.g. Paracetamol 500mg" value={mName} onChange={e => setMName(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Therapeutic Category</label>
                <select className="select" value={mCategory} onChange={e => setMCategory(e.target.value)}>
                  <option value="Analgesics">Analgesics (Pain Relievers)</option>
                  <option value="Antibiotics">Antibiotics</option>
                  <option value="Fluids">Intravenous Fluids</option>
                  <option value="Rehydration">Oral Rehydration Salts</option>
                  <option value="Antihistamines">Antihistamines</option>
                  <option value="Vaccines">Vaccines & Immunologicals</option>
                  <option value="Consumables">Medical Consumables / Equipment</option>
                  <option value="Diagnostics">Diagnostic Assay Strips / Kits</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="input-group">
                  <label className="input-label">Measurement Unit</label>
                  <input type="text" className="input" placeholder="Tablets / Bottles / Sachets" value={mUnit} onChange={e => setMUnit(e.target.value)} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Default Reorder Limit</label>
                  <input type="number" className="input" value={mReorder} onChange={e => setMReorder(e.target.value)} required />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: 6 }}>
                Register Catalog Entry
              </button>
            </form>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 16, fontWeight: 700 }}>
              Medicine Catalog Templates ({medTemplates.length})
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Medicine Name</th>
                    <th>Category</th>
                    <th>Unit</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {medTemplates.length === 0 ? (
                    <tr><td colSpan={4} className="empty-state">No catalog medicines defined.</td></tr>
                  ) : (
                    medTemplates.map(t => {
                      const isEditing = editingTemplateId === t.id;
                      return (
                        <tr key={t.id}>
                          <td>
                            {isEditing ? (
                              <input
                                type="text"
                                className="input"
                                value={editTemplateName}
                                onChange={e => setEditTemplateName(e.target.value)}
                                style={{ padding: '5px 8px', fontSize: '0.85rem' }}
                              />
                            ) : (
                              <span style={{ fontWeight: 600 }}>{t.name}</span>
                            )}
                          </td>
                          <td>
                            {isEditing ? (
                              <select
                                className="select"
                                value={editTemplateCategory}
                                onChange={e => setEditTemplateCategory(e.target.value)}
                                style={{ padding: '4px 6px', fontSize: '0.85rem', height: 'auto' }}
                              >
                                <option value="Analgesics">Analgesics</option>
                                <option value="Antibiotics">Antibiotics</option>
                                <option value="Fluids">Fluids</option>
                                <option value="Rehydration">Rehydration</option>
                                <option value="Antihistamines">Antihistamines</option>
                                <option value="Vaccines">Vaccines</option>
                                <option value="Consumables">Consumables</option>
                                <option value="Diagnostics">Diagnostics</option>
                                <option value="Gastrointestinal">Gastrointestinal</option>
                                <option value="Cardiovascular">Cardiovascular</option>
                                <option value="Equipment">Equipment</option>
                                <option value="Surgical Tools">Surgical Tools</option>
                              </select>
                            ) : (
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t.category}</span>
                            )}
                          </td>
                          <td>
                            {isEditing ? (
                              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                <input
                                  type="text"
                                  className="input"
                                  value={editTemplateUnit}
                                  onChange={e => setEditTemplateUnit(e.target.value)}
                                  style={{ width: 80, padding: '5px 8px', fontSize: '0.85rem' }}
                                  placeholder="Unit"
                                />
                                <input
                                  type="number"
                                  className="input"
                                  value={editTemplateReorder}
                                  onChange={e => setEditTemplateReorder(e.target.value)}
                                  style={{ width: 80, padding: '5px 8px', fontSize: '0.85rem' }}
                                  placeholder="Reorder Level"
                                />
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                {t.unit} (Reorder: {t.defaultReorderLevel || 0})
                              </span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {isEditing ? (
                              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                                <button
                                  onClick={() => handleSaveTemplate(t.id)}
                                  className="btn btn-success btn-sm"
                                  disabled={savingTemplate}
                                  style={{ padding: 6 }}
                                >
                                  <Check size={13} />
                                </button>
                                <button
                                  onClick={() => setEditingTemplateId(null)}
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: 6 }}
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                                <button
                                  onClick={() => {
                                    setEditingTemplateId(t.id);
                                    setEditTemplateName(t.name);
                                    setEditTemplateCategory(t.category);
                                    setEditTemplateUnit(t.unit);
                                    setEditTemplateReorder(String(t.defaultReorderLevel || 0));
                                  }}
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: 6 }}
                                >
                                  <Edit2 size={13} />
                                </button>
                                <button
                                  onClick={() => handleDeleteMedicine(t.id)}
                                  className="btn btn-danger btn-sm"
                                  style={{ padding: 6 }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB CONTENT: REORDERS ─── */}
      {activeTab === 'reorders' && (
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1rem', color: 'var(--navy)', marginBottom: 16, fontWeight: 700 }}>
            District-wide Reorder Requests ({reordersList.filter(r => r.status === 'pending').length} pending)
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Centre</th>
                  <th>Requested Item</th>
                  <th>Quantity Requested</th>
                  <th>Status</th>
                  <th>Submission Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reordersList.length === 0 ? (
                  <tr><td colSpan={6} className="empty-state">No reorder requests cataloged in system.</td></tr>
                ) : (
                  reordersList.map(req => (
                    <tr key={req.id}>
                      <td style={{ fontWeight: 600 }}>{req.centreName}</td>
                      <td>{req.itemName}</td>
                      <td style={{ fontWeight: 700, color: 'var(--navy)' }}>{req.quantityRequested} {req.unit}</td>
                      <td>
                        <span className={`badge ${req.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>
                          {req.status}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {req.createdAt?.toDate?.()?.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) ?? '—'}
                      </td>
                      <td>
                        {req.status === 'pending' ? (
                          <button
                            onClick={() => handleFulfillReorder(req)}
                            className="btn btn-success btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <CheckCircle size={12} /> Fulfill & Refill Stock
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Completed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Doctor Shift Modal */}
      {editShiftDoc && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,45,107,0.35)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 400, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)' }}>Edit Shift timing</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Modify shift duration for <strong>Dr. {editShiftDoc.name}</strong>.</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="input-label">Shift Start</label>
                <input type="text" className="input" value={editShiftStart} onChange={e => setEditShiftStart(e.target.value)} />
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="input-label">Shift End</label>
                <input type="text" className="input" value={editShiftEnd} onChange={e => setEditShiftEnd(e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 10 }}>
              <button className="btn btn-secondary" onClick={() => setEditShiftDoc(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateDoctorShift}>Update Shift</button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Clinic Stock Allocation Modal */}
      {manageStockCentre && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,45,107,0.35)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 650, maxHeight: '90vh', padding: 24, display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--navy)' }}>
                Manage Stock — {manageStockCentre.name}
              </h3>
              <button onClick={() => setManageStockCentre(null)} className="btn btn-secondary btn-sm" style={{ padding: 4 }}>
                <X size={16} />
              </button>
            </div>

            {/* Allocate form */}
            <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 16, background: 'var(--bg-page)' }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 12, color: 'var(--navy)' }}>
                Allocate / Initialize stock item
              </h4>
              {allocMsg && <div className="alert-banner alert-info" style={{ marginBottom: 12 }}>{allocMsg}</div>}
              <form onSubmit={handleAllocateStock} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
                <div className="input-group" style={{ flex: '2 1 200px' }}>
                  <label className="input-label" style={{ fontSize: '0.78rem' }}>Select Medicine Template</label>
                  <select className="select" value={allocMedId} onChange={e => setAllocMedId(e.target.value)} required>
                    <option value="">-- Select Template --</option>
                    {medTemplates.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
                    ))}
                  </select>
                </div>
                <div className="input-group" style={{ flex: '1 1 80px' }}>
                  <label className="input-label" style={{ fontSize: '0.78rem' }}>Initial Qty</label>
                  <input type="number" className="input" value={allocQty} onChange={e => setAllocQty(e.target.value)} required />
                </div>
                <div className="input-group" style={{ flex: '1 1 80px' }}>
                  <label className="input-label" style={{ fontSize: '0.78rem' }}>Reorder level</label>
                  <input type="number" className="input" value={allocReorder} onChange={e => setAllocReorder(e.target.value)} required />
                </div>
                <button type="submit" className="btn btn-primary" style={{ height: '42px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Plus size={14} /> Allocate
                </button>
              </form>
            </div>

            {/* Current Stock items */}
            <div>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 10, color: 'var(--navy)' }}>
                Current Allocated Stock ({centreStock.length})
              </h4>
              
              {/* Packaging Unit Navigation Filter Tabs inside Modal */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12, borderBottom: '1px solid var(--border-light)', paddingBottom: 8 }}>
                {['All', ...Array.from(new Set(centreStock.map(s => s.unit).filter(Boolean)))].map(unit => (
                  <button
                    key={unit}
                    onClick={() => setModalUnitTab(unit)}
                    className={`btn ${modalUnitTab === unit ? 'btn-primary' : 'btn-secondary'}`}
                    style={{
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      borderRadius: 20,
                      fontWeight: 600,
                      background: modalUnitTab === unit ? 'var(--teal)' : 'var(--white)',
                      color: modalUnitTab === unit ? 'var(--white)' : 'var(--text-secondary)',
                      border: modalUnitTab === unit ? '1px solid var(--teal)' : '1px solid var(--border)',
                      cursor: 'pointer'
                    }}
                  >
                    {unit}
                  </button>
                ))}
              </div>

              <div className="table-wrap" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Medicine Name</th>
                      <th>Category</th>
                      <th>Quantity</th>
                      <th>Reorder level</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {centreStock.filter(item => modalUnitTab === 'All' || item.unit === modalUnitTab).length === 0 ? (
                      <tr><td colSpan={5} className="empty-state">No stock items match this unit filter.</td></tr>
                    ) : (
                      centreStock.filter(item => modalUnitTab === 'All' || item.unit === modalUnitTab).map(item => {
                        const isEditingStock = editingStockId === item.id;
                        return (
                          <tr key={item.id}>
                            <td style={{ fontWeight: 600 }}>{item.name}</td>
                            <td>{item.category}</td>
                            <td style={{ fontWeight: 700 }}>
                              {isEditingStock ? (
                                <input
                                  type="number"
                                  className="input"
                                  min="0"
                                  value={editStockQty}
                                  onChange={e => setEditStockQty(Number(e.target.value) || 0)}
                                  style={{ width: 80, padding: '5px 8px', fontSize: '0.85rem' }}
                                  autoFocus
                                />
                              ) : (
                                <span>{item.quantity} {item.unit}</span>
                              )}
                            </td>
                            <td>{item.reorderLevel}</td>
                            <td>
                              {isEditingStock ? (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button
                                    className="btn btn-success btn-sm"
                                    onClick={() => handleSaveCentreStockQty(item.id)}
                                    disabled={savingStock}
                                  >
                                    <Check size={13} />
                                  </button>
                                  <button className="btn btn-secondary btn-sm" onClick={() => setEditingStockId(null)}>
                                    <X size={13} />
                                  </button>
                                </div>
                              ) : (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => {
                                      setEditingStockId(item.id);
                                      setEditStockQty(item.quantity);
                                    }}
                                  >
                                    <Edit2 size={12} /> Edit
                                  </button>
                                  <button
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleDeleteCentreStockItem(item.id)}
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};

export default SuperAdmin;
