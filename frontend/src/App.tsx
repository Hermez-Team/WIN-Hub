import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PageTransition } from './components/motion/PageTransition';
import { MemberLayout } from './components/layout/MemberLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { BookingPage } from './pages/BookingPage';
import { EventsPage } from './pages/EventsPage';
import { MemberDashboardPage } from './pages/MemberDashboardPage';
import { SpecialIdPage } from './pages/SpecialIdPage';
import { PaymentResultPage } from './pages/PaymentResultPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminCheckInPage } from './pages/AdminCheckInPage';
import { AdminInventoryPage } from './pages/AdminInventoryPage';
import { AdminBookingsPage } from './pages/AdminBookingsPage';
import { AdminEventsPage } from './pages/AdminEventsPage';
import { AdminMembersPage } from './pages/AdminMembersPage';
import { AdminSpacesPage } from './pages/AdminSpacesPage';
import { AdminSubscriptionsPage } from './pages/AdminSubscriptionsPage';
import { AdminCmsPage } from './pages/AdminCmsPage';

const ScrollToTop: React.FC = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      setTimeout(() => {
        document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);
  return null;
};

/**
 * Shared layout shell for member routes AND hybrid /booking, /events routes.
 * - Authenticated users stay inside the persistent MemberLayout (sidebar never disappears or flashes).
 * - Guests browsing /booking or /events render inside the public Navbar + Footer shell.
 */
const MemberOrPublicLayout: React.FC = () => {
  const { user } = useAuth();
  if (user) {
    return <MemberLayout />;
  }
  return <Outlet />;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<PageTransition><LandingPage /></PageTransition>} />
      <Route path="/auth" element={<PageTransition><AuthPage /></PageTransition>} />

      {/* Persistent Member / Hybrid Shell */}
      <Route element={<MemberOrPublicLayout />}>
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route
          path="/member"
          element={
            <ProtectedRoute allowedRoles={['MEMBER', 'STAFF', 'ADMIN']}>
              <MemberDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/member/special-id"
          element={
            <ProtectedRoute allowedRoles={['MEMBER', 'STAFF', 'ADMIN']}>
              <SpecialIdPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/result"
          element={
            <ProtectedRoute allowedRoles={['MEMBER', 'STAFF', 'ADMIN']}>
              <PaymentResultPage />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Persistent Admin & Staff Shell */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="check-in" element={<AdminCheckInPage />} />
        <Route path="inventory" element={<AdminInventoryPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
        <Route path="events" element={<AdminEventsPage />} />
        <Route path="spaces" element={<AdminSpacesPage />} />
        <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
        <Route path="cms" element={<AdminCmsPage />} />
        <Route
          path="members"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminMembersPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <ScrollToTop />
              <AppRoutes />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
