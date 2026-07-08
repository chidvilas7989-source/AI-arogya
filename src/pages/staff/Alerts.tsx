import React from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { AlertTriangle, Clock, CheckCircle } from 'lucide-react';

const Alerts: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  const { alerts, loading } = useCentreData(null);

  // Filter alerts for current staff clinic
  const localAlerts = alerts.filter(a => a.centreId === profile?.centreId);

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      
      <div className="page-header">
        <div>
          <h1 className="page-title">{translate('alerts.title', lang)}</h1>
          <p className="page-subtitle">Real-time alerts log for your assigned healthcare clinic</p>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Incident ID</th>
                <th>Incident Classification</th>
                <th>Diagnostics Summary</th>
                <th>Severity</th>
                <th>Trigger Timestamp</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {localAlerts.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>
                    ✅ All supplies and parameters within safe limits. No active alerts.
                  </td>
                </tr>
              ) : (
                localAlerts.map(alert => (
                  <tr key={alert.id} style={{ borderLeft: `3px solid ${alert.resolved ? 'var(--success)' : (alert.severity === 'high' ? 'var(--danger)' : 'var(--warning)')}` }}>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                      {alert.id.slice(0, 8)}...
                    </td>
                    <td style={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '0.78rem' }}>
                      {alert.type}
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>
                      {alert.message}
                    </td>
                    <td>
                      <span className={`badge ${alert.resolved ? 'badge-success' : (alert.severity === 'high' ? 'badge-danger' : 'badge-warning')}`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} />
                        {alert.createdAt?.toDate?.()?.toLocaleString('en-IN') || '—'}
                      </span>
                    </td>
                    <td>
                      {alert.resolved ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--green-dark)', fontSize: '0.8rem', fontWeight: 600 }}>
                          <CheckCircle size={13} color="var(--green)" /> Resolved
                        </span>
                      ) : (
                        <span style={{ color: 'var(--warning)', fontSize: '0.8rem', fontWeight: 600 }}>
                          Active Triage
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Alerts;
