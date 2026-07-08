import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { translate } from '../../i18n';
import {
  LayoutDashboard, ClipboardList, Users, BedDouble, Stethoscope,
  FlaskConical, AlertTriangle, TrendingUp, Repeat2, SlidersHorizontal,
  FileDown, Map, Building2, HeartPulse, LogOut, X, Menu, ShieldCheck,
  Activity,
} from 'lucide-react';

const NAV_STAFF = [
  { to: '/staff-dashboard', icon: LayoutDashboard, label: 'nav.dashboard' },
  { to: '/stock',           icon: ClipboardList,   label: 'nav.stock' },
  { to: '/dispense',        icon: HeartPulse,      label: 'nav.dispense' },
  { to: '/footfall',        icon: Activity,        label: 'nav.footfall' },
  { to: '/beds',            icon: BedDouble,       label: 'nav.beds' },
  { to: '/doctors',         icon: Stethoscope,     label: 'nav.doctors' },
  { to: '/tests',           icon: FlaskConical,    label: 'nav.tests' },
  { to: '/alerts',          icon: AlertTriangle,   label: 'nav.alerts' },
];

const NAV_ADMIN = [
  { to: '/admin/dashboard',        icon: Map,              label: 'nav.adminDashboard' },
  { to: '/admin/centres',          icon: Building2,        label: 'nav.adminCentres' },
  { to: '/stock',                  icon: ClipboardList,    label: 'nav.stock' },
  { to: '/admin/staff',            icon: Users,            label: 'nav.adminStaff' },
  { to: '/admin/alerts',           icon: AlertTriangle,    label: 'nav.adminAlerts' },
  { to: '/admin/forecasts',        icon: TrendingUp,       label: 'nav.adminForecasts' },
  { to: '/admin/redistribution',   icon: Repeat2,          label: 'nav.adminRedistribution' },
  { to: '/admin/thresholds',       icon: SlidersHorizontal,label: 'nav.adminThresholds' },
  { to: '/admin/reports',          icon: FileDown,         label: 'nav.adminReports' },
];

const NAV_SUPER = [
  { to: '/superadmin', icon: ShieldCheck, label: 'nav.superadmin' },
  { to: '/stock',      icon: ClipboardList, label: 'nav.stock' },
];

const Sidebar: React.FC = () => {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const lang = profile?.preferredLanguage ?? 'en';
  const [open, setOpen] = useState(false);

  // Close drawer on route change or Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks =
    profile?.role === 'staff'          ? NAV_STAFF :
    profile?.role === 'district_admin' ? NAV_ADMIN : NAV_SUPER;

  const roleLabel =
    profile?.role === 'super_admin'    ? 'Super Admin' :
    profile?.role === 'district_admin' ? 'District Admin' : 'Clinic Staff';

  const SidebarContent = () => (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      padding: '0',
    }}>
      {/* Brand */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <img src="/logo.png" alt="AI Arogya Logo" style={{ height: 44, objectFit: 'contain' }} />
        {/* Mobile close button */}
        <button onClick={() => setOpen(false)} style={{
          marginLeft: 'auto', background: 'none', border: 'none',
          cursor: 'pointer', padding: 4, display: 'none',
          color: 'var(--text-muted)',
        }} className="sidebar-close-btn">
          <X size={20} />
        </button>
      </div>

      {/* User pill */}
      <div style={{ padding: '12px 16px' }}>
        <div style={{
          background: 'var(--teal-light)', borderRadius: 8,
          padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'var(--teal)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.95rem',
            flexShrink: 0,
          }}>
            {profile?.name?.charAt(0) ?? 'U'}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--navy)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {profile?.name}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--teal-dark)', fontWeight: 600 }}>
              {roleLabel}
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '4px 10px' }}>
        {navLinks.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 12px', borderRadius: 8, marginBottom: 2,
              textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500,
              transition: 'all 0.15s ease',
              background: isActive ? 'var(--teal-light)' : 'transparent',
              color: isActive ? 'var(--teal-dark)' : 'var(--text-secondary)',
              borderLeft: isActive ? '3px solid var(--teal)' : '3px solid transparent',
            })}
          >
            {({ isActive }) => (
              <>
                <Icon size={17} color={isActive ? 'var(--teal)' : 'var(--text-muted)'} />
                <span>{translate(label, lang)}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div style={{ padding: '12px 10px', borderTop: '1px solid var(--border)' }}>
        <button
          onClick={handleLogout}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            width: '100%', padding: '9px 12px', borderRadius: 8,
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: '0.875rem', fontWeight: 500, color: 'var(--danger)',
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--danger-light)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'none')}
        >
          <LogOut size={17} />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* ── Mobile hamburger ── */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        style={{
          display: 'none', position: 'fixed', top: 14, left: 14, zIndex: 200,
          background: 'var(--white)', border: '1px solid var(--border)',
          borderRadius: 8, padding: 8, cursor: 'pointer', boxShadow: 'var(--shadow-sm)',
        }}
        className="hamburger-btn"
      >
        <Menu size={20} color="var(--navy)" />
      </button>

      {/* ── Mobile overlay backdrop ── */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            display: 'none', position: 'fixed', inset: 0,
            background: 'rgba(15,45,107,0.35)', zIndex: 299,
          }}
          className="sidebar-backdrop"
        />
      )}

      {/* ── Desktop Sidebar ── */}
      <aside
        className="desktop-sidebar"
        style={{
          width: 'var(--sidebar-width)', position: 'fixed', top: 0, left: 0, bottom: 0,
          background: 'var(--white)', borderRight: '1px solid var(--border)',
          zIndex: 100, display: 'flex', flexDirection: 'column',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <SidebarContent />
      </aside>

      {/* ── Mobile Drawer ── */}
      <div
        className="mobile-drawer"
        style={{
          display: 'none', position: 'fixed', top: 0, left: open ? 0 : '-100%',
          bottom: 0, width: 280, background: 'var(--white)', zIndex: 300,
          transition: 'left 0.25s ease', boxShadow: 'var(--shadow-lg)',
          flexDirection: 'column',
        }}
      >
        <SidebarContent />
      </div>

      <style>{`
        @media (max-width: 768px) {
          .desktop-sidebar { display: none !important; }
          .hamburger-btn { display: flex !important; }
          .sidebar-backdrop { display: block !important; }
          .mobile-drawer { display: flex !important; }
          .sidebar-close-btn { display: flex !important; }
        }
      `}</style>
    </>
  );
};

export default Sidebar;
