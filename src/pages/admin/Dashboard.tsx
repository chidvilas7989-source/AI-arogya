import React, { useState } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { Map, AlertTriangle, Activity, ClipboardList, Repeat2, ArrowRight, Home, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminDashboard: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  const { centres, alerts, recommendations, loading } = useCentreData(null);
  const navigate = useNavigate();

  const [selectedCentreId, setSelectedCentreId] = useState<string | null>(null);

  const activeAlerts = alerts.filter(a => !a.resolved);
  const activeRecs = recommendations.filter(r => r.status === 'pending');

  const selectedCentre = centres.find(c => c.id === selectedCentreId);

  // Helper to determine centre health color
  const getCentreStatusColor = (centreId: string) => {
    const centreAlerts = activeAlerts.filter(a => a.centreId === centreId);
    if (centreAlerts.some(a => a.severity === 'high')) return 'var(--danger)';
    if (centreAlerts.length > 0) return 'var(--warning)';
    return 'var(--success)';
  };

  // Coordinate scaling to map lat/lng to 500x300 viewBox scale for Chittoor district
  // Lat: 13.0 to 14.0 N, Lng: 78.2 to 79.8 E
  const getCoords = (lat: number, lng: number) => {
    const minLat = 13.0;
    const maxLat = 14.0;
    const minLng = 78.2;
    const maxLng = 79.8;

    // Scale longitude (X coordinate)
    let x = ((lng - minLng) / (maxLng - minLng)) * 500;
    // Scale latitude (Y coordinate, inverted in SVG coordinates)
    let y = 300 - (((lat - minLat) / (maxLat - minLat)) * 300);

    // Constrain to map bounds for safe rendering
    x = Math.max(20, Math.min(480, x));
    y = Math.max(20, Math.min(280, y));

    return { x, y };
  };

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      
      {/* Title */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{translate('nav.adminDashboard', lang)}</h1>
          <p className="page-subtitle">Real-time geospatial monitoring and resource balancing console</p>
        </div>
      </div>

      {/* Aggregate metrics */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card stat-card-teal">
          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Monitored Clinics</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', margin: '4px 0', fontFamily: 'var(--font-display)' }}>{centres.length}</div>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>All nodes online</span>
        </div>
        <div className="stat-card stat-card-danger">
          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Active Incidents</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--danger)', margin: '4px 0', fontFamily: 'var(--font-display)' }}>{activeAlerts.length}</div>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Triage action required</span>
        </div>
        <div className="stat-card stat-card-navy">
          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Rebalance Queue</span>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--navy)', margin: '4px 0', fontFamily: 'var(--font-display)' }}>{activeRecs.length}</div>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Inter-center allocations</span>
        </div>
        <div className="stat-card stat-card-green">
          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>District Status</span>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--green-dark)', margin: '6px 0', fontFamily: 'var(--font-display)' }}>Adequate</div>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>AI rebalancing active</span>
        </div>
      </div>

      {/* Geospatial SVG Overlay Map and Detail Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        
        {/* SVG Map Panel (Left 2/3) */}
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', flexGrow: 2 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Map size={18} color="var(--teal)" />
            Chittoor District Geographic Node Map
          </h2>
          
          <div style={{
            position: 'relative',
            flexGrow: 1,
            background: 'var(--bg-page)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            minHeight: '340px'
          }}>
            {/* Draw a stylized circuit-like SVG map of the district boundaries and routing paths */}
            <svg width="100%" height="340" viewBox="0 0 500 300" style={{ pointerEvents: 'all' }}>
              <defs>
                <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(15,45,107,0.02)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />

              {/* District boundary outline (mocked vector path) */}
              <path 
                d="M 50 150 Q 80 50 200 60 T 400 80 T 450 180 T 350 260 T 150 270 Z" 
                fill="rgba(0, 168, 150, 0.02)" 
                stroke="rgba(0, 168, 150, 0.12)" 
                strokeWidth="2" 
                strokeDasharray="4 2"
              />

              {/* Draw connecting roads dynamically between centres */}
              {centres.map((c, i) => {
                if (i === 0) return null;
                const prevCoords = getCoords(centres[i-1].lat, centres[i-1].lng);
                const currCoords = getCoords(c.lat, c.lng);
                return (
                  <line 
                    key={`line-${i}`}
                    x1={prevCoords.x} y1={prevCoords.y}
                    x2={currCoords.x} y2={currCoords.y}
                    stroke="var(--border-dark)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    opacity="0.6"
                  />
                );
              })}

              {/* Node pins matching center coordinates */}
              {centres.map(centre => {
                const { x, y } = getCoords(centre.lat, centre.lng);
                const isSelected = selectedCentreId === centre.id;
                const statusColor = getCentreStatusColor(centre.id);
                return (
                  <g 
                    key={centre.id}
                    onClick={() => setSelectedCentreId(centre.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Hover hotspot */}
                    <circle cx={x} cy={y} r="16" fill="transparent" />
                    {/* Ring highlight if selected */}
                    {isSelected && (
                      <circle cx={x} cy={y} r="10" fill="none" stroke="var(--teal)" strokeWidth="2" opacity="0.6" />
                    )}
                    {/* Glowing status dot */}
                    <circle cx={x} cy={y} r="5" fill={statusColor} className={statusColor === 'var(--danger)' ? 'dot-danger' : 'dot-teal'} />
                    <text x={x} y={y + 16} fill="var(--text-primary)" fontSize="8.5" fontWeight="700" textAnchor="middle">
                      {centre.name.replace(' Town', '').replace(' Healthcare Center', '')}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Instruction banner in map */}
            <div style={{
              position: 'absolute',
              bottom: '10px',
              left: '10px',
              background: 'var(--white)',
              border: '1px solid var(--border)',
              padding: '4px 8px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.72rem',
              color: 'var(--text-secondary)'
            }}>
              💡 Click pins to review clinic metrics.
            </div>
          </div>
        </div>

        {/* Selected Clinic Sidebar Details (Right 1/3) */}
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', minWidth: 260 }}>
          {selectedCentre ? (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 16 }}>
              <div>
                <span className={`badge ${selectedCentre.type === 'CHC' ? 'badge-info' : 'badge-success'}`} style={{ marginBottom: 6 }}>
                  {selectedCentre.type}
                </span>
                <h3 style={{ fontSize: '1.15rem', color: 'var(--navy)', fontWeight: 700 }}>{selectedCentre.name}</h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Coords: {selectedCentre.lat.toFixed(4)}°, {selectedCentre.lng.toFixed(4)}°</span>
              </div>

              {/* Quick Alerts for this center */}
              <div>
                <h4 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 700, textTransform: 'uppercase' }}>Active Issues</h4>
                {activeAlerts.filter(a => a.centreId === selectedCentre.id).length === 0 ? (
                  <div style={{ fontSize: '0.82rem', color: 'var(--green-dark)', fontWeight: 600 }}>
                    ✅ No active incidents at this clinic
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {activeAlerts.filter(a => a.centreId === selectedCentre.id).map(a => (
                      <div key={a.id} className="alert-banner alert-danger" style={{ padding: '6px 10px', fontSize: '0.78rem' }}>
                        <span>{a.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Routing Link */}
              <div style={{ marginTop: 'auto', paddingTop: 14 }}>
                <button 
                  onClick={() => navigate(`/admin/centres/${selectedCentre.id}`)}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '9px' }}
                >
                  Inspect Logistics
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              textAlign: 'center',
              color: 'var(--text-muted)',
              padding: '40px 0'
            }}>
              <Home size={32} style={{ marginBottom: 12, color: 'var(--text-muted)' }} />
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Select a clinic on the geographical map to view local metrics.</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default AdminDashboard;
