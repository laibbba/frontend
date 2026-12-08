
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LockKeyhole, ShieldAlert } from "lucide-react";

const readStoredAuth = () => {
  const token = localStorage.getItem("token");

  let user;

  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  return { token, user };
};

function AuthGuard({ role, children }) {
  const [auth, setAuth] = useState(readStoredAuth);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    const handleUnauthorized = () => {
      setSessionExpired(true);
      setAuth(readStoredAuth());
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

  if (!auth.token) {
    return (
      <div className="auth-guard-page">
        <div className="auth-guard-card">
          <div className="auth-guard-icon" aria-hidden="true">
            <LockKeyhole size={26} strokeWidth={1.8} />
          </div>

          <h1 className="auth-guard-title">
            {sessionExpired
              ? "Your session has expired"
              : "Please sign in to continue"}
          </h1>

          <p className="auth-guard-text">
            {sessionExpired
              ? "For your security, please sign in again to continue."
              : "You need to sign in before you can access this page."}
          </p>

          <Link to="/" className="auth-guard-btn">
            {sessionExpired ? "Sign in again" : "Go to Login"}
          </Link>
        </div>
      </div>
    );
  }

  const userRole = auth.user?.role?.toLowerCase();

  if (role && userRole && userRole !== role) {
    const ownDashboard = userRole === "admin" ? "/admin" : "/customer";

    return (
      <div className="auth-guard-page">
        <div className="auth-guard-card">
          <div className="auth-guard-icon" aria-hidden="true">
            <ShieldAlert size={26} strokeWidth={1.8} />
          </div>

          <h1 className="auth-guard-title">Access restricted</h1>

          <p className="auth-guard-text">
            Your account doesn't have permission to view this page. Please
            sign in with the correct account to continue.
          </p>

          <Link to={ownDashboard} className="auth-guard-btn">
            Go to my dashboard
          </Link>

          <Link to="/" className="auth-guard-link">
            Sign in with a different account
          </Link>
        </div>
      </div>
    );
  }

  return children;
}

export default AuthGuard;
