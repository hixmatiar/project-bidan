import React, { useState } from 'react';
import { resolveMediaUrl } from '../api/client';

export const ContentMedia: React.FC<{ src?: string | null; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(src);
  const placeholderStyle: React.CSSProperties = {
    width: '100%',
    height: '180px',
    borderRadius: '10px',
    marginBottom: '0.85rem',
    background: '#f1f5f9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#94a3b8',
    fontSize: '0.8rem',
    overflow: 'hidden'
  };
  if (!resolved || failed) {
    return <div style={placeholderStyle}>Tanpa gambar</div>;
  }
  return (
    <div style={{ ...placeholderStyle, display: 'block' }}>
      <img
        src={resolved}
        alt={alt}
        onError={() => setFailed(true)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    </div>
  );
};

export const GallerySection: React.FC = () => {
  const fasilitas = [
    {
      title: 'Ruang Periksa & Konsultasi',
      desc: 'Ruang pemeriksaan antenatal care yang privat, tenang, dan dilengkapi peralatan pemeriksaan kehamilan standar.',
      tag: 'Privat & Higienis',
      // Icon 1: Rumah (tetap sama)
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      )
    },
    {
      title: 'Kamar Bersalin Siaga 24 Jam',
      desc: 'Ruang persalinan dengan pencahayaan hangat, tempat tidur persalinan ergonomis, dan instrumen steril siap pakai.',
      tag: 'Siaga 24 Jam',
      // Icon 2: Bed (Tempat Tidur)
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 4v16" />
          <path d="M2 8h18a2 2 0 0 1 2 2v10" />
          <path d="M2 17h20" />
          <path d="M6 8v9" />
        </svg>
      )
    },
    {
      title: 'Ruang Rawat Nifas & Laktasi',
      desc: 'Area pemulihan ibu pasca melahirkan dengan suasana kekeluargaan untuk mendukung keberhasilan inisiasi menyusui.',
      tag: 'Ramah Ibu & Bayi',
      // Icon 3: Laktasi (Ibu & Bayi / Kasih Sayang)
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          <path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66" />
        </svg>
      )
    },
    {
      title: 'Ruang Tunggu & Front Office',
      desc: 'Area tunggu tertata rapi, bersih, dan nyaman dengan sirkulasi udara yang baik.',
      tag: 'Kenyamanan Pasien',
      // Icon 4: Kursi (Armchair / Kursi Tunggu)
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3" />
          <path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H7v-2a2 2 0 0 0-4 0Z" />
          <path d="M5 18v2" />
          <path d="M19 18v2" />
        </svg>
      )
    }
  ];

  return (
    <section id="fasilitas" style={{ padding: '5rem 0', background: '#ffffff', borderTop: '1px solid var(--border-light)' }}>
      <div className="container">
        <div className="section-header">
          <div className="section-pill">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
              <line x1="3" y1="9" x2="21" y2="9"/>
              <line x1="9" y1="21" x2="9" y2="9"/>
            </svg>
            <span>Lingkungan Asuhan</span>
          </div>
          <h2 className="section-title">Fasilitas Praktik Mandiri</h2>
          <p className="section-subtitle">
            Ruang pelayanan yang dirancang khusus untuk menciptakan kenyamanan psikologis dan keamanan medis maksimal.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.75rem' }}>
          {fasilitas.map((f, idx) => (
            <div key={idx} className="card-hover" style={{ padding: '1.75rem', background: '#faf8fc', border: '1px solid var(--border-light)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--color-primary-tint)', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
                {f.icon}
              </div>

              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-dark)', background: 'var(--color-accent-tint)', padding: '0.2rem 0.6rem', borderRadius: '9999px', display: 'inline-block', marginBottom: '0.65rem' }}>
                {f.tag}
              </span>

              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-slate-900)', marginBottom: '0.5rem' }}>
                {f.title}
              </h3>

              <p style={{ fontSize: '0.875rem', color: 'var(--color-slate-600)', lineHeight: '1.6' }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};