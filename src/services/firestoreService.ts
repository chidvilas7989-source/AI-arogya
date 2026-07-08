/**
 * firestoreService.ts
 * All Firestore CRUD helpers for AI Arogya.
 * Every write that changes stock also evaluates the threshold
 * and auto-creates / resolves alerts.
 */

import {
  collection, doc, addDoc, setDoc, updateDoc, deleteDoc,
  getDocs, getDoc, query, where, orderBy, serverTimestamp,
  onSnapshot, Unsubscribe, writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

// ─── Type Definitions ───────────────────────────────────────────────────────

export interface Centre {
  id: string;
  name: string;
  type: 'PHC' | 'CHC';
  districtId: string;
  lat: number;
  lng: number;
  languages: string[];
  address?: string;
  phone?: string;
}

export interface StockItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  reorderLevel: number;
  lastUpdated: any;
  updatedBy: string;
}

export interface MedicineTemplate {
  id: string;
  name: string;
  category: string;
  unit: string;
  defaultReorderLevel: number;
}

export interface BedStats {
  generalOccupied: number;
  generalTotal: number;
  icuOccupied: number;
  icuTotal: number;
  maternityOccupied: number;
  maternityTotal: number;
  updatedAt?: any;
}

export interface FootfallEntry {
  id?: string;
  date: string;
  opd: number;
  pediatrics: number;
  gynecology: number;
  emergency: number;
  centreId: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  email: string;
  phone: string;
  isPresent: boolean;
  checkInTime: any;
  checkOutTime: any;
  shiftStart?: string;
  shiftEnd?: string;
}

export interface TestKit {
  id: string;
  name: string;
  available: number;
  reorderLevel: number;
  updatedAt?: any;
}

export interface Alert {
  id: string;
  centreId: string;
  centreName: string;
  districtId: string;
  type: 'stockout' | 'attendance' | 'bed_critical' | 'footfall_spike';
  severity: 'high' | 'medium' | 'low';
  message: string;
  createdAt: any;
  resolved: boolean;
  resolvedBy: string | null;
  resolvedAt?: any;
}

export interface Recommendation {
  id: string;
  districtId: string;
  itemId: string;
  itemName: string;
  fromCentreId: string;
  fromCentreName: string;
  toCentreId: string;
  toCentreName: string;
  suggestedQty: number;
  rationale: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: any;
}

export interface Threshold {
  id: string;
  itemName: string;
  districtId: string;
  reorderLevel: number;
}

// ─── Centres ─────────────────────────────────────────────────────────────────

export const getCentres = async (districtId: string): Promise<Centre[]> => {
  const q = query(collection(db, 'centres'), where('districtId', '==', districtId));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Centre));
};

export const subscribeCentres = (districtId: string, cb: (c: Centre[]) => void): Unsubscribe => {
  const q = query(collection(db, 'centres'), where('districtId', '==', districtId));
  return onSnapshot(q, snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Centre)))
  );
};

export const addCentre = async (centre: Omit<Centre, 'id'>): Promise<Centre> => {
  const ref = await addDoc(collection(db, 'centres'), { ...centre, createdAt: serverTimestamp() });
  // Auto-provision bed document
  await setDoc(doc(db, 'centres', ref.id, 'metadata', 'beds'), {
    generalOccupied: 0, generalTotal: 20,
    icuOccupied: 0,     icuTotal: 4,
    maternityOccupied: 0, maternityTotal: 6,
    updatedAt: serverTimestamp(),
  });
  return { id: ref.id, ...centre };
};

export const updateCentre = async (id: string, data: Partial<Centre>): Promise<void> => {
  await updateDoc(doc(db, 'centres', id), data);
};

export const deleteCentre = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, 'centres', id));
};

// ─── Stock ────────────────────────────────────────────────────────────────────

