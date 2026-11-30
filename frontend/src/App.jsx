import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import IdentityProtectionPage from './pages/IdentityProtectionPage';
import ImageScannerPage from './pages/ImageScannerPage';
import ConsentManagerPage from './pages/ConsentManagerPage';
import PlatformMonitoringPage from './pages/PlatformMonitoringPage';
import VoiceSOSPage from './pages/VoiceSOSPage';
import EmergencyContactsPage from './pages/EmergencyContactsPage';
import LiveLocationPage from './pages/LiveLocationPage';
import NearbyPolicePage from './pages/NearbyPolicePage';
import NotificationsPage from './pages/NotificationsPage';
import SecurityLogsPage from './pages/SecurityLogsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected Application Routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/identity-protection" element={<IdentityProtectionPage />} />
                <Route path="/image-scanner" element={<ImageScannerPage />} />
                <Route path="/consent-manager" element={<ConsentManagerPage />} />
                <Route path="/platform-monitoring" element={<PlatformMonitoringPage />} />
                <Route path="/voice-sos" element={<VoiceSOSPage />} />
                <Route path="/emergency-contacts" element={<EmergencyContactsPage />} />
                <Route path="/live-location" element={<LiveLocationPage />} />
                <Route path="/nearby-police" element={<NearbyPolicePage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/security-logs" element={<SecurityLogsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}
