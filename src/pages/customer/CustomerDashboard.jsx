
import { useState, useEffect } from "react";
import Header from "../../components/Header";
import API, { getCachedResponse } from "../../services/api";

function CustomerDashboard() {
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [invoiceResponse, paymentResponse] =
          await Promise.all([
            API.get("/invoices/my"),
            API.get("/payments/my"),
          ]);

        setInvoices(invoiceResponse.data.data || []);
        setPayments(paymentResponse.data.data || []);
      } catch (error) {
        alert(
          error.response?.data?.message ||
            "Failed to load dashboard data"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const totalInvoices = invoices.length;

  const paidInvoices = invoices.filter(
    (invoice) => invoice.status === "Paid"
  ).length;

  const pendingInvoices = invoices.filter(
    (invoice) =>
      invoice.status === "Pending" ||
      invoice.status === "Partially Paid"
  ).length;

  const totalAmount = invoices.reduce(
    (sum, invoice) => sum + Number(invoice.totalAmount || 0),
    0
  );

  const totalReceived = payments
    .filter((payment) => !payment.isProofOnly)
    .reduce(
      (sum, payment) =>
        sum + Number(payment.amountReceived || 0),
      0
    );

  const outstandingAmount = invoices.reduce(
    (sum, invoice) => {
      const invoicePayments = payments.filter(
        (payment) =>
          !payment.isProofOnly &&
          payment.invoice?._id === invoice._id
      );

      const received = invoicePayments.reduce(
        (total, payment) =>
          total + Number(payment.amountReceived || 0),
        0
      );

      return sum + Math.max(
        0,
        Number(invoice.totalAmount) - received
      );
    },
    0
  );

  const formatAmount = (amount) =>
    `PKR ${amount.toLocaleString("en-PK")}`;

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <main className="admin-main">
      <Header
        title="Customer Dashboard"
        subtitle="Welcome to your invoice portal."
      />

      <section className="dashboard-stats">
        <div className="stat-card">
          <h3>Total Invoices</h3>
          <h2>{loading ? "..." : totalInvoices}</h2>
        </div>

        <div className="stat-card">
          <h3>Paid Invoices</h3>
          <h2>{loading ? "..." : paidInvoices}</h2>
        </div>

        <div className="stat-card">
          <h3>Pending Invoices</h3>
          <h2>{loading ? "..." : pendingInvoices}</h2>
        </div>

        <div className="stat-card">
          <h3>Total Amount</h3>
          <h2>
            {loading ? "..." : formatAmount(totalAmount)}
          </h2>
        </div>
        <div className="stat-card">
          <h3>Total Paid</h3>
          <h2>
            {loading ? "..." : formatAmount(totalReceived)}
          </h2>
        </div>

        <div className="stat-card">
          <h3>Outstanding Amount</h3>
          <h2>
            {loading ? "..." : formatAmount(outstandingAmount)}
          </h2>
        </div>
      </section>

      <section className="customer-recent-invoices">
        <h2>Recent Invoices</h2>

        <div className="invoice-table-container">
          <table className="invoice-table">
            <thead>
              <tr>
                <th>Invoice No.</th>
                <th>Billing Month</th>
                <th>Invoice Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="invoice-empty">
                    Loading invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan="5" className="invoice-empty">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                invoices.slice(0, 5).map((invoice) => (
                  <tr key={invoice._id}>
                    <td data-label="Invoice No.">{invoice.invoiceNumber}</td>
                    <td data-label="Billing Month">{invoice.billingMonth}</td>
                    <td data-label="Invoice Date">{formatDate(invoice.invoiceDate)}</td>
                    <td data-label="Amount">
                      {formatAmount(Number(invoice.totalAmount))}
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
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

export default CustomerDashboard;
