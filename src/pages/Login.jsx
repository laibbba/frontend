
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
  Eye,
  EyeOff,
  Mail,
  Lock,
} from "lucide-react";

import API from "../services/api";

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [companyLogo, setCompanyLogo] = useState("");

  const navigate = useNavigate();
  const SERVER_URL = import.meta.env.VITE_SERVER_URL;

  const getLogoUrl = (logoPath) => {
    if (!logoPath) return "";

    if (logoPath.startsWith("http")) {
      return logoPath;
    }

    return `${SERVER_URL}${logoPath.startsWith("/") ? "" : "/"}${logoPath}`;
  };

  useEffect(() => {
    const normalizedEmail = email.trim().toLowerCase();

    setCompanyLogo("");

    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return;
    }

    let isActive = true;

    const timer = setTimeout(async () => {
      try {
        const response = await API.get("/users/customer-logo", {
          params: { email: normalizedEmail },
        });

        if (!isActive) return;

        setCompanyLogo(
          getLogoUrl(response.data.companyLogo || "")
        );
      } catch (err) {
        if (!isActive) return;

        console.error("Company logo fetch failed:", err);
        setCompanyLogo("");
      }
    }, 400);

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [email]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await API.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      const { token, role, name, id } = response.data.data;

      localStorage.removeItem("companyLogo");
      localStorage.setItem("token", token);

      localStorage.setItem(
        "user",
        JSON.stringify({
          id,
          name,
          email: email.trim().toLowerCase(),
          role,
        })
      );

      if (role.toLowerCase() === "admin") {
        navigate("/admin");
      } else {
        navigate("/customer");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lgn">
      <section className="lgn-formside">
        <div className="lgn-formwrap">
          {companyLogo && (
            <div className="lgn-logo">
              <img src={companyLogo} alt="Company Logo" />
            </div>
          )}

          <h2>Welcome back</h2>

          <p className="lgn-sub">
            Sign in to access your account.
          </p>

          <form onSubmit={handleLogin}>
            <label className="lgn-label" htmlFor="login-email">
              Email address
            </label>

            <div className="lgn-field">
              <span className="lgn-field-icon">
                <Mail size={20} aria-hidden="true" />
              </span>

              <input
                id="login-email"
                className="lgn-input"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <label className="lgn-label" htmlFor="login-password">
              Password
            </label>

            <div className="lgn-field">
              <span className="lgn-field-icon">
                <Lock size={20} aria-hidden="true" />
              </span>

              <input
                id="login-password"
                className="lgn-input"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />

              <button
                type="button"
                className="lgn-eye"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                {showPassword ? (
                  <EyeOff size={20} aria-hidden="true" />
                ) : (
                  <Eye size={20} aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="lgn-row">
              <label className="lgn-check">
                <input type="checkbox" defaultChecked />
                Remember me
              </label>

              <Link to="/forgot-password" className="lgn-link">
                Forgot password?
              </Link>
            </div>

            {error && <p className="lgn-error">{error}</p>}

            <button
              type="submit"
              className="lgn-submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="lgn-foot">
            © 2026 Growmify. All rights reserved.
          </p>
        </div>
      </section>
    </div>
  );
}

export default Login;
