import React, { useEffect, useState } from 'react';
import { authApi } from '../api/endpoints';
import { BrandMark } from '../components/common/BrandMark';
import { AdmisiPasienView } from '../components/simrs/AdmisiPasienView';
import { FarmasiKeuanganView } from '../components/simrs/FarmasiKeuanganView';
import { IgdRanapOperasiView } from '../components/simrs/IgdRanapOperasiView';
import { KlinisPenunjangView } from '../components/simrs/KlinisPenunjangView';
import { ManajemenMutuAuditView } from '../components/simrs/ManajemenMutuAuditView';
import { RingkasanRsView } from '../components/simrs/RingkasanRsView';
import { getRolePermissions, type ModuleKey } from '../utils/rbac';

interface DashboardPageProps {
  theme: string;
  onToggleTheme: () => void;
  onBackToPublic: () => void;
  onLogout: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onBackToPublic, onLogout }) => {
  const [activeModule, setActiveModule] = useState<ModuleKey>('ringkasan');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [role, setRole] = useState<string>(() => localStorage.getItem('rs_user_role') || 'STAFF');
  const [subRole, setSubRole] = useState<string | null>(() => localStorage.getItem('rs_user_subrole'));
  const [userName, setUserName] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    authApi
      .me()
      .then((res) => {
        if (!mounted) return;
        const me = res.data.data;
        if (me.peran) {
          setRole(me.peran);
          localStorage.setItem('rs_user_role', me.peran);
        }
        const sr = me.sub_peran ?? me.subPeran ?? null;
        setSubRole(sr);
        if (sr) localStorage.setItem('rs_user_subrole', sr);
        if (me.nama || me.username) setUserName(String(me.nama ?? me.username));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const effectiveProfile = role === 'STAFF' && subRole ? `STAFF:${subRole}` : role;
  const perms = getRolePermissions(effectiveProfile);

  useEffect(() => {
    if (!perms.modules.includes(activeModule)) {
      setActiveModule(perms.modules[0] ?? 'ringkasan');
    }
  }, [activeModule, perms.modules]);

  const moduleMeta: Record<ModuleKey, { label: string; subtitle: string; group: string }> = {
    ringkasan: {
      group: 'OPERASIONAL & PELAYANAN',
      label:
        effectiveProfile === 'DOKTER'
          ? 'Ringkasan Klinis Dokter'
          : effectiveProfile === 'STAFF:PERAWAT'
            ? 'Ringkasan Tugas Perawat'
            : effectiveProfile === 'STAFF:RESEPSIONIS'
              ? 'Ringkasan Loket & Kasir'
              : 'Pusat Control',
      subtitle: 'Indikator Okupansi & Aktivitas Pelayanan Live'
    },
    admisi: {
      group: 'OPERASIONAL & PELAYANAN',
      label: perms.canWalkInPasien ? 'Admisi & Rawat Jalan' : 'Antrean & Jadwal Poli',
      subtitle: perms.canWalkInPasien
        ? 'Pasien, Antrean & Jadwal Poliklinik'
        : 'Pemanggilan Antrean & Jadwal Praktik Poliklinik'
    },
    'igd-ranap': {
      group: 'OPERASIONAL & PELAYANAN',
      label: !perms.igdRanapSubtabs.includes('ambulans')
        ? 'IGD, Rawat Inap & Operasi'
        : !perms.canViewTriaseQueue
          ? 'Kunjungan, Bed & Ambulans'
          : 'IGD, Ranap, OK & Ambulans',
      subtitle: !perms.igdRanapSubtabs.includes('ambulans')
        ? 'Triase Gawat Darurat, Visite Rawat Inap & Kamar Operasi'
        : !perms.canViewTriaseQueue
          ? 'Alokasi Bangsal, Monitoring Operasi & Evakuasi Ambulans'
          : 'Triase, Bangsal, Visite, Bedah & Evakuasi'
    },
    klinis: {
      group: 'KLINIS, PENUNJANG & KEUANGAN',
      label: 'RME & Penunjang Medis',
      subtitle: 'SOAP, Tanda Vital, Laboratorium & Radiologi'
    },
    'farmasi-kasir': {
      group: 'KLINIS, PENUNJANG & KEUANGAN',
      label: !perms.canUseKasir
        ? perms.canDispenseResep
          ? 'Depo Obat & Resep'
          : 'Formularium Obat'
        : !perms.farmasiKasirSubtabs.includes('obat')
          ? 'Kasir, Tagihan & Klaim BPJS'
          : 'Farmasi, Kasir & Klaim',
      subtitle: !perms.canUseKasir
        ? perms.canDispenseResep
          ? 'Stok Multi-Gudang & Penyerahan Resep Farmasi'
          : 'Informasi Ketersediaan Stok Obat Formularium'
        : !perms.farmasiKasirSubtabs.includes('obat')
          ? 'Pembayaran Tagihan Pasien & Pengajuan SEP BPJS'
          : 'Multi-Gudang, Resep, Tagihan & SEP BPJS'
    },
    manajemen: {
      group: 'TATA KELOLA RUMAH SAKIT',
      label: perms.canAuditDanLaporan ? 'SDM, Aset, Mutu & Audit' : 'Keselamatan Pasien & Fasilitas',
      subtitle: perms.canAuditDanLaporan
        ? 'Pegawai, Ruangan, Alkes, Insiden & Audit Log CSV'
        : 'Pelaporan Insiden Keselamatan & Direktori Ruangan/Layanan'
    }
  };

  const groupOrder = [
    'OPERASIONAL & PELAYANAN',
    'KLINIS, PENUNJANG & KEUANGAN',
    'TATA KELOLA RUMAH SAKIT'
  ];

  const navGroups = groupOrder
    .map((grp) => ({
      group: grp,
      items: perms.modules
        .filter((k) => moduleMeta[k].group === grp)
        .map((k) => ({ key: k, ...moduleMeta[k] }))
    }))
    .filter((g) => g.items.length > 0);

  const currentItem = moduleMeta[activeModule] ?? moduleMeta.ringkasan;

  return (
    <div className="simrs-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`simrs-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Menu modul SIMRS">
        <div className="simrs-sidebar-head">
          <BrandMark subtitle="Workspace SIMRS Terintegrasi" compact />
        </div>

        <nav className="simrs-sidebar-scroll" aria-label="Daftar modul rumah sakit">
          {navGroups.map((grp) => (
            <div key={grp.group}>
              <div className="simrs-group-title">{grp.group}</div>
              {grp.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className="simrs-nav-btn"
                  aria-current={activeModule === item.key ? 'page' : undefined}
                  onClick={() => {
                    setActiveModule(item.key);
                    setSidebarOpen(false);
                  }}
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="simrs-sidebar-foot">
          <div style={{ fontSize: '0.8rem' }}>
            <div style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>
              {userName || 'Petugas SIMRS'}
            </div>
            <div style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>
              {perms.roleLabel}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={onBackToPublic}>
              Web Publik
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={onLogout}>
              Keluar
            </button>
          </div>
        </div>
      </aside>

      <div className="simrs-main">
        <header className="simrs-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <button
              type="button"
              className="mobile-nav-btn"
              aria-label="Buka menu navigasi"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div>
              <h1 style={{ fontSize: '1.35rem' }}>{currentItem.label}</h1>
              <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{currentItem.subtitle}</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span className="status-tag tag-info">{effectiveProfile}</span>
          </div>
        </header>

        <main className="simrs-content">
          {activeModule === 'ringkasan' && (
            <RingkasanRsView
              effectiveProfile={effectiveProfile}
              onNavigateModule={(key) => setActiveModule(key as ModuleKey)}
            />
          )}
          {activeModule === 'admisi' && <AdmisiPasienView effectiveProfile={effectiveProfile} />}
          {activeModule === 'igd-ranap' && <IgdRanapOperasiView effectiveProfile={effectiveProfile} />}
          {activeModule === 'klinis' && <KlinisPenunjangView effectiveProfile={effectiveProfile} />}
          {activeModule === 'farmasi-kasir' && <FarmasiKeuanganView effectiveProfile={effectiveProfile} />}
          {activeModule === 'manajemen' && <ManajemenMutuAuditView effectiveProfile={effectiveProfile} />}
        </main>
      </div>
    </div>
  );
};
