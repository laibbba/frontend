
import { useState, useEffect } from "react";
import Header from "../../components/Header";
import API, { getCachedResponse } from "../../services/api";

function MyProfile() {
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");

  const [loading, setLoading] = useState(true);

  // CHANGE PASSWORD STATES
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  // FETCH PROFILE
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await API.get("/users/profile");

        const user = response.data.data;

        setCompanyName(user.name || "");
        setEmail(user.email || "");
        setPhone(user.phone || "");
        setAddress(user.address || "");
        setCity(user.city || "");
      } catch (error) {
        alert(
          error.response?.data?.message || "Failed to load profile"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // UPDATE PROFILE
  const handleSave = async (e) => {
    e.preventDefault();

    try {
      const response = await API.put("/users/profile", {
        name: companyName,
        phone,
        address,
        city,
      });

      const user = response.data.data;

      setCompanyName(user.name);
      setEmail(user.email);
      setPhone(user.phone || "");
      setAddress(user.address || "");
      setCity(user.city || "");

      alert("Profile updated successfully!");
    } catch (error) {
      alert(
        error.response?.data?.message || "Failed to update profile"
      );
    }
  };

  // CHANGE PASSWORD
  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      alert("New password and confirm password do not match.");
      return;
    }

    if (newPassword.length < 6) {
      alert("New password must be at least 6 characters long.");
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await API.put("/users/change-password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      alert(response.data.message || "Password changed successfully!");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      alert(
        error.response?.data?.message || "Failed to change password"
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="admin-main">
        <Header
          title="My Profile"
          subtitle="View and manage your account information."
        />
        <p>Loading profile...</p>
      </main>
    );
  }

  return (
    <main className="admin-main">
      <Header
        title="My Profile"
        subtitle="View and manage your account information."
      />

      {/* PROFILE INFORMATION */}
      <div className="profile-card customer-profile-card">
        <div className="profile-heading">
          <div className="profile-avatar">
            {companyName.substring(0, 2).toUpperCase()}
          </div>

          <div>
            <h2>{companyName}</h2>
            <p>Customer Account</p>
          </div>
        </div>

        <form className="profile-form" onSubmit={handleSave}>
          <div className="profile-field">
            <label>Company Name</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
            />
          </div>

          <div className="profile-field">
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              readOnly
              disabled
              required
            />
            <small>Email address cannot be changed.</small>
          </div>

          <div className="profile-field">
            <label>Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              pattern="(03[0-9]{9}|\+923[0-9]{9})"
              maxLength="13"
              placeholder="03XXXXXXXXX"
            />
          </div>

          <div className="profile-field">
            <label>Address</label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows="3"
            />
            <div className="profile-field">
                <label>City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Enter your city"
                />
              </div>
          </div>

          <button type="submit" className="profile-save">
            Save Changes
          </button>
        </form>
      </div>

      {/* CHANGE PASSWORD */}
      <div className="profile-card customer-profile-card">
        <div className="profile-heading">
          <div>
            <h2>Change Password</h2>
            <p>Update your account password securely.</p>
          </div>
        </div>

        <form
          className="profile-form"
          onSubmit={handlePasswordChange}
        >
          <div className="profile-field">
            <label>Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              autoComplete="current-password"
              required
            />
          </div>

          <div className="profile-field">
            <label>New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              minLength="6"
              autoComplete="new-password"
              required
            />
          </div>

          <div className="profile-field">
            <label>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              minLength="6"
              autoComplete="new-password"
              required
            />
          </div>

          <button
            type="submit"
            className="profile-save"
            disabled={passwordLoading}
          >
            {passwordLoading ? "Updating..." : "Change Password"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default MyProfile;


