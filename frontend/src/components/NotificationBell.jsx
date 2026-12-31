import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellIcon } from './Icons';
import { useAuth } from '../context/AuthContext';
import { notificationsApi } from '../modules/notifications/notifications.api';

export function NotificationBell() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const isActiveUser = isAuthenticated && user?.accountStatus === 'active';

  const loadNotifications = useCallback(async () => {
    if (!isActiveUser) return;
    try {
      const res = await notificationsApi.getNotifications();
      setNotifications(res?.data?.notifications || []);
      setUnreadCount(res?.data?.unreadCount || 0);
    } catch {
      // Ignore transient polling failures
    }
  }, [isActiveUser]);

  useEffect(() => {
    if (!isActiveUser) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    loadNotifications();
  }, [isActiveUser, loadNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  if (!isActiveUser) return null;

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) loadNotifications();
  };

  const handleItemClick = async (item) => {
    if (!item.isRead) {
      try {
        await notificationsApi.markAsRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore
      }
    }
    setOpen(false);
    if (user?.role === 'tenant') navigate('/my-bookings');
    else if (user?.role === 'owner') navigate('/owner/bookings');
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="notification-bell-wrap" ref={containerRef}>
      <button
        type="button"
        className="icon-btn notification-trigger"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        onClick={handleToggle}
      >
        <BellIcon size={18} />
        {unreadCount > 0 && <span className="notif-count-badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notification-popover">
          <div className="notification-popover-head">
            <strong>Notifications</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                className="text-link clear-inline-btn"
                onClick={handleMarkAllRead}
              >
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="notification-empty">No notifications yet.</div>
          ) : (
            <div className="notification-list">
              {notifications.slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`notification-row ${item.isRead ? '' : 'notification-row--unread'}`}
                  onClick={() => handleItemClick(item)}
                >
                  <div className="notification-row-title">
                    <strong>{item.title}</strong>
                    {!item.isRead && <span className="unread-dot" />}
                  </div>
                  <p>{item.message}</p>
                  <small>{new Date(item.createdAt).toLocaleString()}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
