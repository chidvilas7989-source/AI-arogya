import React, { useState, useEffect } from 'react';
import { useCentreData } from '../../hooks/useCentreData';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, setDoc } from 'firebase/firestore';
import {
  registerUserWithoutSignout, addDoctor, updateDoctor, removeDoctor,
  fulfillReorderRequest, subscribeReorderRequests, ReorderRequest, Doctor
} from '../../services/firestoreService';
import {
  Users, Clock, ShieldCheck, ShieldAlert, Stethoscope, Briefcase,
  PlusCircle, Edit2, Trash2, ShoppingBag, CheckCircle, Save, X
} from 'lucide-react';

interface StaffUser {
  uid: string;
  name: string;
  email: string;
  role: string;
  centreId: string | null;
}

interface DoctorRoster {
  id: string;
  name: string;
  specialty: string;
  isPresent: boolean;
  centreId: string;
  centreName: string;
  checkInTime?: any;
  shiftStart?: string;
  shiftEnd?: string;
  email: string;
  phone: string;
}

const AdminStaff: React.FC = () => {
  const { profile } = useAuth();
  const lang = profile?.preferredLanguage || 'en';
  const districtId = profile?.districtId || 'district-chittoor';
  const { centres, loading: loadingCentres } = useCentreData(null);

  const [activeTab, setActiveTab] = useState<'doctors' | 'staff' | 'reorders'>('doctors');
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [doctorsList, setDoctorsList] = useState<DoctorRoster[]>([]);
  const [reordersList, setReordersList] = useState<ReorderRequest[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Forms / Modals States
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [showEditDocShift, setShowEditDocShift] = useState<DoctorRoster | null>(null);
  const [showAddStaff, setShowAddStaff] = useState(false);

  // Add Doctor Form Values
  const [docName, setDocName] = useState('');
  const [docSpecialty, setDocSpecialty] = useState('');
  const [docEmail, setDocEmail] = useState('');
  const [docPhone, setDocPhone] = useState('');
  const [docCentreId, setDocCentreId] = useState('');
  const [docShiftStart, setDocShiftStart] = useState('09:00 AM');
  const [docShiftEnd, setDocShiftEnd] = useState('05:00 PM');
  const [docMsg, setDocMsg] = useState('');

  // Add Staff Form Values
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffCentreId, setStaffCentreId] = useState('');
  const [staffMsg, setStaffMsg] = useState('');

  // Edit Shift Form Values
  const [editShiftStart, setEditShiftStart] = useState('');
  const [editShiftEnd, setEditShiftEnd] = useState('');

  const fetchStaffAndDoctors = async () => {
    if (centres.length === 0) return;
    setLoadingData(true);
    try {
      // 1. Fetch Users
      const usersSnap = await getDocs(collection(db, 'users'));
      const users = usersSnap.docs
        .map(d => ({ uid: d.id, ...d.data() } as StaffUser))
        .filter(u => u.role === 'staff'); // Only show clinic staff here
      setStaffUsers(users);

      // 2. Fetch Doctors from each clinic subcollection
      const docsArr: DoctorRoster[] = [];
      for (const centre of centres) {
        const docSnap = await getDocs(collection(db, 'centres', centre.id, 'doctors'));
        docSnap.docs.forEach(d => {
          const data = d.data();
          docsArr.push({
            id: d.id,
            name: data.name,
            specialty: data.specialty,
            isPresent: !!data.isPresent,
            centreId: centre.id,
            centreName: centre.name,
            checkInTime: data.checkInTime,
            shiftStart: data.shiftStart || '09:00 AM',
            shiftEnd: data.shiftEnd || '05:00 PM',
            email: data.email || '',
            phone: data.phone || '',
          });
        });
      }
      setDoctorsList(docsArr);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchStaffAndDoctors();
  }, [centres]);

  // Subscribe to reorder requests
  useEffect(() => {
    const unsub = subscribeReorderRequests(districtId, setReordersList);
    return unsub;
  }, [districtId]);

  // Handlers
  const handleRegisterDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName || !docSpecialty || !docCentreId) {
      setDocMsg('❌ Please fill in Name, Specialty, and Assigned Clinic.');
      return;
    }
    setDocMsg('');
    try {
      await addDoctor(docCentreId, {
        name: docName,
        specialty: docSpecialty,
        email: docEmail,
        phone: docPhone,
        isPresent: false,
        checkInTime: null,
        checkOutTime: null,
        shiftStart: docShiftStart,
        shiftEnd: docShiftEnd,
      } as any);
      setDocMsg('✅ Doctor registered successfully.');
      setDocName('');
      setDocSpecialty('');
      setDocEmail('');
      setDocPhone('');
      setDocCentreId('');
      setShowAddDoc(false);
      await fetchStaffAndDoctors();
    } catch (err: any) {
      setDocMsg(`❌ Error: ${err.message}`);
    }
  };

  const handleUpdateShift = async () => {
    if (!showEditDocShift) return;
    try {
      await updateDoctor(showEditDocShift.centreId, showEditDocShift.id, {
        shiftStart: editShiftStart,
        shiftEnd: editShiftEnd,
      });
      setShowEditDocShift(null);
      await fetchStaffAndDoctors();
    } catch (err: any) {
      alert(`Error updating shift: ${err.message}`);
    }
  };

  const handleRemoveDoctor = async (centreId: string, doctorId: string) => {
    if (!window.confirm('Are you sure you want to remove this doctor from clinic records?')) return;
    try {
      await removeDoctor(centreId, doctorId);
      await fetchStaffAndDoctors();
    } catch (err: any) {
      alert(`Error removing doctor: ${err.message}`);
    }
  };

  const handleRegisterStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName || !staffEmail || !staffPassword || !staffCentreId) {
      setStaffMsg('❌ Please fill in all fields.');
      return;
    }
    setStaffMsg('');
    try {
      await registerUserWithoutSignout(
        staffEmail,
        staffPassword,
        staffName,
        'staff',
        staffCentreId,
        districtId
      );
      setStaffMsg('✅ Staff registered successfully without session sign-out!');
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      setStaffCentreId('');
      setShowAddStaff(false);
      await fetchStaffAndDoctors();
    } catch (err: any) {
      setStaffMsg(`❌ Error: ${err.message}`);
    }
  };

  const handleFulfillReorder = async (req: ReorderRequest) => {
    if (!profile) return;
    if (!window.confirm(`Fulfill restock request for ${req.quantityRequested} units of ${req.itemName}?`)) return;
    try {
      await fulfillReorderRequest(req, profile.name);
      alert('✅ Reorder fulfilled and clinic stock levels updated!');
    } catch (err: any) {
      alert(`Error fulfilling reorder: ${err.message}`);
    }
  };

  return (
    <div className="fade-in">
      
      {/* Title */}
      <div className="page-header">
        <div>
          <h1 className="page-title">{translate('nav.adminStaff', lang)}</h1>
          <p className="page-subtitle">Manage doctor shift schedules, provision clinic staff incharges, and approve inventory reorder requests.</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border)', marginBottom: 20 }}>
        <button
          onClick={() => setActiveTab('doctors')}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '10px 16px', background: activeTab === 'doctors' ? 'var(--teal-light)' : 'transparent',
            color: activeTab === 'doctors' ? 'var(--teal-dark)' : 'var(--text-secondary)',
            border: 'none', borderBottom: activeTab === 'doctors' ? '2px solid var(--teal)' : '2px solid transparent',
            fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer'
          }}
        >
          <Stethoscope size={15} />
          Duty Doctor Roster
        </button>
        <button
          onClick={() => setActiveTab('staff')}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '10px 16px', background: activeTab === 'staff' ? 'var(--teal-light)' : 'transparent',
            color: activeTab === 'staff' ? 'var(--teal-dark)' : 'var(--text-secondary)',
            border: 'none', borderBottom: activeTab === 'staff' ? '2px solid var(--teal)' : '2px solid transparent',
            fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer'
          }}
        >
          <Briefcase size={15} />
          Clinic Support Staff
        </button>
        <button
          onClick={() => setActiveTab('reorders')}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '10px 16px', background: activeTab === 'reorders' ? 'var(--teal-light)' : 'transparent',
            color: activeTab === 'reorders' ? 'var(--teal-dark)' : 'var(--text-secondary)',
            border: 'none', borderBottom: activeTab === 'reorders' ? '2px solid var(--teal)' : '2px solid transparent',
            fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer'
          }}
        >
          <ShoppingBag size={15} />
          Reorder Requests ({reordersList.filter(r => r.status === 'pending').length})
        </button>
      </div>

      {/* Tab Contents */}
      <div className="card">
        
        {/* DOCTORS TAB */}
        {activeTab === 'doctors' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--navy)' }}>Doctors Registered</span>
              <button className="btn btn-primary btn-sm" onClick={() => setShowAddDoc(true)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <PlusCircle size={14} /> Add Doctor
              </button>
            </div>
            
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Doctor Name</th>
                    <th>Assigned Clinic</th>
                    <th>Specialty</th>
                    <th>Shift Timing</th>
                    <th>Attendance Status</th>
                    <th>Punch-In Timestamp</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(loadingCentres || loadingData) ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem' }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>
                  ) : doctorsList.length === 0 ? (
                    <tr><td colSpan={7} className="empty-state">No doctors registered.</td></tr>
                  ) : (
                    doctorsList.map(doc => (
                      <tr key={doc.id}>
                        <td style={{ fontWeight: 600, color: 'var(--navy)' }}>Dr. {doc.name}</td>
                        <td>{doc.centreName}</td>
                        <td style={{ fontSize: '0.8rem' }}>{doc.specialty}</td>
                        <td style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--teal-dark)' }}>
                          {doc.shiftStart} - {doc.shiftEnd}
                        </td>
                        <td>
                          <span className={`badge ${doc.isPresent ? 'badge-success' : 'badge-danger'}`}>
                            {doc.isPresent ? 'Active on Shift' : 'Off Duty'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {doc.checkInTime ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Clock size={12} />
                              {doc.checkInTime?.toDate?.()?.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) ?? '—'}
                            </span>
                          ) : '—'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setShowEditDocShift(doc);
                                setEditShiftStart(doc.shiftStart || '09:00 AM');
                                setEditShiftEnd(doc.shiftEnd || '05:00 PM');
                              }}
                              title="Edit Shift Timer"
                            >
                              <Edit2 size={13} /> Edit Shift
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleRemoveDoctor(doc.centreId, doc.id)}
                            >
                              <Trash2 size={13} /> Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* STAFF TAB */}
        {activeTab === 'staff' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--navy)' }}>Clinic Support Staff</span>
              <button className="btn btn-primary btn-sm" onClick={() => setShowAddStaff(true)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <PlusCircle size={14} /> Provision Staff Incharge
              </button>
            </div>
            
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Staff Name</th>
                    <th>Sign In Email</th>
                    <th>System Role</th>
                    <th>Assigned Clinic</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingData ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', padding: '2rem' }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>
                  ) : staffUsers.length === 0 ? (
                    <tr><td colSpan={4} className="empty-state">No staff users registered.</td></tr>
                  ) : (
                    staffUsers.map(user => (
                      <tr key={user.uid}>
                        <td style={{ fontWeight: 600, color: 'var(--navy)' }}>{user.name}</td>
                        <td style={{ fontSize: '0.82rem' }}>{user.email}</td>
                        <td>
                          <span className="badge badge-info">{user.role}</span>
                        </td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {user.centreId ? (centres.find(c => c.id === user.centreId)?.name || user.centreId) : 'District Core'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REORDERS TAB */}
        {activeTab === 'reorders' && (
          <div>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--navy)' }}>Reorder Requests (Restocking Approval)</span>
            </div>
            
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Centre</th>
                    <th>Requested Item</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Status</th>
                    <th>Submission Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reordersList.length === 0 ? (
                    <tr><td colSpan={7} className="empty-state">No restock reorder logs.</td></tr>
                  ) : (
                    reordersList.map(req => (
                      <tr key={req.id}>
                        <td style={{ fontWeight: 600 }}>{req.centreName}</td>
                        <td>{req.itemName}</td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{req.category}</td>
                        <td style={{ fontWeight: 700, color: 'var(--navy)' }}>{req.quantityRequested} {req.unit}</td>
                        <td>
                          <span className={`badge ${req.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>
                            {req.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {req.createdAt?.toDate?.()?.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) ?? '—'}
                        </td>
                        <td>
                          {req.status === 'pending' ? (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleFulfillReorder(req)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <CheckCircle size={12} /> Approve & Restock
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Fulfilled</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* Add Doctor Modal */}
      {showAddDoc && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,45,107,0.35)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 450, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)' }}>Register Doctor</h3>
            {docMsg && <div className="alert-banner alert-info">{docMsg}</div>}
            <form onSubmit={handleRegisterDoctor} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="input-group">
                <label className="input-label">Doctor Name</label>
                <input type="text" className="input" placeholder="e.g. Kavya Priya" value={docName} onChange={e => setDocName(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Specialization</label>
                <input type="text" className="input" placeholder="e.g. Pediatrics" value={docSpecialty} onChange={e => setDocSpecialty(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Email</label>
                <input type="email" className="input" placeholder="e.g. kavya@aiarogya.com" value={docEmail} onChange={e => setDocEmail(e.target.value)} />
              </div>
              <div className="input-group">
                <label className="input-label">Phone</label>
                <input type="text" className="input" placeholder="e.g. 9876543210" value={docPhone} onChange={e => setDocPhone(e.target.value)} />
              </div>
              <div className="input-group">
                <label className="input-label">Assign Clinic Centre</label>
                <select className="input" value={docCentreId} onChange={e => setDocCentreId(e.target.value)} required>
                  <option value="">-- Select Center --</option>
                  {centres.map(c => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <label className="input-label">Shift Start</label>
                  <input type="text" className="input" placeholder="e.g. 09:00 AM" value={docShiftStart} onChange={e => setDocShiftStart(e.target.value)} />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label className="input-label">Shift End</label>
                  <input type="text" className="input" placeholder="e.g. 05:00 PM" value={docShiftEnd} onChange={e => setDocShiftEnd(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddDoc(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Register</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Doctor Shift Modal */}
      {showEditDocShift && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,45,107,0.35)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 400, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)' }}>Set Doctor Shift Timing</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Configure shift hours for <strong>Dr. {showEditDocShift.name}</strong>.</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="input-label">Shift Start</label>
                <input type="text" className="input" value={editShiftStart} onChange={e => setEditShiftStart(e.target.value)} />
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label className="input-label">Shift End</label>
                <input type="text" className="input" value={editShiftEnd} onChange={e => setEditShiftEnd(e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 10 }}>
              <button className="btn btn-secondary" onClick={() => setShowEditDocShift(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateShift}>Update Shift</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Staff Incharge Modal */}
      {showAddStaff && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,45,107,0.35)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="card" style={{ width: '100%', maxWidth: 400, padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)' }}>Register Local Staff</h3>
            {staffMsg && <div className="alert-banner alert-info">{staffMsg}</div>}
            <form onSubmit={handleRegisterStaff} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="input-group">
                <label className="input-label">Full Name</label>
                <input type="text" className="input" placeholder="e.g. Ramesh Babu" value={staffName} onChange={e => setStaffName(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Email</label>
                <input type="email" className="input" placeholder="e.g. ramesh@aiarogya.com" value={staffEmail} onChange={e => setStaffEmail(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Password</label>
                <input type="password" className="input" placeholder="Min 6 characters" value={staffPassword} onChange={e => setStaffPassword(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Assign Centre Clinic</label>
                <select className="input" value={staffCentreId} onChange={e => setStaffCentreId(e.target.value)} required>
                  <option value="">-- Select Clinic --</option>
                  {centres.map(c => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddStaff(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Register Staff</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminStaff;
