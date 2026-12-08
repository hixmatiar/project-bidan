import React, { useEffect, useState } from 'react';
import { apiClient } from '../../api/client';
import { KLINIK_INFO } from '../../constants/klinik';

export type Role = 'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN';
export type AdminTab =
  | 'beranda'
  | 'antrean'
  | 'pendaftaran'
  | 'pasien'
  | 'sesi'
  | 'layanan'
  | 'kasir'
  | 'keuangan'
  | 'laporan'
  | 'stok'
  | 'riwayat_harga'
  | 'konten'
  | 'email';
export type BidanTab = 'beranda' | 'rekap' | 'input' | 'riwayat';
export type PasienTab = 'tiket' | 'riwayat' | 'lokasi';

interface DashboardSidebarProps {
  currentRole: Role;
  authenticatedRole: Role;
  isSuperAdmin: boolean;
  roleDisplayLabel: string;
  activeUserName: string;
  adminTab: AdminTab;
  rmeTab: BidanTab;
  pasienTab: PasienTab;
  open: boolean;
  onClose: () => void;
  onChangeRole: (role: Role) => void;
  onBackToAdmin: () => void;
  onSelectAdminTab: (tab: AdminTab) => void;
  onSelectBidanTab: (tab: BidanTab) => void;
  onSelectPasienTab: (tab: PasienTab) => void;
  onGoToHome?: () => void;
  onLogout: () => void;
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  currentRole,
  authenticatedRole,
  isSuperAdmin,
  roleDisplayLabel,
  activeUserName,
  adminTab,
  rmeTab,
  pasienTab,
  open,
  onClose,
  onChangeRole,
  onBackToAdmin,
  onSelectAdminTab,
  onSelectBidanTab,
  onSelectPasienTab,
  onGoToHome,
  onLogout
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    () => localStorage.getItem('bidan_sidebar_collapsed') === '1'
  );
  const [navTooltip, setNavTooltip] = useState<{ label: string; top: number } | null>(null);
  const [unpaidCount, setUnpaidCount] = useState<number>(0);
  const sidebarDisplayName = currentRole === 'DOKTER' ? 'Bidan' : activeUserName;

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('bidan_sidebar_collapsed', next ? '1' : '0');
      if (!next) setNavTooltip(null);
      return next;
    });
  };

  const navHoverProps = (label: string) => ({
    title: sidebarCollapsed ? label : undefined,
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      if (!sidebarCollapsed) return;
      const rect = e.currentTarget.getBoundingClientRect();
      setNavTooltip({ label, top: rect.top + rect.height / 2 });
    },
    onMouseLeave: () => setNavTooltip(null)
  });

  // ponytail: sidebar owns the badge count so the shell stays stateless.
  useEffect(() => {
    if (currentRole !== 'ADMIN_LOKAL') return;
    apiClient
      .post('/tagihan/list', { limit: 100 })
      .then((res) => {
        if (res.data?.data && Array.isArray(res.data.data)) {
          setUnpaidCount(res.data.data.filter((t: any) => t.status !== 'LUNAS').length);
        }
      })
      .catch(() => {});
  }, [currentRole]);

  return (
    <>
      {/* Mobile Sidebar Backdrop */}
      <div className={`dash-sidebar-backdrop ${open ? 'open' : ''}`} onClick={onClose} />

      {/* Left Sidebar (Collapsible on Desktop, Slide-over Drawer on Mobile) */}
      <aside className={`dash-sidebar ${open ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
        {/* Floating Round Toggle on Right Border Edge (Not aligned with top logo) */}
        <button
          type="button"
          className="dash-sidebar-edge-toggle"
          onClick={toggleSidebarCollapse}
          aria-label={sidebarCollapsed ? 'Perbesar sidebar navigasi' : 'Perkecil sidebar navigasi'}
          title={sidebarCollapsed ? 'Perbesar menu (Expand)' : 'Perkecil menu (Minimize)'}
        >
          {sidebarCollapsed ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          )}
        </button>

        {/* Unclipped Floating Tooltip when Sidebar is Minimized */}
        {sidebarCollapsed && navTooltip && (
          <div className="dash-sidebar-floating-tooltip" style={{ top: `${navTooltip.top}px` }}>
            {navTooltip.label}
          </div>
        )}

        <div className="dash-sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }} {...navHoverProps(`PMB Ria Indrasti — ${roleDisplayLabel}`)}>
            <img
              src="/logo-bidan.png"
              alt="Logo PMB"
              style={{ width: '36px', height: '36px', objectFit: 'contain', flexShrink: 0 }}
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.includes('public/logo-bidan.png')) target.src = './public/logo-bidan.png';
              }}
            />
            <div className="dash-brand-meta" style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--color-primary-dark)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                PMB Ria Indrasti
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {roleDisplayLabel}
              </div>
            </div>
          </div>

          <button type="button" className="dash-sidebar-close" onClick={onClose} aria-label="Tutup menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="dash-sidebar-body">
          {/* Superadmin Mode Switcher */}
          {isSuperAdmin && (
            <div
              style={{
                marginBottom: '1rem',
                background: '#f8fafc',
                padding: '0.28rem',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                display: 'grid',
                gridTemplateColumns: sidebarCollapsed ? '1fr' : '1fr 1fr 1fr',
                gap: '0.2rem'
              }}
            >
              {[
                { key: 'SUPERADMIN', label: 'Audit', short: 'A', full: 'Mode Audit Superadmin' },
                { key: 'ADMIN_LOKAL', label: 'Admin', short: 'L', full: 'Mode Operasional Admin' },
                { key: 'DOKTER', label: 'Bidan', short: 'B', full: 'Mode Pemeriksaan Bidan' }
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => onChangeRole(m.key as Role)}
                  {...navHoverProps(m.full)}
                  style={{
                    padding: '0.35rem 0.25rem',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    borderRadius: '6px',
                    background: currentRole === m.key ? 'var(--color-primary)' : 'transparent',
                    color: currentRole === m.key ? '#ffffff' : '#64748b'
                  }}
                >
                  {sidebarCollapsed ? m.short : m.label}
                </button>
              ))}
            </div>
          )}

          {/* MENU: ADMIN OPERASIONAL */}
          {currentRole === 'ADMIN_LOKAL' && (
            <>
              <div className="dash-nav-section">
                <div className="dash-nav-label">Ringkasan Utama</div>
                <button type="button" className={`dash-nav-item ${adminTab === 'beranda' ? 'active' : ''}`} onClick={() => onSelectAdminTab('beranda')} {...navHoverProps('Dashboard Internal')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                    <span>Dashboard Internal</span>
                  </span>
                </button>
              </div>

              <div className="dash-nav-section">
                <div className="dash-nav-label">Pelayanan &amp; Loket</div>
                <button type="button" className={`dash-nav-item ${adminTab === 'antrean' ? 'active' : ''}`} onClick={() => onSelectAdminTab('antrean')} {...navHoverProps('Antrean Hari Ini')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <span>Antrean Hari Ini</span>
                  </span>
                </button>
                <button type="button" className={`dash-nav-item ${adminTab === 'pendaftaran' ? 'active' : ''}`} onClick={() => onSelectAdminTab('pendaftaran')} {...navHoverProps('Pendaftaran Loket')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
                    <span>Pendaftaran Loket</span>
                  </span>
                </button>
                <button type="button" className={`dash-nav-item ${adminTab === 'pasien' ? 'active' : ''}`} onClick={() => onSelectAdminTab('pasien')} {...navHoverProps('Data Pasien')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                    <span>Data Pasien</span>
                  </span>
                </button>
                <button type="button" className={`dash-nav-item ${adminTab === 'sesi' ? 'active' : ''}`} onClick={() => onSelectAdminTab('sesi')} {...navHoverProps('Jadwal & Kuota')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    <span>Jadwal &amp; Kuota</span>
                  </span>
                </button>
              </div>

              <div className="dash-nav-section">
                <div className="dash-nav-label">Kasir &amp; Keuangan</div>
                <button type="button" className={`dash-nav-item ${adminTab === 'kasir' ? 'active' : ''}`} onClick={() => onSelectAdminTab('kasir')} {...navHoverProps(`Kasir & Tagihan${unpaidCount > 0 ? ` (${unpaidCount} belum lunas)` : ''}`)}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                    <span>Kasir &amp; Tagihan</span>
                  </span>
                  {unpaidCount > 0 && <span className="dash-nav-badge">{unpaidCount}</span>}
                </button>
                <button type="button" className={`dash-nav-item ${adminTab === 'keuangan' ? 'active' : ''}`} onClick={() => onSelectAdminTab('keuangan')} {...navHoverProps('Rekap Pendapatan')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                    <span>Rekap Pendapatan</span>
                  </span>
                </button>
              </div>

              <div className="dash-nav-section">
                <div className="dash-nav-label">Farmasi &amp; Notifikasi</div>
                <button type="button" className={`dash-nav-item ${adminTab === 'stok' ? 'active' : ''}`} onClick={() => onSelectAdminTab('stok')} {...navHoverProps('Inventaris Obat & Alkes')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
                    <span>Inventaris Obat &amp; Alkes</span>
                  </span>
                </button>
                <button type="button" className={`dash-nav-item ${adminTab === 'riwayat_harga' ? 'active' : ''}`} onClick={() => onSelectAdminTab('riwayat_harga')} {...navHoverProps('Riwayat Harga Obat & Layanan')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
                    <span>Riwayat Harga</span>
                  </span>
                </button>
                <button type="button" className={`dash-nav-item ${adminTab === 'layanan' ? 'active' : ''}`} onClick={() => onSelectAdminTab('layanan')} {...navHoverProps('Kelola Layanan Medis')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                    <span>Kelola Layanan</span>
                  </span>
                </button>
                <button type="button" className={`dash-nav-item ${adminTab === 'laporan' ? 'active' : ''}`} onClick={() => onSelectAdminTab('laporan')} {...navHoverProps('Laporan Operasional & Efek Harga')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                    <span>Laporan Operasional</span>
                  </span>
                </button>
                <button type="button" className={`dash-nav-item ${adminTab === 'konten' ? 'active' : ''}`} onClick={() => onSelectAdminTab('konten')} {...navHoverProps('Konten Halaman Publik')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    <span>Konten Publik</span>
                  </span>
                </button>
                <button type="button" className={`dash-nav-item ${adminTab === 'email' ? 'active' : ''}`} onClick={() => onSelectAdminTab('email')} {...navHoverProps('Notifikasi Email')}>
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                    <span>Notifikasi Email</span>
                  </span>
                </button>
              </div>
            </>
          )}

          {/* MENU: BIDAN (DASHBOARD, LAPORAN, REKAP BACA-SAJA, & RME) */}
          {currentRole === 'DOKTER' && (
            <>
              <div className="dash-nav-section">
                <div className="dash-nav-label">Dashboard &amp; Analitik</div>
                {authenticatedRole === 'ADMIN_LOKAL' && (
                  <button
                    type="button"
                    className="dash-nav-item"
                    onClick={onBackToAdmin}
                    {...navHoverProps('Kembali ke Panel Admin')}
                  >
                    <span className="dash-nav-item-left">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
                      <span>Kembali ke Admin</span>
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  className={`dash-nav-item ${rmeTab === 'beranda' ? 'active' : ''}`}
                  onClick={() => onSelectBidanTab('beranda')}
                  {...navHoverProps('Dashboard Internal')}
                >
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                    <span>Dashboard Internal</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={`dash-nav-item ${rmeTab === 'rekap' ? 'active' : ''}`}
                  onClick={() => onSelectBidanTab('rekap')}
                  {...navHoverProps('Rekap Pendapatan (Baca Saja)')}
                >
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                    <span>Rekap Pendapatan</span>
                  </span>
                </button>
              </div>

              <div className="dash-nav-section">
                <div className="dash-nav-label">Rekam Medis Bidan</div>
                <button
                  type="button"
                  className={`dash-nav-item ${rmeTab === 'input' ? 'active' : ''}`}
                  onClick={() => onSelectBidanTab('input')}
                  {...navHoverProps('Input Pemeriksaan')}
                >
                  <span className="dash-nav-item-left">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
                    <span>Input Pemeriksaan (SOAP)</span>
                  </span>
                </button>
                <button
                  type="button"
                  className={`dash-nav-item ${rmeTab === 'riwayat' ? 'active' : ''}`}
                  onClick={() => onSelectBidanTab('riwayat')}
                  {...navHoverProps('Riwayat RME Pasien')}
                >
                  <span className="dash-nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  <span>Riwayat RME Pasien</span>
                </span>
              </button>
              </div>
            </>
          )}

          {/* MENU: SUPERADMIN */}
          {currentRole === 'SUPERADMIN' && (
            <div className="dash-nav-section">
              <div className="dash-nav-label">Pengawasan Sistem</div>
              <button
                type="button"
                className="dash-nav-item active"
                onClick={onClose}
                {...navHoverProps('Log Audit Sistem')}
              >
                <span className="dash-nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                  <span>Log Audit Sistem</span>
                </span>
              </button>
            </div>
          )}

          {/* MENU: PASIEN */}
          {currentRole === 'PASIEN' && (
            <div className="dash-nav-section">
              <div className="dash-nav-label">Menu Pasien</div>
              <button
                type="button"
                className={`dash-nav-item ${pasienTab === 'tiket' ? 'active' : ''}`}
                onClick={() => onSelectPasienTab('tiket')}
                {...navHoverProps('Antrean & Jadwal Saya')}
              >
                <span className="dash-nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  <span>Antrean &amp; Jadwal Saya</span>
                </span>
              </button>
              <button
                type="button"
                className={`dash-nav-item ${pasienTab === 'riwayat' ? 'active' : ''}`}
                onClick={() => onSelectPasienTab('riwayat')}
                {...navHoverProps('Riwayat Reservasi')}
              >
                <span className="dash-nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 1 0 3-6.7"/><polyline points="3 3 3 9 9 9"/><polyline points="12 7 12 12 16 14"/></svg>
                  <span>Riwayat Reservasi</span>
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Sidebar Footer: User Profile + Web Publik (keeps session!) + Logout */}
        <div className="dash-sidebar-footer">
          {sidebarCollapsed ? (
            <>
              <div
                {...navHoverProps(`${sidebarDisplayName} (${roleDisplayLabel})`)}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  background: 'var(--color-primary-tint)',
                  color: 'var(--color-primary-dark)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  border: '1px solid var(--border-medium)'
                }}
              >
                {sidebarDisplayName.charAt(0).toUpperCase()}
              </div>
              {onGoToHome && (
                <button
                  type="button"
                  onClick={() => { onClose(); onGoToHome(); }}
                  className="btn btn-secondary"
                  style={{ width: '38px', height: '36px', padding: 0, borderRadius: '8px' }}
                  aria-label="Web Publik"
                  {...navHoverProps('Web Publik')}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                </button>
              )}
              <button
                type="button"
                onClick={() => { onClose(); onLogout(); }}
                className="btn btn-secondary"
                style={{ width: '38px', height: '36px', padding: 0, borderRadius: '8px', color: '#dc2626', background: '#fef2f2', borderColor: '#fecaca' }}
                aria-label="Keluar"
                {...navHoverProps('Keluar')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              </button>
            </>
          ) : (
            <>
              <div style={{ marginBottom: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid #f1f5f9', width: '100%' }}>
                <div style={{ fontSize: '0.825rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {sidebarDisplayName}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                  {currentRole === 'DOKTER' ? `SIPB: ${KLINIK_INFO.sipb}` : roleDisplayLabel}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: onGoToHome ? '1fr 1fr' : '1fr', gap: '0.5rem', width: '100%' }}>
                {onGoToHome && (
                  <button
                    type="button"
                    onClick={() => { onClose(); onGoToHome(); }}
                    className="btn btn-secondary"
                    style={{ padding: '0.45rem 0.5rem', fontSize: '0.78rem' }}
                  >
                    Web Publik
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { onClose(); onLogout(); }}
                  className="btn btn-secondary"
                  style={{ padding: '0.45rem 0.5rem', fontSize: '0.78rem', color: '#dc2626', background: '#fef2f2', borderColor: '#fecaca' }}
                >
                  Keluar
                </button>
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
};

export default DashboardSidebar;
