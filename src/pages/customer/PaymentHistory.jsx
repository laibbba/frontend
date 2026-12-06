
import { useState, useEffect } from "react";
import { X } from "lucide-react";
import Header from "../../components/Header";
import API from "../../services/api";

const SERVER_URL = import.meta.env.VITE_SERVER_URL;

function PaymentHistory() {
  const [payments, setPayments] = useState([]);
  const [proofs, setProofs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProof, setSelectedProof] = useState(null);

  // PAYMENT PROOF FILE URL
  const getProofUrl = (fileName) => {
    if (!fileName) return "";

    if (fileName.startsWith("http")) {
      return fileName;
    }

    const cleanFileName = fileName.replace(/^\/+/, "");

    return `${SERVER_URL}/uploads/payment-proofs/${cleanFileName}`;
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [paymentsResponse, proofsResponse] = await Promise.all([
          API.get("/payments/my"),
          API.get("/payment-proofs/my"),
        ]);

        setPayments(paymentsResponse.data.data || []);
        setProofs(proofsResponse.data.data || []);
      } catch (error) {
        alert(
          error.response?.data?.message ||
            "Failed to load payment history"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Payment proof records
  const proofPayments = proofs.map((proof) => ({
    ...proof,
    isProofOnly: proof.status !== "Approved",
    _id: proof._id,
    amountReceived: proof.amount,
    invoice: proof.invoice,
    paymentDate: proof.paymentDate,
    paymentMethod: proof.paymentMethod,
    proofStatus: proof.status,
    adminNote: proof.reviewNote,
    proofFile: proof.proofFile,
    payment: proof.payment,
  }));

  // Actual payments with their related approved proofs
  const actualPayments = payments.map((payment) => {
    const relatedProof = proofs.find(
      (proof) =>
        proof.status === "Approved" &&
        (
          proof.payment?._id === payment._id ||
          proof.payment === payment._id
        )
    );

    return {
      ...payment,
      relatedProof,
      proofStatus: relatedProof?.status || "Not Submitted",
    };
  });

  // Combine actual payments and non-approved proofs
  const allPayments = [
    ...actualPayments,
    ...proofPayments.filter(
      (proof) => proof.status !== "Approved"
    ),
  ].sort(
    (a, b) =>
      new Date(b.paymentDate) - new Date(a.paymentDate)
  );

  return (
    <main className="admin-main">
      <Header
        title="Payment History"
        subtitle="View your previous payments and their status."
      />

      <div className="invoice-table-container">
        <table className="invoice-table customer-payment-table">
          <thead>
            <tr>
              <th>Payment / Proof ID</th>
              <th>Invoice No.</th>
              <th>Payment Amount</th>
              <th>Payment Date</th>
              <th>Payment Method</th>
              <th>Payment Status</th>
              <th>Proof Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" className="invoice-empty">
                  Loading payments...
                </td>
              </tr>
            ) : allPayments.length === 0 ? (
              <tr>
                <td colSpan="8" className="invoice-empty">
                  No payment history found.
                </td>
              </tr>
            ) : (
              allPayments.map((payment) => {
                const paymentStatus =
                  payment.paymentStatus ||
                  payment.invoice?.status ||
                  "Not Recorded";

                return (
                  <tr key={payment._id}>
                    <td data-label="Payment / Proof ID">
                      {payment.isProofOnly
                        ? "Proof Submission"
                        : payment._id}
                    </td>

                    <td data-label="Invoice No.">
                      {payment.invoice?.invoiceNumber || "N/A"}
                    </td>

                    <td data-label="Payment Amount">
                      PKR{" "}
                      {Number(
                        payment.amountReceived
                      ).toLocaleString()}
                    </td>

                    <td data-label="Payment Date">
                      {formatDate(payment.paymentDate)}
                    </td>

                    <td data-label="Payment Method">{payment.paymentMethod}</td>

                    <td data-label="Payment Status">
                      <span
                        className={`status ${
                          paymentStatus === "Paid"
                            ? "paid"
                            : paymentStatus === "Partially Paid"
                            ? "partially-paid"
                            : "pending"
                        }`}
                      >
                        {paymentStatus}
                      </span>
                    </td>

                    <td data-label="Proof Status">
                      <span
                        className={`status ${
                          payment.proofStatus === "Approved"
                            ? "paid"
                            : payment.proofStatus === "Rejected"
                            ? "rejected"
                            : "partially-paid"
                        }`}
                      >
                        {payment.proofStatus || "Not Submitted"}
                      </span>
                    </td>

                    <td data-label="Action">
                      {(payment.isProofOnly ||
                        payment.relatedProof) && (
                        <button
                          className="btn btn-primary"
                          onClick={() =>
                            setSelectedProof(
                              payment.isProofOnly
                                ? payment
                                : payment.relatedProof
                            )
                          }
                        >
                          View Details
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Payment Proof Details Modal */}
      {selectedProof && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedProof(null)}
        >
          <div
            className="modal-content payment-proof-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="payment-proof-modal-close"
              onClick={() => setSelectedProof(null)}
              aria-label="Close payment proof details"
            >
              <X size={21} />
            </button>

            <h2>Payment Proof Details</h2>

            <p>
              <strong>Invoice:</strong>{" "}
              {selectedProof.invoice?.invoiceNumber || "N/A"}
            </p>

            <p>
              <strong>Amount:</strong> PKR{" "}
              {Number(
                selectedProof.amountReceived ??
                  selectedProof.amount
              ).toLocaleString()}
            </p>

            <p>
              <strong>Payment Date:</strong>{" "}
              {formatDate(selectedProof.paymentDate)}
            </p>

            <p>
              <strong>Payment Method:</strong>{" "}
              {selectedProof.paymentMethod}
            </p>

            <p className="proof-status-detail">
              <strong>Proof Status:</strong>

              <span
                className={`proof-status-badge ${
                  (selectedProof.proofStatus || selectedProof.status) === "Approved"
                    ? "proof-approved"
                    : (selectedProof.proofStatus || selectedProof.status) === "Rejected"
                    ? "proof-rejected"
                    : "proof-pending"
                }`}
              >
                {selectedProof.proofStatus || selectedProof.status || "Not Submitted"}
              </span>
            </p>

            {selectedProof.proofFile && (
              <div>
                <p>
                  <strong>Uploaded Proof:</strong>
                </p>

                <a
                  href={getProofUrl(selectedProof.proofFile)}
                  target="_blank"
                  rel="noreferrer"
                >
                  View Uploaded File
                </a>
              </div>
            )}

            {selectedProof.adminNote && (
              <div className="admin-note">
                <strong>Admin Note:</strong>
                <p>{selectedProof.adminNote}</p>
              </div>
            )}

            <button
              className="btn btn-primary"
              onClick={() => setSelectedProof(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default PaymentHistory;
