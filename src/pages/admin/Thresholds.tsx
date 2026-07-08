import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { db } from '../../services/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { getMedicineTemplates, subscribeThresholds, upsertThreshold, Threshold } from '../../services/firestoreService';
import { SlidersHorizontal, Save, CheckCircle, Package } from 'lucide-react';

const Thresholds: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  const districtId = profile?.districtId || 'district-chittoor';

  const [medTemplates, setMedTemplates] = useState<any[]>([]);
  const [thresholds, setThresholds] = useState<Threshold[]>([]);
  const [formValues, setFormValues] = useState<Record<string, number>>({});
  
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);

  // Load global medicines and live district thresholds
  useEffect(() => {
    let unsubThresholds: () => void = () => {};

    const loadData = async () => {
      setLoading(true);
      try {
        const templates = await getMedicineTemplates();
        setMedTemplates(templates);

        // Subscribe to live thresholds
        unsubThresholds = subscribeThresholds(districtId, (data) => {
          setThresholds(data);
          
          // Pre-populate form values
          const vals: Record<string, number> = {};
          templates.forEach(t => {
            const match = data.find(th => th.itemName === t.name);
            vals[t.name] = match ? match.reorderLevel : t.defaultReorderLevel;
          });
          setFormValues(vals);
          setLoading(false);
        });

      } catch (e) {
        console.error(e);
        setLoading(false);
      }
    };

    loadData();

    return () => unsubThresholds();
  }, [districtId]);

  const handleChange = (itemName: string, val: string) => {
    const num = parseInt(val) || 0;
    setFormValues(prev => ({ ...prev, [itemName]: num }));
  };

  const handleSave = async (itemName: string) => {
    const reorderLevel = formValues[itemName] || 0;
    try {
      await upsertThreshold({
        itemName,
        districtId,
        reorderLevel
      });
      
      // Flash save feedback
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      
      {/* Title */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{translate('nav.adminThresholds', lang)}</h1>
          <p className="page-subtitle">Configure district-wide medicine alarm limits to trigger stockout triage warnings</p>
        </div>
      </div>

      {success && (
        <div className="alert-banner alert-success" style={{ marginBottom: 20 }}>
          <CheckCircle size={16} />
          <span>Alarm configurations synchronized across district databases!</span>
        </div>
      )}

      {medTemplates.length === 0 ? (
        <div className="card empty-state">
          <Package size={48} color="var(--text-muted)" />
          <p>No medicines cataloged yet. Please seed database or create templates as Super Admin.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {medTemplates.map(med => (
            <div key={med.id} className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <span className="badge badge-info" style={{ marginBottom: 4 }}>{med.category}</span>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--navy)' }}>{med.name}</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Default Reorder: {med.defaultReorderLevel} {med.unit}</span>
              </div>

              <div className="input-group" style={{ marginTop: 'auto' }}>
                <label className="input-label" style={{ fontSize: '0.78rem' }}>Trigger alert below:</label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input 
                    type="number" 
                    className="input"
                    value={formValues[med.name] ?? 0}
                    onChange={(e) => handleChange(med.name, e.target.value)}
                    style={{ flex: 1, padding: '6px 10px', fontSize: '0.85rem' }}
                  />
                  <button 
                    onClick={() => handleSave(med.name)}
                    className="btn btn-primary btn-sm"
                    style={{ padding: '8px 12px' }}
                    title="Save alarm threshold"
                  >
                    <Save size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};

export default Thresholds;
