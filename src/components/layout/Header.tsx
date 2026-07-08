import React from 'react';
import { Globe, Bell, Activity } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCentreData } from '../../hooks/useCentreData';

const Header: React.FC = () => {
  const { profile, updateLanguage } = useAuth();
  const { alerts } = useCentreData();
  const unresolved = alerts.filter(a => !a.resolved).length;

  return (
    <header style={{
      position: 'fixed', top: 0, right: 0, left: 'var(--sidebar-width)',
      height: 'var(--header-height)', zIndex: 90,
      background: 'var(--white)', borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 24px', gap: 16,
      boxShadow: '0 1px 4px rgba(15,45,107,0.05)',
    }}>

      {/* Left — live status dot */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="status-dot dot-green dot-teal" style={{ width: 8, height: 8 }} />
          <span style={{ fontSize: '0.78rem', color: 'var(--teal-dark)', fontWeight: 600 }}>
            Live · Firestore Connected
          </span>
        </div>
      </div>

      {/* Right controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>

        {/* Language selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Globe size={15} color="var(--text-muted)" />
          <select
            value={profile?.preferredLanguage ?? 'en'}
            onChange={e => updateLanguage(e.target.value)}
            style={{
              border: '1px solid var(--border)', borderRadius: 6,
              padding: '4px 8px', fontSize: '0.8rem', background: 'var(--white)',
              color: 'var(--text-primary)', cursor: 'pointer', outline: 'none',
            }}
          >
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
            <option value="te">తెలుగు</option>
          </select>
        </div>

        {/* Alert bell */}
        <div style={{ position: 'relative' }}>
          <button style={{
            background: 'none', border: 'none', cursor: 'pointer',
            padding: 6, borderRadius: 8, display: 'flex', alignItems: 'center',
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-page)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'none')}
          >
            <Bell size={18} color="var(--text-secondary)" />
          </button>
          {unresolved > 0 && (
            <span style={{
              position: 'absolute', top: 2, right: 2,
              background: 'var(--danger)', color: '#fff',
              width: 16, height: 16, borderRadius: '50%',
              fontSize: '0.6rem', fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {unresolved > 9 ? '9+' : unresolved}
            </span>
          )}
        </div>

        {/* Divider */}
        <div style={{ width: 1, height: 28, background: 'var(--border)' }} />

        {/* User badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'var(--teal)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.85rem',
          }}>
            {profile?.name?.charAt(0) ?? 'U'}
          </div>
          <div style={{ display: 'none' }} className="user-name-desktop">
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {profile?.name}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {profile?.role?.replace('_', ' ')}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (min-width: 640px) {
          .user-name-desktop { display: block !important; }
        }
        @media (max-width: 768px) {
          header { left: 0 !important; padding-left: 60px !important; }
        }
      `}</style>
    </header>
  );
};

export default Header;
