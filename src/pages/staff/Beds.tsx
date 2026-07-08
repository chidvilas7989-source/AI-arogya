import React, { useState } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { BedDouble, Save } from 'lucide-react';

const BedField: React.FC<{
  label: string; occupied: number; total: number;
  onOcc: (v: number) => void; onTotal: (v: number) => void;
  color: string;
}> = ({ label, occupied, total, onOcc, onTotal, color }) => {
  const pct = total ? Math.round((occupied / total) * 100) : 0;
  const fillClass = pct > 85 ? 'fill-danger' : pct > 60 ? 'fill-warn' : 'fill-teal';
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--navy)' }}>{label}</span>
        <span style={{
          background: color, color: '#fff',
          borderRadius: 9999, padding: '2px 10px', fontSize: '0.7rem', fontWeight: 700,
        }}>{pct}% Full</span>
      </div>
      <div className="progress-bar-track" style={{ marginBottom: 10, height: 8 }}>
        <div className={`progress-bar-fill ${fillClass}`} style={{ width: `${pct}%` }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="input-group">
          <label className="input-label">Occupied</label>
          <input type="number" className="input" min={0} max={total} value={occupied}
            onChange={e => onOcc(Math.min(+e.target.value, total))} />
        </div>
        <div className="input-group">
          <label className="input-label">Total Beds</label>
          <input type="number" className="input" min={0} value={total}
            onChange={e => onTotal(+e.target.value)} />
        </div>
      </div>
    </div>
  );
};

const Beds: React.FC = () => {
  const { beds, updateBeds, loading } = useCentreData();
  const [form, setForm] = useState({
    generalOccupied: 0, generalTotal: 20,
    icuOccupied: 0,     icuTotal: 4,
    maternityOccupied: 0, maternityTotal: 6,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);

  React.useEffect(() => {
    if (beds) setForm({
      generalOccupied: beds.generalOccupied, generalTotal: beds.generalTotal,
      icuOccupied: beds.icuOccupied,         icuTotal: beds.icuTotal,
      maternityOccupied: beds.maternityOccupied, maternityTotal: beds.maternityTotal,
    });
  }, [beds]);

  const totalOcc   = form.generalOccupied + form.icuOccupied + form.maternityOccupied;
  const totalBeds  = form.generalTotal    + form.icuTotal    + form.maternityTotal;
  const overallPct = totalBeds ? Math.round((totalOcc / totalBeds) * 100) : 0;

  const handleSave = async () => {
    setSaving(true);
    await updateBeds(form);
    setSaved(true); setSaving(false);
    setTimeout(() => setSaved(false), 2500);
  };

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Bed Management</h1>
          <p className="page-subtitle">Real-time occupancy tracker</p>
        </div>
      </div>

      {/* ── Overall pill ── */}
      <div style={{
        background: overallPct > 85 ? 'var(--danger-light)' : overallPct > 60 ? 'var(--warning-light)' : 'var(--teal-light)',
        border: `1px solid ${overallPct > 85 ? '#FCA5A5' : overallPct > 60 ? '#FCD34D' : 'var(--teal-mid)'}`,
        borderRadius: 'var(--radius-lg)', padding: '16px 20px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 24, flexWrap: 'wrap', gap: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BedDouble size={28} color={overallPct > 85 ? 'var(--danger)' : 'var(--teal)'} />
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.6rem', color: 'var(--navy)', fontFamily: 'var(--font-display)' }}>
              {overallPct}%
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {totalOcc} of {totalBeds} beds occupied
            </div>
          </div>
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          Last updated: {beds?.updatedAt?.toDate?.()?.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) ?? '—'}
        </div>
      </div>

      {saved && <div className="alert-banner alert-success" style={{ marginBottom: 16 }}>✅ Bed data saved to Firestore</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 20, color: 'var(--navy)' }}>Update Occupancy</h2>
          <BedField label="General Ward"
            occupied={form.generalOccupied} total={form.generalTotal}
            onOcc={v => setForm({ ...form, generalOccupied: v })}
            onTotal={v => setForm({ ...form, generalTotal: v })}
            color="var(--teal)"
          />
          <BedField label="ICU"
            occupied={form.icuOccupied} total={form.icuTotal}
            onOcc={v => setForm({ ...form, icuOccupied: v })}
            onTotal={v => setForm({ ...form, icuTotal: v })}
            color="var(--danger)"
          />
          <BedField label="Maternity Ward"
            occupied={form.maternityOccupied} total={form.maternityTotal}
            onOcc={v => setForm({ ...form, maternityOccupied: v })}
            onTotal={v => setForm({ ...form, maternityTotal: v })}
            color="var(--green)"
          />
          <button className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}
            onClick={handleSave} disabled={saving}>
            <Save size={15} /> {saving ? 'Saving…' : 'Save to Firestore'}
          </button>
        </div>

        {/* ── Ward Cards ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {[
            { label: 'General Ward', occ: form.generalOccupied, tot: form.generalTotal, color: 'var(--teal)', border: 'stat-card-teal' },
            { label: 'ICU',          occ: form.icuOccupied,     tot: form.icuTotal,     color: 'var(--danger)', border: 'stat-card-danger' },
            { label: 'Maternity',    occ: form.maternityOccupied, tot: form.maternityTotal, color: 'var(--green)', border: 'stat-card-green' },
          ].map(w => {
            const pct = w.tot ? Math.round((w.occ / w.tot) * 100) : 0;
            const free = w.tot - w.occ;
            return (
              <div key={w.label} className={`stat-card ${w.border}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>{w.label}</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color: w.color, fontFamily: 'var(--font-display)', marginTop: 4 }}>
                      {w.occ} / {w.tot}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{free} beds available</div>
                  </div>
                  <span style={{ fontWeight: 800, color: w.color, fontSize: '1.2rem' }}>{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Beds;
