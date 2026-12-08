import React, { useState, useEffect } from 'react';
import { apiClient, session } from '../api/client';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ReservationModal } from '../components/ReservationModal';
import { DashboardInternalPanel } from '../components/dashboard/DashboardInternalPanel';
import { LaporanOperasionalView } from '../components/dashboard/LaporanOperasionalView';
import { RekapPendapatanView } from '../components/dashboard/RekapPendapatanView';
import { SuperadminAuditView } from '../components/dashboard/SuperadminAuditView';
import { DataPasienView } from '../components/dashboard/admin/DataPasienView';
import { RiwayatHargaView } from '../components/dashboard/admin/RiwayatHargaView';
import { KelolaLayananView } from '../components/dashboard/admin/KelolaLayananView';
import { KelolaKontenView } from '../components/dashboard/admin/KelolaKontenView';
import { EmailNotifikasiView } from '../components/dashboard/admin/EmailNotifikasiView';
import { AntreanView } from '../components/dashboard/admin/AntreanView';
import { SesiView } from '../components/dashboard/admin/SesiView';
import { StokView } from '../components/dashboard/admin/StokView';
import { PendaftaranView } from '../components/dashboard/admin/PendaftaranView';
import { KasirView } from '../components/dashboard/admin/KasirView';
import { KeuanganView } from '../components/dashboard/admin/KeuanganView';
import { BillingManualModal } from '../components/dashboard/admin/BillingManualModal';
import { PatientTicketView } from '../components/dashboard/PatientTicketView';
import { PatientLocationView } from '../components/dashboard/PatientLocationView';
import { PatientReservationHistoryView } from '../components/dashboard/PatientReservationHistoryView';
import { RmeRiwayatView } from '../components/dashboard/bidan/RmeRiwayatView';
import { RmeInputView } from '../components/dashboard/bidan/RmeInputView';
import { mapReservasiRows } from '../components/dashboard/helpers';
import type { RmeHandoff, RmeSavedRow } from '../components/dashboard/helpers';
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar';
import { DashboardTopbar } from '../components/dashboard/DashboardTopbar';

interface DashboardPageProps {
  onLogout: () => void;
  onGoToHome?: () => void;
  initialRole?: 'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN';
}

type AdminTab =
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

type BidanTab = 'beranda' | 'rekap' | 'input' | 'riwayat';

