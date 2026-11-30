import React from 'react';
import { KLINIK_INFO } from '../../constants/klinik';

export const PatientLocationView: React.FC = () => {
  return (
    <div className="dash-card" style={{ marginTop: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>Lokasi Praktik &amp; Petunjuk Arah</h3>
          <p style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.2rem', maxWidth: '520px' }}>
            {KLINIK_INFO.alamat}
          </p>
        </div>
        <a
          href={KLINIK_INFO.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
          style={{ padding: '0.5rem 0.95rem', fontSize: '0.8125rem' }}
        >
          Buka Rute Google Maps &rarr;
        </a>
      </div>
      <div style={{ width: '100%', height: '220px', borderRadius: '10px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
        <iframe
          title="Peta Lokasi Praktik Mandiri Bidan Ria Indrasti"
          src={KLINIK_INFO.embedMapsUrl}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </div>
  );
};

export default PatientLocationView;
