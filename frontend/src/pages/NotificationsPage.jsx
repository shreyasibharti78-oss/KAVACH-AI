import { useState, useEffect, useCallback } from 'react';
import { Bell, CheckCheck, Trash2, Check } from 'lucide-react';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  'All',
  'Image Match Detected',
  'New Permission Request',
  'Permission Revoked',
  'Image Scan Completed',
  'SOS Activated',
  'Emergency Alert Delivery Status',
  'Location Sharing Started',
];

export default function NotificationsPage() {
  const { user } = useAuth();
  const { socket, setUnreadCount, refreshUnreadCount } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [category, setCategory] = useState('All');

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications', {
        params: category !== 'All' ? { category } : {},
      });
      setNotifications(data.data.notifications || []);
      setUnreadCount(data.data.unreadCount || 0);
    } catch {
      // handled
    }
  }, [category, setUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, user?.preferences?.demoMode]);

  useEffect(() => {
    if (!socket) return;
    const onNew = () => loadNotifications();
    socket.on('notification:new', onNew);
    return () => socket.off('notification:new', onNew);
  }, [socket, loadNotifications]);

  const markRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    loadNotifications();
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    loadNotifications();
    refreshUnreadCount();
  };

  const clearAll = async () => {
    await api.delete('/notifications/clear');
    setNotifications([]);
    setUnreadCount(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="w-6 h-6 text-[#00B8FF]" />
            <span>Notification Center</span>
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Real-time security alerts, consent events, and emergency delivery statuses.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141F32] border border-white/10 text-xs font-medium hover:border-[#00E5A8]/40 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-[#00E5A8]" /> Mark All Read
          </button>
          <button
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF4757]/10 border border-[#FF4757]/30 text-xs font-medium text-[#FF4757] hover:bg-[#FF4757]/20 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> Clear All
          </button>
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
              category === c
                ? 'bg-[#00B8FF]/15 border-[#00B8FF] text-[#00B8FF]'
                : 'bg-[#141F32] border-white/10 text-[#94A3B8] hover:text-white'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* List */}
      {notifications.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
          No notifications in this category.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`glass-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-start justify-between gap-4 border ${
                n.isRead ? 'border-white/5 opacity-75' : 'border-[#00E5A8]/40'
              }`}
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#00E5A8]" />}
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#00B8FF]">
                    {n.category}
                  </span>
                  {n.isDemo && (
                    <span className="px-1.5 py-0.5 rounded bg-[#FFB020]/20 text-[#FFB020] text-[10px] font-bold">
                      SAMPLE DATA
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-semibold">{n.title}</h3>
                <p className="text-xs sm:text-sm text-[#CBD5E1]">{n.message}</p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-[#64748B]">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
                {!n.isRead && (
                  <button
                    onClick={() => markRead(n._id)}
                    className="p-2 rounded-xl bg-[#00E5A8]/15 text-[#00E5A8] hover:bg-[#00E5A8]/25 cursor-pointer"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