interface MasterLayananRow {
  layanan_id: string;
  kode: string;
  nama: string;
  kategori: string;
  harga: number;
  jumlah_tindakan: number;
  total_realisasi: number;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onLogout, onGoToHome, initialRole }) => {
  const authenticatedRole =
    initialRole ||
    (localStorage.getItem('bidan_user_role') as 'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN') ||
    'ADMIN_LOKAL';
  const isSuperAdmin = authenticatedRole === 'SUPERADMIN';
  const [currentRole, setCurrentRole] = useState<'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN'>(authenticatedRole);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Clean non-blocking toast notification (replaces all window.alert)
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const notify = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ type, text });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Navigation sub-tabs (Halaman utama setelah login = Dashboard Internal 'beranda' untuk Admin & Bidan)
  const [adminTab, setAdminTab] = useState<AdminTab>('beranda');
  const [rmeTab, setRmeTab] = useState<BidanTab>('beranda');
  const [pasienTab, setPasienTab] = useState<'tiket' | 'riwayat' | 'lokasi'>('tiket');

  // Master Data & Harga
  const [masterLayananList, setMasterLayananList] = useState<MasterLayananRow[]>([]);
  const [masterObatList, setMasterObatList] = useState<Array<{ obat_id: string; nama_generik: string; harga_jual: number; satuan?: string; kategori?: string; golongan?: string; stok_saat_ini?: number }>>([]);

  // Antrean, Pasien, & Sesi
  const [queueList, setQueueList] = useState<any[]>([]);
  const [registeredPatients, setRegisteredPatients] = useState<Array<{
    pasien_id: string;
    no_rm: string;
    nik: string;
    nama: string;
    jenis_kelamin: string;
    tgl_lahir: string;
    no_telepon: string;
    alamat: string;
    email?: string;
  }>>([]);

  // Walk-In Loket & Modal Tambah Pasien Baru State

  // Kasir & Keuangan State

  // Optional Manual Adjustment Modal in Kasir
  const [showCreateBillingModal, setShowCreateBillingModal] = useState<boolean>(false);
  const [billingPatientId, setBillingPatientId] = useState<string>('');
  const [billingPatientNama, setBillingPatientNama] = useState<string>('');
  const [focusTagihanId, setFocusTagihanId] = useState<string | null>(null);

  // Notifikasi Email State

  // Handoff tunggal ke workspace RME (admin -> RME, riwayat -> koreksi)
  const [rmeHandoff, setRmeHandoff] = useState<RmeHandoff | null>(null);
  const [rmeRefreshToken, setRmeRefreshToken] = useState<number>(0);

  // Pasien Portal State
  const [showPatientReservationModal, setShowPatientReservationModal] = useState<boolean>(false);

  // Fetch helpers

  const refreshReservasi = () => {
    apiClient
      .post('/reservasi/list', { limit: 200 })
      .then((res) => {
        const data = res.data?.data;
        if (Array.isArray(data)) {
          setQueueList(mapReservasiRows(data));
        }
      })
      .catch(() => {});
  };

  const refreshHargaDanLayanan = () => {
    apiClient
      .post('/harga/list', {})
      .then((res) => {
        const rawObat = res.data?.data?.obat;
        if (Array.isArray(rawObat)) {
          setMasterObatList(
            rawObat.map((o: any) => {
              const nd = String(o.nama_dagang || '').trim();
              const ng = String(o.nama_generik || o.nama || 'Obat').trim();
              return {
                obat_id: String(o.obat_id || ''),
                nama_generik: nd && nd.toLowerCase() !== ng.toLowerCase() ? `${nd} (${ng})` : ng,
                harga_jual: Number(o.harga_jual || o.harga || 0),
                satuan: String(o.satuan || 'pcs'),
                kategori: String(o.kategori || 'OBAT'),
                golongan: String(o.golongan || ''),
                stok_saat_ini: Number(o.stok_saat_ini ?? o.stok_total ?? 0)
              };
            })
          );
        }

        const rawLayanan = res.data?.data?.layanan;
        if (Array.isArray(rawLayanan) && rawLayanan.length > 0) {
          const mappedLayanan: MasterLayananRow[] = rawLayanan.map((l: any) => ({
            layanan_id: String(l.layanan_id || ''),
            kode: String(l.kode || '-'),
            nama: String(l.nama || 'Layanan Medis').replace(/Dokter\s+Umum/gi, 'Pemeriksaan Umum'),
            kategori: String(l.kategori || 'Kebidanan'),
            harga: Number(l.harga || 0),
            jumlah_tindakan: Number(l.jumlah_tindakan || 0),
            total_realisasi: Number(l.total_realisasi || 0)
          }));
          setMasterLayananList(mappedLayanan);
        }
      })
      .catch(() => {});
  };

  const isStaffInternalRole = authenticatedRole !== 'PASIEN';

  useEffect(() => {
    if (isStaffInternalRole) {
      refreshHargaDanLayanan();
    }

    apiClient
      .post('/public/layanan/list', {})
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setMasterLayananList((prev) => {
            if (prev.length > 0) return prev;
            const list: MasterLayananRow[] = res.data.data.map((l: any) => ({
              layanan_id: String(l.layanan_id || ''),
              kode: String(l.kode || '-'),
              nama: String(l.nama || 'Layanan Kebidanan').replace(/Dokter\s+Umum/gi, 'Pemeriksaan Umum'),
              kategori: String(l.kategori || 'Kebidanan'),
              harga: Number(l.harga || 0),
              jumlah_tindakan: 0,
              total_realisasi: 0
            }));
            return list;
          });
        }
      })
      .catch(() => {});

    // Semua role (termasuk PASIEN) butuh data reservasi untuk tiket antrean.
    refreshReservasi();

    if (isStaffInternalRole) {
      apiClient
        .post('/pasien/identitas/list', { limit: 200 })
        .then((res) => {
          if (res.data?.data && Array.isArray(res.data.data)) {
            setRegisteredPatients(
              res.data.data.map((p: any) => ({
                ...p,
                pasien_id: String(p.pasien_id || '').trim(),
                no_rm: String(p.no_rm || '').trim(),
                nik: String(p.nik || '').trim(),
                nama: String(p.nama || '').trim(),
                jenis_kelamin: String(p.jenis_kelamin || '').trim().toUpperCase().startsWith('L') ? 'L' : 'P'
              }))
            );
          }
        })
        .catch(() => {});
    }

  }, []);

  // Handoff riwayat RME -> form koreksi
  const startKoreksi = (item: RmeSavedRow) => {
    setRmeHandoff({
      patient: { pasien_id: item.pasien_id || '', nama: item.pasien_nama, nik: item.nik, no_rm: item.no_rm },
      koreksiDariId: item.kunjungan_id || null,
      koreksiLabel: item.id,
      prefill: {
        diagnosa: item.diagnosa !== '-' ? item.diagnosa : '',
        tindakan_resep: item.tindakan !== '-' ? item.tindakan : ''
      }
    });
    setRmeTab('input');
  };

  // Deep-link ?view=rme&pasien_id=... / no_rm (khusus Bidan / Superadmin, bukan Admin / Pasien)
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (
        urlParams.get('view') !== 'rme' ||
        authenticatedRole === 'PASIEN' ||
        authenticatedRole === 'ADMIN_LOKAL'
      ) {
        return;
      }
      const qPid = urlParams.get('pasien_id');
      const qRm = urlParams.get('no_rm');
      const fromUrl = registeredPatients.find(
        (p) => (qPid && p.pasien_id === qPid) || (qRm && p.no_rm === qRm)
      );
      if (!fromUrl) return;
      setCurrentRole('DOKTER');
      setRmeTab('input');
      setRmeHandoff({ patient: fromUrl });
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registeredPatients]);

  const handleOpenCreateBilling = (patientId?: string, patientNama?: string) => {
    setBillingPatientId(patientId || '');
    setBillingPatientNama(patientNama || '');
    setShowCreateBillingModal(true);
  };

  const activeUserName =
    localStorage.getItem('bidan_user_nama') ||
    localStorage.getItem('bidan_pasien_nama') ||
    localStorage.getItem('bidan_user_identifier') ||
    'Pengguna';

  const roleDisplayLabel =
    currentRole === 'SUPERADMIN'
      ? 'Superadmin'
      : currentRole === 'ADMIN_LOKAL'
      ? 'Staf Administrasi'
      : currentRole === 'DOKTER'
      ? 'Bidan Praktik'
      : 'Pasien';

  const activeSectionTitle = (() => {
    if (currentRole === 'SUPERADMIN') return 'Log Audit Sistem';
    if (currentRole === 'DOKTER') {
      const bidanMap: Record<BidanTab, string> = {
        beranda: 'Dashboard Internal',
        rekap: 'Rekap Pendapatan (Baca Saja)',
        input: 'Pemeriksaan RME (SOAP)',
        riwayat: 'Riwayat RME Pasien'
      };
      return bidanMap[rmeTab];
    }
    if (currentRole === 'PASIEN') {
      const pasienMap: Record<'tiket' | 'riwayat' | 'lokasi', string> = {
        tiket: 'Antrean & Reservasi Saya',
        riwayat: 'Riwayat Reservasi',
        lokasi: 'Lokasi & Kontak Klinik'
      };
      return pasienMap[pasienTab];
    }
    const map: Record<AdminTab, string> = {
      beranda: 'Dashboard Internal',
      antrean: 'Antrean Hari Ini',
      pendaftaran: 'Pendaftaran Loket (Walk-In)',
      pasien: 'Data Pasien Terdaftar',
      sesi: 'Jadwal Sesi & Kuota',
      layanan: 'Kelola Layanan Medis',
      kasir: 'Kasir & Status Tagihan',
      keuangan: 'Rekap Pendapatan & Keuangan',
      laporan: 'Laporan Operasional & Efek Harga',
      stok: 'Inventaris Obat & Alkes',
      riwayat_harga: 'Riwayat Harga Obat & Layanan',
      konten: 'Kelola Konten Halaman Publik',
      email: 'Notifikasi Email Pasien'
    };
    return map[adminTab];
  })();

  const selectAdminMenu = (tab: AdminTab) => {
    setAdminTab(tab);
    if (tab === 'antrean') {
      refreshReservasi();
    }
    setSidebarOpen(false);
  };

  return (
    <div className="dash-shell">
      {/* Global Non-Blocking Toast */}
      {toast && (
        <div
          className="dash-toast"
          style={{
            background: toast.type === 'success' ? '#ecfdf5' : toast.type === 'error' ? '#fef2f2' : '#f8fafc',
            color: toast.type === 'success' ? '#065f46' : toast.type === 'error' ? '#991b1b' : '#1e293b',
            border: `1px solid ${toast.type === 'success' ? '#a7f3d0' : toast.type === 'error' ? '#fecaca' : '#cbd5e1'}`
          }}
        >
          <span style={{ lineHeight: 1.45 }}>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ color: 'inherit', opacity: 0.7, fontWeight: 700, fontSize: '1rem', lineHeight: 1, padding: '0 0.2rem' }}
            aria-label="Tutup notifikasi"
          >
            &times;
          </button>
        </div>
      )}

      <DashboardSidebar
        currentRole={currentRole}
        authenticatedRole={authenticatedRole}
        isSuperAdmin={isSuperAdmin}
        roleDisplayLabel={roleDisplayLabel}
        activeUserName={activeUserName}
        adminTab={adminTab}
        rmeTab={rmeTab}
        pasienTab={pasienTab}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onChangeRole={setCurrentRole}
        onBackToAdmin={() => {
          setCurrentRole('ADMIN_LOKAL');
          setAdminTab('pasien');
          setSidebarOpen(false);
          try {
            window.history.pushState({}, '', '/app/dashboard');
          } catch {
            // ignore
          }
        }}
        onSelectAdminTab={selectAdminMenu}
        onSelectBidanTab={(tab) => { setRmeTab(tab); setSidebarOpen(false); }}
        onSelectPasienTab={(tab) => { setPasienTab(tab); setSidebarOpen(false); }}
        onGoToHome={onGoToHome}
        onLogout={() => { session.bersihkan(); onLogout(); }}
      />

      {/* Main Content Area */}
      <div className="dash-main">
        <DashboardTopbar
          title={activeSectionTitle}
          roleLabel={roleDisplayLabel}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <main className="dash-content">
          {/* =========================================================================
              ROLE 1: SUPERADMIN — AUDIT LOG
              ========================================================================= */}
          {currentRole === 'SUPERADMIN' && <SuperadminAuditView notify={notify} />}

          {/* =========================================================================
              ROLE 2: ADMIN OPERASIONAL
              ========================================================================= */}
          {currentRole === 'ADMIN_LOKAL' && (
            <ErrorBoundary fallbackTitle="Kendala Memuat Panel Operasional">
              <div>

                {/* 0. DASHBOARD INTERNAL (HALAMAN UTAMA SETELAH LOGIN — ADMIN) */}
                {adminTab === 'beranda' && (
                  <DashboardInternalPanel
                    isAdmin={true}
                    onNavigateKasir={(tagihanId) => {
                      setFocusTagihanId(tagihanId || null);
                      selectAdminMenu('kasir');
                    }}
                    onNavigateStok={() => selectAdminMenu('stok')}
                  />
                )}

                {/* 1. ANTREAN HARI INI — SLIM METRIC STRIP + CLEAN LEDGER TABLE */}
                {adminTab === 'antrean' && (
                  <AntreanView notify={notify} onNavigatePendaftaran={() => setAdminTab('pendaftaran')} />
                )}

                {/* 2. PENDAFTARAN LOKET (WALK-IN) — FULL CONTAINER WIDTH */}
                {adminTab === 'pendaftaran' && (
                  <PendaftaranView notify={notify} onNavigateAntrean={() => setAdminTab('antrean')} />
                )}

                {/* 3. DATA PASIEN TERDAFTAR */}
                {adminTab === 'pasien' && (
                  <DataPasienView notify={notify} />
                )}

                {/* 4. JADWAL SESI & KUOTA */}
                {adminTab === 'sesi' && (
                  <SesiView notify={notify} />
                )}

                {/* 5. KASIR & TAGIHAN OTOMATIS — SLIM STRIP + LEDGER TABLE + SLIDE-OVER DRAWER */}
                {adminTab === 'kasir' && (
                  <KasirView
                    notify={notify}
                    onOpenCreateBilling={handleOpenCreateBilling}
                    masterLayananList={masterLayananList}
                    masterObatList={masterObatList}
                    initialTagihanId={focusTagihanId}
                    onClearInitialTagihan={() => setFocusTagihanId(null)}
                  />
                )}

                {/* 6. REKAPITULASI KEUANGAN (MURNI DATA DB TANPA KOLOM TERSINKRONISASI DB & TANPA HARGA/MARGIN FIKTIF) */}
                {adminTab === 'keuangan' && (
                  <KeuanganView
                    notify={notify}
                    onNavigateKasir={() => selectAdminMenu('kasir')}
                    masterLayananList={masterLayananList}
                  />
                )}

                {/* 7. INVENTARIS OBAT & ALKES */}
                {adminTab === 'stok' && (
                  <StokView notify={notify} />
                )}

                {/* 8. RIWAYAT HARGA OBAT & LAYANAN */}
                {adminTab === 'riwayat_harga' && (
                  <RiwayatHargaView notify={notify} />
                )}

                {/* 8b. KELOLA MASTER LAYANAN MEDIS */}
                {adminTab === 'layanan' && (
                  <KelolaLayananView notify={notify} onLayananChanged={refreshHargaDanLayanan} />
                )}

                {/* 8c. LAPORAN OPERASIONAL & EFEK HARGA (KHUSUS ADMIN) */}
                {adminTab === 'laporan' && (
                  <LaporanOperasionalView />
                )}

                {/* 8d. KELOLA KONTEN HALAMAN PUBLIK */}
                {adminTab === 'konten' && (
                  <KelolaKontenView notify={notify} />
                )}

                {/* 9. NOTIFIKASI EMAIL PASIEN */}
                {adminTab === 'email' && (
                  <EmailNotifikasiView />
                )}
              </div>
            </ErrorBoundary>
          )}

          {/* =========================================================================
              ROLE 3: BIDAN — 2-PANEL CLINICAL RME WORKSPACE + AUTO-BILLING
              ========================================================================= */}
          {currentRole === 'DOKTER' && (
            <div>
              {authenticatedRole === 'ADMIN_LOKAL' && (
                <div style={{ marginBottom: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentRole('ADMIN_LOKAL');
                      setAdminTab('pasien');
                      try {
                        window.history.pushState({}, '', '/app/dashboard');
                      } catch {
                        // ignore
                      }
                    }}
                    className="btn btn-secondary"
                    style={{ padding: '0.42rem 0.85rem', fontSize: '0.78rem', borderRadius: '8px' }}
                  >
                    &larr; Kembali ke Data Pasien (Admin)
                  </button>
                  <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                    Mode Pemeriksaan RME Pasien Terpilih
                  </span>
                </div>
              )}

              {rmeTab === 'beranda' && (
                <DashboardInternalPanel isAdmin={false} />
              )}

              {rmeTab === 'rekap' && (
                <RekapPendapatanView readOnly={true} />
              )}

              {rmeTab === 'input' && (
                <RmeInputView
                  notify={notify}
                  queue={queueList}
                  patients={registeredPatients}
                  masterLayananList={masterLayananList}
                  masterObatList={masterObatList}
                  handoff={rmeHandoff}
                  onHandoffConsumed={() => setRmeHandoff(null)}
                  onSaved={() => {
                    setRmeRefreshToken((token) => token + 1);
                    refreshReservasi();
                  }}
                />
              )}

              {rmeTab === 'riwayat' && (
                <RmeRiwayatView
                  onStartKoreksi={startKoreksi}
                  refreshToken={rmeRefreshToken}
                />
              )}
            </div>
          )}

          {/* =========================================================================
              ROLE 4: PASIEN — PORTAL ANTREAN & LOKASI PRAKTIK
              ========================================================================= */}
          {currentRole === 'PASIEN' && (
            <div style={{ maxWidth: '860px', margin: '0 auto' }}>
              {pasienTab === 'tiket' && (
                <PatientTicketView
                  queue={queueList}
                  onOpenReservation={() => setShowPatientReservationModal(true)}
                />
              )}

              {pasienTab === 'riwayat' && <PatientReservationHistoryView />}

              {(pasienTab === 'lokasi' || pasienTab === 'tiket') && <PatientLocationView />}

              <ReservationModal
                isOpen={showPatientReservationModal}
                onClose={() => {
                  setShowPatientReservationModal(false);
                  refreshReservasi();
                }}
              />
            </div>
          )}
        </main>
      </div>

      {/* =========================================================================
          MODALS
          ========================================================================= */}

      {/* Modal: Koreksi / Tagihan Manual (Opsional di Kasir) */}
      <BillingManualModal
        open={showCreateBillingModal}
        patientId={billingPatientId}
        patientNama={billingPatientNama}
        masterLayananList={masterLayananList}
        masterObatList={masterObatList}
        patients={registeredPatients}
        onClose={() => setShowCreateBillingModal(false)}
        onSaved={() => notify('Tagihan manual tersimpan.', 'success')}
        notify={notify}
      />

    </div>
  );
};