export const subscribeStock = (centreId: string, cb: (items: StockItem[]) => void): Unsubscribe =>
  onSnapshot(collection(db, 'centres', centreId, 'stock'), snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as StockItem)))
  );

export const getAllStock = async (centreId: string): Promise<StockItem[]> => {
  const snap = await getDocs(collection(db, 'centres', centreId, 'stock'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as StockItem));
};

export const updateStockItem = async (
  centreId: string, itemId: string, newQty: number,
  updatedBy: string, centreName: string, districtId: string
): Promise<void> => {
  const ref = doc(db, 'centres', centreId, 'stock', itemId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;

  const item = { id: itemId, ...snap.data() } as StockItem;
  await updateDoc(ref, { quantity: newQty, lastUpdated: serverTimestamp(), updatedBy });

  // Auto-threshold evaluation
  await evaluateStockAlert(centreId, centreName, districtId, { ...item, quantity: newQty });
};

export const addStockItem = async (centreId: string, item: Omit<StockItem, 'id'>): Promise<void> => {
  await addDoc(collection(db, 'centres', centreId, 'stock'), {
    ...item, lastUpdated: serverTimestamp(),
  });
};

// ─── Alert Auto-Evaluation ────────────────────────────────────────────────────

export const evaluateStockAlert = async (
  centreId: string, centreName: string, districtId: string, item: StockItem
): Promise<void> => {
  const alertsRef = collection(db, 'alerts');
  const existingQ = query(
    alertsRef,
    where('centreId', '==', centreId),
    where('type', '==', 'stockout'),
    where('resolved', '==', false)
  );
  const existing = await getDocs(existingQ);
  const existingAlert = existing.docs.find(d => d.data().message?.includes(item.name));

  if (item.quantity < item.reorderLevel) {
    const severity: Alert['severity'] = item.quantity < item.reorderLevel * 0.4 ? 'high' : 'medium';
    if (existingAlert) {
      await updateDoc(existingAlert.ref, {
        severity,
        message: `${item.name} below reorder level — Current: ${item.quantity}, Threshold: ${item.reorderLevel} ${item.unit}`,
      });
    } else {
      await addDoc(alertsRef, {
        centreId, centreName, districtId,
        type: 'stockout', severity, resolved: false, resolvedBy: null,
        message: `${item.name} below reorder level — Current: ${item.quantity}, Threshold: ${item.reorderLevel} ${item.unit}`,
        createdAt: serverTimestamp(),
      });
    }
  } else {
    // Resolve alert if stock restored
    if (existingAlert) {
      await updateDoc(existingAlert.ref, {
        resolved: true,
        resolvedBy: 'System (Restocked)',
        resolvedAt: serverTimestamp(),
      });
    }
  }
};

// ─── Beds ─────────────────────────────────────────────────────────────────────

export const subscribeBeds = (centreId: string, cb: (b: BedStats | null) => void): Unsubscribe =>
  onSnapshot(doc(db, 'centres', centreId, 'metadata', 'beds'), snap =>
    cb(snap.exists() ? (snap.data() as BedStats) : null)
  );

export const updateBeds = async (centreId: string, data: Partial<BedStats>): Promise<void> => {
  await setDoc(
    doc(db, 'centres', centreId, 'metadata', 'beds'),
    { ...data, updatedAt: serverTimestamp() },
    { merge: true }
  );
};

// ─── Footfall ─────────────────────────────────────────────────────────────────

export const subscribeFootfall = (centreId: string, cb: (entries: FootfallEntry[]) => void): Unsubscribe => {
  const q = query(
    collection(db, 'centres', centreId, 'footfall'),
    orderBy('date', 'asc')
  );
  return onSnapshot(q, snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as FootfallEntry)))
  );
};

