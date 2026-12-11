
import { useState, useEffect, useCallback } from "react";
import { Eye, X, Trash2 } from "lucide-react";
import Header from "../../components/Header";
import API, { getCachedResponse } from "../../services/api";
import {
  getPaymentProofUrl,
  isPdfFile,
} from "../../utils/paymentProofUrl";

const formatPKR = (amount) =>
  `PKR ${Number(amount || 0).toLocaleString("en-PK")}`;

const formatDate = (value) => {
  if (!value) return "â€”";

  return new Date(value).toLocaleDateString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function Payments() {
  const cachedPayments = getCachedResponse("/payment-proofs");
  const [payments, setPayments] = useState(cachedPayments?.data || []);
  const [loading, setLoading] = useState(!cachedPayments);
  const [error, setError] = useState("");

  const [selectedPayment, setSelectedPayment] = useState(null);
  const [modalType, setModalType] = useState("");
  const [reviewNote, setReviewNote] = useState("");

  // PAYMENT PROOF FILE URL
  const getProofUrl = (fileName) => getPaymentProofUrl(fileName);

  // FETCH PAYMENT PROOFS
  const fetchPayments = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setLoading(true);
      setError("");

      const response = await API.get("/payment-proofs");

      setPayments(response.data.data || []);
    } catch (err) {
      setPayments((prev) => {
        if (prev.length === 0) {
          setError(err.response?.data?.message || "Failed to load payment proofs.");
        }
        return prev;
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments(!cachedPayments);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // OPEN VIEW PROOF MODAL
  const handleViewProof = (payment) => {
    setSelectedPayment(payment);
    setReviewNote(payment.reviewNote || "");
    setModalType("proof");
  };

  // OPEN REVIEW MODAL
  const handleReview = () => {
    setReviewNote(selectedPayment?.reviewNote || "");
    setModalType("review");
  };

  // APPROVE / REJECT PAYMENT PROOF
  const handleSubmitReview = async (status) => {
    try {
      await API.patch(
        `/payment-proofs/${selectedPayment._id}/review`,
        {
          status,
          reviewNote,
        }
      );

      alert(
        status === "Approved"
          ? "Payment proof approved successfully!"
          : "Payment proof rejected successfully!"
      );

      setModalType("");
      setSelectedPayment(null);
      setReviewNote("");

      await fetchPayments();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Failed to review payment proof."
      );
    }
  };

  // DELETE PAYMENT PROOF
  const handleDelete = async (payment) => {
    const label = payment?.invoice?.invoiceNumber || "this payment";
    const confirmed = window.confirm(`Delete payment record for ${label}? This action cannot be undone.`);
    if (!confirmed) return;

    try {
      await API.delete(`/payment-proofs/${payment._id}`);
      if (selectedPayment?._id === payment._id) {
        closeModal();
      }
      await fetchPayments();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete payment proof.");
    }
  };

  // DELETE PAYMENT PROOF
  const handleDeletePayment = async (payment) => {
    const label = payment.invoice?.invoiceNumber || "this payment proof";
    const confirmed = window.confirm(
      `Delete payment proof for ${label}? This will remove the proof record${payment.status === "Approved" ? " and its recorded payment" : ""}.`
    );
    if (!confirmed) return;

    try {
      await API.delete(`/payment-proofs/${payment._id}`);
      setPayments((prev) => prev.filter((p) => p._id !== payment._id));
      if (selectedPayment?._id === payment._id) {
        closeModal();
      }
      alert("Payment proof deleted successfully.");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete payment proof.");
    }
  };

  // CLOSE MODAL
  const closeModal = () => {
    setModalType("");
    setSelectedPayment(null);
    setReviewNote("");
  };

  return (
    <main className="admin-main">
      <Header
        title="Payments"
        subtitle="Review and manage customer payments."
      />

      {/* PAYMENTS TABLE */}
      <div className="invoice-table-container">
        <table className="invoice-table payment-table">
          <thead>
            <tr>
              <th>Invoice No.</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>Payment Date</th>
              <th>Payment Status</th>
              <th>Proof Details</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="invoice-empty">
                  Loading payment proofs...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="6" className="invoice-empty">
                  {error}
                </td>
              </tr>
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan="6" className="invoice-empty">
                  No payments found.
                </td>
              </tr>
            ) : (
              payments.map((payment) => (
                <tr key={payment._id}>
                  <td data-label="Invoice No.">
                    {payment.invoice?.invoiceNumber || "â€”"}
                  </td>

                  <td data-label="Customer">
                    {payment.customer?.name || "â€”"}
                  </td>

                  <td data-label="Amount">{formatPKR(payment.amount)}</td>

                  <td data-label="Payment Date">{formatDate(payment.paymentDate)}</td>

                  <td data-label="Payment Status">
                    <span
                      className={`status ${
                        payment.status === "Approved"
                          ? "paid"
                          : payment.status === "Rejected"
                          ? "rejected"
                          : "pending"
                      }`}
                    >
                      {payment.status}
                    </span>
                  </td>

                  {/* PROOF DETAILS */}
                  <td data-label="Proof Details">
                    <div className="payment-proof-actions">
                      <span
                        className={`status ${
                          payment.status === "Approved"
                            ? "paid"
                            : payment.status === "Rejected"
                            ? "rejected"
                            : "pending"
                        }`}
                      >
                        {payment.status === "Pending"
                          ? "Submitted"
                          : payment.status}
                      </span>

                      <div className="payment-row-actions">
                        <button
                          type="button"
                          className="payment-proof-eye-button"
                          title="View Proof"
                          aria-label="View Proof"
                          onClick={() => handleViewProof(payment)}
                        >
                          <Eye size={19} />
                        </button>

                        <button
                          type="button"
                          className="payment-proof-eye-button payment-delete-button"
                          title="Delete"
                          aria-label="Delete payment proof"
                          onClick={() => handleDeletePayment(payment)}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* VIEW PROOF MODAL */}
      {modalType === "proof" && selectedPayment && (
        <div
          className="invoice-modal"
          onClick={closeModal}
        >
          <div
            className="invoice-modal-content payment-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="payment-modal-header">
              <h2>Payment Proof</h2>

              <button
                type="button"
                className="payment-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
                title="Close"
              >
                <X size={21} />
              </button>
            </div>

            <div className="payment-detail">
              <span>Invoice Number</span>
              <strong>
                {selectedPayment.invoice?.invoiceNumber || "â€”"}
              </strong>
            </div>

            <div className="payment-detail">
              <span>Customer</span>
              <strong>
                {selectedPayment.customer?.name || "â€”"}
              </strong>
            </div>

            <div className="payment-detail">
              <span>Amount</span>
              <strong>{formatPKR(selectedPayment.amount)}</strong>
            </div>

            <div className="payment-detail">
              <span>Payment Date</span>
              <strong>
                {formatDate(selectedPayment.paymentDate)}
              </strong>
            </div>

            <div className="payment-detail">
              <span>Payment Method</span>
              <strong>
                {selectedPayment.paymentMethod || "â€”"}
              </strong>
            </div>

            <div className="payment-detail">
              <span>Payment Status</span>
              <strong>{selectedPayment.status}</strong>
            </div>

            <div className="payment-detail">
              <span>Proof File</span>

              {selectedPayment.proofFile ? (
                <div style={{ marginTop: "10px" }}>
                  <a
                    href={getProofUrl(selectedPayment.proofFile)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open Proof File
                  </a>

                  {isPdfFile(selectedPayment.proofFile) ? (
                    <p
                      style={{
                        marginTop: "10px",
                        color: "#666",
                        fontSize: "14px",
                      }}
                    >
                      PDF file â€” open it in a new tab to view.
                    </p>
                  ) : (
                    <img
                      src={getProofUrl(selectedPayment.proofFile)}
                      alt="Payment Proof"
                      style={{
                        width: "100%",
                        maxWidth: "450px",
                        marginTop: "12px",
                        borderRadius: "8px",
                        border: "1px solid #ddd",
                      }}
                    />
                  )}
                </div>
              ) : (
                <strong>No file uploaded</strong>
              )}
            </div>

            <div className="payment-detail">
              <span>Submitted At</span>
              <strong>
                {selectedPayment.createdAt
                  ? new Date(
                      selectedPayment.createdAt
                    ).toLocaleString("en-PK")
                  : "â€”"}
              </strong>
            </div>

            {selectedPayment.reviewNote && (
              <div className="payment-detail">
                <span>Admin Note</span>
                <strong>{selectedPayment.reviewNote}</strong>
              </div>
            )}

            <div className="payment-modal-actions">
              <button
                className="action-button"
                onClick={closeModal}
              >
                Close
              </button>

              {selectedPayment.status === "Pending" && (
                <button
                  className="payment-edit-button"
                  onClick={handleReview}
                >
                  Review Payment
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* REVIEW PAYMENT MODAL */}
      {modalType === "review" && selectedPayment && (
        <div
          className="invoice-modal"
          onClick={() => setModalType("proof")}
        >
          <div
            className="invoice-modal-content payment-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="payment-modal-header">
              <h2>Review Payment</h2>

              <button
                type="button"
                className="payment-modal-close"
                onClick={() => setModalType("proof")}
                aria-label="Back to payment proof"
                title="Back"
              >
                <X size={21} />
              </button>
            </div>

            <div className="payment-detail">
              <span>Invoice Number</span>
              <strong>
                {selectedPayment.invoice?.invoiceNumber || "â€”"}
              </strong>
            </div>

            <div className="payment-detail">
              <span>Customer</span>
              <strong>
                {selectedPayment.customer?.name || "â€”"}
              </strong>
            </div>

            <div className="payment-detail">
              <span>Amount</span>
              <strong>{formatPKR(selectedPayment.amount)}</strong>
            </div>

            <div className="payment-detail">
              <span>Current Status</span>
              <strong>{selectedPayment.status}</strong>
            </div>

            <div className="invoice-form-group">
              <label>Admin Note</label>

              <textarea
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Enter review note (optional)"
                rows="3"
              />
            </div>

            <div className="payment-modal-actions">
              <button
                className="payment-reject-button"
                onClick={() => handleSubmitReview("Rejected")}
              >
                Reject
              </button>

              <button
                className="payment-approve-button"
                onClick={() => handleSubmitReview("Approved")}
              >
                Approve
              </button>
            </div>

            <div className="invoice-form-actions">
              <button
                className="action-button"
                onClick={() => setModalType("proof")}
              >
                Back
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default Payments;


