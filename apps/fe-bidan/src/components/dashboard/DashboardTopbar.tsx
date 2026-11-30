import React from 'react';

interface DashboardTopbarProps {
  title: string;
  roleLabel: string;
  onOpenSidebar: () => void;
}

export const DashboardTopbar: React.FC<DashboardTopbarProps> = ({ title, roleLabel, onOpenSidebar }) => {
  return (
    <>
      {/* Mobile Sticky Topbar */}
      <header className="dash-mobile-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
          <button
            type="button"
            onClick={onOpenSidebar}
            style={{ width: '36px', height: '36px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#0f172a', flexShrink: 0 }}
            aria-label="Buka menu navigasi"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {title}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              PMB Bdn. Ria Indrasti
            </div>
          </div>
        </div>

        <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.25rem 0.55rem', borderRadius: '9999px', background: 'var(--color-primary-tint)', color: 'var(--color-primary-dark)', flexShrink: 0 }}>
          {roleLabel}
        </span>
      </header>

      {/* Desktop Sticky Topbar */}
      <header className="dash-desktop-topbar">
        <div>
          <h1 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
            {title}
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.8125rem', color: '#64748b' }}>
          <span>
            {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
        </div>
      </header>
    </>
  );
};

export default DashboardTopbar;
