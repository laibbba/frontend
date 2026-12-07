
import { useState, useEffect, useCallback } from "react";
import {
  Eye,
  Printer,
  History,
  Upload,
  X,
} from "lucide-react";

import Header from "../../components/Header";
import InvoiceTemplate from "../../components/InvoiceTemplate";
import API from "../../services/api";
import { preparePaymentProofFile } from "../../utils/compressImage";

const formatPKR = (amount) =>
  `PKR ${Number(amount || 0).toLocaleString("en-PK")}`;

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? `${value}T00:00:00`
      : value
  );

  if (isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatBillingMonth = (value) => {
  if (!value) return "—";

  const match = String(value).match(/^(\d{4})-(\d{2})$/);

  if (!match) return value;

  const year = Number(match[1]);
  const month = Number(match[2]);

  if (month < 1 || month > 12) return value;

  return new Date(year, month - 1, 1).toLocaleDateString(
    "en-US",
    {
      month: "long",
      year: "numeric",
    }
  );
};

const getReceivedAmount = (invoice) =>
  (invoice.payments || []).reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0
  );

const getBalance = (invoice) =>
  Math.max(
    0,
    Number(invoice.amount || 0) - getReceivedAmount(invoice)
  );

const getPaymentStatus = (invoice) => {
  const received = getReceivedAmount(invoice);
  const balance = getBalance(invoice);

  if (balance === 0) return "Paid";
  if (received > 0) return "Partially Paid";

  return "Pending";
};

const getProofStatusClass = (status) => {
  if (status === "Approved") return "paid";
  if (status === "Rejected") return "rejected";
  return "pending";
};

// ICON BUTTON STYLE
const iconButtonStyle = {
  width: "36px",
  height: "36px",
  minWidth: "36px",
  padding: "0",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  border: "1px solid",
  borderRadius: "8px",
  cursor: "pointer",
  transition: "all 0.2s ease",
};

