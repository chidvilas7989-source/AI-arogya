import React, { useState } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { Repeat2, ShieldCheck, ShieldAlert, Check, X, ArrowRight, Activity } from 'lucide-react';

const Redistribution: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  const { recommendations, approveRedistribution, rejectRedistribution, loading } = useCentreData(null);
  const [msg, setMsg] = useState('');

  const handleApprove = async (recId: string) => {
    try {
      await approveRedistribution(recId);
      setMsg('✅ Rebalance transaction approved. Stock inventory balanced dynamically!');
      setTimeout(() => setMsg(''), 4000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleReject = async (recId: string) => {
    try {
      await rejectRedistribution(recId);
      setMsg('❌ Rebalance recommendation rejected.');
      setTimeout(() => setMsg(''), 4000);
    } catch (e) {
      console.error(e);
    }
  };

  const pendingRecs = recommendations.filter(r => r.status === 'pending');
  const pastRecs = recommendations.filter(r => r.status !== 'pending');

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      
      {/* Title */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{translate('admin.redistributionTitle', lang)}</h1>
          <p className="page-subtitle">Verify and authorize inter-clinic inventory balancing requests suggested by AI</p>
        </div>
      </div>

      {msg && (
        <div className={`alert-banner ${msg.startsWith('✅') ? 'alert-success' : 'alert-danger'}`} style={{ marginBottom: 18 }}>
          <span>{msg}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        
        {/* Pending queue */}
        <div className="card" style={{ padding: 24, flexGrow: 2 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={18} color="var(--warning)" />
            Pending Transfer Authorizations
          </h2>

          {pendingRecs.length === 0 ? (
            <div className="empty-state">
              <Repeat2 size={36} color="var(--text-muted)" />
              <p>No pending transfer recommendations in the queue.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {pendingRecs.map(rec => (
                <div key={rec.id} style={{
                  background: 'var(--bg-page)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--navy)' }}>
                          {rec.itemName}
                        </span>
                        <span className="badge badge-info">
                          {rec.suggestedQty} Units
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        <span>{rec.fromCentreName}</span>
                        <ArrowRight size={13} />
                        <span style={{ fontWeight: 600, color: 'var(--navy)' }}>{rec.toCentreName}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => handleReject(rec.id)}
                        className="btn btn-danger btn-sm"
                      >
                        <X size={14} />
                        Reject
                      </button>
                      <button
                        onClick={() => handleApprove(rec.id)}
                        className="btn btn-success btn-sm"
                      >
                        <Check size={14} />
                        Approve
                      </button>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'var(--white)', padding: 10, borderRadius: 6, border: '1px solid var(--border)' }}>
                    💡 <strong>AI Rationale:</strong> {rec.rationale}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Historical allocations logs */}
        <div className="card" style={{ padding: 24, minWidth: 280 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)' }}>
            Historical Allocations Log
          </h2>
          {pastRecs.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 0' }}>No resolved allocations log.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Qty</th>
                    <th>Route</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pastRecs.map(rec => (
                    <tr key={rec.id}>
                      <td style={{ fontWeight: 600 }}>{rec.itemName}</td>
                      <td>{rec.suggestedQty}</td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {rec.fromCentreName.replace(' CHC','').replace(' PHC','')} → {rec.toCentreName.replace(' CHC','').replace(' PHC','')}
                      </td>
                      <td>
                        {rec.status === 'approved' ? (
                          <span className="badge badge-success">Transferred</span>
                        ) : (
                          <span className="badge badge-danger">Rejected</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default Redistribution;
