import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { db } from '../../services/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { getMedicineTemplates, evaluateStockAlert, StockItem } from '../../services/firestoreService';
import { ArrowLeft, ClipboardList, BedDouble, Users, FlaskConical, Plus, X, Edit2, Check } from 'lucide-react';

const CentreDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  
  const { centres, stock, beds, doctors, tests, alerts, loading, updateStock } = useCentreData(id || null);
  const centre = centres.find(c => c.id === id);

  // Stock allocation modal state
  const [showAllocModal, setShowAllocModal] = useState(false);
  const [medTemplates, setMedTemplates] = useState<any[]>([]);
  const [allocMedId, setAllocMedId] = useState('');
  const [allocQty, setAllocQty] = useState('1000');
  const [allocReorder, setAllocReorder] = useState('500');
  const [allocMsg, setAllocMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Inline Stock editing states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editVal, setEditVal] = useState(0);
  const [savingStock, setSavingStock] = useState(false);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const templates = await getMedicineTemplates();
        setMedTemplates(templates);
      } catch (err) {
        console.error(err);
      }
    };
    loadTemplates();
  }, []);

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;
  if (!centre) return <div className="alert-banner alert-danger">Clinic configuration not found in Firestore.</div>;

  const activeAlerts = alerts.filter(a => a.centreId === centre.id && !a.resolved);

  const handleAllocateStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !allocMedId || !profile) return;
    setAllocMsg('');
    const template = medTemplates.find(t => t.id === allocMedId);
    if (!template) return;

    setSubmitting(true);
    try {
      const stockRef = doc(db, 'centres', id, 'stock', template.id);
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
      
      // Auto threshold alert evaluation
      await evaluateStockAlert(id, centre.name, profile.districtId, { id: template.id, ...itemData } as StockItem);

      setAllocMsg(`✅ Allocated ${qtyNum} ${template.unit} of ${template.name} successfully.`);
      setAllocMedId('');
      setAllocQty('1000');
      setShowAllocModal(false);
    } catch (err: any) {
      setAllocMsg(`❌ Error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveStockQty = async (itemId: string) => {
    setSavingStock(true);
    try {
      await updateStock(itemId, editVal);
      setEditingId(null);
    } catch (err: any) {
      alert(`Failed to save quantity: ${err.message}`);
    } finally {
      setSavingStock(false);
    }
  };

  return (
    <div className="fade-in">
      
      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24, flexWrap: 'wrap' }}>
        <button 
          onClick={() => navigate('/admin/centres')}
          className="btn btn-secondary btn-sm"
          style={{ padding: '8px 12px' }}
        >
          <ArrowLeft size={15} />
          Back to List
        </button>
        <div style={{ borderLeft: '2px solid var(--border-dark)', paddingLeft: 14 }}>
          <span className={`badge ${centre.type === 'CHC' ? 'badge-info' : 'badge-success'}`} style={{ marginBottom: 4 }}>
            {centre.type}
          </span>
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--navy)', fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>
            {centre.name}
          </h1>
        </div>
      </div>

      {/* Warning notices */}
      {activeAlerts.length > 0 && (
        <div className="alert-banner alert-danger" style={{ marginBottom: 20, flexDirection: 'column', alignItems: 'flex-start' }}>
          <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>⚠️ Active Incidents Pending Triage:</span>
          <ul style={{ paddingLeft: 20, marginTop: 4, fontSize: '0.8rem', listStyleType: 'disc' }}>
            {activeAlerts.map(a => (
              <li key={a.id} style={{ marginBottom: 2 }}>{a.message}</li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        
        {/* Medicine stock ledger audit (Left 2/3) */}
        <div className="card" style={{ padding: 24, flexGrow: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <ClipboardList size={18} color="var(--teal)" />
              Supply Inventory Audit (Editable)
            </h2>
            <button 
              className="btn btn-primary btn-sm" 
              onClick={() => { setShowAllocModal(true); setAllocMsg(''); }}
              style={{ display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <Plus size={14} /> Add Supply Item
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Medicine Name</th>
                  <th>In-Stock Quantity</th>
                  <th>Reorder Threshold</th>
                  <th>Status</th>
                  <th>Updated By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {stock.length === 0 ? (
                  <tr><td colSpan={6} className="empty-state">No stock items found.</td></tr>
                ) : (
                  stock.map(item => {
                    const isLow = item.quantity < item.reorderLevel;
                    const isEditing = editingId === item.id;
                    return (
                      <tr key={item.id}>
                        <td style={{ fontWeight: 600 }}>{item.name}</td>
                        <td style={{ fontWeight: 700 }}>
                          {isEditing ? (
                            <input
                              type="number"
                              className="input"
                              min="0"
                              value={editVal}
                              onChange={e => setEditVal(Number(e.target.value) || 0)}
                              style={{ width: 80, padding: '5px 8px', fontSize: '0.85rem' }}
                              autoFocus
                            />
                          ) : (
                            <span style={{ color: isLow ? 'var(--danger)' : 'var(--navy)' }}>
                              {item.quantity.toLocaleString()} {item.unit}
                            </span>
                          )}
                        </td>
                        <td>{item.reorderLevel.toLocaleString()}</td>
                        <td>
                          <span className={`badge ${isLow ? 'badge-danger' : 'badge-success'}`}>
                            {isLow ? 'Deficit' : 'Safe'}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{item.updatedBy || 'System'}</td>
                        <td>
                          {isEditing ? (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                className="btn btn-success btn-sm"
                                onClick={() => handleSaveStockQty(item.id)}
                                disabled={savingStock}
                              >
                                <Check size={13} />
                              </button>
                              <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>
                                <X size={13} />
                              </button>
                            </div>
                          ) : (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setEditingId(item.id);
                                setEditVal(item.quantity);
                              }}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <Edit2 size={12} /> Edit Qty
                            </button>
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

        {/* Right side widgets (1/3) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 280 }}>
          
          {/* Bed Occupancy counts */}
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <BedDouble size={18} color="var(--green)" />
              Ward Beds Occupancy
            </h2>
            {beds ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { label: 'General Ward', occ: beds.generalOccupied, tot: beds.generalTotal, fill: 'fill-teal' },
                  { label: 'ICU Isolation', occ: beds.icuOccupied, tot: beds.icuTotal, fill: 'fill-danger' },
                  { label: 'Maternity Ward', occ: beds.maternityOccupied, tot: beds.maternityTotal, fill: 'fill-green' },
                ].map(w => {
                  const pct = w.tot ? Math.round((w.occ / w.tot) * 100) : 0;
                  return (
                    <div key={w.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                        <span style={{ fontWeight: 500 }}>{w.label}</span>
                        <span style={{ fontWeight: 700, color: 'var(--navy)' }}>{w.occ} / {w.tot}</span>
                      </div>
                      <div className="progress-bar-track" style={{ height: 6 }}>
                        <div className={`progress-bar-fill ${w.fill}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>No beds registered</div>
            )}
          </div>

          {/* Diagnostic kit balances */}
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FlaskConical size={18} color="var(--teal)" />
              Diagnostics Kit Audit
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {tests.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>No diagnostic kits registered.</div>
              ) : (
                tests.map(kit => {
                  const isLow = kit.available < kit.reorderLevel;
                  return (
                    <div key={kit.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                      <div>
                        <span style={{ fontWeight: 600, color: 'var(--navy)' }}>{kit.name}</span>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Reorder trigger: {kit.reorderLevel}</div>
                      </div>
                      <span className={`badge ${isLow ? 'badge-danger' : 'badge-success'}`}>
                        {kit.available} units
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Rostered Physicians */}
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} color="var(--teal)" />
              Duty Doctors Roster
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {doctors.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>No doctors registered on shift.</div>
              ) : (
                doctors.map(doc => (
                  <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                    <div>
                      <span style={{ fontWeight: 600, color: 'var(--navy)', display: 'block' }}>Dr. {doc.name}</span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{doc.specialty} ({doc.shiftStart} - {doc.shiftEnd})</span>
                    </div>
                    <span className={`badge ${doc.isPresent ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.65rem' }}>
                      {doc.isPresent ? 'On Duty' : 'Away'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Allocate Stock Modal */}
      {showAllocModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,45,107,0.35)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 450, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)' }}>Add Supply Item to Clinic Stock</h3>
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
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Allocating...' : 'Confirm Allocation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default CentreDetail;