export const upsertFootfall = async (centreId: string, entry: Omit<FootfallEntry, 'id'>): Promise<void> => {
  const q = query(
    collection(db, 'centres', centreId, 'footfall'),
    where('date', '==', entry.date)
  );
  const snap = await getDocs(q);
  if (!snap.empty) {
    await updateDoc(snap.docs[0].ref, entry);
  } else {
    await addDoc(collection(db, 'centres', centreId, 'footfall'), entry);
  }
};

// ─── Doctors ──────────────────────────────────────────────────────────────────

export const subscribeDoctors = (centreId: string, cb: (docs: Doctor[]) => void): Unsubscribe =>
  onSnapshot(collection(db, 'centres', centreId, 'doctors'), snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Doctor)))
  );

export const addDoctor = async (centreId: string, doctor: Omit<Doctor, 'id'>): Promise<void> => {
  await addDoc(collection(db, 'centres', centreId, 'doctors'), doctor);
};

export const toggleDoctor = async (centreId: string, doctorId: string, isPresent: boolean): Promise<void> => {
  const ref = doc(db, 'centres', centreId, 'doctors', doctorId);
  await updateDoc(ref, {
    isPresent: !isPresent,
    checkInTime:  !isPresent ? serverTimestamp() : null,
    checkOutTime: isPresent  ? serverTimestamp() : null,
  });
};

// ─── Test Kits ────────────────────────────────────────────────────────────────

export const subscribeTests = (centreId: string, cb: (kits: TestKit[]) => void): Unsubscribe =>
  onSnapshot(collection(db, 'centres', centreId, 'tests'), snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as TestKit)))
  );

export const updateTestKit = async (centreId: string, kitId: string, count: number): Promise<void> => {
  await updateDoc(doc(db, 'centres', centreId, 'tests', kitId), {
    available: count, updatedAt: serverTimestamp(),
  });
};

// ─── Alerts ───────────────────────────────────────────────────────────────────

export const subscribeAlerts = (districtId: string, cb: (alerts: Alert[]) => void): Unsubscribe => {
  const q = query(
    collection(db, 'alerts'),
    where('districtId', '==', districtId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Alert)))
  );
};

export const resolveAlert = async (alertId: string, resolvedBy: string): Promise<void> => {
  await updateDoc(doc(db, 'alerts', alertId), {
    resolved: true, resolvedBy, resolvedAt: serverTimestamp(),
  });
};

// ─── Redistribution Recommendations ──────────────────────────────────────────

export const subscribeRecommendations = (
  districtId: string, cb: (recs: Recommendation[]) => void
): Unsubscribe => {
  const q = query(
    collection(db, 'redistributionRecommendations'),
    where('districtId', '==', districtId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Recommendation)))
  );
};

export const saveRecommendations = async (recs: Omit<Recommendation, 'id'>[]): Promise<void> => {
  const batch = writeBatch(db);
  recs.forEach(rec => {
    const ref = doc(collection(db, 'redistributionRecommendations'));
    batch.set(ref, { ...rec, createdAt: serverTimestamp() });
  });
  await batch.commit();
};

export const updateRecommendationStatus = async (
  recId: string, status: 'approved' | 'rejected'
): Promise<void> => {
  await updateDoc(doc(db, 'redistributionRecommendations', recId), {
    status, updatedAt: serverTimestamp(),
  });
};

export const approveRedistribution = async (rec: Recommendation, updatedBy: string): Promise<void> => {
  // Transfer stock
  const fromRef = doc(db, 'centres', rec.fromCentreId, 'stock', rec.itemId);
  const toRef   = doc(db, 'centres', rec.toCentreId,   'stock', rec.itemId);

  const [fromSnap, toSnap] = await Promise.all([getDoc(fromRef), getDoc(toRef)]);

  const batch = writeBatch(db);
  if (fromSnap.exists()) {
    batch.update(fromRef, {
      quantity: Math.max(0, (fromSnap.data().quantity || 0) - rec.suggestedQty),
      lastUpdated: serverTimestamp(), updatedBy,
    });
  }
  if (toSnap.exists()) {
    batch.update(toRef, {
      quantity: (toSnap.data().quantity || 0) + rec.suggestedQty,
      lastUpdated: serverTimestamp(), updatedBy,
    });
  }
  batch.update(doc(db, 'redistributionRecommendations', rec.id), {
    status: 'approved', updatedAt: serverTimestamp(),
  });
  await batch.commit();
};

