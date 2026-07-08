import React, { useState } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { Plus, Activity, Save } from 'lucide-react';
import VoiceMicButton from '../../components/shared/VoiceMicButton';

const today = () => new Date().toISOString().slice(0, 10);

const Footfall: React.FC = () => {
  const { footfall, addFootfall, loading, centreId } = useCentreData();
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage ?? 'en-IN';

  const [form, setForm] = useState({ date: today(), opd: 0, pediatrics: 0, gynecology: 0, emergency: 0 });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    await addFootfall(form);
    setSuccess(true); setSaving(false);
    setTimeout(() => setSuccess(false), 2500);
  };

  const handleVoice = (text: string) => {
    const lc = text.toLowerCase();
    const updated = { ...form };
    let matched = false;

    // Matches numbers following keywords
    const opdMatch = lc.match(/opd\D*(\d+)/);
    const pedsMatch = lc.match(/(pediatrics|pediatric|peds)\D*(\d+)/);
    const gynMatch = lc.match(/(gynecology|gynec|gyn)\D*(\d+)/);
    const emergMatch = lc.match(/(emergency|emerg)\D*(\d+)/);

    if (opdMatch) {
      updated.opd = parseInt(opdMatch[1]);
      matched = true;
    }
    if (pedsMatch) {
      updated.pediatrics = parseInt(pedsMatch[2]);
      matched = true;
    }
    if (gynMatch) {
      updated.gynecology = parseInt(gynMatch[2]);
      matched = true;
    }
    if (emergMatch) {
      updated.emergency = parseInt(emergMatch[2]);
      matched = true;
    }

    if (matched) {
      setForm(updated);
      setVoiceMsg(`✅ Voice entry loaded: OPD: ${updated.opd}, Peds: ${updated.pediatrics}, Gyn: ${updated.gynecology}, Emerg: ${updated.emergency}`);
    } else {
      setVoiceMsg(`⚠️ Could not parse fields. Try saying: "OPD 120, pediatrics 40, emergency 10"`);
    }
  };

  const totals = footfall.reduce((acc, f) => ({
    opd: acc.opd + f.opd, pediatrics: acc.pediatrics + f.pediatrics,
    gynecology: acc.gynecology + f.gynecology, emergency: acc.emergency + f.emergency,
  }), { opd: 0, pediatrics: 0, gynecology: 0, emergency: 0 });

  const last7 = footfall.slice(-7);

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient Footfall</h1>
          <p className="page-subtitle">{footfall.length} records · Live Firestore</p>
        </div>
      </div>

      {/* ── Summary pills ── */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: 14, marginBottom: 24,
      }}>
        {[
          { label: 'Total OPD',   value: totals.opd,        color: 'var(--teal)' },
          { label: 'Pediatrics',  value: totals.pediatrics,  color: 'var(--navy)' },
          { label: 'Gynecology',  value: totals.gynecology,  color: 'var(--green)' },
          { label: 'Emergency',   value: totals.emergency,   color: 'var(--warning)' },
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ borderTop: `3px solid ${s.color}` }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: s.color, fontFamily: 'var(--font-display)' }}>{s.value}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600, marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        {/* ── Log form ── */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
              <Plus size={16} color="var(--teal)" /> Log Today's Footfall
            </h2>
            <VoiceMicButton
              lang={lang}
              compact
              examples={[
                'OPD 120, pediatrics 40, emergency 10',
                'OPD 85, gynecology 22',
                'Set emergency 5, pediatrics 15, gyn 12'
              ]}
              onTranscript={handleVoice}
              label="Voice Footfall Entry"
            />
          </div>

          {success && (
            <div className="alert-banner alert-success" style={{ marginBottom: 14 }}>
              ✅ Footfall saved to Firestore
            </div>
          )}

          {voiceMsg && (
            <div className={`alert-banner ${voiceMsg.startsWith('✅') ? 'alert-success' : 'alert-warning'}`}
              style={{ marginBottom: 14 }}>
              <span>{voiceMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">Date</label>
              <input type="date" className="input" value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })} />
            </div>
            {(['opd', 'pediatrics', 'gynecology', 'emergency'] as const).map(field => (
              <div key={field} className="input-group">
                <label className="input-label">{field.charAt(0).toUpperCase() + field.slice(1)} Patients</label>
                <input type="number" className="input" min={0} value={form[field]}
                  onChange={e => setForm({ ...form, [field]: parseInt(e.target.value) || 0 })} />
              </div>
            ))}
            <button type="submit" className="btn btn-primary" disabled={saving} style={{ marginTop: 4 }}>
              <Save size={15} /> {saving ? 'Saving…' : 'Save Footfall'}
            </button>
          </form>
        </div>

        {/* ── History table ── */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={16} color="var(--teal)" /> Last 7 Days
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th><th>OPD</th><th>Peds</th><th>Gyn</th><th>Emerg</th><th>Total</th>
                </tr>
              </thead>
              <tbody>
                {last7.length === 0 && (
                  <tr><td colSpan={6}><div className="empty-state">No data yet</div></td></tr>
                )}
                {last7.slice().reverse().map(f => (
                  <tr key={f.date}>
                    <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      {new Date(f.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </td>
                    <td>{f.opd}</td>
                    <td>{f.pediatrics}</td>
                    <td>{f.gynecology}</td>
                    <td>{f.emergency}</td>
                    <td><strong>{f.opd + f.pediatrics + f.gynecology + f.emergency}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Footfall;
