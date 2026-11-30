import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldCheck,
  ScanSearch,
  FileCheck2,
  Globe2,
  Mic,
  Users,
  MapPin,
  Shield,
  Bell,
  ScrollText,
  Settings,
  LogOut,
  Menu,
  X,
  FlaskConical,
  WifiOff,
  AlertOctagon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useNetworkStatus } from '../utils/offlineSafety';
import KavachLogo from '../components/KavachLogo';
import KavachAssistant from '../components/KavachAssistant';

const NAV_ITEMS = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Identity Protection', to: '/identity-protection', icon: ShieldCheck },
  { label: 'Image Scanner', to: '/image-scanner', icon: ScanSearch },
  { label: 'Consent Manager', to: '/consent-manager', icon: FileCheck2 },
  { label: 'Platform Monitoring', to: '/platform-monitoring', icon: Globe2 },
  { label: 'Voice SOS', to: '/voice-sos', icon: Mic, dangerHighlight: true },
  { label: 'Nearby Police Stations', to: '/nearby-police', icon: Shield },
  { label: 'Emergency Contacts', to: '/emergency-contacts', icon: Users },
  { label: 'Live Location', to: '/live-location', icon: MapPin },
  { label: 'Notifications', to: '/notifications', icon: Bell, showBadge: true },
  { label: 'Security Logs', to: '/security-logs', icon: ScrollText },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, logout, toggleDemoMode } = useAuth();
  const { unreadCount, latestNotification, clearLatestNotification } = useSocket();
  const { isOnline } = useNetworkStatus();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [togglingDemo, setTogglingDemo] = useState(false);
  const [micPerm, setMicPerm] = useState('prompt');
  const [geoPerm, setGeoPerm] = useState('prompt');
  const navigate = useNavigate();

  useEffect(() => {
    if (navigator.permissions?.query) {
      navigator.permissions.query({ name: 'microphone' }).then((r) => setMicPerm(r.state)).catch(() => null);
      navigator.permissions.query({ name: 'geolocation' }).then((r) => setGeoPerm(r.state)).catch(() => null);
    }
  }, []);

  const demoMode = Boolean(user?.preferences?.demoMode);
  const displayName =
    !user?.name || user.name === 'Demo Verifier' ? 'KAVACH Guardian' : user.name;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDemoToggle = async () => {
    if (togglingDemo) return;
    setTogglingDemo(true);
    try {
      await toggleDemoMode(!demoMode);
    } finally {
      setTogglingDemo(false);
    }
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const renderNavLinks = (onItemClick) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onItemClick}
            className={({ isActive }) =>
              `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? item.dangerHighlight
                    ? 'bg-[#FF4757]/15 text-[#FF4757] border border-[#FF4757]/35 shadow-[0_0_16px_rgba(255,71,87,0.12)]'
                    : 'bg-[#00E5A8]/12 text-[#00E5A8] border border-[#00E5A8]/30 shadow-[0_0_16px_rgba(0,229,168,0.1)]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 border border-transparent'
              }`
            }
          >
            <div className="flex items-center gap-3">
              <Icon className={`w-4 h-4 ${item.dangerHighlight ? 'text-[#FF4757]' : ''}`} />
              <span>{item.label}</span>
            </div>
            {item.showBadge && unreadCount > 0 && (
              <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-[#00E5A8] text-[#080D19]">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#080D19] text-[#F8FAFC] flex cyber-grid-bg">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#101827]/95 backdrop-blur-xl border-r border-white/10 z-30">
        <div className="h-16 px-5 flex items-center border-b border-white/10">
          <Link to="/">
            <KavachLogo size="md" showTagline />
          </Link>
        </div>

        {renderNavLinks(() => {})}

        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#94A3B8] hover:text-[#FF4757] hover:bg-[#FF4757]/10 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#101827] border-r border-white/10 flex flex-col h-full z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <KavachLogo size="sm" />
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(() => setDrawerOpen(false))}
            <div className="p-3 border-t border-white/10">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#94A3B8] hover:text-[#FF4757] hover:bg-[#FF4757]/10 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 min-h-16 bg-[#080D19]/90 backdrop-blur-xl border-b border-white/10 px-3.5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#141F32] border border-white/10 text-[#F8FAFC] shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-semibold text-[#F8FAFC] leading-snug whitespace-normal">
                Welcome back, <span className="text-[#00E5A8]">{displayName}</span>
              </h1>
              <p className="text-[11px] text-[#94A3B8] hidden sm:block">{formattedDate}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 ml-auto shrink-0">
            {/* Offline Status Pill */}
            {!isOnline && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#FF4757]/15 border border-[#FF4757]/40 text-[11px] font-bold text-[#FF4757] whitespace-nowrap">
                <WifiOff className="w-3 h-3" /> OFFLINE
              </span>
            )}

            {/* Quick Mic & GPS Indicators */}
            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#141F32] border border-white/10 text-[11px] whitespace-nowrap">
              <Mic className={`w-3 h-3 ${micPerm === 'granted' ? 'text-[#00E5A8]' : 'text-[#64748B]'}`} />
              <span className="text-[#94A3B8]">Mic</span>
              <span className="text-white/20">|</span>
              <MapPin className={`w-3 h-3 ${geoPerm === 'granted' ? 'text-[#00E5A8]' : 'text-[#64748B]'}`} />
              <span className="text-[#94A3B8]">GPS</span>
            </div>

            {/* Quick 1-Tap SOS Button in Header */}
            <Link
              to="/voice-sos"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FF4757] text-white text-xs font-extrabold shadow-[0_0_16px_rgba(255,71,87,0.4)] hover:opacity-95 transition whitespace-nowrap"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>SOS</span>
            </Link>

            {/* Compact KAVACH Preview Badge */}
            <button
              onClick={handleDemoToggle}
              disabled={togglingDemo}
              title="Toggle clearly-labeled KAVACH Preview Sample Data"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap ${
                demoMode
                  ? 'bg-[#FFB020]/15 border-[#FFB020]/50 text-[#FFB020] shadow-[0_0_12px_rgba(255,176,32,0.18)]'
                  : 'bg-[#141F32] border-white/10 text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <FlaskConical className="w-3 h-3 shrink-0" />
              <span>{demoMode ? 'Preview: ON' : 'KAVACH Preview'}</span>
            </button>

            {/* Notifications Bell */}
            <Link
              to="/notifications"
              className="relative p-2 rounded-xl bg-[#141F32] border border-white/10 text-[#94A3B8] hover:text-[#00E5A8] hover:border-[#00E5A8]/40 transition shrink-0"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF4757] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            {/* User Profile Pill */}
            <Link
              to="/settings"
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#141F32] border border-[#00E5A8]/25 hover:border-[#00E5A8]/60 transition shrink-0"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#00E5A8]/25 to-[#00B8FF]/25 border border-[#00E5A8]/60 text-[#00E5A8] flex items-center justify-center overflow-hidden shadow-[0_0_10px_rgba(0,229,168,0.25)] shrink-0">
                {user?.profileImage ? (
                  <img src={user.profileImage} alt={displayName} className="w-full h-full object-cover" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#00E5A8]" />
                )}
              </div>
              <span className="text-xs font-medium text-[#F8FAFC] hidden md:inline whitespace-nowrap">
                {displayName}
              </span>
            </Link>
          </div>
        </header>

        {/* Visible KAVACH Preview Warning Strip */}
        {demoMode && (
          <div className="bg-[#FFB020]/10 border-b border-[#FFB020]/30 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FFB020]">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 shrink-0" />
              <span>
                <strong>KAVACH PREVIEW ACTIVE:</strong> Sample image matches, consent requests, and simulated SOS workflows are clearly tagged <code className="px-1 py-0.5 rounded bg-[#FFB020]/15">SAMPLE DATA</code> and separated from verified detections.
              </span>
            </div>
            <button
              onClick={handleDemoToggle}
              className="underline hover:text-white font-medium cursor-pointer"
            >
              Exit KAVACH Preview
            </button>
          </div>
        )}

        {/* Live Socket Notification Toast */}
        {latestNotification && (
          <div className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-xl bg-[#141F32] border border-[#00E5A8]/40 shadow-[0_0_24px_rgba(0,229,168,0.18)] flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Bell className="w-4 h-4 text-[#00E5A8] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#00E5A8]">{latestNotification.category}</p>
                <p className="text-sm font-medium text-[#F8FAFC]">{latestNotification.title}</p>
                <p className="text-xs text-[#94A3B8]">{latestNotification.message}</p>
              </div>
            </div>
            <button
              onClick={clearLatestNotification}
              className="text-[#94A3B8] hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active Page Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile-First Bottom Navigation with 1-Tap Pulsing SOS */}
      <div className="lg:hidden">
        <nav
          aria-label="Mobile Quick Navigation"
          className="fixed bottom-0 inset-x-0 z-40 h-[68px] bg-[#080D19]/95 backdrop-blur-xl border-t border-white/10 px-1.5 grid grid-cols-5 items-center"
        >
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium ${
              isActive ? 'text-[#00E5A8]' : 'text-[#94A3B8]'
            }`
          }
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Home</span>
        </NavLink>

        <NavLink
          to="/nearby-police"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium ${
              isActive ? 'text-[#00B8FF]' : 'text-[#94A3B8]'
            }`
          }
        >
          <Shield className="w-4 h-4" />
          <span>Police</span>
        </NavLink>

        <Link
          to="/voice-sos"
          aria-label="Activate Emergency SOS"
          className="relative flex flex-col items-center justify-center -mt-5 mx-auto"
        >
          <span className="relative flex items-center justify-center">
            <span className="absolute w-14 h-14 rounded-full bg-[#FF4757]/35 animate-ping" />
            <span className="relative w-13 h-13 rounded-full bg-gradient-to-br from-[#FF4757] to-[#b91c1c] text-white flex items-center justify-center shadow-[0_0_24px_rgba(255,71,87,0.65)] border-2 border-[#080D19]">
              <AlertOctagon className="w-5 h-5" />
            </span>
          </span>
          <span className="text-[10px] font-extrabold tracking-wider text-[#FF4757] mt-0.5">SOS</span>
        </Link>

        <NavLink
          to="/live-location"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium ${
              isActive ? 'text-[#FFB020]' : 'text-[#94A3B8]'
            }`
          }
        >
          <MapPin className="w-4 h-4" />
          <span>Location</span>
        </NavLink>

        <NavLink
          to="/emergency-contacts"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium ${
              isActive ? 'text-[#00E5A8]' : 'text-[#94A3B8]'
            }`
          }
        >
          <Users className="w-4 h-4" />
          <span>Contacts</span>
        </NavLink>
        </nav>
      </div>

      {/* Floating KAVACH AI Assistant (positioned above mobile/tablet bottom nav when < lg) */}
      <div className="hidden lg:block">
        <KavachAssistant />
      </div>
    </div>
  );
}