// ─── Medicine Templates (District-level) ──────────────────────────────────────

export const getMedicineTemplates = async (): Promise<MedicineTemplate[]> => {
  const snap = await getDocs(collection(db, 'medicineTemplates'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as MedicineTemplate));
};

export const addMedicineTemplate = async (m: Omit<MedicineTemplate, 'id'>): Promise<void> => {
  await addDoc(collection(db, 'medicineTemplates'), m);
};

// ─── Thresholds ───────────────────────────────────────────────────────────────

export const subscribeThresholds = (
  districtId: string, cb: (t: Threshold[]) => void
): Unsubscribe => {
  const q = query(
    collection(db, 'thresholds'),
    where('districtId', '==', districtId)
  );
  return onSnapshot(q, snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as Threshold)))
  );
};

export const upsertThreshold = async (t: Omit<Threshold, 'id'>): Promise<void> => {
  const q = query(
    collection(db, 'thresholds'),
    where('districtId', '==', t.districtId),
    where('itemName', '==', t.itemName)
  );
  const snap = await getDocs(q);
  if (!snap.empty) {
    await updateDoc(snap.docs[0].ref, { reorderLevel: t.reorderLevel });
  } else {
    await addDoc(collection(db, 'thresholds'), t);
  }
};

// ─── Users (for admin panel) ──────────────────────────────────────────────────

export const getUsers = async (districtId: string) => {
  const q = query(collection(db, 'users'), where('districtId', '==', districtId));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
};

export const subscribeUsers = (districtId: string, cb: (u: any[]) => void): Unsubscribe => {
  const q = query(collection(db, 'users'), where('districtId', '==', districtId));
  return onSnapshot(q, snap => cb(snap.docs.map(d => ({ uid: d.id, ...d.data() }))));
};

