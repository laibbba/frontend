
import { useEffect, useState } from "react";
import {
  FileText,
  CreditCard,
  Clock,
  CircleX,
  Users,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import Header from "../../components/Header";
import API, { getCachedResponse } from "../../services/api";

function AdminDashboard() {
  const cachedDashboard = getCachedResponse("/dashboard");
  const [summary, setSummary] = useState(cachedDashboard?.data || null);
  const [loading, setLoading] = useState(!cachedDashboard?.data);
  const [error, setError] = useState("");
  const [openSection, setOpenSection] = useState(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await API.get("/dashboard");
        setSummary(response.data.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const formatAmount = (amount) =>
    `PKR ${Number(amount || 0).toLocaleString("en-PK")}`;

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const toggleSection = (section) => {
    setOpenSection((prev) =>
      prev === section ? null : section
    );
  };

  const counts = {
    invoices: summary?.recentInvoices?.length || 0,
    payments: summary?.recentPayments?.length || 0,
    pending: summary?.pendingPaymentProofs?.length || 0,
    rejected: summary?.rejectedPaymentProofs?.length || 0,
    customers: summary?.recentCustomers?.length || 0,
  };

  return (
    <main className="admin-main">
      <Header
        title="Dashboard"
        subtitle="Welcome to your admin panel."
      />

      {loading && !summary ? (
        <p>Loading dashboard...</p>
      ) : error && !summary ? (
        <p>{error}</p>
      ) : summary ? (
        <>
          {/* FINANCIAL OVERVIEW */}

          <section className="admin-kpi-overview">

            <div className="admin-kpi-financial">

              <div className="admin-kpi-financial-item">
                <div className="admin-kpi-label">
                  <span className="admin-kpi-dot received-dot"></span>
                  Total Received
                </div>

                <h2>{formatAmount(summary.totalReceived)}</h2>

                <p>Payments successfully received</p>
              </div>

              <div className="admin-kpi-divider"></div>

              <div className="admin-kpi-financial-item">
                <div className="admin-kpi-label">
                  <span className="admin-kpi-dot outstanding-dot"></span>
                  Outstanding Amount
                </div>

                <h2>{formatAmount(summary.outstandingAmount)}</h2>

                <p>Remaining payments to collect</p>
              </div>

            </div>

            <div className="admin-kpi-counts">

              <div className="admin-kpi-count-item">
                <span className="admin-kpi-count-label">
                  Total Invoices
                </span>

                <strong>{summary.totalInvoices ?? 0}</strong>
              </div>

              <div className="admin-kpi-count-item paid-count">
                <span className="admin-kpi-count-label">
                  Paid
                </span>

                <strong>{summary.paidInvoices ?? 0}</strong>
              </div>

              <div className="admin-kpi-count-item pending-count">
                <span className="admin-kpi-count-label">
                  Pending
                </span>

                <strong>{summary.pendingInvoices ?? 0}</strong>
              </div>

              <div className="admin-kpi-count-item partial-count">
                <span className="admin-kpi-count-label">
                  Partially Paid
                </span>

                <strong>{summary.partiallyPaidInvoices ?? 0}</strong>
              </div>

            </div>
          </section>

          {/* RECENT ACTIVITY */}

          <section className="admin-dashboard-activity">

            <div className="admin-activity-title">
              <h2>Recent Activity</h2>
              <p>View your latest records</p>
            </div>

            {/* INVOICES */}

            <div
              className={`admin-accordion-section ${
                openSection === "invoices" ? "accordion-open" : ""
              }`}
            >
              <button
                type="button"
                className="admin-accordion-header"
                onClick={() => toggleSection("invoices")}
                aria-expanded={openSection === "invoices"}
              >
                <div className="admin-accordion-heading">

                  <div className="admin-accordion-icon invoice-icon">
                    <FileText size={21} strokeWidth={1.8} />
                  </div>

                  <div className="admin-accordion-text">
                    <h3>Invoices</h3>
                    <p>Recently issued invoices</p>
                  </div>

                </div>

                <div className="admin-accordion-right">
                  <span className="admin-accordion-count">
                    {counts.invoices}
                  </span>

                  <span className="admin-accordion-arrow">
                    {openSection === "invoices" ? (
                      <ChevronUp size={19} />
                    ) : (
                      <ChevronDown size={19} />
                    )}
                  </span>
                </div>
              </button>

              {openSection === "invoices" && (
                <div className="admin-accordion-content">
                  <div className="invoice-table-container">
                    <table className="invoice-table">

                      <thead>
                        <tr>
                          <th>Invoice No.</th>
                          <th>Customer</th>
                          <th>Billing Month</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {summary.recentInvoices?.length > 0 ? (
                          summary.recentInvoices.map((invoice) => (
                            <tr key={invoice._id}>
                              <td data-label="Invoice No.">{invoice.invoiceNumber}</td>

                              <td data-label="Customer">
                                {invoice.customer?.name || "N/A"}
                              </td>

                              <td data-label="Billing Month">{invoice.billingMonth}</td>

                              <td data-label="Amount">
                                {formatAmount(invoice.totalAmount)}
                              </td>

                              <td data-label="Status">
                                <span
                                  className={`status ${
                                    invoice.status === "Paid"
                                      ? "paid"
                                      : invoice.status === "Partially Paid"
                                      ? "partially-paid"
                                      : "pending"
                                  }`}
                                >
                                  {invoice.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="5">No invoices found.</td>
                          </tr>
                        )}
                      </tbody>

                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* PAYMENTS */}

            <div
              className={`admin-accordion-section ${
                openSection === "payments" ? "accordion-open" : ""
              }`}
            >
              <button
                type="button"
                className="admin-accordion-header"
                onClick={() => toggleSection("payments")}
                aria-expanded={openSection === "payments"}
              >
                <div className="admin-accordion-heading">

                  <div className="admin-accordion-icon payment-icon">
                    <CreditCard size={21} strokeWidth={1.8} />
                  </div>

                  <div className="admin-accordion-text">
                    <h3>Payments</h3>
                    <p>Recently received payments</p>
                  </div>

                </div>

                <div className="admin-accordion-right">
                  <span className="admin-accordion-count">
                    {counts.payments}
                  </span>

                  <span className="admin-accordion-arrow">
                    {openSection === "payments" ? (
                      <ChevronUp size={19} />
                    ) : (
                      <ChevronDown size={19} />
                    )}
                  </span>
                </div>
              </button>

              {openSection === "payments" && (
                <div className="admin-accordion-content">
                  <div className="invoice-table-container">
                    <table className="invoice-table">

                      <thead>
                        <tr>
                          <th>Invoice No.</th>
                          <th>Customer</th>
                          <th>Amount Received</th>
                          <th>Payment Date</th>
                          <th>Payment Method</th>
                          <th>Proof Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {summary.recentPayments?.length > 0 ? (
                          summary.recentPayments.map((payment) => (
                            <tr key={payment._id}>
                              <td>
                                {payment.invoice?.invoiceNumber || "N/A"}
                              </td>

                              <td>
                                {payment.customer?.name || "N/A"}
                              </td>

                              <td>
                                {formatAmount(payment.amountReceived)}
                              </td>

                              <td>
                                {formatDate(payment.paymentDate)}
                              </td>

                              <td>
                                {payment.paymentMethod || "N/A"}
                              </td>

                              <td>
                                {payment.proofStatus || "N/A"}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="6">No payments found.</td>
                          </tr>
                        )}
                      </tbody>

                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* PENDING PROOFS */}

            <div
              className={`admin-accordion-section ${
                openSection === "pending" ? "accordion-open" : ""
              }`}
            >
              <button
                type="button"
                className="admin-accordion-header"
                onClick={() => toggleSection("pending")}
                aria-expanded={openSection === "pending"}
              >
                <div className="admin-accordion-heading">

                  <div className="admin-accordion-icon pending-icon">
                    <Clock size={21} strokeWidth={1.8} />
                  </div>

                  <div className="admin-accordion-text">
                    <h3>Pending Proofs</h3>
                    <p>Waiting for review</p>
                  </div>

                </div>

                <div className="admin-accordion-right">
                  <span className="admin-accordion-count">
                    {counts.pending}
                  </span>

                  <span className="admin-accordion-arrow">
                    {openSection === "pending" ? (
                      <ChevronUp size={19} />
                    ) : (
                      <ChevronDown size={19} />
                    )}
                  </span>
                </div>
              </button>

              {openSection === "pending" && (
                <div className="admin-accordion-content">
                  <div className="invoice-table-container">
                    <table className="invoice-table">

                      <thead>
                        <tr>
                          <th>Invoice No.</th>
                          <th>Customer</th>
                          <th>Amount</th>
                          <th>Payment Date</th>
                          <th>Payment Method</th>
                          <th>Proof File</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {summary.pendingPaymentProofs?.length > 0 ? (
                          summary.pendingPaymentProofs.map((proof) => (
                            <tr key={proof._id}>
                              <td>
                                {proof.invoice?.invoiceNumber || "N/A"}
                              </td>

                              <td>
                                {proof.customer?.name || "N/A"}
                              </td>

                              <td>{formatAmount(proof.amount)}</td>

                              <td>{formatDate(proof.paymentDate)}</td>

                              <td>
                                {proof.paymentMethod || "N/A"}
                              </td>

                              <td>{proof.proofFile || "N/A"}</td>

                              <td>
                                <span className="status pending">
                                  {proof.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="7">
                              No pending payment proofs.
                            </td>
                          </tr>
                        )}
                      </tbody>

                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* REJECTED PROOFS */}

            <div
              className={`admin-accordion-section ${
                openSection === "rejected" ? "accordion-open" : ""
              }`}
            >
              <button
                type="button"
                className="admin-accordion-header"
                onClick={() => toggleSection("rejected")}
                aria-expanded={openSection === "rejected"}
              >
                <div className="admin-accordion-heading">

                  <div className="admin-accordion-icon rejected-icon">
                    <CircleX size={21} strokeWidth={1.8} />
                  </div>

                  <div className="admin-accordion-text">
                    <h3>Rejected Proofs</h3>
                    <p>Rejected payment submissions</p>
                  </div>

                </div>

                <div className="admin-accordion-right">
                  <span className="admin-accordion-count">
                    {counts.rejected}
                  </span>

                  <span className="admin-accordion-arrow">
                    {openSection === "rejected" ? (
                      <ChevronUp size={19} />
                    ) : (
                      <ChevronDown size={19} />
                    )}
                  </span>
                </div>
              </button>

              {openSection === "rejected" && (
                <div className="admin-accordion-content">
                  <div className="invoice-table-container">
                    <table className="invoice-table">

                      <thead>
                        <tr>
                          <th>Invoice No.</th>
                          <th>Customer</th>
                          <th>Amount</th>
                          <th>Payment Date</th>
                          <th>Payment Method</th>
                          <th>Review Note</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {summary.rejectedPaymentProofs?.length > 0 ? (
                          summary.rejectedPaymentProofs.map((proof) => (
                            <tr key={proof._id}>
                              <td>
                                {proof.invoice?.invoiceNumber || "N/A"}
                              </td>

                              <td>
                                {proof.customer?.name || "N/A"}
                              </td>

                              <td>{formatAmount(proof.amount)}</td>

                              <td>{formatDate(proof.paymentDate)}</td>

                              <td>
                                {proof.paymentMethod || "N/A"}
                              </td>

                              <td>{proof.reviewNote || "No note"}</td>

                              <td>
                                <span className="status rejected">
                                  {proof.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="7">
                              No rejected payment proofs.
                            </td>
                          </tr>
                        )}
                      </tbody>

                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* CUSTOMERS */}

            <div
              className={`admin-accordion-section ${
                openSection === "customers" ? "accordion-open" : ""
              }`}
            >
              <button
                type="button"
                className="admin-accordion-header"
                onClick={() => toggleSection("customers")}
                aria-expanded={openSection === "customers"}
              >
                <div className="admin-accordion-heading">

                  <div className="admin-accordion-icon customer-icon">
                    <Users size={21} strokeWidth={1.8} />
                  </div>

                  <div className="admin-accordion-text">
                    <h3>Users</h3>
                    <p>Recently registered users</p>
                  </div>

                </div>

                <div className="admin-accordion-right">
                  <span className="admin-accordion-count">
                    {counts.customers}
                  </span>

                  <span className="admin-accordion-arrow">
                    {openSection === "customers" ? (
                      <ChevronUp size={19} />
                    ) : (
                      <ChevronDown size={19} />
                    )}
                  </span>
                </div>
              </button>

              {openSection === "customers" && (
                <div className="admin-accordion-content">
                  <div className="invoice-table-container">
                    <table className="invoice-table">

                      <thead>
                        <tr>
                          <th>User Name</th>
                          <th>Email</th>
                          <th>Phone</th>
                          <th>City</th>
                          <th>Registered Date</th>
                        </tr>
                      </thead>

                      <tbody>
                        {summary.recentCustomers?.length > 0 ? (
                          summary.recentCustomers.map((customer) => (
                            <tr key={customer._id}>
                              <td>{customer.name}</td>

                              <td>{customer.email}</td>

                              <td>{customer.phone || "N/A"}</td>

                              <td>{customer.city || "N/A"}</td>

                              <td>{formatDate(customer.createdAt)}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="5">No user found.</td>
                          </tr>
                        )}
                      </tbody>

                    </table>
                  </div>
                </div>
              )}
            </div>

          </section>
        </>
      ) : null}
    </main>
  );
}

export default AdminDashboard;

