import React from 'react';
import { useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import { EmergencyProvider } from './context/EmergencyContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { ToastContainer } from './components/common/ToastContainer';
import { ScrollToTop } from './components/common/ScrollToTop';
import { AppRoutes } from './routes/AppRoutes';

const AppContent = () => {
  const location = useLocation();

  // Check if current route is a dedicated dashboard layout
  const isDashboardRoute = [
    '/hospital',
    '/doctor',
    '/ambulance',
    '/admin',
    '/user'
  ].some((prefix) => location.pathname.startsWith(prefix));

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans antialiased selection:bg-primary-500 selection:text-white w-full max-w-full overflow-x-hidden">
      {/* Route-Change Scroll Restoration */}
      <ScrollToTop />

      {/* Toast Notification Layer */}
      <ToastContainer />

      {/* Top Navbar rendered on public and informational pages */}
      {!isDashboardRoute && <Navbar />}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        <AppRoutes />
      </main>

      {/* Comprehensive Footer rendered on public and informational pages */}
      {!isDashboardRoute && <Footer />}
    </div>
  );
};

export const App = () => {
  return (
    <AuthProvider>
      <SocketProvider>
        <NotificationProvider>
          <EmergencyProvider>
            <AppContent />
          </EmergencyProvider>
        </NotificationProvider>
      </SocketProvider>
    </AuthProvider>
  );
};

export default App;
