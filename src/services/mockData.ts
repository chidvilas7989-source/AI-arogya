// Local database service using localStorage for Mock/Demo mode

export interface Centre {
  id: string;
  name: string;
  type: 'PHC' | 'CHC';
  districtId: string;
  lat: number;
  lng: number;
  languages: string[];
}

export interface StockItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  reorderLevel: number;
  lastUpdated: string;
  updatedBy: string;
}

export interface BedStats {
  generalOccupied: number;
  generalTotal: number;
  icuOccupied: number;
  icuTotal: number;
  maternityOccupied: number;
  maternityTotal: number;
}

export interface FootfallEntry {
  date: string;
  opd: number;
  pediatrics: number;
  gynecology: number;
  emergency: number;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  isPresent: boolean;
  checkInTime: string | null;
  checkOutTime: string | null;
}

export interface TestKit {
  id: string;
  name: string;
  available: number;
  reorderLevel: number;
}

export interface Alert {
  id: string;
  centreId: string;
  districtId: string;
  type: 'stockout' | 'attendance' | 'footfall_spike' | 'bed_critical';
  severity: 'high' | 'medium' | 'low';
  message: string;
  createdAt: string;
  resolved: boolean;
  resolvedBy: string | null;
}

export interface RedistributionRecommendation {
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
}

// Pre-seeded initial data
const INITIAL_CENTRES: Centre[] = [
  { id: 'phc-chittoor-04', name: 'Chittoor Town PHC', type: 'PHC', districtId: 'district-chittoor', lat: 13.2172, lng: 79.1003, languages: ['en', 'te', 'hi'] },
  { id: 'chc-tirupati-01', name: 'Tirupati CHC', type: 'CHC', districtId: 'district-chittoor', lat: 13.6284, lng: 79.4192, languages: ['en', 'te', 'hi'] },
  { id: 'chc-madanapalle-02', name: 'Madanapalle CHC', type: 'CHC', districtId: 'district-chittoor', lat: 13.5262, lng: 78.5036, languages: ['en', 'te'] },
  { id: 'phc-pileru-03', name: 'Pileru PHC', type: 'PHC', districtId: 'district-chittoor', lat: 13.7225, lng: 78.9372, languages: ['en', 'te', 'hi'] }
];

