
import { useState, useEffect } from "react";
import Header from "../../components/Header";
import API, { getCachedResponse } from "../../services/api";

function AdminProfile() {
  const cachedProfile = getCachedResponse("/users/profile");
  const [adminName, setAdminName] = useState(cachedProfile?.data?.name || "");
  const [email, setEmail] = useState(cachedProfile?.data?.email || "");
  const [phone, setPhone] = useState(cachedProfile?.data?.phone || "");
  const [address, setAddress] = useState(cachedProfile?.data?.address || "");

  const [loading, setLoading] = useState(!cachedProfile?.data);
  const [saving, setSaving] = useState(false);

  // CHANGE PASSWORD STATES
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  // FETCH ADMIN PROFILE
  useEffect(() => {
    const apply = (user) => {
      setAdminName(user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
      setAddress(user.address || "");
    };
    if (cachedProfile?.data) apply(cachedProfile.data);
    const fetchProfile = async () => {
      try {
        const response = await API.get("/users/profile");
        const user = response.data.data;
        apply(user);
      } catch (error) {
        if (!cachedProfile?.data) alert(error.response?.data?.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // UPDATE ADMIN PROFILE
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const response = await API.put("/users/profile", {
        name: adminName,
        phone,
        address,
      });

      const user = response.data.data;

      setAdminName(user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
      setAddress(user.address || "");

      alert("Admin profile updated successfully!");
    } catch (error) {
      alert(
        error.response?.data?.message || "Failed to update profile"
      );
    } finally {
      setSaving(false);
    }
  };

  // CHANGE ADMIN PASSWORD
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
          subtitle="View and manage your admin account."
        />
        <p>Loading profile...</p>
      </main>
    );
  }

  return (
    <main className="admin-main">
      <Header
        title="My Profile"
        subtitle="View and manage your admin account."
      />

      {/* ADMIN PROFILE INFORMATION */}
      <div className="profile-card customer-profile-card">
        <div className="profile-heading">
          <div className="profile-avatar">
            {adminName.substring(0, 2).toUpperCase()}
          </div>

          <div>
            <h2>{adminName}</h2>
            <p>Administrator Account</p>
          </div>
        </div>

        <form className="profile-form" onSubmit={handleSave}>
          <div className="profile-field">
            <label>Admin Name</label>
            <input
              type="text"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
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
            <small>Email address is locked and cannot be changed.</small>
          </div>

          <div className="profile-field">
            <label>Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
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
          </div>

          <button
            type="submit"
            className="profile-save"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>

      {/* CHANGE PASSWORD */}
      <div className="profile-card customer-profile-card">
        <div className="profile-heading">
          <div>
            <h2>Change Password</h2>
            <p>Update your administrator account password.</p>
          </div>
        </div>

        <form className="profile-form" onSubmit={handlePasswordChange}>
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

export default AdminProfile;

