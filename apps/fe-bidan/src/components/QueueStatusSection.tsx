import React, { useEffect, useMemo, useState } from 'react';
import { apiClient } from '../api/client';
import type { AntreanItem } from '../api/types';

interface QueueStatusSectionProps {
  isLoading?: boolean;
}

interface JadwalItem {
  jadwal_id: string;
  tanggal: string;
  jam_mulai: string;
  jam_selesai: string;
}

interface SessionQueue extends JadwalItem {
  items: AntreanItem[];
}

const POLL_INTERVAL_MS = 15000;

const formatTanggal = (tanggal?: string): string => {
  if (!tanggal) return '';
  const [datePart] = tanggal.split('T');
  const date = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

const formatNomor = (nomor?: string | number | null): string =>
  nomor == null ? '-' : `A${String(nomor).padStart(3, '0')}`;

const formatSesi = (sesi: SessionQueue): string => {
  const tanggal = formatTanggal(sesi.tanggal);
  const waktu = sesi.jam_mulai && sesi.jam_selesai ? `${sesi.jam_mulai} - ${sesi.jam_selesai} WIB` : '';
  return [tanggal, waktu].filter(Boolean).join(' · ') || 'Sesi Praktik';
};

export const QueueStatusSection: React.FC<QueueStatusSectionProps> = ({ isLoading = false }) => {
  const [antreanList, setAntreanList] = useState<AntreanItem[]>([]);
  const [sesiList, setSesiList] = useState<JadwalItem[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [selectedJadwalId, setSelectedJadwalId] = useState('');

  useEffect(() => {
    let active = true;

    const loadAntrean = async (showLoading: boolean) => {
      if (showLoading) setListLoading(true);
      try {
        const [queueRes, sesiRes] = await Promise.all([
          apiClient.post<{ success: boolean; data: AntreanItem[] }>('/public/antrean/list', {}),
          apiClient.post<{ success: boolean; data: JadwalItem[] }>('/public/sesi/list', {})
        ]);
        if (!active) return;
        setAntreanList(queueRes.data?.success && Array.isArray(queueRes.data.data) ? queueRes.data.data : []);
        setSesiList(sesiRes.data?.success && Array.isArray(sesiRes.data.data) ? sesiRes.data.data : []);
        setLastUpdated(new Date());
      } catch {
        if (active && showLoading) {
          setAntreanList([]);
          setSesiList([]);
        }
      } finally {
        if (active && showLoading) setListLoading(false);
      }
    };

    void loadAntrean(true);
    const timer = setInterval(() => void loadAntrean(false), POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const sessions = useMemo<SessionQueue[]>(() => {
    const itemsByJadwal = new Map<string, AntreanItem[]>();

    for (const item of antreanList) {
      if (item.status !== 'MENUNGGU') continue;
      const jadwalId = item.jadwal_id ?? 'LAINNYA';
      const items = itemsByJadwal.get(jadwalId) ?? [];
      items.push(item);
      itemsByJadwal.set(jadwalId, items);
    }

    for (const items of itemsByJadwal.values()) {
      items.sort((a, b) => Number(a.nomor_antrean) - Number(b.nomor_antrean));
    }

    const base: JadwalItem[] =
      sesiList.length > 0
        ? sesiList
        : [...itemsByJadwal.entries()].map(([jadwal_id, items]) => ({
            jadwal_id,
            tanggal: items[0]?.tanggal ?? '',
            jam_mulai: items[0]?.jam_mulai ?? '',
            jam_selesai: items[0]?.jam_selesai ?? ''
          }));

    return base
      .map((sesi) => ({ ...sesi, items: itemsByJadwal.get(sesi.jadwal_id) ?? [] }))
      .sort((a, b) => `${a.tanggal} ${a.jam_mulai}`.localeCompare(`${b.tanggal} ${b.jam_mulai}`));
  }, [antreanList, sesiList]);

  const activeSession = sessions.find((session) => session.jadwal_id === selectedJadwalId) ?? sessions[0];

  return (
    <section id="antrean" style={{ padding: '5rem 0', background: '#ffffff', borderTop: '1px solid var(--border-light)', borderBottom: '1px solid var(--border-light)' }}>
      <div className="container">
        <div className="section-header">
          <div className="section-pill">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
            </svg>
            <span>Transparansi Sesi</span>
          </div>
          <h2 className="section-title">Status Antrean Ruang Tunggu</h2>
          <p className="section-subtitle">
            Pilih sesi praktik untuk melihat pasien berikutnya. Hanya pasien dengan status menunggu yang ditampilkan, tanpa mengidentifikasi data pribadi.
          </p>
        </div>

        {isLoading || listLoading ? (
          <div className="queue-box">
            <div className="skeleton" style={{ height: '300px', borderRadius: '16px' }}></div>
          </div>
        ) : (
          <div className="queue-box">
            {sessions.length === 0 ? (
              <div style={{ padding: '2rem', background: '#f8fafc', borderRadius: '12px', border: '1px dashed var(--border-medium)', textAlign: 'center', color: 'var(--color-slate-500)', fontSize: '0.875rem' }}>
                Belum ada sesi praktik aktif. Pasien dipersilakan mendaftar secara online atau langsung di loket.
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.5rem' }}>
                  <div style={{ flex: '1 1 320px' }}>
                    <label htmlFor="pilih-sesi-antrean" style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-slate-700)', marginBottom: '0.4rem' }}>
                      Pilih Sesi
                    </label>
                    <select
                      id="pilih-sesi-antrean"
                      value={activeSession?.jadwal_id ?? ''}
                      onChange={(event) => setSelectedJadwalId(event.target.value)}
                      style={{ width: '100%', maxWidth: '520px', padding: '0.7rem 2.25rem 0.7rem 1rem', borderRadius: '10px', border: '1px solid var(--border-medium)', backgroundColor: '#ffffff', fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-slate-800)' }}
                    >
                      {sessions.map((session) => (
                        <option key={session.jadwal_id} value={session.jadwal_id}>
                          {formatSesi(session)} · {session.items.length} menunggu
                        </option>
                      ))}
                    </select>
                  </div>
                  {lastUpdated && (
                    <div style={{ fontSize: '0.8125rem', color: 'var(--color-slate-500)' }}>
                      Diperbarui pukul{' '}
                      {lastUpdated.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })} WIB
                      {' '}· otomatis setiap 15 detik
                    </div>
                  )}
                </div>

                {activeSession && (
                  <div style={{ background: '#faf5fe', padding: '2rem', borderRadius: '16px', border: '1px solid #efe8f6', marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start' }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          {formatSesi(activeSession)}
                        </span>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--color-slate-500)', marginTop: '1rem' }}>Antrean berikutnya</div>
                        <div style={{ fontSize: '3.25rem', fontWeight: 900, color: 'var(--color-primary-dark)', lineHeight: 1.1 }}>
                          {activeSession.items[0] ? formatNomor(activeSession.items[0].nomor_antrean) : '-'}
                        </div>
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-slate-800)' }}>
                          {activeSession.items[0]?.nama_samaran ?? 'Belum ada pasien menunggu'}
                        </div>
                        {activeSession.items[0] && (
                          <div style={{ fontSize: '0.8125rem', color: 'var(--color-slate-500)', marginTop: '0.15rem' }}>
                            {activeSession.items[0].nama_layanan}
                            {activeSession.items[0].waktu_estimasi ? ` · ${activeSession.items[0].waktu_estimasi}` : ''}
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-slate-700)' }}>
                          {activeSession.items.length} pasien menunggu
                        </div>
                        {activeSession.items.length > 0 && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-500)', marginTop: '0.25rem' }}>
                            Status: MENUNGGU
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeSession && activeSession.items.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem' }}>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-slate-900)', marginBottom: '1rem' }}>
                      Urutan Antrean {formatSesi(activeSession)}
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {activeSession.items.map((item, index) => (
                        <div
                          key={item.antrean_id}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '0.85rem 1.15rem', background: index === 0 ? '#faf5fe' : '#f8fafc', borderRadius: '10px', border: index === 0 ? '1px solid #efe8f6' : '1px solid var(--border-light)' }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                            <span style={{ minWidth: '4.5rem', fontSize: '1.05rem', fontWeight: 800, color: 'var(--color-primary-dark)' }}>
                              {formatNomor(item.nomor_antrean)}
                            </span>
                            <div>
                              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-slate-800)' }}>{item.nama_samaran}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-500)' }}>{item.nama_layanan}</div>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: index === 0 ? 'var(--color-primary)' : 'var(--color-slate-500)' }}>
                              {index === 0 ? 'Berikutnya' : `Urutan ${index + 1}`}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-slate-500)' }}>{item.waktu_estimasi}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
