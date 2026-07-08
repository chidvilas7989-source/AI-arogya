import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import VoiceMicButton from '../../components/shared/VoiceMicButton';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
  createReorderRequest, subscribeReorderRequests, ReorderRequest,
  getMedicineTemplates, evaluateStockAlert, StockItem
} from '../../services/firestoreService';
import {
  Package, Search, Edit2, Check, X, AlertTriangle,
  ShoppingCart, ListCollapse, Clock, Building2, Plus
} from 'lucide-react';

interface LocalCentre {
  id: string;
  name: string;
  type: 'PHC' | 'CHC';
  districtId: string;
}

const Stock: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage ?? 'en-IN';

  const isAdmin = profile?.role === 'district_admin' || profile?.role === 'super_admin';

  // State for clinic selector (Admins only)
  const [centresList, setCentresList] = useState<LocalCentre[]>([]);
  const [selectedCentreId, setSelectedCentreId] = useState('');
  const [loadingCentres, setLoadingCentres] = useState(false);

  // Active centre ID to load stock for
  const activeCentreId = isAdmin ? selectedCentreId : (profile?.centreId || null);

  // Load stock hooks
  const { stock, updateStock, loading: loadingStock, getCentreName } = useCentreData(activeCentreId);

  const [activeTab,    setActiveTab]    = useState<'stock' | 'reorders'>('stock');
  const [search,       setSearch]       = useState('');
  const [editingId,    setEditingId]    = useState<string | null>(null);
  const [editVal,      setEditVal]      = useState(0);
  const [saving,       setSaving]       = useState(false);
  const [voiceMsg,     setVoiceMsg]     = useState('');

  // Reorder requests list state
  const [reorderRequests, setReorderRequests] = useState<ReorderRequest[]>([]);
  const [activeUnitTab, setActiveUnitTab] = useState('All');
  const [showReorderModal, setShowReorderModal] = useState<any | null>(null);
  const [reorderQty, setReorderQty] = useState('1000');
  const [submittingReorder, setSubmittingReorder] = useState(false);

  // Allocate Medicine templates modal state (Admins only)
  const [showAllocModal, setShowAllocModal] = useState(false);
  const [medTemplates, setMedTemplates] = useState<any[]>([]);
  const [allocMedId, setAllocMedId] = useState('');
  const [allocQty, setAllocQty] = useState('1000');
  const [allocReorder, setAllocReorder] = useState('500');
  const [allocMsg, setAllocMsg] = useState('');
  const [allocating, setAllocating] = useState(false);

  // Fetch centres list for admin dropdown
  useEffect(() => {
    if (!profile || !isAdmin) return;
    const fetchCentres = async () => {
      setLoadingCentres(true);
      try {
        const snap = await getDocs(collection(db, 'centres'));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as LocalCentre));
        
        let filtered = list;
        if (profile.role === 'district_admin') {
          filtered = list.filter(c => c.districtId === profile.districtId);
        }
        setCentresList(filtered);
        if (filtered.length > 0 && !selectedCentreId) {
          setSelectedCentreId(filtered[0].id);
        }
      } catch (err) {
        console.error('Failed to load centres:', err);
      } finally {
        setLoadingCentres(false);
      }
    };
    fetchCentres();
  }, [profile, isAdmin]);

  // Load medicine templates for admin allocation modal
  useEffect(() => {
    if (!isAdmin) return;
    const loadTemplates = async () => {
      try {
        const templates = await getMedicineTemplates();
        setMedTemplates(templates);
      } catch (err) {
        console.error(err);
      }
    };
    loadTemplates();
  }, [isAdmin]);

  // Subscribe to reorder requests
  useEffect(() => {
    if (!activeCentreId || !profile?.districtId) return;
    const unsub = subscribeReorderRequests(profile.districtId, (reqs) => {
      const filtered = reqs.filter(r => r.centreId === activeCentreId);
      setReorderRequests(filtered);
    });
    return unsub;
  }, [activeCentreId, profile?.districtId]);

  const unitTabs = useMemo(() => {
    const units = new Set(stock.map(s => s.unit).filter(Boolean));
    return ['All', ...Array.from(units)];
  }, [stock]);

  const filtered = useMemo(() => {
    return stock.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
                            s.category.toLowerCase().includes(search.toLowerCase());
      const matchesUnit = activeUnitTab === 'All' || s.unit === activeUnitTab;
      return matchesSearch && matchesUnit;
    });
  }, [stock, search, activeUnitTab]);

  const handleSave = async (itemId: string) => {
    setSaving(true);
    try {
      await updateStock(itemId, editVal);
      setEditingId(null);
    } catch (err: any) {
      alert(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Voice logic
  const handleVoiceParse = (text: string) => {
    const lc = text.toLowerCase();
    
    // Find matching stock item
    const matchedItem = stock.find(s => {
      const nameLc = s.name.toLowerCase();
      if (lc.includes(nameLc) || nameLc.includes(lc)) return true;
      const firstWord = nameLc.split(' ')[0];
      return firstWord.length > 2 && lc.split(' ').includes(firstWord);
    });

    const nums = lc.match(/\d+/g);
    if (matchedItem && nums) {
      const targetQty = parseInt(nums[0]) || 0;
      return {
        explanation: `Update stock level of "${matchedItem.name}" to ${targetQty} ${matchedItem.unit}.`,
        actionData: {
          itemId: matchedItem.id,
          itemName: matchedItem.name,
          qty: targetQty,
          unit: matchedItem.unit
        }
      };
    }
    return null;
  };

  const handleVoiceConfirm = async (actionData: any) => {
    setSaving(true);
    try {
      await updateStock(actionData.itemId, actionData.qty);
      setVoiceMsg(`✅ Voice stock update succeeded: ${actionData.itemName} set to ${actionData.qty} ${actionData.unit}.`);
      setTimeout(() => setVoiceMsg(''), 5000);
    } catch (err: any) {
      alert(`Voice stock update failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateReorder = async () => {
    if (!showReorderModal || !activeCentreId || !profile) return;
    const qty = parseInt(reorderQty) || 0;
    if (qty <= 0) {
      alert("Please enter a valid quantity.");
      return;
    }
    setSubmittingReorder(true);
    try {
      await createReorderRequest({
        centreId: activeCentreId,
        centreName: getCentreName(activeCentreId),
        districtId: profile.districtId,
        itemId: showReorderModal.id,
        itemName: showReorderModal.name,
        category: showReorderModal.category,
        unit: showReorderModal.unit,
        quantityRequested: qty,
        status: 'pending'
      });
      setShowReorderModal(null);
      setReorderQty('1000');
    } catch (err: any) {
      alert(`Error submitting request: ${err.message}`);
    } finally {
      setSubmittingReorder(false);
    }
  };

  const handleAllocateStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCentreId || !allocMedId || !profile) return;
    setAllocMsg('');
    const template = medTemplates.find(t => t.id === allocMedId);
    if (!template) return;

    setAllocating(true);
    try {
      const stockRef = doc(db, 'centres', activeCentreId, 'stock', template.id);
      const qtyNum = Number(allocQty) || 0;
      const reorderNum = Number(allocReorder) || 0;

      const itemData = {
        name: template.name,
        category: template.category,
        unit: template.unit,
        quantity: qtyNum,
        reorderLevel: reorderNum,
        lastUpdated: serverTimestamp(),
        updatedBy: profile.name,
      };

      await setDoc(stockRef, itemData);
      
      // Re-evaluate stock warning alert
      await evaluateStockAlert(activeCentreId, getCentreName(activeCentreId), profile.districtId, { id: template.id, ...itemData } as StockItem);

      setAllocMsg(`✅ Allocated ${qtyNum} ${template.unit} of ${template.name} successfully.`);
      setAllocMedId('');
      setAllocQty('1000');
      setShowAllocModal(false);
    } catch (err: any) {
      setAllocMsg(`❌ Error: ${err.message}`);
    } finally {
      setAllocating(false);
    }
  };

  const low  = stock.filter(s => s.quantity < s.reorderLevel);
  const zero = stock.filter(s => s.quantity === 0);

  const showLoadingSpinner = loadingStock || (isAdmin && loadingCentres);

  return (
    <div className="fade-in">
      <div className="page-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Medicine Stock & Inventory</h1>
          <p className="page-subtitle">
            {isAdmin ? 'System-wide inventory control and allocations' : 'Real-time stock ledger levels'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {isAdmin && activeCentreId && (
            <button 
              className="btn btn-primary"
              onClick={() => { setShowAllocModal(true); setAllocMsg(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
            >
              <Plus size={16} /> Allocate Supply Item
            </button>
          )}
          {!isAdmin && activeTab === 'stock' && (
            <VoiceMicButton
              lang={lang}
              examples={[
                'Set Paracetamol to 500',
                'Amoxicillin 250',
                'Set Syringes to 800',
                'ECG machine 10'
              ]}
              onParse={handleVoiceParse}
              onConfirmAction={handleVoiceConfirm}
              label="Voice Stock Update"
            />
          )}
        </div>
      </div>

      {/* Admin Clinic Selector Header Widget */}
      {isAdmin && (
        <div className="card" style={{ padding: 18, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14, background: 'var(--teal-light)', border: '1.5px solid var(--teal-mid)' }}>
          <Building2 size={20} color="var(--teal)" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <label className="input-label" style={{ fontSize: '0.72rem', textTransform: 'uppercase', marginBottom: 4, display: 'block', fontWeight: 700, color: 'var(--teal-dark)' }}>
              Selected Healthcare Facility Stock
            </label>
            <select
              className="select"
              value={selectedCentreId}
              onChange={e => setSelectedCentreId(e.target.value)}
              style={{ padding: '6px 10px', height: '38px', maxWidth: 300 }}
            >
              {centresList.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
        <button
          onClick={() => setActiveTab('stock')}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '10px 16px', background: activeTab === 'stock' ? 'var(--teal-light)' : 'transparent',
            color: activeTab === 'stock' ? 'var(--teal-dark)' : 'var(--text-secondary)',
            border: 'none', borderBottom: activeTab === 'stock' ? '2px solid var(--teal)' : '2px solid transparent',
            fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer'
          }}
        >
          <ListCollapse size={15} />
          Current Stock
        </button>
        <button
          onClick={() => setActiveTab('reorders')}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '10px 16px', background: activeTab === 'reorders' ? 'var(--teal-light)' : 'transparent',
            color: activeTab === 'reorders' ? 'var(--teal-dark)' : 'var(--text-secondary)',
            border: 'none', borderBottom: activeTab === 'reorders' ? '2px solid var(--teal)' : '2px solid transparent',
            fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer'
          }}
        >
          <ShoppingCart size={15} />
          Reorder Requests ({reorderRequests.filter(r => r.status === 'pending').length})
        </button>
      </div>

      {showLoadingSpinner ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><div className="spinner" /></div>
      ) : activeCentreId ? (
        activeTab === 'stock' ? (
          <>
            {/* Summary pills */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
              <span className="badge badge-danger">🔴 {zero.length} Out of stock</span>
              <span className="badge badge-warning">🟡 {low.length - zero.length} Low stock</span>
              <span className="badge badge-success">🟢 {stock.length - low.length} Adequate</span>
            </div>

            {voiceMsg && (
              <div className="alert-banner alert-success" style={{ marginBottom: 16 }}>
                <span>{voiceMsg}</span>
              </div>
            )}

            {/* Packaging Unit Navigation Filter Tabs */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16, borderBottom: '1px solid var(--border-light)', paddingBottom: 10 }}>
              {unitTabs.map(unit => (
                <button
                  key={unit}
                  onClick={() => setActiveUnitTab(unit)}
                  className={`btn ${activeUnitTab === unit ? 'btn-primary' : 'btn-secondary'}`}
                  style={{
                    padding: '6px 12px',
                    fontSize: '0.8rem',
                    borderRadius: 20,
                    fontWeight: 600,
                    background: activeUnitTab === unit ? 'var(--teal)' : 'var(--white)',
                    color: activeUnitTab === unit ? 'var(--white)' : 'var(--text-secondary)',
                    border: activeUnitTab === unit ? '1px solid var(--teal)' : '1px solid var(--border)',
                    cursor: 'pointer'
                  }}
                >
                  {unit}
                </button>
              ))}
            </div>

            {/* Search */}
            <div style={{ position: 'relative', marginBottom: 18 }}>
              <Search size={16} style={{
                position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }} />
              <input className="input" placeholder="Search medicines…"
                value={search} onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: 38 }}
              />
            </div>

            {/* Table */}
            <div className="card">
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Medicine Name</th>
                      <th>Category</th>
                      <th>Qty</th>
                      <th>Unit</th>
                      <th>Reorder Level</th>
                      <th>Status</th>
                      <th>Updated</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 && (
                      <tr><td colSpan={8}>
                        <div className="empty-state"><Package size={36} /><span>No medicines found</span></div>
                      </td></tr>
                    )}
                    {filtered.map(item => {
                      const pct      = Math.min((item.quantity / (item.reorderLevel * 2)) * 100, 100);
                      const isEditing = editingId === item.id;
                      const isLow = item.quantity < item.reorderLevel;
                      const status =
                        item.quantity === 0          ? { label: 'Out of Stock', cls: 'badge-danger' } :
                        isLow                        ? { label: 'Low Stock',   cls: 'badge-warning' } :
                                                        { label: 'Adequate',    cls: 'badge-success' };
                      return (
                        <tr key={item.id}>
                          <td>
                            <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{item.name}</div>
                          </td>
                          <td><span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{item.category}</span></td>
                          <td>
                            {isEditing ? (
                              <input type="number" className="input" min={0}
                                value={editVal} onChange={e => setEditVal(+e.target.value)}
                                style={{ width: 80, padding: '5px 8px', fontSize: '0.85rem' }}
                                autoFocus
                              />
                            ) : (
                              <div>
                                <div style={{ fontWeight: 700, color: item.quantity < item.reorderLevel ? 'var(--danger)' : 'var(--text-primary)' }}>
                                  {item.quantity}
                                </div>
                                <div className="progress-bar-track" style={{ width: 64, marginTop: 4 }}>
                                  <div className={`progress-bar-fill ${pct < 30 ? 'fill-danger' : pct < 60 ? 'fill-warn' : 'fill-teal'}`}
                                    style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            )}
                          </td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.unit}</td>
                          <td style={{ fontSize: '0.85rem' }}>{item.reorderLevel}</td>
                          <td><span className={`badge ${status.cls}`}>{status.label}</span></td>
                          <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {item.lastUpdated?.toDate?.()?.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) ?? '—'}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              {isEditing ? (
                                <>
                                  <button className="btn btn-success btn-sm" onClick={() => handleSave(item.id)} disabled={saving}>
                                    <Check size={13} />
                                  </button>
                                  <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>
                                    <X size={13} />
                                  </button>
                                </>
                              ) : (
                                <>
                                  {isAdmin && (
                                    <button className="btn btn-secondary btn-sm" onClick={() => { setEditingId(item.id); setEditVal(item.quantity); }}>
                                      <Edit2 size={13} /> Edit Qty
                                    </button>
                                  )}
                                  {!isAdmin && isLow && (
                                    <button
                                      className="btn btn-primary btn-sm"
                                      onClick={() => {
                                        setShowReorderModal(item);
                                        setReorderQty(String(item.reorderLevel * 2));
                                      }}
                                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                    >
                                      <ShoppingCart size={12} /> Reorder
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          /* Reorders Tab */
          <div className="card">
            <h2 style={{ fontSize: '0.95rem', fontWeight: 700, padding: '20px 24px 10px', color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={16} color="var(--teal)" />
              Reorder Request History
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Requested Item</th>
                    <th>Category</th>
                    <th>Quantity Requested</th>
                    <th>Status</th>
                    <th>Submission Date</th>
                    <th>Completion Date</th>
                  </tr>
                </thead>
                <tbody>
                  {reorderRequests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty-state">
                        No reorder requests submitted.
                      </td>
                    </tr>
                  ) : (
                    reorderRequests.map(req => (
                      <tr key={req.id}>
                        <td style={{ fontWeight: 600 }}>{req.itemName}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{req.category}</td>
                        <td style={{ fontWeight: 700, color: 'var(--navy)' }}>{req.quantityRequested} {req.unit}</td>
                        <td>
                          <span className={`badge ${req.status === 'completed' ? 'badge-success' : req.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>
                            {req.status === 'completed' ? 'Fulfilling Completed' : req.status === 'cancelled' ? 'Cancelled' : 'Pending Review'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {req.createdAt?.toDate?.()?.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) ?? '—'}
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {req.completedAt ? (
                            req.completedAt?.toDate?.()?.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                          ) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <div className="empty-state">
          <Building2 size={48} color="var(--text-muted)" />
          <p>Please select a healthcare clinic to inspect inventory.</p>
        </div>
      )}

      {/* Staff Reorder Modal */}
      {showReorderModal && createPortal(
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15,45,107,0.35)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
        }}>
          <div className="card" style={{ width: '100%', maxWidth: 400, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)' }}>Request Restock</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Submit a reorder request for <strong>{showReorderModal.name}</strong>. The request will be reviewed by the District Administrator.
            </p>
            <div className="input-group">
              <label className="input-label">Quantity to Request ({showReorderModal.unit})</label>
              <input
                type="number" className="input" min="1"
                value={reorderQty} onChange={e => setReorderQty(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 10 }}>
              <button className="btn btn-secondary" onClick={() => setShowReorderModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateReorder} disabled={submittingReorder}>
                {submittingReorder ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Admin Allocate Stock Modal */}
      {showAllocModal && activeCentreId && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,45,107,0.35)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 450, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)' }}>Allocate Supply Item to Clinic Stock</h3>
              <button onClick={() => setShowAllocModal(false)} className="btn btn-secondary btn-sm" style={{ padding: 4 }}>
                <X size={16} />
              </button>
            </div>
            {allocMsg && <div className="alert-banner alert-info">{allocMsg}</div>}
            <form onSubmit={handleAllocateStock} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="input-group">
                <label className="input-label">Select Template</label>
                <select className="select" value={allocMedId} onChange={e => {
                  setAllocMedId(e.target.value);
                  const selected = medTemplates.find(t => t.id === e.target.value);
                  if (selected) {
                    setAllocReorder(String(selected.defaultReorderLevel));
                  }
                }} required>
                  <option value="">-- Choose Template --</option>
                  {medTemplates.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Initial Quantity in Storage</label>
                <input type="number" className="input" value={allocQty} onChange={e => setAllocQty(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Alarm Reorder Threshold</label>
                <input type="number" className="input" value={allocReorder} onChange={e => setAllocReorder(e.target.value)} required />
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAllocModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={allocating}>
                  {allocating ? 'Allocating...' : 'Confirm Allocation'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Stock;
