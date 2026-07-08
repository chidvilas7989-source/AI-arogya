import React, { useState } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { Grid, Plus, Navigation, Check, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { addCentre } from '../../services/firestoreService';

const Centres: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  const { centres, loading } = useCentreData(null);
  const navigate = useNavigate();

  // Form states
  const [name, setName] = useState('');
  const [type, setType] = useState<'PHC' | 'CHC'>('PHC');
  const [lat, setLat] = useState(13.5);
  const [lng, setLng] = useState(78.9);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;
    
    setSubmitting(true);
    try {
      await addCentre({
        name,
        type,
        districtId: 'district-chittoor',
        lat: Number(lat),
        lng: Number(lng),
        languages: ['en', 'te']
      });

      setName('');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fade-in">
      
      <div className="page-header">
        <div>
          <h1 className="page-title">{translate('nav.adminCentres', lang)}</h1>
          <p className="page-subtitle">Configure primary health centers and community health centers in the district</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        
        {/* Provisioning Form (Left 1/3) */}
        <div className="card" style={{ padding: 24, height: 'fit-content' }}>
          <h2 style={{ fontSize: '0.95rem', color: 'var(--navy)', marginBottom: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Plus size={18} color="var(--teal)" />
            Provision New Health Centre
          </h2>

          {success && (
            <div className="alert-banner alert-success" style={{ marginBottom: 16 }}>
              <Check size={16} />
              <span>Facility registered. Bed assets auto-provisioned!</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">Facility Name</label>
              <input 
                type="text" 
                className="input"
                placeholder="e.g. Madanapalle Town CHC"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Facility Classification</label>
              <select 
                className="select"
                value={type}
                onChange={(e) => setType(e.target.value as 'PHC' | 'CHC')}
              >
                <option value="PHC">Primary Health Center (PHC)</option>
                <option value="CHC">Community Health Center (CHC)</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="input-group">
                <label className="input-label">Latitude</label>
                <input 
                  type="number" 
                  step="0.0001"
                  className="input"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  required
                />
              </div>
              <div className="input-group">
                <label className="input-label">Longitude</label>
                <input 
                  type="number" 
                  step="0.0001"
                  className="input"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 6 }} disabled={submitting}>
              {submitting ? 'Registering...' : 'Register Facility'}
            </button>
          </form>
        </div>

        {/* Directory Listing (Right 2/3) */}
        <div className="card" style={{ padding: 24, flexGrow: 2 }}>
          <h2 style={{ fontSize: '0.95rem', color: 'var(--navy)', marginBottom: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Home size={18} color="var(--teal)" />
            Healthcare Centre Directory
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Classification</th>
                  <th>Centre Name</th>
                  <th>Geographical Coordinates</th>
                  <th>Active Languages</th>
                  <th style={{ textAlign: 'right' }}>Logistics Monitor</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>
                      <div className="spinner" style={{ margin: '0 auto' }} />
                    </td>
                  </tr>
                ) : centres.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-state">
                      No clinics registered. Register one above or bootstrap the network in the Super Admin panel.
                    </td>
                  </tr>
                ) : (
                  centres.map(centre => (
                    <tr key={centre.id}>
                      <td>
                        <span className={`badge ${centre.type === 'CHC' ? 'badge-info' : 'badge-success'}`}>
                          {centre.type}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{centre.name}</td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          <Navigation size={12} />
                          {centre.lat.toFixed(4)}, {centre.lng.toFixed(4)}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {centre.languages.map(l => l.toUpperCase()).join(', ')}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button 
                          onClick={() => navigate(`/admin/centres/${centre.id}`)}
                          className="btn btn-secondary btn-sm"
                        >
                          Inspect Assets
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

    </div>
  );
};

export default Centres;
