import React, { useState } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { AlertTriangle, Clock, Check } from 'lucide-react';

const AdminAlerts: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  const { alerts, resolveAlert, loading } = useCentreData(null);
  const [success, setSuccess] = useState('');

  const handleResolve = async (alertId: string) => {
    try {
      await resolveAlert(alertId);
      setSuccess('✅ Alert marked resolved in Firestore.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const activeAlerts = alerts.filter(a => !a.resolved);
  const resolvedAlerts = alerts.filter(a => a.resolved);

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      
      {/* Title */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{translate('nav.adminAlerts', lang)}</h1>
          <p className="page-subtitle">Manage district-wide medicine stockout and critical infrastructure alerts</p>
        </div>
      </div>

      {success && (
        <div className="alert-banner alert-success" style={{ marginBottom: 18 }}>
          <span>{success}</span>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        
        {/* Active Alerts */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 16, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} color="var(--danger)" />
            Active Critical Incidents ({activeAlerts.length})
          </h2>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Centre</th>
                  <th>Incident Type</th>
                  <th>Summary</th>
                  <th>Severity</th>
                  <th>Trigger Time</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {activeAlerts.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>
                      🎉 No active warning alerts across the district.
                    </td>
                  </tr>
                ) : (
                  activeAlerts.map(alert => (
                    <tr key={alert.id} style={{ borderLeft: `3px solid ${alert.severity === 'high' ? 'var(--danger)' : 'var(--warning)'}` }}>
                      <td style={{ fontWeight: 600 }}>{alert.centreName}</td>
                      <td style={{ textTransform: 'uppercase', fontSize: '0.78rem', fontWeight: 700 }}>{alert.type}</td>
                      <td style={{ fontSize: '0.85rem' }}>{alert.message}</td>
                      <td>
                        <span className={`badge ${alert.severity === 'high' ? 'badge-danger' : 'badge-warning'}`}>
                          {alert.severity}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} />
                          {alert.createdAt?.toDate?.()?.toLocaleString('en-IN') || '—'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          onClick={() => handleResolve(alert.id)}
                          className="btn btn-success btn-sm"
                          style={{ padding: '6px 12px' }}
                        >
                          <Check size={14} />
                          Resolve
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Resolved Archives */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 16, color: 'var(--text-secondary)' }}>
            Resolved Incident Logs ({resolvedAlerts.length})
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Centre</th>
                  <th>Incident Type</th>
                  <th>Summary</th>
                  <th>Cleared By</th>
                  <th>Cleared Time</th>
                </tr>
              </thead>
              <tbody>
                {resolvedAlerts.length === 0 ? (
                  <tr><td colSpan={5} className="empty-state" style={{ padding: 24 }}>No cleared logs found.</td></tr>
                ) : (
                  resolvedAlerts.map(alert => (
                    <tr key={alert.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{alert.centreName}</td>
                      <td style={{ textTransform: 'uppercase', fontSize: '0.78rem', color: 'var(--text-muted)' }}>{alert.type}</td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{alert.message}</td>
                      <td><span className="badge badge-success">{alert.resolvedBy || 'System'}</span></td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {alert.resolvedAt?.toDate?.()?.toLocaleString('en-IN') || '—'}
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

export default AdminAlerts;
