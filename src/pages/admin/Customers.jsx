
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Eye,
  Pencil,
  Trash2,
  X,
  MoreVertical,
  KeyRound,
  Mail,
} from "lucide-react";

import Header from "../../components/Header";
import API, { getCachedResponse } from "../../services/api";
import { getCompanyLogoUrl } from "../../utils/companyLogoUrl";

function Customers() {
  const [customers, setCustomers] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");

  const [companyLogoFile, setCompanyLogoFile] = useState(null);
  const [companyLogoPreview, setCompanyLogoPreview] = useState("");

  const [resettingCustomerId, setResettingCustomerId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [showPasswordFields, setShowPasswordFields] = useState(false);

  // CLOSE ACTION MENU ON OUTSIDE CLICK OR ESCAPE
  useEffect(() => {
    if (!openMenuId) return;

    const handleOutsideClick = (event) => {
      if (!event.target.closest(".customer-actions-menu")) {
        setOpenMenuId(null);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpenMenuId(null);
      }
    };

    document.addEventListener("click", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("click", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [openMenuId]);

  // LOGO URL
  const getLogoUrl = (logoPath) => getCompanyLogoUrl(logoPath);

  // FORMAT CUSTOMER ADDRESS
  const getCustomerAddress = (customer) => {
    const parts = [
      customer?.address?.trim(),
      customer?.city?.trim(),
    ].filter(Boolean);

    return parts.length ? parts.join(", ") : "N/A";
  };

  // FETCH CUSTOMERS
  const fetchCustomers = async () => {
    try {
      const response = await API.get("/users/customers");
      setCustomers(response.data.data || []);
    } catch (error) {
      console.error("Failed to fetch customers:", error);
      alert("Failed to load customers");
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // TOGGLE ACTION MENU
  const toggleActionMenu = (customerId, event) => {
    if (openMenuId === customerId) {
      setOpenMenuId(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    setMenuPosition({
      top: rect.bottom + 6,
      right: Math.max(12, window.innerWidth - rect.right),
    });
    setOpenMenuId(customerId);
  };

  // HANDLE LOGO SELECTION
  const handleLogoChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      alert("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      alert("Logo size must be less than 4MB.");
      e.target.value = "";
      return;
    }

    setCompanyLogoFile(file);
    setCompanyLogoPreview(URL.createObjectURL(file));
  };

  // ADD CUSTOMER
  const handleAddCustomer = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();

      formData.append("name", name);
      formData.append("email", email);
      formData.append("phone", phone);
      formData.append("address", address);
      formData.append("city", city);
      formData.append("password", password);

      if (companyLogoFile) {
        formData.append("companyLogo", companyLogoFile);
      }

      await API.post("/users/customers", formData);

      await fetchCustomers();
      closeForm();

      alert("Customer added successfully");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to add customer");
    }
  };

  // EDIT CUSTOMER
  // EMAIL IS NOT SENT IN THIS UPDATE REQUEST
  const handleEditCustomer = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();

      formData.append("name", name);
      formData.append("phone", phone);
      formData.append("address", address);
      formData.append("city", city);

      if (companyLogoFile) {
        formData.append("companyLogo", companyLogoFile);
      }

      await API.put(`/users/customers/${editingId}`, formData);

      await fetchCustomers();
      closeForm();

      alert("Customer updated successfully");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to update customer");
    }
  };

  // DELETE CUSTOMER
  const handleDeleteCustomer = async (id) => {
    const customer = customers.find((item) => item._id === id);

    if (!customer) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${customer.name}?\n\n` +
      "This will deactivate the customer account. " +
      "Invoices, payments and payment records will be preserved."
    );

    if (!confirmed) return;

    try {
      const response = await API.delete(`/users/customers/${id}`);

      setCustomers((prevCustomers) =>
        prevCustomers.filter((item) => item._id !== id)
      );

      if (selectedCustomer?._id === id) {
        setSelectedCustomer(null);
      }

      alert(
        response.data.message ||
        "Customer account deleted successfully."
      );
    } catch (error) {
      console.error("Failed to delete customer:", error);

      alert(
        error.response?.data?.message ||
        "Failed to delete customer."
      );
    }
  };

  // SEND CUSTOMER PASSWORD RESET LINK
  const handleSendResetLink = async (customer) => {
    const confirmed = window.confirm(
      `Send a password reset link to ${customer.name} (${customer.email})?`
    );

    if (!confirmed) return;

    try {
      setResettingCustomerId(customer._id);

      const response = await API.post(
        `/users/customers/${customer._id}/send-reset-link`
      );

      alert(
        response.data.message ||
        "Password reset link sent successfully."
      );
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Failed to send password reset link."
      );
    } finally {
      setResettingCustomerId(null);
    }
  };

  // ADMIN SET CUSTOMER PASSWORD
  const handleSetCustomerPassword = async () => {
    const customer = customers.find((item) => item._id === editingId);

    if (!customer) {
      alert("Please open a customer record to manage its password.");
      return;
    }

    if (newPassword.length < 6) {
      alert("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("New password and confirm password do not match.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to change the password for ${customer.name}?`
    );

    if (!confirmed) return;

    try {
      setSavingPassword(true);

      const response = await API.put(
        `/users/customers/${customer._id}/set-password`,
        {
          newPassword,
          confirmPassword,
        }
      );

      alert(
        response.data.message ||
        "Customer password updated successfully."
      );

      setNewPassword("");
      setConfirmPassword("");
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setShowPasswordFields(false);
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Failed to update customer password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  // CLOSE FORM
  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);

    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setCity("");
    setPassword("");

    setNewPassword("");
    setConfirmPassword("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setShowPasswordFields(false);

    setCompanyLogoFile(null);
    setCompanyLogoPreview("");
  };

  // OPEN ADD FORM
  const openAddForm = () => {
    setEditingId(null);

    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setCity("");
    setPassword("");

    setNewPassword("");
    setConfirmPassword("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setShowPasswordFields(false);

    setCompanyLogoFile(null);
    setCompanyLogoPreview("");

    setShowForm(true);
  };

  // OPEN EDIT FORM
  const openEditForm = (customer) => {
    setEditingId(customer._id);

    setName(customer.name);
    setEmail(customer.email);
    setPhone(customer.phone || "");
    setAddress(customer.address || "");
    setCity(customer.city || "");
    setPassword("");

    setNewPassword("");
    setConfirmPassword("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setShowPasswordFields(false);

    setCompanyLogoFile(null);
    setCompanyLogoPreview(
      customer.companyLogo
        ? getLogoUrl(customer.companyLogo)
        : ""
    );

    setShowForm(true);
  };

  // VIEW CUSTOMER
  const handleViewCustomer = (customer) => {
    setSelectedCustomer(customer);
  };

  // CUSTOMER ACTIONS MENU
  const renderCustomerMenu = (customer) => (
    <div className="customer-actions-menu">
      <button
        type="button"
        className="customer-actions-trigger"
        onClick={(e) => toggleActionMenu(customer._id, e)}
        aria-label="Customer actions"
        aria-expanded={openMenuId === customer._id}
        title="More actions"
      >
        <MoreVertical size={21} />
      </button>

      {openMenuId === customer._id &&
        createPortal(
          <div
            className="customer-actions-dropdown"
            style={{
              position: "fixed",
              top: `${menuPosition.top}px`,
              right: `${menuPosition.right}px`,
              left: "auto",
              bottom: "auto",
              zIndex: 9999,
            }}
          >
            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                handleViewCustomer(customer);
              }}
            >
              <Eye size={16} />
              <span>View Customer</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenMenuId(null);
                openEditForm(customer);
              }}
            >
              <Pencil size={16} />
              <span>Edit Customer</span>
            </button>

            <div className="customer-actions-divider" />

            <button
              type="button"
              className="customer-action-delete"
              onClick={() => {
                setOpenMenuId(null);
                handleDeleteCustomer(customer._id);
              }}
            >
              <Trash2 size={16} />
              <span>Delete Customer</span>
            </button>
          </div>,
          document.body
        )}
    </div>
  );

  return (
    <main className="admin-main customers-page">
      <div className="customers-heading-row">
        <Header
          title="Customers"
          subtitle="Manage your customer accounts."
        />

        <button
          className="login-submit customer-create-button"
          onClick={openAddForm}
        >
          + Add Customer
        </button>
      </div>

      {/* ADD / EDIT FORM */}
      {showForm && (
        <div className="invoice-modal" onClick={closeForm}>
          <div
            className="invoice-modal-content customer-edit-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="customers-modal-close-btn"
              onClick={closeForm}
              aria-label="Close edit customer form"
              title="Close"
            >
              <X size={21} />
            </button>

            <h2>{editingId ? "Edit Customer" : "Add New Customer"}</h2>

            <form
              onSubmit={editingId ? handleEditCustomer : handleAddCustomer}
              autoComplete="off"
            >
              {/* Decoy fields to prevent browser autofill of admin credentials */}
              {!editingId && (
                <div style={{ position: "absolute", opacity: 0, height: 0, overflow: "hidden", pointerEvents: "none" }} aria-hidden="true">
                  <input type="text" name="prevent_autofill_username" autoComplete="username" tabIndex={-1} readOnly />
                  <input type="password" name="prevent_autofill_password" autoComplete="current-password" tabIndex={-1} readOnly />
                </div>
              )}
              <label>Company Name</label>
              <input
                type="text"
                name="customer_name"
                placeholder="Enter company name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                name="customer_email"
                placeholder="Enter email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                readOnly={Boolean(editingId)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                required
              />

              {editingId && (
                <small>
                  Email address cannot be changed after account creation.
                </small>
              )}

              {!editingId && (
                <>
                  <label>Password</label>
                  <input
                    type="password"
                    name="customer_new_password"
                    placeholder="Create customer password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                    minLength={6}
                  />
                </>
              )}

              <label>Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03XXXXXXXXX or +923XXXXXXXXX"
                pattern="(03[0-9]{9}|\+923[0-9]{9})"
                maxLength="13"
              />

              <label>Company Address</label>
              <textarea
                placeholder="Enter company address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={3}
              />

              <label>City</label>
              <input
                type="text"
                placeholder="Enter city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />

              <label>Company Logo</label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoChange}
              />

              <small>JPG, PNG or WEBP — Maximum size 5MB</small>

              {companyLogoPreview && (
                <div style={{ marginTop: "15px", marginBottom: "15px" }}>
                  <p>Logo Preview:</p>
                  <img
                    src={companyLogoPreview}
                    alt="Company logo preview"
                    style={{
                      width: "120px",
                      height: "120px",
                      objectFit: "contain",
                      border: "1px solid #ddd",
                      borderRadius: "8px",
                      padding: "8px",
                    }}
                  />
                </div>
              )}

              {/* PASSWORD MANAGEMENT */}
              {editingId && (
                <section className="customer-password-management">
                  <div className="customer-password-management-heading">
                    <div className="customer-password-management-icon">
                      <KeyRound size={18} />
                    </div>

                    <div>
                      <h3>Password Management</h3>
                      <p>Manage this customer's password.</p>
                    </div>
                  </div>

                  {!showPasswordFields && (
                    <div className="customer-password-management-actions">
                      <button
                        type="button"
                        className="customer-save-password-btn"
                        onClick={() => setShowPasswordFields(true)}
                      >
                        <KeyRound size={15} />
                        Set Password
                      </button>

                      <button
                        type="button"
                        className="customer-send-reset-link-btn"
                        onClick={() => {
                          const customer = customers.find(
                            (item) => item._id === editingId
                          );

                          if (customer) {
                            handleSendResetLink(customer);
                          }
                        }}
                        disabled={resettingCustomerId === editingId}
                      >
                        <Mail size={15} />
                        {resettingCustomerId === editingId
                          ? "Sending..."
                          : "Send Reset Link"}
                      </button>
                    </div>
                  )}

                  {showPasswordFields && (
                    <>
                      <div className="customer-password-fields">
                        <div className="customer-password-field">
                          <label>New Password</label>

                          <div className="customer-password-input-wrap">
                            <input
                              type={showNewPassword ? "text" : "password"}
                              placeholder="Enter new password"
                              value={newPassword}
                              onChange={(e) =>
                                setNewPassword(e.target.value)
                              }
                              minLength={6}
                              autoComplete="new-password"
                            />

                            <button
                              type="button"
                              className="customer-password-visibility"
                              onClick={() =>
                                setShowNewPassword((value) => !value)
                              }
                            >
                              {showNewPassword ? "Hide" : "Show"}
                            </button>
                          </div>
                        </div>

                        <div className="customer-password-field">
                          <label>Confirm New Password</label>

                          <div className="customer-password-input-wrap">
                            <input
                              type={showConfirmPassword ? "text" : "password"}
                              placeholder="Confirm new password"
                              value={confirmPassword}
                              onChange={(e) =>
                                setConfirmPassword(e.target.value)
                              }
                              minLength={6}
                              autoComplete="new-password"
                            />

                            <button
                              type="button"
                              className="customer-password-visibility"
                              onClick={() =>
                                setShowConfirmPassword((value) => !value)
                              }
                            >
                              {showConfirmPassword ? "Hide" : "Show"}
                            </button>
                          </div>
                        </div>
                      </div>

                      <small className="customer-password-hint">
                        Password must be at least 6 characters long.
                      </small>

                      <div className="customer-password-management-actions">
                        <button
                          type="button"
                          className="customer-save-password-btn"
                          onClick={handleSetCustomerPassword}
                          disabled={
                            savingPassword ||
                            resettingCustomerId === editingId
                          }
                        >
                          <KeyRound size={15} />
                          {savingPassword ? "Saving..." : "Save Password"}
                        </button>

                        <button
                          type="button"
                          className="action-button"
                          onClick={() => {
                            setShowPasswordFields(false);
                            setNewPassword("");
                            setConfirmPassword("");
                            setShowNewPassword(false);
                            setShowConfirmPassword(false);
                          }}
                          disabled={savingPassword}
                        >
                          Cancel
                        </button>
                      </div>
                    </>
                  )}
                </section>
              )}

              <div className="invoice-form-actions">
                <button type="submit" className="login-submit">
                  {editingId ? "Save Changes" : "Add Customer"}
                </button>

                <button
                  type="button"
                  className="action-button"
                  onClick={closeForm}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW CUSTOMER */}
      {selectedCustomer && (
        <div
          className="invoice-modal"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="invoice-modal-content customer-view-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="customers-modal-close-btn"
              onClick={() => setSelectedCustomer(null)}
              aria-label="Close customer details"
              title="Close"
            >
              <X size={21} />
            </button>

            <h2>Customer Details</h2>

            {selectedCustomer.companyLogo && (
              <div style={{ textAlign: "center", marginBottom: "20px" }}>
                <img
                  src={getLogoUrl(selectedCustomer.companyLogo)}
                  alt="Company logo"
                  style={{
                    width: "130px",
                    height: "130px",
                    objectFit: "contain",
                  }}
                />
              </div>
            )}

            <div className="customer-detail-item">
              <span>Company Name</span>
              <strong>{selectedCustomer.name}</strong>
            </div>

            <div className="customer-detail-item">
              <span>Email Address</span>
              <strong>{selectedCustomer.email}</strong>
            </div>

            <div className="customer-detail-item">
              <span>Phone Number</span>
              <strong>{selectedCustomer.phone || "N/A"}</strong>
            </div>

            <div className="customer-detail-item">
              <span>Company Address</span>
              <strong>{selectedCustomer.address || "N/A"}</strong>
            </div>

            <div className="customer-detail-item">
              <span>City</span>
              <strong>{selectedCustomer.city || "N/A"}</strong>
            </div>

            <div className="customer-detail-item">
              <span>Account Status</span>
              <strong className="status paid">Active</strong>
            </div>

            <div className="invoice-form-actions">
              <button
                className="login-submit"
                onClick={() => setSelectedCustomer(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DESKTOP CUSTOMERS TABLE */}
      <div className="invoice-table-container customers-desktop-view">
        <table className="invoice-table customers-table">
          <thead>
            <tr>
              <th>Customer Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Address</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {customers.map((customer) => (
              <tr key={customer._id}>
                <td>{customer.name}</td>
                <td>{customer.email}</td>
                <td>{customer.phone || "N/A"}</td>
                <td>{getCustomerAddress(customer)}</td>

                <td>
                  <span className="status paid">Active</span>
                </td>

                <td className="customer-actions-cell">
                  {renderCustomerMenu(customer)}
                </td>
              </tr>
            ))}

            {customers.length === 0 && (
              <tr>
                <td colSpan="6" className="customers-empty-cell">
                  No customers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* MOBILE CUSTOMER CARDS */}
      <div className="customers-mobile-view">
        {customers.map((customer) => (
          <article className="customer-mobile-card" key={customer._id}>
            <div className="customer-mobile-card-header">
              <div className="customer-mobile-identity">
                {customer.companyLogo ? (
                  <img
                    src={getLogoUrl(customer.companyLogo)}
                    alt={`${customer.name} logo`}
                    className="customer-mobile-logo"
                  />
                ) : (
                  <div className="customer-mobile-logo-placeholder">
                    {customer.name?.charAt(0)?.toUpperCase() || "C"}
                  </div>
                )}

                <div className="customer-mobile-title">
                  <h3>{customer.name}</h3>
                  <span className="status paid">Active</span>
                </div>
              </div>

              {renderCustomerMenu(customer)}
            </div>

            <div className="customer-mobile-details">
              <div className="customer-mobile-detail">
                <span>Email</span>
                <strong>{customer.email}</strong>
              </div>

              <div className="customer-mobile-detail">
                <span>Phone</span>
                <strong>{customer.phone || "N/A"}</strong>
              </div>

              <div className="customer-mobile-detail">
                <span>Address</span>
                <strong>{getCustomerAddress(customer)}</strong>
              </div>
            </div>
          </article>
        ))}

        {customers.length === 0 && (
          <div className="customers-mobile-empty">
            No customers found.
          </div>
        )}
      </div>
    </main>
  );
}

export default Customers;