function MyInvoices() {
  const [invoices, setInvoices] = useState([]);

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [historyInvoice, setHistoryInvoice] = useState(null);

  const [viewInvoice, setViewInvoice] = useState(null);
  const [printInvoice, setPrintInvoice] = useState(null);

  // Remember the screen from which Upload Proof was opened
  const [uploadOpenedFromHistory, setUploadOpenedFromHistory] =
    useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [proofAmount, setProofAmount] = useState("");

  const [paymentDate, setPaymentDate] = useState(
    new Date().toLocaleDateString("en-CA")
  );

  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const isCashPayment = paymentMethod === "Cash (Hand-to-Hand)";

  // LOAD INVOICES, PAYMENTS AND PROOFS
  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);

      const [invoiceResponse, proofResponse] = await Promise.all([
        API.get("/invoices/my"),
        API.get("/payment-proofs/my"),
      ]);

      const invoiceData = invoiceResponse.data.data || [];
      const proofData = proofResponse.data.data || [];

      const invoicesWithDetails = await Promise.all(
        invoiceData.map(async (invoice) => {
          const paymentResponse = await API.get(
            `/payments/my/${invoice._id}`
          );

          const payments = (paymentResponse.data.data || []).map(
            (payment) => ({
              amount: payment.amountReceived,
              date: payment.paymentDate,
              method: payment.paymentMethod,
              reference: payment.reference,
            })
          );

          const invoiceProofs = proofData
            .filter((proof) => {
              const proofInvoiceId =
                proof.invoice?._id || proof.invoice;

              return String(proofInvoiceId) === String(invoice._id);
            })
            .sort(
              (a, b) =>
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
            );

          const invoiceItems = Array.isArray(invoice.items)
            ? invoice.items.map((item) => ({
                description: item.description || "",
                amount: Number(item.amount || 0),
              }))
            : [];

          return {
            _id: invoice._id,

            id: invoice.invoiceNumber,
            month: invoice.billingMonth,
            date: invoice.invoiceDate,
            dueDate: invoice.dueDate,
            amount: invoice.totalAmount,
            items: invoiceItems,

            customerName: invoice.customer?.name || "",
            customerAddress: invoice.customer?.address || "",
            customerCity: invoice.customer?.city || "",
            customerPhone: invoice.customer?.phone || "",

            billingMonth: invoice.billingMonth,
            rentAmount: invoice.rentAmount,
            totalAmount: invoice.totalAmount,

            payments,
            proofs: invoiceProofs,
          };
        })
      );

      setInvoices(invoicesWithDetails);
    } catch (error) {
      console.error("Error loading invoices:", error);

      alert(
        error.response?.data?.message ||
          "Unable to load invoices. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // PREPARE ORIGINAL INVOICE FOR VIEWING + ACTIVITY LOG
  const handleViewInvoice = async (invoice) => {
    const invoiceItems =
      invoice.items?.length > 0
        ? invoice.items
        : [
            {
              description: "Monthly Rent",
              amount: Number(invoice.rentAmount || invoice.amount || 0),
            },
            ...(Number(invoice.amount || 0) -
              Number(invoice.rentAmount || invoice.amount || 0) >
            0
              ? [
                  {
                    description: "Other Charges",
                    amount:
                      Number(invoice.amount || 0) -
                      Number(invoice.rentAmount || invoice.amount || 0),
                  },
                ]
              : []),
          ];

    setViewInvoice({
      ...invoice,
      id: invoice.id,
      month: invoice.month,
      date: invoice.date,
      dueDate: invoice.dueDate,
      amount: invoice.amount,
      items: invoiceItems,
      customerName: invoice.customerName,
      customerAddress: invoice.customerAddress,
      customerCity: invoice.customerCity,
      customerPhone: invoice.customerPhone,
    });

    try {
      await API.post(
        `/invoices/${invoice._id}/view-customer`
      );
    } catch (error) {
      console.error(
        "Customer invoice view logging failed:",
        error.response?.data?.message || error.message
      );
    }
  };

  // PREPARE INVOICE FOR DIRECT PRINT / SAVE PDF
  const handlePrintInvoice = (invoice) => {
    const invoiceItems =
      invoice.items?.length > 0
        ? invoice.items
        : [
            {
              description: "Monthly Rent",
              amount: Number(invoice.rentAmount || invoice.amount || 0),
            },
            ...(Number(invoice.amount || 0) -
              Number(invoice.rentAmount || invoice.amount || 0) >
            0
              ? [
                  {
                    description: "Other Charges",
                    amount:
                      Number(invoice.amount || 0) -
                      Number(invoice.rentAmount || invoice.amount || 0),
                  },
                ]
              : []),
          ];

    setPrintInvoice({
      ...invoice,
      id: invoice.id,
      month: invoice.month,
      date: invoice.date,
      dueDate: invoice.dueDate,
      amount: invoice.amount,
      items: invoiceItems,
      customerName: invoice.customerName,
      customerAddress: invoice.customerAddress,
      customerCity: invoice.customerCity,
      customerPhone: invoice.customerPhone,
    });
  };

  // CLOSE INVOICE PREVIEW
  const closeInvoicePreview = () => {
    setViewInvoice(null);
  };

  // FINISH DIRECT PRINT
  const handlePrintComplete = () => {
    setPrintInvoice(null);
  };

  // OPEN UPLOAD MODAL
  const handleOpenUpload = (invoice, fromHistory = false) => {
    setUploadOpenedFromHistory(fromHistory);

    setSelectedInvoice(invoice);
    setSelectedFile(null);
    setProofAmount(String(getBalance(invoice)));
    setPaymentDate(new Date().toLocaleDateString("en-CA"));
    setPaymentMethod("Bank Transfer");
  };

  // CLOSE UPLOAD MODAL AND RETURN TO PREVIOUS SCREEN
  const closeModal = () => {
    if (submitting) return;

    setSelectedInvoice(null);
    setSelectedFile(null);

    if (!uploadOpenedFromHistory) {
      setHistoryInvoice(null);
    }

    setUploadOpenedFromHistory(false);
  };

  // SUBMIT PAYMENT PROOF / CASH REQUEST
  const handleSubmitProof = async (e) => {
    e.preventDefault();

    const isCash = paymentMethod === "Cash (Hand-to-Hand)";

    if (!isCash && !selectedFile) {
      alert("Please select a payment proof file.");
      return;
    }

    const amount = Number(proofAmount);
    const balance = getBalance(selectedInvoice);

    if (!amount || amount <= 0 || amount > balance) {
      alert(
        "Please enter a valid amount within the remaining balance."
      );
      return;
    }

    try {
      setSubmitting(true);

      // Vercel rejects request bodies over 4.5 MB, so large phone photos
      // are compressed in the browser before the request is sent.
      const fileToUpload = isCash
        ? null
        : await preparePaymentProofFile(selectedFile);

      const formData = new FormData();

      formData.append("invoiceId", selectedInvoice._id);
      formData.append("amount", String(amount));
      formData.append("paymentDate", paymentDate);
      formData.append("paymentMethod", paymentMethod);

      if (fileToUpload) {
        formData.append("proofFile", fileToUpload);
      }

      await API.post("/payment-proofs", formData);

      // Close upload modal after successful submission
      setSelectedInvoice(null);
      setSelectedFile(null);
      setHistoryInvoice(null);
      setUploadOpenedFromHistory(false);

      await fetchInvoices();

      alert(
        isCash
          ? "Cash payment request submitted successfully. Your payment will be recorded after Admin confirms receipt."
          : "Payment proof submitted successfully. Awaiting admin review."
      );
    } catch (error) {
      console.error("Payment proof submission error:", error);

      const message =
        error.response?.status === 413
          ? "File is too large. Please upload a file smaller than 4 MB."
          : error.response?.data?.message ||
            error.message ||
            "Unable to submit payment request. Please try again.";

      alert(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="admin-main">
      <Header
        title="My Invoices"
        subtitle="View invoices, payment status and remaining balance."
      />

      {/* MY INVOICES TABLE */}
      <div className="invoice-table-container my-invoices-container">
        <table className="invoice-table my-invoices-table">
          <thead>
            <tr>
              <th>Invoice No.</th>
              <th>Billing Month</th>
              <th>Invoice Date</th>
              <th>Due Date</th>
              <th>Invoice Amount</th>
              <th>Paid Amount</th>
              <th>Remaining Balance</th>
              <th>Payment Status</th>
              <th>Proof Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="10">Loading invoices...</td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan="10">No invoices available.</td>
              </tr>
            ) : (
              invoices.map((invoice) => {
                const received = getReceivedAmount(invoice);
                const balance = getBalance(invoice);
                const status = getPaymentStatus(invoice);
                const latestProof = invoice.proofs?.[0];

                return (
                  <tr key={invoice._id}>
                    <td data-label="Invoice No.">{invoice.id}</td>

                    <td data-label="Billing Month">
                      {formatBillingMonth(invoice.month)}
                    </td>

                    <td data-label="Invoice Date">
                      {formatDate(invoice.date)}
                    </td>

                    <td data-label="Due Date">
                      {formatDate(invoice.dueDate)}
                    </td>

                    <td data-label="Invoice Amount">
                      {formatPKR(invoice.amount)}
                    </td>

                    <td data-label="Paid Amount">
                      {formatPKR(received)}
                    </td>

                    <td data-label="Remaining Balance">
                      {formatPKR(balance)}
                    </td>

                    <td data-label="Payment Status">
                      <span
                        className={`status ${status
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {status}
                      </span>
                    </td>

                    <td data-label="Proof Status">
                      {latestProof ? (
                        <span
                          className={`status ${getProofStatusClass(
                            latestProof.status
                          )}`}
                        >
                          {latestProof.status === "Pending"
                            ? "Submitted"
                            : latestProof.status}
                        </span>
                      ) : (
                        <span className="status">Not Submitted</span>
                      )}
                    </td>

                    {/* ALL FOUR ACTIONS */}
                    <td
                      data-label="Actions"
                      className="my-invoice-actions"
                    >
                      <div
                        className="my-invoice-icon-actions"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "7px",
                          flexWrap: "wrap",
                        }}
                      >
                        {/* VIEW INVOICE */}
                        <button
                          type="button"
                          className="my-invoice-icon-button"
                          title="View Invoice"
                          aria-label="View Invoice"
                          onClick={() => handleViewInvoice(invoice)}
                          style={{
                            ...iconButtonStyle,
                            background: "#E5EFE5",
                            borderColor: "#C8D9C8",
                            color: "#526D58",
                          }}
                        >
                          <Eye size={18} />
                        </button>

                        {/* DIRECT PRINT / SAVE AS PDF */}
                        <button
                          type="button"
                          className="my-invoice-icon-button"
                          title="Print / Save as PDF"
                          aria-label="Print / Save as PDF"
                          onClick={() => handlePrintInvoice(invoice)}
                          style={{
                            ...iconButtonStyle,
                            background: "#E8EDF3",
                            borderColor: "#D0D9E3",
                            color: "#52677F",
                          }}
                        >
                          <Printer size={18} />
                        </button>

                        {/* PAYMENT HISTORY */}
                        <button
                          type="button"
                          className="my-invoice-icon-button"
                          title="Payment History"
                          aria-label="Payment History"
                          onClick={() => setHistoryInvoice(invoice)}
                          style={{
                            ...iconButtonStyle,
                            background: "#E8EDF3",
                            borderColor: "#D0D9E3",
                            color: "#52677F",
                          }}
                        >
                          <History size={18} />
                        </button>

                        {/* UPLOAD / RESUBMIT PROOF */}
                        <button
                          type="button"
                          className="my-invoice-icon-button"
                          title={
                            balance <= 0
                              ? "Invoice Fully Paid"
                              : latestProof?.status === "Pending"
                                ? "Proof Already Submitted"
                                : latestProof?.status === "Rejected"
                                  ? "Resubmit Proof"
                                  : "Upload Proof"
                          }
                          aria-label="Upload / Resubmit Proof"
                          onClick={() => {
                            if (balance > 0 && latestProof?.status === "Pending") {
                              alert(
                                "Your payment proof is already submitted and awaiting admin review."
                              );
                              return;
                            }

                            handleOpenUpload(invoice);
                          }}
                          style={{
                            ...iconButtonStyle,
                            background: "#E5EFE5",
                            borderColor: "#C8D9C8",
                            color: "#526D58",
                          }}
                        >
                          <Upload size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* DIRECT PRINT COMPONENT - NO PREVIEW MODAL */}
      {printInvoice && (
        <div className="direct-invoice-print">
          <InvoiceTemplate
            invoice={printInvoice}
            autoPrint={true}
            onPrintComplete={handlePrintComplete}
          />
        </div>
      )}

      {/* CUSTOMER INVOICE VIEW MODAL */}
      {viewInvoice && (
        <div
          className="invoice-modal"
          onClick={closeInvoicePreview}
        >
          <div
            className="invoice-modal-content invoice-template-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="invoice-preview-heading">
              <h2>Invoice Preview</h2>

              <button
                type="button"
                className="modal-close-icon"
                onClick={closeInvoicePreview}
                aria-label="Back to My Invoices"
                title="Back"
              >
                <X size={21} />
              </button>
            </div>

            <InvoiceTemplate invoice={viewInvoice} />
          </div>
        </div>
      )}

      {/* UPLOAD PAYMENT PROOF / CASH REQUEST MODAL */}
      {selectedInvoice && (
        <div
          className="invoice-modal"
          onClick={closeModal}
        >
          <div
            className="invoice-modal-content proof-upload-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="invoice-preview-heading">
              <h2>
                {isCashPayment
                  ? "Submit Cash Payment Request"
                  : "Upload Payment Proof"}
              </h2>

              <button
                type="button"
                className="modal-close-icon"
                onClick={closeModal}
                disabled={submitting}
                aria-label="Back"
                title="Back"
              >
                <X size={21} />
              </button>
            </div>

            <div className="payment-detail">
              <span>Invoice Number</span>
              <strong>{selectedInvoice.id}</strong>
            </div>

            <div className="payment-detail">
              <span>Invoice Amount</span>
              <strong>{formatPKR(selectedInvoice.amount)}</strong>
            </div>

            <div className="payment-detail">
              <span>Already Paid</span>
              <strong>
                {formatPKR(getReceivedAmount(selectedInvoice))}
              </strong>
            </div>

            <div className="payment-detail">
              <span>Remaining Balance</span>
              <strong>{formatPKR(getBalance(selectedInvoice))}</strong>
            </div>

            {getBalance(selectedInvoice) <= 0 ? (
              <div className="fully-paid-proof-notice" style={{ marginTop: "14px" }}>
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: "8px",
                    background: "#eaf4ec",
                    border: "1px solid #b9d7bf",
                    color: "#255232",
                    fontWeight: 600,
                    marginBottom: "14px",
                  }}
                >
                  This invoice is fully paid.
                </div>

                <h4 style={{ margin: "0 0 10px", fontSize: "14px" }}>
                  Previously Uploaded Payment Proofs
                </h4>

                {selectedInvoice.proofs?.length > 0 ? (
                  <div style={{ display: "grid", gap: "10px", maxHeight: "260px", overflowY: "auto" }}>
                    {selectedInvoice.proofs.map((proof, index) => (
                      <div
                        className="payment-proof-card"
                        key={proof._id || index}
                      >
                        <strong>
                          {proof.proofFile ||
                            (proof.paymentMethod === "Cash (Hand-to-Hand)"
                              ? "Cash payment request (no file required)"
                              : "No file uploaded")}
                        </strong>
                        <span className={`status ${getProofStatusClass(proof.status)}`}>
                          {proof.status === "Pending"
                            ? "Submitted - Under Review"
                            : proof.status}
                        </span>
                        <p>Payment Method: {proof.paymentMethod || "—"}</p>
                        <p>Payment Amount: {formatPKR(proof.amount)}</p>
                        <p>Payment Date: {formatDate(proof.paymentDate)}</p>
                        {proof.proofFile && (
                          <a
                            href={`${API.defaults.baseURL}/payment-proofs/file/${encodeURIComponent(
                              proof.proofFile
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: "inline-block",
                              marginTop: "6px",
                              fontSize: "13px",
                              fontWeight: 600,
                              color: "#2f6b43",
                              textDecoration: "underline",
                            }}
                          >
                            View Proof File
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>
                    No payment proofs have been uploaded for this invoice.
                  </p>
                )}

                <div className="invoice-form-actions" style={{ marginTop: "16px" }}>
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => setSelectedInvoice(null)}
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitProof}>
              <label className="proof-upload-label">
                Payment Amount
              </label>

              <input
                type="number"
                min="1"
                max={getBalance(selectedInvoice)}
                step="0.01"
                value={proofAmount}
                onChange={(e) => setProofAmount(e.target.value)}
                required
              />

              <label className="proof-upload-label">
                Payment Date
              </label>

              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
              />

              <label className="proof-upload-label">
                Payment Method
              </label>

              <select
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value);
                  setSelectedFile(null);
                }}
                required
              >
                <option value="Bank Transfer">Bank Transfer</option>

                <option value="Cash (Hand-to-Hand)">
                  Cash (Hand-to-Hand)
                </option>

                <option value="Online Transfer">
                  Online Transfer
                </option>

                <option value="Other">Other</option>
              </select>

              {/* CASH PAYMENT INFORMATION */}
              {isCashPayment ? (
                <div className="proof-upload-note">
                  <strong>Cash Payment Instructions</strong>

                  <p>
                    No receipt or file is required for hand-to-hand cash.
                  </p>

                  <p>
                    Submit this request only after handing the cash to the
                    Admin. Your payment will be recorded after the Admin
                    confirms receipt.
                  </p>
                </div>
              ) : (
                <>
                  <label className="proof-upload-label">
                    Select Payment Proof
                  </label>

                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) =>
                      setSelectedFile(e.target.files[0] || null)
                    }
                    required
                  />

                  {selectedFile && (
                    <p className="selected-file-name">
                      Selected: {selectedFile.name}
                    </p>
                  )}

                  <p className="proof-upload-note">
                    Upload proof for your remaining balance.
                    Accepted formats: PDF, JPG, PNG and other image
                    formats. Large images are compressed automatically;
                    files must be under 4 MB.
                  </p>
                </>
              )}

              <div className="invoice-form-actions">
                <button
                  type="button"
                  className="action-button"
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="proof-submit-button"
                  disabled={submitting}
                >
                  {submitting
                    ? "Submitting..."
                    : isCashPayment
                      ? "Submit Cash Request"
                      : "Submit Proof"}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {/* PAYMENT HISTORY MODAL */}
      {historyInvoice && !selectedInvoice && (
        <div
          className="invoice-modal"
          onClick={() => setHistoryInvoice(null)}
        >
          <div
            className="invoice-modal-content payment-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="invoice-preview-heading">
              <h2>Payment History</h2>

              <button
                type="button"
                className="modal-close-icon"
                onClick={() => setHistoryInvoice(null)}
                aria-label="Back to My Invoices"
                title="Back"
              >
                <X size={21} />
              </button>
            </div>

            <div className="payment-detail">
              <span>Invoice Number</span>
              <strong>{historyInvoice.id}</strong>
            </div>

            {/* PAYMENT PROOF / CASH REQUEST SECTION */}
            <div className="payment-proof-section">
              <h3>Payment Proof & Cash Requests</h3>

              {historyInvoice.proofs?.length > 0 ? (
                historyInvoice.proofs.map((proof, index) => (
                  <div
                    className="payment-proof-card"
                    key={proof._id || index}
                  >
                    <strong>
                      {proof.proofFile ||
                        (proof.paymentMethod === "Cash (Hand-to-Hand)"
                          ? "Cash payment request (no file required)"
                          : "No file uploaded")}
                    </strong>

                    <span
                      className={`status ${getProofStatusClass(
                        proof.status
                      )}`}
                    >
                      {proof.status === "Pending"
                        ? "Submitted - Under Review"
                        : proof.status}
                    </span>

                    <p>
                      Payment Method: {proof.paymentMethod || "—"}
                    </p>

                    <p>
                      Payment Amount: {formatPKR(proof.amount)}
                    </p>

                    <p>
                      Payment Date: {formatDate(proof.paymentDate)}
                    </p>

                    <p>
                      Submitted At:{" "}
                      {proof.createdAt
                        ? new Date(proof.createdAt).toLocaleString(
                            "en-PK",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true,
                            }
                          )
                        : "—"}
                    </p>

                    {proof.reviewNote && (
                      <p>Admin Note: {proof.reviewNote}</p>
                    )}
                  </div>
                ))
              ) : (
                <div className="payment-proof-card">
                  <strong>
                    No payment proof or cash request submitted
                  </strong>

                  <p>
                    There are no submitted payment requests for this
                    invoice yet.
                  </p>
                </div>
              )}
            </div>

            {/* PAYMENT SUMMARY */}
            <h3>Payment Summary</h3>

            <div className="payment-detail">
              <span>Invoice Amount</span>
              <strong>{formatPKR(historyInvoice.amount)}</strong>
            </div>

            <div className="payment-detail">
              <span>Total Paid</span>
              <strong>
                {formatPKR(getReceivedAmount(historyInvoice))}
              </strong>
            </div>

            <div className="payment-detail">
              <span>Remaining Balance</span>
              <strong>{formatPKR(getBalance(historyInvoice))}</strong>
            </div>

            {/* PAYMENT RECORDS */}
            <h3>Payment Details</h3>

            <div className="invoice-table-container">
              <table className="invoice-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Reference</th>
                  </tr>
                </thead>

                <tbody>
                  {historyInvoice.payments?.length > 0 ? (
                    historyInvoice.payments.map((payment, index) => (
                      <tr key={index}>
                        <td>{formatDate(payment.date)}</td>
                        <td>{formatPKR(payment.amount)}</td>
                        <td>{payment.method || "—"}</td>
                        <td>{payment.reference || "—"}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4">
                        No payments received yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* SUBMIT PAYMENT OPTION */}
            {getBalance(historyInvoice) > 0 && (
              <div className="invoice-form-actions">
                {historyInvoice.proofs?.[0]?.status === "Pending" ? (
                  <span className="status pending">
                    Payment Request Under Review
                  </span>
                ) : (
                  <button
                    type="button"
                    className="proof-submit-button"
                    onClick={() =>
                      handleOpenUpload(historyInvoice, true)
                    }
                  >
                    {historyInvoice.proofs?.[0]?.status === "Rejected"
                      ? "Resubmit Payment Proof"
                      : "Submit Payment"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

export default MyInvoices;