const INITIAL_STOCK: Record<string, StockItem[]> = {
  'phc-chittoor-04': [
    { id: 'paracetamol-500', name: 'Paracetamol 500mg', quantity: 1200, unit: 'tablets', reorderLevel: 2000, lastUpdated: '2026-07-03T10:15:00Z', updatedBy: 'Dr. Anand Rao' },
    { id: 'amoxicillin-500', name: 'Amoxicillin 500mg', quantity: 2400, unit: 'capsules', reorderLevel: 1000, lastUpdated: '2026-07-03T09:30:00Z', updatedBy: 'Dr. Anand Rao' },
    { id: 'ors-packets', name: 'ORS Packets', quantity: 800, unit: 'sachets', reorderLevel: 1500, lastUpdated: '2026-07-02T16:15:00Z', updatedBy: 'Dr. Anand Rao' },
    { id: 'iv-saline', name: 'IV Normal Saline', quantity: 150, unit: 'bottles', reorderLevel: 250, lastUpdated: '2026-07-03T11:00:00Z', updatedBy: 'Dr. Anand Rao' }
  ],
  'chc-tirupati-01': [
    { id: 'paracetamol-500', name: 'Paracetamol 500mg', quantity: 85000, unit: 'tablets', reorderLevel: 10000, lastUpdated: '2026-07-03T08:00:00Z', updatedBy: 'Staff Tirupati' },
    { id: 'amoxicillin-500', name: 'Amoxicillin 500mg', quantity: 45000, unit: 'capsules', reorderLevel: 8000, lastUpdated: '2026-07-03T08:00:00Z', updatedBy: 'Staff Tirupati' },
    { id: 'ors-packets', name: 'ORS Packets', quantity: 3000, unit: 'sachets', reorderLevel: 2000, lastUpdated: '2026-07-03T08:00:00Z', updatedBy: 'Staff Tirupati' },
    { id: 'iv-saline', name: 'IV Normal Saline', quantity: 800, unit: 'bottles', reorderLevel: 500, lastUpdated: '2026-07-03T08:00:00Z', updatedBy: 'Staff Tirupati' }
  ],
  'chc-madanapalle-02': [
    { id: 'paracetamol-500', name: 'Paracetamol 500mg', quantity: 18000, unit: 'tablets', reorderLevel: 8000, lastUpdated: '2026-07-02T12:00:00Z', updatedBy: 'Staff Madanapalle' },
    { id: 'amoxicillin-500', name: 'Amoxicillin 500mg', quantity: 7000, unit: 'capsules', reorderLevel: 5000, lastUpdated: '2026-07-02T12:00:00Z', updatedBy: 'Staff Madanapalle' },
    { id: 'ors-packets', name: 'ORS Packets', quantity: 400, unit: 'sachets', reorderLevel: 1000, lastUpdated: '2026-07-02T12:00:00Z', updatedBy: 'Staff Madanapalle' },
    { id: 'iv-saline', name: 'IV Normal Saline', quantity: 450, unit: 'bottles', reorderLevel: 300, lastUpdated: '2026-07-02T12:00:00Z', updatedBy: 'Staff Madanapalle' }
  ],
  'phc-pileru-03': [
    { id: 'paracetamol-500', name: 'Paracetamol 500mg', quantity: 3200, unit: 'tablets', reorderLevel: 1500, lastUpdated: '2026-07-02T14:20:00Z', updatedBy: 'Staff Pileru' },
    { id: 'amoxicillin-500', name: 'Amoxicillin 500mg', quantity: 900, unit: 'capsules', reorderLevel: 1000, lastUpdated: '2026-07-02T14:20:00Z', updatedBy: 'Staff Pileru' },
    { id: 'ors-packets', name: 'ORS Packets', quantity: 1100, unit: 'sachets', reorderLevel: 1000, lastUpdated: '2026-07-02T14:20:00Z', updatedBy: 'Staff Pileru' },
    { id: 'iv-saline', name: 'IV Normal Saline', quantity: 120, unit: 'bottles', reorderLevel: 150, lastUpdated: '2026-07-02T14:20:00Z', updatedBy: 'Staff Pileru' }
  ]
};

const INITIAL_BEDS: Record<string, BedStats> = {
  'phc-chittoor-04': { generalOccupied: 14, generalTotal: 20, icuOccupied: 2, icuTotal: 4, maternityOccupied: 4, maternityTotal: 6 },
  'chc-tirupati-01': { generalOccupied: 48, generalTotal: 60, icuOccupied: 12, icuTotal: 15, maternityOccupied: 8, maternityTotal: 10 },
  'chc-madanapalle-02': { generalOccupied: 22, generalTotal: 30, icuOccupied: 5, icuTotal: 8, maternityOccupied: 3, maternityTotal: 8 },
  'phc-pileru-03': { generalOccupied: 6, generalTotal: 15, icuOccupied: 0, icuTotal: 2, maternityOccupied: 2, maternityTotal: 4 }
};

// Generate 30 days of dynamic patient footfall history
const generateFootfall = (avg: number): FootfallEntry[] => {
  const result: FootfallEntry[] = [];
  const baseDate = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() - i);
    const dayFactor = d.getDay() === 0 ? 0.3 : (d.getDay() === 6 ? 0.6 : 1); // Sunday dip, Saturday dip
    const rand = 0.85 + Math.random() * 0.3;
    const dateStr = d.toISOString().split('T')[0];
    
    result.push({
      date: dateStr,
      opd: Math.round(avg * 0.6 * dayFactor * rand),
      pediatrics: Math.round(avg * 0.2 * dayFactor * rand),
      gynecology: Math.round(avg * 0.1 * dayFactor * rand),
      emergency: Math.round(avg * 0.1 * rand)
    });
  }
  return result;
};

