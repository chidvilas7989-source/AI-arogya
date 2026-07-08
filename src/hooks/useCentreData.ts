import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Centre, StockItem, BedStats, FootfallEntry, Doctor, TestKit,
  Alert, Recommendation,
  subscribeStock, subscribeBeds, subscribeFootfall, subscribeDoctors,
  subscribeTests, subscribeAlerts, subscribeRecommendations,
  subscribeCentres,
  updateStockItem, updateBeds as fsUpdateBeds,
  upsertFootfall, toggleDoctor, updateTestKit as fsUpdateTestKit,
  resolveAlert as fsResolveAlert,
  approveRedistribution as fsApproveRedistribution,
  updateRecommendationStatus,
} from '../services/firestoreService';

export const useCentreData = (centreIdOverride?: string | null) => {
  const { profile } = useAuth();
  const centreId = centreIdOverride ?? profile?.centreId ?? null;
  const districtId = profile?.districtId ?? 'district-chittoor';

  const [centres,         setCentres]         = useState<Centre[]>([]);
  const [stock,           setStock]           = useState<StockItem[]>([]);
  const [beds,            setBeds]            = useState<BedStats | null>(null);
  const [footfall,        setFootfall]        = useState<FootfallEntry[]>([]);
  const [doctors,         setDoctors]         = useState<Doctor[]>([]);
  const [tests,           setTests]           = useState<TestKit[]>([]);
  const [alerts,          setAlerts]          = useState<Alert[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading,         setLoading]         = useState(true);

  // ── Subscribe all collections ──────────────────────────────────────────────
  useEffect(() => {
    const unsubs: (() => void)[] = [];

    const distId = profile?.districtId ?? 'district-chittoor';

    unsubs.push(subscribeCentres(distId, data => { setCentres(data); setLoading(false); }));
    unsubs.push(subscribeAlerts(distId, setAlerts));
    unsubs.push(subscribeRecommendations(distId, setRecommendations));

    return () => unsubs.forEach(u => u());
  }, [profile?.districtId]);

  useEffect(() => {
    if (!centreId) return;
    const unsubs: (() => void)[] = [];

    unsubs.push(subscribeStock(centreId,   setStock));
    unsubs.push(subscribeBeds(centreId,    setBeds));
    unsubs.push(subscribeFootfall(centreId, setFootfall));
    unsubs.push(subscribeDoctors(centreId, setDoctors));
    unsubs.push(subscribeTests(centreId,   setTests));

    return () => unsubs.forEach(u => u());
  }, [centreId]);

  // ── Mutators ──────────────────────────────────────────────────────────────

  const getCentreName = useCallback((id: string) =>
    centres.find(c => c.id === id)?.name ?? id
  , [centres]);

  const updateStock = useCallback(async (itemId: string, qty: number) => {
    if (!centreId || !profile) return;
    const centre = centres.find(c => c.id === centreId);
    await updateStockItem(
      centreId, itemId, qty, profile.name,
      centre?.name ?? centreId, profile.districtId
    );
  }, [centreId, profile, centres]);

  const updateBeds = useCallback(async (data: Partial<BedStats>) => {
    if (!centreId) return;
    await fsUpdateBeds(centreId, data);
  }, [centreId]);

  const addFootfall = useCallback(async (entry: Omit<FootfallEntry, 'id' | 'centreId'>) => {
    if (!centreId) return;
    await upsertFootfall(centreId, { ...entry, centreId });
  }, [centreId]);

  const toggleDoctorAttendance = useCallback(async (docId: string) => {
    if (!centreId) return;
    const d = doctors.find(x => x.id === docId);
    if (d) await toggleDoctor(centreId, docId, d.isPresent);
  }, [centreId, doctors]);

  const updateTestKit = useCallback(async (kitId: string, count: number) => {
    if (!centreId) return;
    await fsUpdateTestKit(centreId, kitId, count);
  }, [centreId]);

  const resolveAlert = useCallback(async (alertId: string) => {
    if (!profile) return;
    await fsResolveAlert(alertId, profile.name);
  }, [profile]);

  const approveRedistribution = useCallback(async (recId: string) => {
    if (!profile) return;
    const rec = recommendations.find(r => r.id === recId);
    if (rec) await fsApproveRedistribution(rec, profile.name);
  }, [profile, recommendations]);

  const rejectRedistribution = useCallback(async (recId: string) => {
    await updateRecommendationStatus(recId, 'rejected');
  }, []);

  return {
    centres, stock, beds, footfall, doctors, tests, alerts, recommendations,
    loading, districtId, centreId,
    updateStock, updateBeds, addFootfall,
    toggleDoctorAttendance, updateTestKit,
    resolveAlert, approveRedistribution, rejectRedistribution,
    getCentreName,
  };
};
