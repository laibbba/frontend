
import { Menu, Sun, MoonStar, Bell } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import useResponsiveTables from "../hooks/useResponsiveTables";
import API from "../services/api";

function DashboardLayout({ role }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notificationRef = useRef(null);

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark"
  );

  const { pathname } = useLocation();
  const navigate = useNavigate();

  useResponsiveTables();

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      darkMode ? "dark" : "light"
    );

    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    setMenuOpen(false);
    setNotificationsOpen(false);
  }, [pathname]);

  // Close notification panel when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!event.target.closest(".notification-wrapper")) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";

    const onKey = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setNotificationsOpen(false);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const fetchNotifications = async () => {
    try {
      const response = await API.get("/notifications");

      if (response.data.success) {
        setNotifications(response.data.data || []);
        setUnreadCount(response.data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error.message);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    setDarkMode((prev) => !prev);
  };

  const markAsRead = async (notificationId) => {
    try {
      await API.patch(`/notifications/${notificationId}/read`);
      await fetchNotifications();
    } catch (error) {
      console.error("Failed to mark notification as read:", error.message);
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.patch("/notifications/read-all");
      await fetchNotifications();
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error.message);
    }
  };

  const deleteNotification = async (notificationId) => {
    try {
      await API.delete(`/notifications/${notificationId}`);
      await fetchNotifications();
    } catch (error) {
      console.error("Failed to delete notification:", error.message);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markAsRead(notification._id);
    }

    setNotificationsOpen(false);

    if (notification.type === "Invoice") {
      navigate(role === "admin" ? "/admin/invoices" : "/customer/invoices");
    } else if (
      notification.type === "Payment" ||
      notification.type === "PaymentProof"
    ) {
      navigate(role === "admin" ? "/admin/payments" : "/customer/payments");
    } else {
      navigate(role === "admin" ? "/admin" : "/customer");
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case "Invoice":
        return "📄";
      case "Payment":
        return "💰";
      case "PaymentProof":
        return "🧾";
      default:
        return "🔔";
    }
  };

  const formatNotificationDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-PK", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const openAllNotifications = () => {
    setNotificationsOpen(false);
    navigate(
      role === "admin"
        ? "/admin/notifications"
        : "/customer/notifications"
    );
  };

  const NotificationBell = () => (
    <div className="notification-wrapper" ref={notificationRef}>
      <button
        type="button"
        className="notification-bell"
        aria-label={`Notifications ${
          unreadCount > 0 ? `(${unreadCount} unread)` : ""
        }`}
        aria-expanded={notificationsOpen}
        onClick={() => {
          setNotificationsOpen((prev) => !prev);
          fetchNotifications();
        }}
      >
        <Bell
          size={21}
          strokeWidth={1.8}
          className="notification-bell-icon"
        />

        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {notificationsOpen && (
        <div className="notification-panel">
          <div className="notification-panel-header">
            <div>
              <h3>Notifications</h3>
              <span>{unreadCount} unread</span>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                className="mark-all-read"
                onClick={markAllAsRead}
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="notification-list">
            {notifications.length === 0 ? (
              <div className="notification-empty">
                <span>🔔</span>
                <p>No notifications yet</p>
              </div>
            ) : (
              notifications.slice(0, 5).map((notification) => (
                <div
                  key={notification._id}
                  className={`notification-item ${
                    notification.isRead ? "read" : "unread"
                  }`}
                >
                  <button
                    type="button"
                    className="notification-content"
                    onClick={() =>
                      handleNotificationClick(notification)
                    }
                  >
                    <span className="notification-icon">
                      {getNotificationIcon(notification.type)}
                    </span>

                    <span className="notification-text">
                      <strong>{notification.title}</strong>
                      <span>{notification.message}</span>
                      <small>
                        {formatNotificationDate(notification.createdAt)}
                      </small>
                    </span>

                    {!notification.isRead && (
                      <span className="notification-unread-dot" />
                    )}
                  </button>

                  <button
                    type="button"
                    className="notification-delete"
                    title="Delete notification"
                    aria-label="Delete notification"
                    onClick={() =>
                      deleteNotification(notification._id)
                    }
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="notification-panel-footer">
            <button type="button" onClick={openAllNotifications}>
              View All Notifications →
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="admin-dashboard">
      <header className="mobile-topbar topbar-bg">
        <div className="mobile-topbar-left">
          <button
            type="button"
            className="menu-toggle"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={21} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <span className="mobile-topbar-title">Invoice System</span>

        <div className="mobile-topbar-right">
          <NotificationBell />

          <button
            type="button"
            className="theme-toggle mobile-theme-toggle"
            onClick={toggleTheme}
            aria-label={
              darkMode ? "Switch to light mode" : "Switch to dark mode"
            }
            title={darkMode ? "Light Mode" : "Dark Mode"}
          >
            {darkMode ? (
              <Sun size={19} />
            ) : (
              <MoonStar size={19} />
            )}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <Sidebar
        role={role}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="desktop-theme-toggle">
        <NotificationBell />

        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={
            darkMode ? "Switch to light mode" : "Switch to dark mode"
          }
          title={darkMode ? "Light Mode" : "Dark Mode"}
        >
          {darkMode ? (
            <Sun size={19} />
          ) : (
            <MoonStar size={19} />
          )}
        </button>
      </div>

      <Outlet />
    </div>
  );
}

export default DashboardLayout;
