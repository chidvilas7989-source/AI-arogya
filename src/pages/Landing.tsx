import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, TrendingUp, Repeat2, ShieldCheck, ArrowRight } from 'lucide-react';

const Landing: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div style={{ background: '#fff', minHeight: '100vh', fontFamily: 'var(--font-body)' }}>

      {/* ── Topbar ── */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 5%', height: 64,
        borderBottom: '1px solid var(--border)',
        position: 'sticky', top: 0, background: 'rgba(255,255,255,0.95)',
        backdropFilter: 'blur(8px)', zIndex: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="/logo.png" alt="AI Arogya Logo" style={{ height: 44, objectFit: 'contain' }} />
        </div>
        <button onClick={() => navigate('/login')} className="btn btn-primary btn-sm">
          Sign In
          <ArrowRight size={14} />
        </button>
      </header>

      {/* ── Hero ── */}
      <section style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        textAlign: 'center', padding: '80px 20px 60px',
        background: 'linear-gradient(160deg, #f0faf9 0%, #ffffff 60%)',
      }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          background: 'var(--teal-light)', color: 'var(--teal-dark)',
          border: '1px solid var(--teal-mid)',
          borderRadius: 9999, padding: '5px 14px',
          fontSize: '0.78rem', fontWeight: 700,
          letterSpacing: '0.04em', marginBottom: 28,
        }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--teal)', display: 'inline-block' }} />
          Predict. Prevent. Care.
        </div>

        <h1 style={{
          fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 5vw, 3.25rem)',
          fontWeight: 800, lineHeight: 1.15, color: 'var(--navy)',
          maxWidth: 720, marginBottom: 20,
        }}>
          Smart Health Supply Management for Rural India
        </h1>

        <p style={{
          fontSize: 'clamp(0.95rem, 2vw, 1.1rem)',
          color: 'var(--text-secondary)', maxWidth: 600,
          lineHeight: 1.7, marginBottom: 36,
        }}>
          AI-driven inventory tracking, voice-assisted logging in Telugu, Hindi &amp; English,
          and real-time district supply rebalancing for PHCs &amp; CHCs — powered by Gemini AI and Firebase.
        </p>

        <button onClick={() => navigate('/login')} className="btn btn-primary btn-lg">
          Access Your Portal
          <ArrowRight size={18} />
        </button>
      </section>

      {/* ── Feature Cards ── */}
      <section style={{ padding: '60px 5%', background: '#fff' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.4rem, 3vw, 2rem)', color: 'var(--navy)' }}>
            Built for Real-World Healthcare Challenges
          </h2>
          <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: '0.9rem' }}>
            From village clinic to district headquarters — one unified platform.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 20, maxWidth: 1100, margin: '0 auto',
        }}>
          {[
            {
              icon: Mic, color: 'var(--teal)', bg: 'var(--teal-light)',
              title: 'Voice Quick-Logging',
              desc: 'Staff speak medicine counts in Telugu, Hindi, or English. AI parses and updates records instantly — no typing required.',
            },
            {
              icon: TrendingUp, color: 'var(--navy)', bg: 'var(--navy-light)',
              title: 'Gemini AI Forecasting',
              desc: 'Daily analysis of consumption trends predicts stockouts up to 7 days ahead with zero manual computation.',
            },
            {
              icon: Repeat2, color: 'var(--green)', bg: 'var(--green-light)',
              title: 'Supply Rebalancing',
              desc: 'AI identifies surplus centres and recommends targeted transfers. District admins approve with a single click.',
            },
            {
              icon: ShieldCheck, color: '#F59E0B', bg: '#FEF3C7',
              title: 'Role-Based Access',
              desc: 'Each user is assigned a role at registration. On sign-in, their dedicated portal opens automatically.',
            },
          ].map(({ icon: Icon, color, bg, title, desc }) => (
            <div key={title} className="card card-hover" style={{ padding: 24 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 10,
                background: bg, display: 'flex', alignItems: 'center',
                justifyContent: 'center', marginBottom: 14,
              }}>
                <Icon size={22} color={color} />
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 8, color: 'var(--navy)' }}>
                {title}
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{
        padding: '28px 5%', textAlign: 'center',
        borderTop: '1px solid var(--border)',
        fontSize: '0.8rem', color: 'var(--text-muted)',
        background: 'var(--bg-page)',
      }}>
        © 2026 AI Arogya — Smart Health. AI For All. &nbsp;·&nbsp; Predict. Prevent. Care.
      </footer>
    </div>
  );
};

export default Landing;
