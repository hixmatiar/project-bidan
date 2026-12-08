import React, { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import type { KontenPublik } from '../api/types';
import { ContentMedia } from './GallerySection';

interface EducationDetailSectionProps {
  kontenId: string;
  onBack: () => void;
}

export const EducationDetailSection: React.FC<EducationDetailSectionProps> = ({ kontenId, onBack }) => {
  const [item, setItem] = useState<KontenPublik | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    setItem(null);

    apiClient
      .post<{ success: boolean; data: KontenPublik[] }>('/public/konten/list', { tipe: 'EDUKASI', limit: 200 })
      .then((res) => {
        if (!active) return;
        const data = Array.isArray(res.data?.data) ? res.data.data : [];
        const found = data.find((k) => String(k.konten_id) === kontenId) || null;
        setItem(found);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [kontenId, reloadKey]);

  return (
    <section style={{ padding: '3rem 0 5rem', background: '#ffffff', minHeight: '60vh' }}>
      <div className="container" style={{ maxWidth: '820px' }}>
        <button
          type="button"
          onClick={onBack}
          className="btn btn-secondary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', padding: '0.5rem 0.9rem', marginBottom: '1.75rem' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Kembali ke Beranda
        </button>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--color-slate-500)' }}>
            Memuat artikel edukasi...
          </div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#faf8fc', borderRadius: '16px', border: '1px dashed var(--border-medium)', color: 'var(--color-slate-500)' }}>
            <p style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--color-slate-700)', marginBottom: '0.5rem' }}>Gagal memuat artikel edukasi</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-primary)', background: 'var(--color-primary-tint)', border: 'none', borderRadius: '9999px', padding: '0.5rem 1rem', cursor: 'pointer' }}
            >
              Coba lagi
            </button>
          </div>
        ) : !item ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#faf8fc', borderRadius: '16px', border: '1px dashed var(--border-medium)', color: 'var(--color-slate-500)' }}>
            <p style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--color-slate-700)', marginBottom: '0.25rem' }}>Artikel tidak ditemukan</p>
            <p style={{ fontSize: '0.875rem' }}>Materi edukasi ini mungkin sudah dihapus atau tautannya tidak valid.</p>
          </div>
        ) : (
          <article>
            <ContentMedia src={item.media_url} alt={item.judul} />
            <span style={{ display: 'inline-block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-primary)', background: 'var(--color-primary-tint)', padding: '0.2rem 0.6rem', borderRadius: '9999px', marginBottom: '0.85rem' }}>
              Edukasi Medis
            </span>
            <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 800, color: 'var(--color-slate-900)', lineHeight: '1.3', marginBottom: '0.5rem' }}>
              {item.judul}
            </h1>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-slate-500)', marginBottom: '1.5rem' }}>
              {item.updated_at ? new Date(item.updated_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
            </p>
            <div style={{ fontSize: '0.95rem', color: 'var(--color-slate-700)', lineHeight: '1.85', whiteSpace: 'pre-line' }}>
              {item.isi}
            </div>
          </article>
        )}
      </div>
    </section>
  );
};

export default EducationDetailSection;