// ─── Secondary Auth Registration ───────────────────────────────────────────
export const registerUserWithoutSignout = async (
  email: string,
  password: string,
  name: string,
  role: 'super_admin' | 'district_admin' | 'staff',
  centreId: string | null,
  districtId: string
): Promise<void> => {
  const secAppName = `SecondaryApp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const secApp = initializeApp(firebaseConfig, secAppName);
  const secAuth = getAuth(secApp);
  
  try {
    const cred = await createUserWithEmailAndPassword(secAuth, email.trim().toLowerCase(), password);
    const uid = cred.user.uid;
    await signOut(secAuth);
    
    await setDoc(doc(db, 'users', uid), {
      email: email.trim().toLowerCase(),
      name,
      role,
      centreId,
      districtId,
      preferredLanguage: 'en',
      createdAt: serverTimestamp(),
    });
  } finally {
    await deleteApp(secApp);
  }
};

// ─── Doctor Operations ───────────────────────────────────────────────────────
export const updateDoctor = async (centreId: string, doctorId: string, data: Partial<Doctor>): Promise<void> => {
  await updateDoc(doc(db, 'centres', centreId, 'doctors', doctorId), data);
};

export const removeDoctor = async (centreId: string, doctorId: string): Promise<void> => {
  await deleteDoc(doc(db, 'centres', centreId, 'doctors', doctorId));
};

// ─── Dispensing Logs and Operations ─────────────────────────────────────────
export interface DispenseLog {
  id: string;
  medicine: string;
  itemId: string;
  quantity: number;
  dispensedBy: string;
  patientName: string;
  purpose: 'Patient' | 'Surgery';
  timestamp: any;
}

export const dispenseStockItem = async (
  centreId: string,
  centreName: string,
  districtId: string,
  itemId: string,
  itemName: string,
  qtyToDispense: number,
  dispensedBy: string,
  patientName: string,
  purpose: 'Patient' | 'Surgery'
): Promise<void> => {
  const stockRef = doc(db, 'centres', centreId, 'stock', itemId);
  const snap = await getDoc(stockRef);
  if (!snap.exists()) throw new Error('Stock item not found.');
  
  const currentQty = snap.data().quantity || 0;
  if (currentQty < qtyToDispense) throw new Error('Insufficient stock.');
  
  const newQty = currentQty - qtyToDispense;
  
  const batch = writeBatch(db);
  batch.update(stockRef, {
    quantity: newQty,
    lastUpdated: serverTimestamp(),
    updatedBy: dispensedBy,
  });
  
  const logRef = doc(collection(db, 'dispensing', centreId, 'logs'));
  batch.set(logRef, {
    medicine: itemName,
    itemId,
    quantity: qtyToDispense,
    dispensedBy,
    patientName,
    purpose,
    timestamp: serverTimestamp(),
  });
  
  await batch.commit();
  
  const item = { id: itemId, ...snap.data(), quantity: newQty } as StockItem;
  await evaluateStockAlert(centreId, centreName, districtId, item);
};

export const subscribeDispenseLogs = (
  centreId: string,
  cb: (logs: DispenseLog[]) => void
): Unsubscribe => {
  const q = query(
    collection(db, 'dispensing', centreId, 'logs'),
    orderBy('timestamp', 'desc')
  );
  return onSnapshot(q, snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as DispenseLog)))
  );
};

// ─── Reorder Request Operations ─────────────────────────────────────────────
export interface ReorderRequest {
  id: string;
  centreId: string;
  centreName: string;
  districtId: string;
  itemId: string;
  itemName: string;
  category: string;
  unit: string;
  quantityRequested: number;
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: any;
  completedAt?: any;
}

export const createReorderRequest = async (req: Omit<ReorderRequest, 'id' | 'createdAt'>): Promise<void> => {
  await addDoc(collection(db, 'reorderRequests'), {
    ...req,
    createdAt: serverTimestamp(),
  });
};

export const subscribeReorderRequests = (
  districtId: string,
  cb: (reqs: ReorderRequest[]) => void
): Unsubscribe => {
  const q = query(
    collection(db, 'reorderRequests'),
    where('districtId', '==', districtId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as ReorderRequest)))
  );
};

export const subscribeAllReorderRequests = (
  cb: (reqs: ReorderRequest[]) => void
): Unsubscribe => {
  const q = query(
    collection(db, 'reorderRequests'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, snap =>
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() } as ReorderRequest)))
  );
};

export const fulfillReorderRequest = async (
  req: ReorderRequest,
  updatedBy: string
): Promise<void> => {
  const stockRef = doc(db, 'centres', req.centreId, 'stock', req.itemId);
  const snap = await getDoc(stockRef);
  const batch = writeBatch(db);
  
  if (snap.exists()) {
    batch.update(stockRef, {
      quantity: (snap.data().quantity || 0) + req.quantityRequested,
      lastUpdated: serverTimestamp(),
      updatedBy,
    });
  } else {
    batch.set(stockRef, {
      name: req.itemName,
      category: req.category,
      unit: req.unit,
      quantity: req.quantityRequested,
      reorderLevel: 500,
      lastUpdated: serverTimestamp(),
      updatedBy,
    });
  }
  
  batch.update(doc(db, 'reorderRequests', req.id), {
    status: 'completed',
    completedAt: serverTimestamp(),
  });
  
  await batch.commit();
  
  const finalSnap = await getDoc(stockRef);
  if (finalSnap.exists()) {
    const item = { id: req.itemId, ...finalSnap.data() } as StockItem;
    await evaluateStockAlert(req.centreId, req.centreName, req.districtId, item);
  }
};
