import React, { useState } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { FlaskConical, Edit2, Check, X } from 'lucide-react';

const Tests: React.FC = () => {
  const { tests, updateTestKit, loading } = useCentreData();
  const [editId,  setEditId]  = useState<string | null>(null);
  const [editVal, setEditVal] = useState(0);
  const [saving,  setSaving]  = useState(false);

  const handleSave = async (id: string) => {
    setSaving(true);
    await updateTestKit(id, editVal);
    setEditId(null); setSaving(false);
  };

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Diagnostic Test Kits</h1>
          <p className="page-subtitle">{tests.length} kits tracked · Real-time</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className="badge badge-success">{tests.filter(t => t.available >= t.reorderLevel).length} OK</span>
          <span className="badge badge-danger">{tests.filter(t => t.available < t.reorderLevel).length} Low</span>
        </div>
      </div>

      {tests.length === 0 ? (
        <div className="empty-state">
          <FlaskConical size={48} color="var(--text-muted)" />
          <p>No test kits registered. Ask your admin to add kits.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: 16,
        }}>
          {tests.map(kit => {
            const pct    = Math.min((kit.available / (kit.reorderLevel * 2)) * 100, 100);
            const isLow  = kit.available < kit.reorderLevel;
            const isEdit = editId === kit.id;
            return (
              <div key={kit.id} className="card" style={{
                padding: 20,
                borderTop: `3px solid ${isLow ? 'var(--danger)' : 'var(--teal)'}`,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <div style={{
                    background: isLow ? 'var(--danger-light)' : 'var(--teal-light)',
                    borderRadius: 8, padding: 8, display: 'flex',
                  }}>
                    <FlaskConical size={18} color={isLow ? 'var(--danger)' : 'var(--teal)'} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--navy)' }}>{kit.name}</div>
                    <span className={`badge ${isLow ? 'badge-danger' : 'badge-success'}`}>
                      {isLow ? 'Low Stock' : 'Adequate'}
                    </span>
                  </div>
                </div>

                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                    <span>Available</span>
                    <span style={{ fontWeight: 700, color: isLow ? 'var(--danger)' : 'var(--navy)' }}>
                      {kit.available} units
                    </span>
                  </div>
                  <div className="progress-bar-track" style={{ height: 7 }}>
                    <div className={`progress-bar-fill ${pct < 30 ? 'fill-danger' : pct < 60 ? 'fill-warn' : 'fill-teal'}`}
                      style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Reorder when below {kit.reorderLevel} units
                  </div>
                </div>

                {isEdit ? (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="number" className="input" min={0} value={editVal}
                      onChange={e => setEditVal(+e.target.value)} style={{ flex: 1 }} autoFocus />
                    <button className="btn btn-success btn-sm" onClick={() => handleSave(kit.id)} disabled={saving}>
                      <Check size={13} />
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setEditId(null)}>
                      <X size={13} />
                    </button>
                  </div>
                ) : (
                  <button className="btn btn-secondary" style={{ width: '100%' }}
                    onClick={() => { setEditId(kit.id); setEditVal(kit.available); }}>
                    <Edit2 size={14} /> Update Count
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Tests;
