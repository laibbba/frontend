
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
    <div className="lgn">
      <section className="lgn-hero">
        <h1>
          Secure your account,
          <br />
          regain access easily.
        </h1>

        <p>
          Enter your registered email address and we will
          send you a password reset link.
        </p>
      </section>

      <section className="lgn-formside">
        <div className="lgn-formwrap">
          <h2>Forgot password?</h2>

          <p className="lgn-sub">
            Enter your registered email address.
          </p>

          <form onSubmit={handleSubmit}>
            <label className="lgn-label" htmlFor="forgot-email">
              Email address
            </label>

            <div className="lgn-field">
              <span className="lgn-field-icon">
                <Mail size={20} />
              </span>

              <input
                id="forgot-email"
                className="lgn-input"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {message && (
              <p className="lgn-success">{message}</p>
            )}

            {error && (
              <p className="lgn-error">{error}</p>
            )}

            <button
              type="submit"
              className="lgn-submit"
              disabled={loading}
            >
              {loading ? "Sending..." : "Send reset link"}
            </button>
          </form>

          <Link to="/" className="lgn-link">
            <ArrowLeft size={16} />
            Back to login
          </Link>
        </div>
      </section>
    </div>
  );
}

export default ForgotPassword;
