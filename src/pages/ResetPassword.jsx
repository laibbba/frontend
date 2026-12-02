
import { useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Lock, Eye, EyeOff, ArrowLeft } from "lucide-react";
import API from "../services/api";

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await API.post(
        `/auth/reset-password/${token}`,
        { newPassword }
      );

      setSuccess(response.data.message);

      setTimeout(() => {
        navigate("/");
      }, 2000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Reset link is invalid or expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lgn">
      <section className="lgn-hero">
        <h1>
          Create a new password,
          <br />
          secure your account.
        </h1>

        <p>
          Choose a new password to regain access to your
          Invoice Management account.
        </p>
      </section>

      <section className="lgn-formside">
        <div className="lgn-formwrap">
          <h2>Reset password</h2>

          <p className="lgn-sub">
            Enter and confirm your new password.
          </p>

          <form onSubmit={handleSubmit}>
            <label className="lgn-label" htmlFor="new-password">
              New password
            </label>

            <div className="lgn-field">
              <span className="lgn-field-icon">
                <Lock size={20} />
              </span>

              <input
                id="new-password"
                className="lgn-input"
                type={showPassword ? "text" : "password"}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="lgn-eye"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <label className="lgn-label" htmlFor="confirm-password">
              Confirm new password
            </label>

            <div className="lgn-field">
              <span className="lgn-field-icon">
                <Lock size={20} />
              </span>

              <input
                id="confirm-password"
                className="lgn-input"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="lgn-eye"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff size={20} />
                ) : (
                  <Eye size={20} />
                )}
              </button>
            </div>

            {error && <p className="lgn-error">{error}</p>}

            {success && <p className="lgn-success">{success}</p>}

            <button
              type="submit"
              className="lgn-submit"
              disabled={loading}
            >
              {loading ? "Updating..." : "Reset password"}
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

export default ResetPassword;
