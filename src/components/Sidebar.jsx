
    import { useEffect, useState } from "react";
    import { NavLink, useNavigate } from "react-router-dom";
    import {
      LayoutDashboard,
      FileText,
      Users,
      CreditCard,
      Bell,
      UserRound,
      LogOut,
      X,
      Activity,
      History,
      ChevronDown,
    } from "lucide-react";
    import API from "../services/api";

    function Sidebar({ role, open = false, onClose = () => {} }) {
      const [companyLogo, setCompanyLogo] = useState("");
      const [loggingOut, setLoggingOut] = useState(false);
      const [activityOpen, setActivityOpen] = useState(false);

      const navigate = useNavigate();
      const SERVER_URL = import.meta.env.VITE_SERVER_URL;

      // FETCH CUSTOMER COMPANY LOGO
      useEffect(() => {
        if (role !== "customer") {
          setCompanyLogo("");
          return;
        }

        const fetchCompanyInfo = async () => {
          try {
            const res = await API.get("/users/profile");

            const user =
              res.data.data?.user ||
              res.data.data?.customer ||
              res.data.data ||
              res.data.user ||
              res.data.customer ||
              res.data;

            setCompanyLogo(user.companyLogo || "");
          } catch (error) {
            console.error("Company logo fetch error:", error);
          }
        };

        fetchCompanyInfo();
      }, [role]);

      const adminLinks = [
        { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
        { name: "Invoices", path: "/admin/invoices", icon: FileText },
        { name: "Customers", path: "/admin/customers", icon: Users },
        { name: "Payments", path: "/admin/payments", icon: CreditCard },
        { name: "Notifications", path: "/admin/notifications", icon: Bell },
      ];

      const activityLinks = [
        { name: "Admin Activity", path: "/admin/activity", icon: Activity },
        {
          name: "Customer Activity",
          path: "/admin/customer-activity",
          icon: History,
        },
      ];

      const customerLinks = [
        { name: "Dashboard", path: "/customer", icon: LayoutDashboard },
        { name: "My Invoices", path: "/customer/invoices", icon: FileText },
        { name: "Payment History", path: "/customer/payments", icon: CreditCard },
        { name: "My Profile", path: "/customer/profile", icon: UserRound },
        { name: "Notifications", path: "/customer/notifications", icon: Bell },
      ];

      const logoUrl = companyLogo
        ? companyLogo.startsWith("http")
          ? companyLogo
          : `${SERVER_URL}${companyLogo.startsWith("/") ? "" : "/"}${companyLogo}`
        : "";

      // LOGOUT
      const handleLogout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);

        try {
          await API.post("/auth/logout");
        } catch (error) {
          console.error("Logout activity logging failed:", error.message);
        } finally {
          localStorage.removeItem("token");
          onClose();
          navigate("/", { replace: true });
        }
      };

      // RENDER SIDEBAR LINK
      const renderLink = (link, extraClass = "") => {
        const Icon = link.icon;

        return (
          <NavLink
            key={link.path}
            to={link.path}
            onClick={onClose}
            className={extraClass}
            end={link.path === "/admin" || link.path === "/customer"}
          >
            <Icon
              size={19}
              strokeWidth={2}
              className={link.name === "Notifications" ? "notification-sidebar-icon" : ""}
            />
            <span>{link.name}</span>
          </NavLink>
        );
      };

      return (
        <aside className={`app-sidebar ${open ? "open" : ""}`}>
          <div className="sidebar-head">
            {role === "customer" && logoUrl ? (
              <div className="sidebar-company-brand">
                <img
                  src={logoUrl}
                  alt="Company Logo"
                  className="sidebar-company-logo"
                />
              </div>
            ) : (
              <h2>Invoice System</h2>
            )}

            <button
              type="button"
              className="sidebar-close"
              aria-label="Close menu"
              onClick={onClose}
            >
              <X size={19} />
            </button>
          </div>

          <nav>
            {role === "admin" ? (
              <>
                {adminLinks.map((link) => renderLink(link))}

                <button
                  type="button"
                  className="sidebar-section-toggle"
                  onClick={() => setActivityOpen((prev) => !prev)}
                  aria-expanded={activityOpen}
                >
                  <span>Activity Logs</span>
                  <ChevronDown
                    size={17}
                    className={
                      activityOpen ? "activity-arrow open" : "activity-arrow"
                    }
                  />
                </button>

                {activityOpen && (
                  <div className="sidebar-activity-links">
                    {activityLinks.map((link) =>
                      renderLink(link, "sidebar-activity-link")
                    )}
                  </div>
                )}

                {renderLink({
                  name: "My Profile",
                  path: "/admin/profile",
                  icon: UserRound,
                })}
              </>
            ) : (
              customerLinks.map((link) => renderLink(link))
            )}
          </nav>

          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <LogOut size={19} strokeWidth={1.8} />
            <span>{loggingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </aside>
      );
    }

    export default Sidebar;
