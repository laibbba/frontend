
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  RefreshCw,
  CheckCheck,
  FileText,
  CreditCard,
  ReceiptText,
  Trash2,
  Inbox,
  Check,
  BellRing,
} from "lucide-react";

import Header from "../components/Header";
import API from "../services/api";
import { requestFirebaseToken } from "../firebase/firebaseMessaging";

function Notifications({ role }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [browserPermission, setBrowserPermission] = useState(
    () =>
      typeof Notification !== "undefined"
        ? Notification.permission
        : "unsupported"
  );

  const [enablingNotifications, setEnablingNotifications] = useState(false);
  const [firebaseEnabled, setFirebaseEnabled] = useState(false);

  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      const response = await API.get("/notifications");

      if (response.data.success) {
        setNotifications(response.data.data || []);
        setUnreadCount(response.data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error.message);
    } finally {
      setLoading(false);
    }
  };

  // If permission was already granted, register/save token again.
  useEffect(() => {
    fetchNotifications();

    const setupExistingPermission = async () => {
      if (
        typeof Notification !== "undefined" &&
        Notification.permission === "granted"
      ) {
        const token = await requestFirebaseToken();

        if (token) {
          setFirebaseEnabled(true);
        }
      }
    };

    setupExistingPermission();
  }, []);

  // Enable browser notifications after user's click
  const enableBrowserNotifications = async () => {
    try {
      setEnablingNotifications(true);

      const token = await requestFirebaseToken();

      if (typeof Notification !== "undefined") {
        setBrowserPermission(Notification.permission);
      }

      if (token) {
        setFirebaseEnabled(true);
      } else {
        setFirebaseEnabled(false);
      }
    } catch (error) {
      console.error("Could not enable browser notifications:", error);
    } finally {
      setEnablingNotifications(false);
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.patch("/notifications/read-all");
      await fetchNotifications();
    } catch (error) {
      console.error(error.message);
    }
  };

  const markAsRead = async (id) => {
    try {
      await API.patch(`/notifications/${id}/read`);
      await fetchNotifications();
    } catch (error) {
      console.error(error.message);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await API.delete(`/notifications/${id}`);
      await fetchNotifications();
    } catch (error) {
      console.error(error.message);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markAsRead(notification._id);
    }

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
        return FileText;
      case "Payment":
        return CreditCard;
      case "PaymentProof":
        return ReceiptText;
      default:
        return Bell;
    }
  };

  const getNotificationTypeLabel = (type) => {
    switch (type) {
      case "Invoice":
        return "Invoice";
      case "Payment":
        return "Payment";
      case "PaymentProof":
        return "Payment Proof";
      default:
        return "Update";
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <main className="admin-main notifications-page">
      <Header
        title="Notifications"
        subtitle="Stay updated with your latest activity."
      />

      <section className="notifications-container">

        {/* BROWSER PUSH NOTIFICATIONS */}
        <div className="browser-notification-card">
          <div className="browser-notification-info">
            <div className="browser-notification-icon">
              <BellRing size={22} />
            </div>

            <div>
              <h3>Browser Notifications</h3>

              <p>
                Receive invoice and payment updates directly on your device.
              </p>

              {firebaseEnabled ? (
                <span className="browser-notification-status enabled">
                  Notifications are enabled
                </span>
              ) : browserPermission === "denied" ? (
                <span className="browser-notification-status denied">
                  Notifications are blocked in browser settings.
                </span>
              ) : browserPermission === "unsupported" ? (
                <span className="browser-notification-status denied">
                  This browser does not support push notifications.
                </span>
              ) : (
                <span className="browser-notification-status">
                  Browser notifications are not enabled yet.
                </span>
              )}
            </div>
          </div>

          {firebaseEnabled ? (
            <button
              type="button"
              className="browser-notification-enable enabled"
              disabled
            >
              <Check size={16} />
              Enabled
            </button>
          ) : (
            <button
              type="button"
              className="browser-notification-enable"
              onClick={enableBrowserNotifications}
              disabled={
                enablingNotifications ||
                browserPermission === "denied" ||
                browserPermission === "unsupported"
              }
            >
              {enablingNotifications ? (
                <>
                  <RefreshCw size={16} />
                  Enabling...
                </>
              ) : (
                <>
                  <BellRing size={16} />
                  Enable Notifications
                </>
              )}
            </button>
          )}
        </div>

        <div className="notifications-toolbar">
          <div className="notifications-heading">
            <div className="notifications-heading-icon">
              <Bell size={21} />
            </div>

            <div>
              <h2>All Notifications</h2>
              <p>Manage your account updates and activities</p>
            </div>
          </div>

          <div className="notifications-toolbar-actions">
            <span className="notification-total">
              {notifications.length} Total
            </span>

            <button
              type="button"
              className="notification-refresh-btn"
              onClick={fetchNotifications}
              title="Refresh notifications"
            >
              <RefreshCw size={15} />
              Refresh
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                className="notification-mark-all-btn"
                onClick={markAllAsRead}
              >
                <CheckCheck size={15} />
                Mark all as read
              </button>
            )}
          </div>
        </div>

        <div className="notifications-summary">
          <div className="notification-summary-card">
            <span className="summary-icon total-icon">
              <Bell size={19} />
            </span>
            <div>
              <strong>{notifications.length}</strong>
              <span>Total Notifications</span>
            </div>
          </div>

          <div className="notification-summary-card">
            <span className="summary-icon unread-icon">
              <Inbox size={19} />
            </span>
            <div>
              <strong>{unreadCount}</strong>
              <span>Unread Notifications</span>
            </div>
          </div>

          <div className="notification-summary-card">
            <span className="summary-icon read-icon">
              <Check size={19} />
            </span>
            <div>
              <strong>{notifications.length - unreadCount}</strong>
              <span>Read Notifications</span>
            </div>
          </div>
        </div>

        <div className="notifications-list-container">
          <div className="notifications-list-heading">
            <h3>Recent Activity</h3>
            <span>Latest updates from your account</span>
          </div>

          {loading ? (
            <div className="notifications-page-empty">
              <RefreshCw size={28} className="notification-loading-icon" />
              <p>Loading notifications...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="notifications-page-empty">
              <div className="notification-empty-icon">
                <Bell size={30} />
              </div>

              <h3>You're all caught up!</h3>
              <p>
                You don't have any notifications right now.
                New updates will appear here.
              </p>
            </div>
          ) : (
            <div className="notifications-page-list">
              {notifications.map((notification) => {
                const Icon = getNotificationIcon(notification.type);

                return (
                  <div
                    key={notification._id}
                    className={`notifications-page-item ${
                      notification.isRead ? "read" : "unread"
                    }`}
                  >
                    <button
                      type="button"
                      className="notifications-page-content"
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <span className="notifications-page-icon">
                        <Icon size={20} />
                      </span>

                      <span className="notifications-page-text">
                        <span className="notifications-page-title-row">
                          <strong>{notification.title}</strong>
                          {!notification.isRead && (
                            <span className="notification-unread-dot" />
                          )}
                        </span>

                        <span>{notification.message}</span>

                        <span className="notifications-page-meta">
                          <span className="notification-type-badge">
                            {getNotificationTypeLabel(notification.type)}
                          </span>
                          <small>{formatDate(notification.createdAt)}</small>
                        </span>
                      </span>
                    </button>

                    <div className="notifications-page-actions">
                      {!notification.isRead && (
                        <button
                          type="button"
                          title="Mark as read"
                          onClick={() => markAsRead(notification._id)}
                        >
                          <Check size={16} />
                          <span>Mark read</span>
                        </button>
                      )}

                      <button
                        type="button"
                        className="notifications-page-delete"
                        title="Delete notification"
                        aria-label="Delete notification"
                        onClick={() => deleteNotification(notification._id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </section>
    </main>
  );
}

export default Notifications;
