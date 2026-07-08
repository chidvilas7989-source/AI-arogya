import React, { useState } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import VoiceMicButton from '../../components/shared/VoiceMicButton';
import { Stethoscope, CheckCircle, XCircle, Clock } from 'lucide-react';

const Doctors: React.FC = () => {
  const { doctors, toggleDoctorAttendance, loading, centreId } = useCentreData();
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage ?? 'en-IN';
  
  const [successMsg, setSuccessMsg] = useState('');
  const present = doctors.filter(d => d.isPresent).length;

  // Voice parser logic
  const handleVoiceParse = (text: string) => {
    const lc = text.toLowerCase();
    
    // 1. Determine attendance state
    let isPresentTarget = true;
    if (lc.includes('absent') || lc.includes('away') || lc.includes('out') || lc.includes('off duty') || lc.includes('leave')) {
      isPresentTarget = false;
    }

    // 2. Find matching doctor
    const matchedDoc = doctors.find(doc => {
      const nameLc = doc.name.toLowerCase();
      if (lc.includes(nameLc) || nameLc.includes(lc)) return true;
      
      // support partial match on last name or first name
      const parts = nameLc.split(' ');
      return parts.some(part => part.length > 2 && lc.split(' ').includes(part));
    });

    if (matchedDoc) {
      return {
        explanation: `Mark Dr. ${matchedDoc.name} as ${isPresentTarget ? 'Present (Punch-in)' : 'Absent (Punch-out)'}.`,
        actionData: {
          doctorId: matchedDoc.id,
          docName: matchedDoc.name,
          isPresentTarget,
          currentStatus: matchedDoc.isPresent
        }
      };
    }
    
    return null;
  };

  const handleVoiceConfirm = async (actionData: any) => {
    // If the target state is different from current state, toggle it
    if (actionData.currentStatus !== actionData.isPresentTarget) {
      try {
        await toggleDoctorAttendance(actionData.doctorId);
        setSuccessMsg(`✅ Voice check-in: Dr. ${actionData.docName} attendance updated successfully.`);
        setTimeout(() => setSuccessMsg(''), 5000);
      } catch (err: any) {
        alert(`Attendance update failed: ${err.message}`);
      }
    } else {
      setSuccessMsg(`ℹ️ Dr. ${actionData.docName} is already marked ${actionData.isPresentTarget ? 'present' : 'absent'}.`);
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  if (loading) return <div className="loading-full"><div className="spinner" /></div>;

  return (
    <div className="fade-in">
      <div className="page-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Doctor Attendance</h1>
          <p className="page-subtitle">{present} of {doctors.length} present today</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <VoiceMicButton
            lang={lang}
            examples={[
              'Check in Dr. Srinivas',
              'Mark Dr. Kavya present',
              'Mark Dr. Srinivas absent',
              'Check out Dr. Anjali'
            ]}
            onParse={handleVoiceParse}
            onConfirmAction={handleVoiceConfirm}
            label="Voice Attendance Log"
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <span className="badge badge-success">{present} Present</span>
            <span className="badge badge-danger">{doctors.length - present} Absent</span>
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="alert-banner alert-success" style={{ marginBottom: 16 }}>
          <span>{successMsg}</span>
        </div>
      )}

      {doctors.length === 0 ? (
        <div className="empty-state">
          <Stethoscope size={48} color="var(--text-muted)" />
          <p>No doctors registered. Ask your admin to add doctors.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 16,
        }}>
          {doctors.map(doc => (
            <div key={doc.id} className={`card card-hover ${doc.isPresent ? '' : ''}`}
              style={{
                padding: 20,
                borderLeft: `4px solid ${doc.isPresent ? 'var(--teal)' : 'var(--text-muted)'}`,
                opacity: doc.isPresent ? 1 : 0.75,
              }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--navy)', marginBottom: 3 }}>
                    Dr. {doc.name}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                    {doc.specialty} ({doc.shiftStart || '09:00 AM'} - {doc.shiftEnd || '05:00 PM'})
                  </div>
                  {doc.isPresent ? (
                    <span className="badge badge-success">
                      <CheckCircle size={11} /> Present
                    </span>
                  ) : (
                    <span className="badge badge-danger">
                      <XCircle size={11} /> Absent
                    </span>
                  )}
                </div>
                <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: doc.isPresent ? 'var(--teal-light)' : 'var(--bg-page)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Stethoscope size={20} color={doc.isPresent ? 'var(--teal)' : 'var(--text-muted)'} />
                  </div>
                </div>
              </div>

              {/* Timing info */}
              <div style={{ marginTop: 12, fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                {doc.checkInTime && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={11} />
                    In: {doc.checkInTime?.toDate?.()?.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) ?? '—'}
                  </span>
                )}
                {doc.checkOutTime && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={11} />
                    Out: {doc.checkOutTime?.toDate?.()?.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) ?? '—'}
                  </span>
                )}
              </div>

              <button
                onClick={() => toggleDoctorAttendance(doc.id)}
                className={`btn ${doc.isPresent ? 'btn-danger' : 'btn-success'}`}
                style={{ width: '100%', marginTop: 14 }}
              >
                {doc.isPresent ? 'Mark Absent' : 'Mark Present'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Doctors;