const INITIAL_FOOTFALL: Record<string, FootfallEntry[]> = {
  'phc-chittoor-04': generateFootfall(90),
  'chc-tirupati-01': generateFootfall(320),
  'chc-madanapalle-02': generateFootfall(180),
  'phc-pileru-03': generateFootfall(60)
};

const INITIAL_DOCTORS: Record<string, Doctor[]> = {
  'phc-chittoor-04': [
    { id: 'doc-1', name: 'Dr. Anand Rao', specialty: 'General Physician', isPresent: true, checkInTime: '2026-07-03T09:00:00Z', checkOutTime: null },
    { id: 'doc-2', name: 'Dr. K. Sumathi', specialty: 'Pediatrician', isPresent: false, checkInTime: null, checkOutTime: null },
    { id: 'doc-3', name: 'Dr. J. Rahman', specialty: 'Gynecologist', isPresent: true, checkInTime: '2026-07-03T09:15:00Z', checkOutTime: null }
  ],
  'chc-tirupati-01': [
    { id: 'doc-4', name: 'Dr. M. Prasad', specialty: 'Emergency Specialist', isPresent: true, checkInTime: '2026-07-03T08:00:00Z', checkOutTime: null },
    { id: 'doc-5', name: 'Dr. S. Deepa', specialty: 'Gynecologist', isPresent: true, checkInTime: '2026-07-03T08:30:00Z', checkOutTime: null },
    { id: 'doc-6', name: 'Dr. V. Naidu', specialty: 'Pediatrician', isPresent: true, checkInTime: '2026-07-03T08:45:00Z', checkOutTime: null }
  ],
  'chc-madanapalle-02': [
    { id: 'doc-7', name: 'Dr. B. Reddy', specialty: 'General Physician', isPresent: false, checkInTime: null, checkOutTime: null },
    { id: 'doc-8', name: 'Dr. N. Fatima', specialty: 'Pediatrician', isPresent: true, checkInTime: '2026-07-03T09:30:00Z', checkOutTime: null }
  ],
  'phc-pileru-03': [
    { id: 'doc-9', name: 'Dr. P. Srinivas', specialty: 'General Medicine', isPresent: false, checkInTime: null, checkOutTime: null }
  ]
};

const INITIAL_TESTS: Record<string, TestKit[]> = {
  'phc-chittoor-04': [
    { id: 'malaria-rapid', name: 'Malaria Rapid Diagnostic Kits', available: 120, reorderLevel: 100 },
    { id: 'dengue-ns1', name: 'Dengue NS1 Antigen Kits', available: 45, reorderLevel: 50 },
    { id: 'pregnancy-strip', name: 'Pregnancy Testing Strips', available: 200, reorderLevel: 50 }
  ],
  'chc-tirupati-01': [
    { id: 'malaria-rapid', name: 'Malaria Rapid Diagnostic Kits', available: 850, reorderLevel: 200 },
    { id: 'dengue-ns1', name: 'Dengue NS1 Antigen Kits', available: 400, reorderLevel: 150 },
    { id: 'pregnancy-strip', name: 'Pregnancy Testing Strips', available: 1000, reorderLevel: 200 }
  ]
};

const INITIAL_ALERTS: Alert[] = [
  {
    id: 'alert-initial-1',
    centreId: 'phc-chittoor-04',
    districtId: 'district-chittoor',
    type: 'stockout',
    severity: 'high',
    message: 'Paracetamol 500mg dropped below target threshold (Current: 1200, Limit: 2000)',
    createdAt: '2026-07-03T10:15:02Z',
    resolved: false,
    resolvedBy: null
  },
  {
    id: 'alert-initial-2',
    centreId: 'phc-chittoor-04',
    districtId: 'district-chittoor',
    type: 'stockout',
    severity: 'medium',
    message: 'IV Normal Saline is below target threshold (Current: 150, Limit: 250)',
    createdAt: '2026-07-03T11:00:05Z',
    resolved: false,
    resolvedBy: null
  },
  {
    id: 'alert-initial-3',
    centreId: 'phc-pileru-03',
    districtId: 'district-chittoor',
    type: 'stockout',
    severity: 'medium',
    message: 'Amoxicillin 500mg is below target threshold (Current: 900, Limit: 1000)',
    createdAt: '2026-07-02T14:20:10Z',
    resolved: false,
    resolvedBy: null
  }
];

