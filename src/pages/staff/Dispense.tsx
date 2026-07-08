import React, { useState, useEffect } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import VoiceMicButton from '../../components/shared/VoiceMicButton';
import { dispenseStockItem, subscribeDispenseLogs, DispenseLog } from '../../services/firestoreService';
import { ClipboardCheck, ShieldAlert, Clock, User, FileText, HeartPulse } from 'lucide-react';

const Dispense: React.FC = () => {
  const { profile } = useAuth();
  const { stock, centreId, getCentreName, loading: loadingCentre } = useCentreData();
  const lang = profile?.preferredLanguage ?? 'en-IN';
  
  const [patientName, setPatientName] = useState('');
  const [purpose, setPurpose] = useState<'Patient' | 'Surgery'>('Patient');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [dispenseQty, setDispenseQty] = useState('10');
  
  const [logs, setLogs] = useState<DispenseLog[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Subscribe to dispensing logs for this center
  useEffect(() => {
    if (!centreId) return;
    const unsub = subscribeDispenseLogs(centreId, setLogs);
    return unsub;
  }, [centreId]);

  const handleDispenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!centreId || !profile) return;
    setErrorMsg('');
    setSuccessMsg('');
    
    if (!patientName.trim()) {
      setErrorMsg('Please specify Patient Name or Surgery Reference.');
      return;
    }
    
    if (!selectedItemId) {
      setErrorMsg('Please select a medicine or equipment from stock.');
      return;
    }
    
    const qty = parseInt(dispenseQty) || 0;
    if (qty <= 0) {
      setErrorMsg('Dispense quantity must be greater than zero.');
      return;
    }
    
    const matchedItem = stock.find(s => s.id === selectedItemId);
    if (!matchedItem) {
      setErrorMsg('Selected item not found in clinic stock.');
      return;
    }
    
    if (matchedItem.quantity < qty) {
      setErrorMsg(`Insufficient stock. Only ${matchedItem.quantity} ${matchedItem.unit} available in storage.`);
      return;
    }
    
    setSubmitting(true);
    try {
      await dispenseStockItem(
        centreId,
        getCentreName(centreId),
        profile.districtId,
        selectedItemId,
        matchedItem.name,
        qty,
        profile.name,
        patientName.trim(),
        purpose
      );
      
      setSuccessMsg(`✅ Successfully supplied ${qty} ${matchedItem.unit} of ${matchedItem.name} for ${patientName.trim()}.`);
      setPatientName('');
      setSelectedItemId('');
      setDispenseQty('10');
    } catch (err: any) {
      setErrorMsg(`❌ Dispensing failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  // Voice recognition logic
  const handleVoiceParse = (text: string) => {
    const lc = text.toLowerCase();
    
    // 1. Determine Purpose
    const voicePurpose: 'Patient' | 'Surgery' = (lc.includes('surgery') || lc.includes('surgical')) ? 'Surgery' : 'Patient';
    
    // 2. Extract recipient name
    let recipient = voicePurpose === 'Surgery' ? 'General Surgery Room' : 'Walk-in Patient';
    const toIndex = lc.indexOf('to ');
    const forIndex = lc.indexOf('for ');
    
    if (toIndex !== -1) {
      recipient = text.substring(toIndex + 3).trim();
    } else if (forIndex !== -1) {
      recipient = text.substring(forIndex + 4).trim();
    }

    // Clean punctuation from name
    recipient = recipient.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").trim();
    
    // 3. Find matching stock item
    const matchedItem = stock.find(s => {
      const nameLc = s.name.toLowerCase();
      if (lc.includes(nameLc) || nameLc.includes(lc)) return true;
      const firstWord = nameLc.split(' ')[0];
      return firstWord.length > 2 && lc.split(' ').includes(firstWord);
    });

    // 4. Extract quantity
    const nums = lc.match(/\d+/g);

    if (matchedItem && nums) {
      const qty = parseInt(nums[0]) || 0;
      if (matchedItem.quantity < qty) {
        return null; // Not enough stock, invalid action
      }
      return {
        explanation: `Dispense ${qty} ${matchedItem.unit} of "${matchedItem.name}" for ${voicePurpose === 'Surgery' ? 'surgery' : 'patient'} "${recipient}".`,
        actionData: {
          itemId: matchedItem.id,
          itemName: matchedItem.name,
          qty,
          patientName: recipient,
          purpose: voicePurpose,
          unit: matchedItem.unit
        }
      };
    }
    
    return null;
  };

  const handleVoiceConfirm = async (actionData: any) => {
    if (!centreId || !profile) return;
    setSubmitting(true);
    try {
      await dispenseStockItem(
        centreId,
        getCentreName(centreId),
        profile.districtId,
        actionData.itemId,
        actionData.itemName,
        actionData.qty,
        profile.name,
        actionData.patientName,
        actionData.purpose
      );
      setSuccessMsg(`✅ Voice disbursal confirmed: Disbursed ${actionData.qty} ${actionData.unit} of ${actionData.itemName} for ${actionData.patientName}.`);
      setTimeout(() => setSuccessMsg(''), 6000);
    } catch (err: any) {
      alert(`Voice disbursal failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const activeStock = stock.filter(s => s.quantity > 0);

  if (loadingCentre) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      <div className="page-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Dispense & Supply Operations</h1>
          <p className="page-subtitle">
            Log medical tool utilization and patient prescription allocations at {getCentreName(centreId ?? '')}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <VoiceMicButton
            lang={lang}
            examples={[
              'Dispense 20 Paracetamol to Sister Mary',
              'Surgery supply 5 Surgical gloves for Room A',
              'Dispense 10 Syringes to John Doe',
              'Dispense 1 ORS to Patient Sarah'
            ]}
            onParse={handleVoiceParse}
            onConfirmAction={handleVoiceConfirm}
            label="Voice Dispensation Log"
          />
          <div style={{ display: 'flex', gap: 6, background: 'var(--teal-light)', color: 'var(--teal-dark)', border: '1px solid var(--teal-mid)', borderRadius: 8, padding: '6px 12px', fontSize: '0.8rem', fontWeight: 600 }}>
            <HeartPulse size={14} />
            Inventory Disbursal
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        
        {/* Dispense Form (Left) */}
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ClipboardCheck size={18} color="var(--teal)" />
            Record Distribution
          </h2>
          
          {errorMsg && (
            <div className="alert-banner alert-danger" style={{ marginBottom: 16 }}>
              <ShieldAlert size={16} />
              <span>{errorMsg}</span>
            </div>
          )}
          
          {successMsg && (
            <div className="alert-banner alert-success" style={{ marginBottom: 16 }}>
              <span>{successMsg}</span>
            </div>
          )}
          
          <form onSubmit={handleDispenseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="input-group">
              <label className="input-label">Dispensation Type</label>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className={`btn ${purpose === 'Patient' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPurpose('Patient')}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  <User size={14} /> Patient Prescription
                </button>
                <button
                  type="button"
                  className={`btn ${purpose === 'Surgery' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPurpose('Surgery')}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  <FileText size={14} /> Surgery / Kit Supply
                </button>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="patient-name">
                {purpose === 'Patient' ? 'Patient Name / ID' : 'Surgery Reference / Doctor Name'}
              </label>
              <input
                id="patient-name"
                className="input"
                type="text"
                placeholder={purpose === 'Patient' ? 'Enter patient name' : 'e.g. Orthopedic Surgery Room A'}
                value={patientName}
                onChange={e => setPatientName(e.target.value)}
              />
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="stock-item">Select Stock Item</label>
              <select
                id="stock-item"
                className="input"
                value={selectedItemId}
                onChange={e => setSelectedItemId(e.target.value)}
                style={{ height: '42px' }}
              >
                <option value="">-- Choose item from stock --</option>
                {activeStock.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.category}) -- {item.quantity} {item.unit} available
                  </option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="dispense-qty">Quantity to Dispense / Supply</label>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  id="dispense-qty"
                  className="input"
                  type="number"
                  min="1"
                  value={dispenseQty}
                  onChange={e => setDispenseQty(e.target.value)}
                  style={{ flex: 1 }}
                />
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  {selectedItemId ? stock.find(s => s.id === selectedItemId)?.unit : ''}
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-success"
              disabled={submitting}
              style={{ width: '100%', marginTop: 10, padding: '12px 16px', fontWeight: 600 }}
            >
              {submitting ? 'Updating inventory...' : 'Confirm Disbursal & Commit Stock'}
            </button>
          </form>
        </div>

        {/* History Logs (Right) */}
        <div className="card" style={{ padding: 24, flexGrow: 2 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 18, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={18} color="var(--teal)" />
            Recent Disbursal Audit Logs
          </h2>
          
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Recipient / Surgery</th>
                  <th>Purpose</th>
                  <th>Item Disbursed</th>
                  <th>Quantity</th>
                  <th>Timestamp</th>
                  <th>Authorized By</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-state" style={{ padding: '2rem 1rem' }}>
                      No disbursal logs recorded at this centre.
                    </td>
                  </tr>
                ) : (
                  logs.slice(0, 10).map(log => (
                    <tr key={log.id}>
                      <td style={{ fontWeight: 600 }}>{log.patientName}</td>
                      <td>
                        <span className={`badge ${log.purpose === 'Surgery' ? 'badge-info' : 'badge-navy'}`}>
                          {log.purpose}
                        </span>
                      </td>
                      <td style={{ fontWeight: 500 }}>{log.medicine}</td>
                      <td style={{ fontWeight: 700, color: 'var(--navy)' }}>{log.quantity}</td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {log.timestamp?.toDate?.()?.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) ?? '—'}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{log.dispensedBy}</td>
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

export default Dispense;
