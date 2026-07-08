import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCentreData } from '../../hooks/useCentreData';
import {
  Activity, Package, BedDouble, Stethoscope,
  FlaskConical, AlertTriangle, TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { profile } = useAuth();
  const { stock, beds, footfall, doctors, tests, alerts, loading } = useCentreData();

  const low   = stock.filter(s => s.quantity < s.reorderLevel);
  const day   = footfall[footfall.length - 1];
  const todayTotal = day ? day.opd + day.pediatrics + day.gynecology + day.emergency : 0;
  const present    = doctors.filter(d => d.isPresent).length;
  const alertsOpen = alerts.filter(a => !a.resolved).length;

  if (loading) return (
    <div className="loading-full"><div className="spinner" /></div>
  );

  const bedPct = beds
    ? Math.round(((beds.generalOccupied + beds.icuOccupied + beds.maternityOccupied) /
       (beds.generalTotal + beds.icuTotal + beds.maternityTotal)) * 100) || 0
    : 0;

  const stats = [
    {
      label: 'Low Stock Items', value: low.length, to: '/stock',
      color: 'var(--danger)', bg: 'var(--danger-light)',
      icon: Package, border: 'stat-card-danger',
      sub: `of ${stock.length} medicines`,
    },
    {
      label: "Today's Footfall", value: todayTotal, to: '/footfall',
      color: 'var(--teal)', bg: 'var(--teal-light)',
      icon: Activity, border: 'stat-card-teal',
      sub: 'OPD + specialties',
    },
    {
      label: 'Bed Occupancy', value: `${bedPct}%`, to: '/beds',
      color: 'var(--navy)', bg: 'var(--navy-light)',
      icon: BedDouble, border: 'stat-card-navy',
      sub: `${beds ? beds.generalOccupied + beds.icuOccupied + beds.maternityOccupied : 0} occupied`,
    },
    {
      label: 'Doctors Present', value: present, to: '/doctors',
      color: 'var(--green)', bg: 'var(--green-light)',
      icon: Stethoscope, border: 'stat-card-green',
      sub: `of ${doctors.length} registered`,
    },
    {
      label: 'Open Alerts', value: alertsOpen, to: '/alerts',
      color: alertsOpen > 0 ? 'var(--danger)' : 'var(--success)',
      bg: alertsOpen > 0 ? 'var(--danger-light)' : 'var(--success-light)',
      icon: AlertTriangle,
      border: alertsOpen > 0 ? 'stat-card-danger' : 'stat-card-green',
      sub: 'unresolved issues',
    },
    {
      label: 'Test Kits OK', value: tests.filter(t => t.available >= t.reorderLevel).length, to: '/tests',
      color: 'var(--teal)', bg: 'var(--teal-light)',
      icon: FlaskConical, border: 'stat-card-teal',
      sub: `of ${tests.length} kits`,
    },
  ];

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            {profile?.name} · {profile?.centreId ?? '—'}
          </p>
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      </div>

      {/* ── Stat Grid ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16, marginBottom: 28,
      }}>
        {stats.map(({ label, value, to, color, bg, icon: Icon, border, sub }) => (
          <Link key={label} to={to} style={{ textDecoration: 'none' }}>
            <div className={`stat-card card-hover ${border}`} style={{ height: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{
                  background: bg, borderRadius: 8, padding: 9,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={20} color={color} />
                </div>
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--navy)' }}>
                {value}
              </div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2 }}>
                {label}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 3 }}>
                {sub}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ── Low Stock Alert ── */}
      {low.length > 0 && (
        <div className="alert-banner alert-danger" style={{ marginBottom: 20 }}>
          <AlertTriangle size={16} style={{ flexShrink: 0 }} />
          <span>
            <strong>{low.length} medicine{low.length > 1 ? 's' : ''}</strong> below reorder level:{' '}
            {low.slice(0, 3).map(s => s.name).join(', ')}
            {low.length > 3 ? ` and ${low.length - 3} more…` : ''}
          </span>
        </div>
      )}

      {/* ── Footfall 7-day view ── */}
      {footfall.length > 0 && (
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 20, color: 'var(--navy)' }}>
            📊 Recent Footfall Trend
          </h2>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ display: 'flex', gap: 10, minWidth: 480 }}>
              {footfall.slice(-7).map(f => {
                const total = f.opd + f.pediatrics + f.gynecology + f.emergency;
                const max   = Math.max(...footfall.slice(-7).map(x => x.opd + x.pediatrics + x.gynecology + x.emergency), 1);
                return (
                  <div key={f.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-primary)' }}>{total}</div>
                    <div style={{
                      width: '100%', maxWidth: 36, height: 80,
                      background: 'var(--border)', borderRadius: 6, position: 'relative', overflow: 'hidden',
                    }}>
                      <div style={{
                        position: 'absolute', bottom: 0, width: '100%',
                        height: `${(total / max) * 100}%`,
                        background: 'var(--teal)', borderRadius: 6,
                        transition: 'height 0.4s ease',
                      }} />
                    </div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                      {new Date(f.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
