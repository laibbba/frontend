
import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft } from "lucide-react";
import API from "../services/api";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await API.post("/auth/forgot-password", {
        email: email.trim().toLowerCase(),
      });

      setMessage(response.data.message);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to process request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fp-page">
      <div className="fp-card">
        <div className="fp-badge" aria-hidden="true">
          <Mail size={24} />
        </div>

        <h1 className="fp-title">Forgot password?</h1>
        <p className="fp-subtitle">
          Enter your registered email address and we&apos;ll send you a link to reset your password.
        </p>

        <form onSubmit={handleSubmit} className="fp-form">
          <label className="lgn-label" htmlFor="forgot-email">
            Email address
          </label>

          <div className="lgn-field">
            <span className="lgn-field-icon">
              <Mail size={19} />
            </span>

            <input
              id="forgot-email"
              className="lgn-input"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {message && <p className="lgn-success">{message}</p>}
          {error && <p className="lgn-error">{error}</p>}

          <button
            type="submit"
            className="lgn-submit"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <Link to="/" className="fp-back">
          <ArrowLeft size={16} />
          <span>Back to login</span>
        </Link>
      </div>
    </div>
  );
}

export default ForgotPassword;
