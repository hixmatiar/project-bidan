import React, { useState, useEffect } from 'react';
import { Header } from '../components/Header';
import { Hero } from '../components/Hero';
import { ScheduleSection } from '../components/ScheduleSection';
import { ServicesSection } from '../components/ServicesSection';
import { QueueStatusSection } from '../components/QueueStatusSection';
import { AboutSection } from '../components/AboutSection';
import { GallerySection } from '../components/GallerySection';
import { TestimonialSection } from '../components/TestimonialSection';
import { EducationSection } from '../components/EducationSection';
import { EducationDetailSection } from '../components/EducationDetailSection';
import { Footer } from '../components/Footer';
import { ReservationModal } from '../components/ReservationModal';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { session } from '../api/client';
import { LayananItem } from '../api/types';

interface PublicHomePageProps {
  onOpenLogin: (defaultRole?: 'admin' | 'bidan' | 'pasien') => void;
  isAuthenticated?: boolean;
  userName?: string;
  onGoToDashboard?: () => void;
  onLogout?: () => void;
  onRequireLoginForBooking?: (layanan: LayananItem | null) => void;
  autoOpenBooking?: boolean;
  initialSelectedLayanan?: LayananItem | null;
  onAutoOpenHandled?: () => void;
  detailKontenId?: string | null;
  onOpenKontenDetail?: (id: string) => void;
  onBackFromDetail?: () => void;
}

export const PublicHomePage: React.FC<PublicHomePageProps> = ({
  onOpenLogin,
  isAuthenticated = false,
  userName = '',
  onGoToDashboard,
  onLogout,
  onRequireLoginForBooking,
  autoOpenBooking = false,
  initialSelectedLayanan = null,
  onAutoOpenHandled,
  detailKontenId = null,
  onOpenKontenDetail,
  onBackFromDetail
}) => {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedLayanan, setSelectedLayanan] = useState<LayananItem | null>(null);
  
  // Natural initial skeleton loading state (~800ms) without any artificial preview toolbar
  const [isPageLoading, setIsPageLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsPageLoading(false);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (autoOpenBooking && session.bacaToken()) {
      setSelectedLayanan(initialSelectedLayanan || null);
      setIsBookingOpen(true);
      onAutoOpenHandled?.();
    }
  }, [autoOpenBooking, initialSelectedLayanan, onAutoOpenHandled]);

  const handleOpenBooking = () => {
    if (!session.bacaToken()) {
      if (onRequireLoginForBooking) {
        onRequireLoginForBooking(null);
      } else {
        onOpenLogin('pasien');
      }
      return;
    }
    setSelectedLayanan(null);
    setIsBookingOpen(true);
  };

  const handleSelectService = (layanan: LayananItem) => {
    if (!session.bacaToken()) {
      if (onRequireLoginForBooking) {
        onRequireLoginForBooking(layanan);
      } else {
        onOpenLogin('pasien');
      }
      return;
    }
    setSelectedLayanan(layanan);
    setIsBookingOpen(true);
  };

  return (
    <div className="public-home-wrapper">
      <Header
        onOpenBooking={handleOpenBooking}
        onOpenLogin={onOpenLogin}
        isAuthenticated={isAuthenticated}
        userName={userName}
        onGoToDashboard={onGoToDashboard}
        onLogout={onLogout}
      />

      <main>
        {detailKontenId ? (
          <EducationDetailSection kontenId={detailKontenId} onBack={() => onBackFromDetail?.()} />
        ) : (
          <>
            <Hero
              onOpenBooking={handleOpenBooking}
              isLoading={isPageLoading}
            />

            <ScheduleSection
              onOpenBooking={handleOpenBooking}
              isLoading={isPageLoading}
            />

            <ServicesSection
              onSelectService={handleSelectService}
              isLoading={isPageLoading}
            />

            <QueueStatusSection
              isLoading={isPageLoading}
            />

            <AboutSection />

            <GallerySection />

            <TestimonialSection
              isLoading={isPageLoading}
            />

            <EducationSection onOpenDetail={onOpenKontenDetail} />
          </>
        )}
      </main>

      <Footer />

      <MobileBottomNav
        onOpenBooking={handleOpenBooking}
        onOpenLogin={onOpenLogin}
        isAuthenticated={isAuthenticated}
        onGoToDashboard={onGoToDashboard}
      />

      <ReservationModal
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        selectedLayanan={selectedLayanan}
      />
    </div>
  );
};
