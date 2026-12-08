import { useState, useEffect } from 'react';
import { PublicHomePage } from './pages/PublicHomePage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { SmoothScrollProvider } from './components/SmoothScrollProvider';
import { session } from './api/client';
import type { LayananItem } from './api/types';
import './styles.css';

type AppView = 'home' | 'login' | 'dashboard';
const POST_LOGIN_INTENT_KEY = 'bidan_post_login_intent';

export function App() {
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [activeRole, setActiveRole] = useState<'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN'>('ADMIN_LOKAL');
  const [initialLoginRole, setInitialLoginRole] = useState<'superadmin' | 'admin' | 'bidan' | 'pasien'>('admin');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(session.bacaToken()));
  const [userName, setUserName] = useState<string>(() => localStorage.getItem('bidan_user_nama') || '');
  const [pendingBookingLayanan, setPendingBookingLayanan] = useState<LayananItem | null>(null);
  const [autoOpenBooking, setAutoOpenBooking] = useState<boolean>(false);
  const [detailKontenId, setDetailKontenId] = useState<string | null>(null);

  useEffect(() => {
    const syncRouteAndSession = () => {
      const token = session.bacaToken();
      const savedRole = localStorage.getItem('bidan_user_role') as 'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN';
      setIsAuthenticated(Boolean(token));
      setUserName(localStorage.getItem('bidan_user_nama') || '');

      if (token && savedRole) {
        setActiveRole(savedRole);
      }

      const path = window.location.pathname;
      const edukasiMatch = path.match(/^\/edukasi\/([^/]+)\/?$/);
      if (edukasiMatch) {
        setDetailKontenId(decodeURIComponent(edukasiMatch[1] ?? ''));
        setCurrentView('home');
      } else if (path === '/login') {
        setDetailKontenId(null);
        if (token && savedRole) {
          setCurrentView('dashboard');
          window.history.replaceState({}, '', '/app/dashboard');
        } else {
          setCurrentView('login');
        }
      } else if (path === '/app' || path.startsWith('/app/')) {
        setDetailKontenId(null);
        if (token) {
          setCurrentView('dashboard');
        } else {
          setCurrentView('login');
        }
      } else {
        setDetailKontenId(null);
        setCurrentView('home');
      }
    };

    const handleUnauthorized = () => {
      setIsAuthenticated(false);
      setUserName('');
      setCurrentView('login');
    };

    syncRouteAndSession();
    window.addEventListener('popstate', syncRouteAndSession);
    window.addEventListener('bidan:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('popstate', syncRouteAndSession);
      window.removeEventListener('bidan:unauthorized', handleUnauthorized);
    };
  }, []);

  const handleLoginSuccess = (role: 'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN') => {
    setActiveRole(role);
    setIsAuthenticated(true);
    setUserName(localStorage.getItem('bidan_user_nama') || '');

    const rawIntent = sessionStorage.getItem(POST_LOGIN_INTENT_KEY);
    sessionStorage.removeItem(POST_LOGIN_INTENT_KEY);
    if (rawIntent === 'reservasi') {
      setAutoOpenBooking(true);
      setCurrentView('home');
      window.history.pushState({}, '', '/');
      return;
    }

    setCurrentView('dashboard');
    window.history.pushState({}, '', '/app/dashboard');
  };

  const handleRequireLoginForBooking = (layanan: LayananItem | null) => {
    sessionStorage.setItem(POST_LOGIN_INTENT_KEY, 'reservasi');
    setPendingBookingLayanan(layanan);
    setInitialLoginRole('pasien');
    setCurrentView('login');
    window.history.pushState({}, '', '/login');
  };

  const handleLogout = async () => {
    await session.logout();
    setIsAuthenticated(false);
    setUserName('');
    setCurrentView('home');
    window.history.pushState({}, '', '/');
  };

  const handleGoToDashboard = () => {
    const token = session.bacaToken();
    const savedRole = localStorage.getItem('bidan_user_role') as 'SUPERADMIN' | 'ADMIN_LOKAL' | 'DOKTER' | 'PASIEN';
    if (token) {
      if (savedRole) setActiveRole(savedRole);
      setIsAuthenticated(true);
      setCurrentView('dashboard');
      window.history.pushState({}, '', '/app/dashboard');
    } else {
      setCurrentView('login');
      window.history.pushState({}, '', '/login');
    }
  };

  const handleGoToLogin = (role: 'superadmin' | 'admin' | 'bidan' | 'pasien' = 'admin') => {
    if (session.bacaToken()) {
      handleGoToDashboard();
      return;
    }
    setInitialLoginRole(role);
    setCurrentView('login');
    window.history.pushState({}, '', '/login');
  };

  const handleGoToHome = () => {
    setIsAuthenticated(Boolean(session.bacaToken()));
    setCurrentView('home');
    window.history.pushState({}, '', '/');
  };

  const handleOpenKontenDetail = (id: string) => {
    setDetailKontenId(id);
    setCurrentView('home');
    window.history.pushState({}, '', `/edukasi/${encodeURIComponent(id)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromDetail = () => {
    setDetailKontenId(null);
    setCurrentView('home');
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <SmoothScrollProvider activeViewKey={currentView}>
      <div className="app-root">
        {currentView === 'home' && (
          <PublicHomePage
            onOpenLogin={handleGoToLogin}
            isAuthenticated={isAuthenticated}
            userName={userName}
            onGoToDashboard={handleGoToDashboard}
            onLogout={handleLogout}
            onRequireLoginForBooking={handleRequireLoginForBooking}
            autoOpenBooking={autoOpenBooking}
            initialSelectedLayanan={pendingBookingLayanan}
            onAutoOpenHandled={() => setAutoOpenBooking(false)}
            detailKontenId={detailKontenId}
            onOpenKontenDetail={handleOpenKontenDetail}
            onBackFromDetail={handleBackFromDetail}
          />
        )}

        {currentView === 'login' && (
          <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onBackToHome={handleGoToHome}
            initialRole={initialLoginRole}
          />
        )}

        {currentView === 'dashboard' && (
          <DashboardPage
            onLogout={handleLogout}
            onGoToHome={handleGoToHome}
            initialRole={activeRole}
          />
        )}
      </div>
    </SmoothScrollProvider>
  );
}

export default App;