const INITIAL_RECOMMENDATIONS: RedistributionRecommendation[] = [
  {
    id: 'rec-1',
    districtId: 'district-chittoor',
    itemId: 'paracetamol-500',
    itemName: 'Paracetamol 500mg',
    fromCentreId: 'chc-tirupati-01',
    fromCentreName: 'Tirupati CHC',
    toCentreId: 'phc-chittoor-04',
    toCentreName: 'Chittoor Town PHC',
    suggestedQty: 5000,
    rationale: 'High stock surplus at Tirupati CHC (90 days buffer) offsets critical stockout warning at Chittoor PHC.',
    status: 'pending'
  }
];

// Helper to load or initialize local state
const getLocalData = <T>(key: string, initial: T): T => {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  return JSON.parse(data);
};

const setLocalData = <T>(key: string, data: T): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const MockDB = {
  getCentres: (): Centre[] => getLocalData('arogya_centres', INITIAL_CENTRES),
  
  getStock: (centreId: string): StockItem[] => {
    const allStock = getLocalData('arogya_stock', INITIAL_STOCK);
    return allStock[centreId] || [];
  },

  getAllStock: (): Record<string, StockItem[]> => {
    return getLocalData('arogya_stock', INITIAL_STOCK);
  },

  updateStock: (centreId: string, itemId: string, newQty: number, updatedBy: string): StockItem[] => {
    const allStock = getLocalData('arogya_stock', INITIAL_STOCK);
    if (!allStock[centreId]) allStock[centreId] = [];
    
    const items = allStock[centreId];
    const index = items.findIndex(i => i.id === itemId);
    let itemRef: StockItem | null = null;
    
    if (index !== -1) {
      items[index].quantity = newQty;
      items[index].lastUpdated = new Date().toISOString();
      items[index].updatedBy = updatedBy;
      itemRef = items[index];
    }
    
    setLocalData('arogya_stock', allStock);

    // Evaluate stock alerts based on reorder thresholds
    if (itemRef) {
      MockDB.evaluateStockAlert(centreId, itemRef);
    }
    
    return items;
  },

  evaluateStockAlert: (centreId: string, item: StockItem) => {
    const alerts = getLocalData<Alert[]>('arogya_alerts', INITIAL_ALERTS);
    const centres = MockDB.getCentres();
    const centre = centres.find(c => c.id === centreId);
    
    if (!centre) return;
    
    // Find active alert for this item
    const alertIndex = alerts.findIndex(a => a.centreId === centreId && a.type === 'stockout' && a.message.includes(item.name) && !a.resolved);
    
    if (item.quantity < item.reorderLevel) {
      // Create alert if doesn't exist
      if (alertIndex === -1) {
        const severity: 'high' | 'medium' = (item.quantity < item.reorderLevel * 0.4) ? 'high' : 'medium';
        const newAlert: Alert = {
          id: 'alert-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
          centreId,
          districtId: centre.districtId,
          type: 'stockout',
          severity,
          message: `${item.name} dropped below target threshold (Current: ${item.quantity}, Limit: ${item.reorderLevel})`,
          createdAt: new Date().toISOString(),
          resolved: false,
          resolvedBy: null
        };
        alerts.unshift(newAlert);
        setLocalData('arogya_alerts', alerts);
      } else {
        // Update existing alert text or severity
        const severity: 'high' | 'medium' = (item.quantity < item.reorderLevel * 0.4) ? 'high' : 'medium';
        alerts[alertIndex].severity = severity;
        alerts[alertIndex].message = `${item.name} dropped below target threshold (Current: ${item.quantity}, Limit: ${item.reorderLevel})`;
        setLocalData('arogya_alerts', alerts);
      }
    } else {
      // Resolve alert if it exists
      if (alertIndex !== -1) {
        alerts[alertIndex].resolved = true;
        alerts[alertIndex].resolvedBy = 'System Trigger (Restocked)';
        setLocalData('arogya_alerts', alerts);
      }
    }
  },

  getBeds: (centreId: string): BedStats => {
    const allBeds = getLocalData('arogya_beds', INITIAL_BEDS);
    return allBeds[centreId] || { generalOccupied: 0, generalTotal: 10, icuOccupied: 0, icuTotal: 0, maternityOccupied: 0, maternityTotal: 0 };
  },

  updateBeds: (centreId: string, updates: Partial<BedStats>): BedStats => {
    const allBeds = getLocalData('arogya_beds', INITIAL_BEDS);
    if (!allBeds[centreId]) {
      allBeds[centreId] = { generalOccupied: 0, generalTotal: 10, icuOccupied: 0, icuTotal: 0, maternityOccupied: 0, maternityTotal: 0 };
    }
    allBeds[centreId] = { ...allBeds[centreId], ...updates };
    setLocalData('arogya_beds', allBeds);
    return allBeds[centreId];
  },

  getFootfall: (centreId: string): FootfallEntry[] => {
    const allFootfall = getLocalData('arogya_footfall', INITIAL_FOOTFALL);
    return allFootfall[centreId] || [];
  },

  addFootfall: (centreId: string, entry: Omit<FootfallEntry, 'date'>): FootfallEntry[] => {
    const allFootfall = getLocalData('arogya_footfall', INITIAL_FOOTFALL);
    if (!allFootfall[centreId]) allFootfall[centreId] = [];
    
    const todayStr = new Date().toISOString().split('T')[0];
    const index = allFootfall[centreId].findIndex(f => f.date === todayStr);
    
    const newEntry: FootfallEntry = {
      date: todayStr,
      opd: entry.opd,
      pediatrics: entry.pediatrics,
      gynecology: entry.gynecology,
      emergency: entry.emergency
    };

    if (index !== -1) {
      allFootfall[centreId][index] = newEntry;
    } else {
      allFootfall[centreId].push(newEntry);
    }
    
    setLocalData('arogya_footfall', allFootfall);
    return allFootfall[centreId];
  },

  getDoctors: (centreId: string): Doctor[] => {
    const allDocs = getLocalData('arogya_doctors', INITIAL_DOCTORS);
    return allDocs[centreId] || [];
  },

  toggleDoctorAttendance: (centreId: string, docId: string): Doctor[] => {
    const allDocs = getLocalData('arogya_doctors', INITIAL_DOCTORS);
    if (!allDocs[centreId]) return [];
    
    const docs = allDocs[centreId];
    const index = docs.findIndex(d => d.id === docId);
    
    if (index !== -1) {
      const d = docs[index];
      d.isPresent = !d.isPresent;
      if (d.isPresent) {
        d.checkInTime = new Date().toISOString();
        d.checkOutTime = null;
      } else {
        d.checkOutTime = new Date().toISOString();
      }
    }
    
    setLocalData('arogya_doctors', allDocs);
    return docs;
  },

  getTests: (centreId: string): TestKit[] => {
    const allTests = getLocalData('arogya_tests', INITIAL_TESTS);
    return allTests[centreId] || [];
  },

  updateTestKit: (centreId: string, kitId: string, count: number): TestKit[] => {
    const allTests = getLocalData('arogya_tests', INITIAL_TESTS);
    if (!allTests[centreId]) allTests[centreId] = [];
    
    const kits = allTests[centreId];
    const index = kits.findIndex(k => k.id === kitId);
    if (index !== -1) {
      kits[index].available = count;
    }
    setLocalData('arogya_tests', allTests);
    return kits;
  },

  getAlerts: (): Alert[] => getLocalData('arogya_alerts', INITIAL_ALERTS),
  
  resolveAlert: (alertId: string, resolvedBy: string): Alert[] => {
    const alerts = getLocalData<Alert[]>('arogya_alerts', INITIAL_ALERTS);
    const index = alerts.findIndex(a => a.id === alertId);
    if (index !== -1) {
      alerts[index].resolved = true;
      alerts[index].resolvedBy = resolvedBy;
    }
    setLocalData('arogya_alerts', alerts);
    return alerts;
  },

  getRedistributionRecommendations: (): RedistributionRecommendation[] => 
    getLocalData('arogya_recommendations', INITIAL_RECOMMENDATIONS),

  saveRedistributionRecommendations: (recs: RedistributionRecommendation[]) => {
    setLocalData('arogya_recommendations', recs);
  },
  
  approveRedistribution: (recId: string): RedistributionRecommendation[] => {
    const recs = getLocalData<RedistributionRecommendation[]>('arogya_recommendations', INITIAL_RECOMMENDATIONS);
    const index = recs.findIndex(r => r.id === recId);
    
    if (index !== -1 && recs[index].status === 'pending') {
      const rec = recs[index];
      
      // Perform stock transfers in local database
      const allStock = getLocalData('arogya_stock', INITIAL_STOCK);
      
      // Deduct from sender
      if (allStock[rec.fromCentreId]) {
        const item = allStock[rec.fromCentreId].find(i => i.id === rec.itemId);
        if (item) item.quantity = Math.max(0, item.quantity - rec.suggestedQty);
      }
      
      // Add to receiver
      if (allStock[rec.toCentreId]) {
        const item = allStock[rec.toCentreId].find(i => i.id === rec.itemId);
        if (item) {
          item.quantity += rec.suggestedQty;
          item.lastUpdated = new Date().toISOString();
          item.updatedBy = `Auto Rebalance Rec #${recId}`;
        }
      }
      
      setLocalData('arogya_stock', allStock);
      recs[index].status = 'approved';
      setLocalData('arogya_recommendations', recs);
      
      // Trigger evaluation of stock on both ends to resolve/trigger warnings
      if (allStock[rec.fromCentreId]) {
        const item = allStock[rec.fromCentreId].find(i => i.id === rec.itemId);
        if (item) MockDB.evaluateStockAlert(rec.fromCentreId, item);
      }
      if (allStock[rec.toCentreId]) {
        const item = allStock[rec.toCentreId].find(i => i.id === rec.itemId);
        if (item) MockDB.evaluateStockAlert(rec.toCentreId, item);
      }
    }
    
    return recs;
  },

  rejectRedistribution: (recId: string): RedistributionRecommendation[] => {
    const recs = getLocalData<RedistributionRecommendation[]>('arogya_recommendations', INITIAL_RECOMMENDATIONS);
    const index = recs.findIndex(r => r.id === recId);
    
    if (index !== -1) {
      recs[index].status = 'rejected';
      setLocalData('arogya_recommendations', recs);
    }
    
    return recs;
  },

  addCentre: (centre: Omit<Centre, 'id'>): Centre => {
    const centres = MockDB.getCentres();
    const newCentre: Centre = {
      ...centre,
      id: 'centre-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6)
    };
    centres.push(newCentre);
    setLocalData('arogya_centres', centres);

    // Provision empty collections
    const allStock = getLocalData('arogya_stock', INITIAL_STOCK);
    allStock[newCentre.id] = [
      { id: 'paracetamol-500', name: 'Paracetamol 500mg', quantity: 5000, unit: 'tablets', reorderLevel: 2000, lastUpdated: new Date().toISOString(), updatedBy: 'System' },
      { id: 'amoxicillin-500', name: 'Amoxicillin 500mg', quantity: 3000, unit: 'capsules', reorderLevel: 1000, lastUpdated: new Date().toISOString(), updatedBy: 'System' }
    ];
    setLocalData('arogya_stock', allStock);

    const allBeds = getLocalData('arogya_beds', INITIAL_BEDS);
    allBeds[newCentre.id] = { generalOccupied: 0, generalTotal: 10, icuOccupied: 0, icuTotal: 2, maternityOccupied: 0, maternityTotal: 2 };
    setLocalData('arogya_beds', allBeds);

    return newCentre;
  }
};
