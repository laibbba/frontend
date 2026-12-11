
import { useState, useEffect, useCallback, useRef } from "react";
import Header from "../../components/Header";
import InvoiceTemplate from "../../components/InvoiceTemplate";
import API, { getCachedResponse } from "../../services/api";

import {
  Eye,
  CircleDollarSign,
  ReceiptText,
  SquarePen,
  Trash2,
  Send,
  MoreVertical,
} from "lucide-react";

// DATE HELPERS
const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const displayDateToInput = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "";

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const formatPKR = (amount) =>
  `PKR ${Number(amount || 0).toLocaleString("en-PK")}`;

// BILLING MONTH HELPER
const getMonthName = (monthInput) => {
  if (!monthInput) return "";

  const value = String(monthInput).trim();

  if (/^[A-Za-z]+\s+\d{4}$/.test(value)) {
    return value;
  }

  const match = value.match(/^(\d{4})-(\d{2})$/);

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

const getLocalDateInput = () => {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
};

const calculateTotal = (items = []) =>
  items.reduce(
    (total, item) => total + (Number(item.amount) || 0),
    0
  );

const getReceivedAmount = (invoice) =>
  (invoice.payments || []).reduce(
    (sum, payment) =>
      sum + Number(payment.amountReceived || 0),
    0
  );

const getPaymentStatus = (invoiceAmount, receivedAmount) => {
  const balance =
    Number(invoiceAmount || 0) - Number(receivedAmount || 0);

  if (balance <= 0) return "Paid";
  if (receivedAmount > 0) return "Partially Paid";

  return "Pending";
};

// CONVERT BACKEND PAYMENT TO FRONTEND FORMAT
const mapPayment = (payment) => ({
  id: payment._id,
  amountReceived: Number(payment.amountReceived || 0),
  date: displayDateToInput(payment.paymentDate),
  method: payment.paymentMethod,
  reference: payment.reference || "",
});

// CONVERT BACKEND INVOICE TO FRONTEND FORMAT
const mapInvoice = (invoice, payments = []) => {
  const rentAmount = Number(invoice.rentAmount || 0);
  const totalAmount = Number(invoice.totalAmount || 0);

  const customerName =
    typeof invoice.customer === "object"
      ? invoice.customer?.name || ""
      : "";

  const customerAddress =
    typeof invoice.customer === "object"
      ? invoice.customer?.address || ""
      : "";

  const customerCity =
    typeof invoice.customer === "object"
      ? invoice.customer?.city || ""
      : "";

  const customerPhone =
    typeof invoice.customer === "object"
      ? invoice.customer?.phone || ""
      : "";

  // ORIGINAL ITEMS OR OLD INVOICE FALLBACK
  const invoiceItems =
    Array.isArray(invoice.items) && invoice.items.length > 0
      ? invoice.items.map((item) => ({
          description: item.description || "",
          amount: Number(item.amount || 0),
        }))
      : [
          {
            description: "Monthly Rent",
            amount: rentAmount,
          },
          ...(totalAmount > rentAmount
            ? [
                {
                  description: "Others",
                  amount: totalAmount - rentAmount,
                },
              ]
            : []),
        ];

  return {
    backendId: invoice._id,
    id: invoice.invoiceNumber,

    customer:
      typeof invoice.customer === "object"
        ? invoice.customer?._id
        : invoice.customer,

    customerName,
    customerAddress,
    customerCity,
    customerPhone,

    billingMonth: invoice.billingMonth || "",
    month: getMonthName(invoice.billingMonth),
    monthInput: invoice.billingMonth || "",

    date: invoice.invoiceDate
      ? String(invoice.invoiceDate).slice(0, 10)
      : "",

    dueDate: invoice.dueDate
      ? String(invoice.dueDate).slice(0, 10)
      : "",

    items: invoiceItems,

    amount: totalAmount,
    status: invoice.status || "Pending",
    deliveryStatus: invoice.deliveryStatus || "Draft",
    payments,
  };
};

function Invoices() {
  const cachedInvoices = getCachedResponse("/invoices");
  const cachedCustomers = getCachedResponse("/users/customers");
  const [invoices, setInvoices] = useState(cachedInvoices?.data || []);
  const [customers, setCustomers] = useState(cachedCustomers?.data || []);
  const [loading, setLoading] = useState(!(cachedInvoices && cachedCustomers));
  const [sendingInvoiceId, setSendingInvoiceId] = useState(null);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const savingRef = useRef(false);

  const [editorInvoice, setEditorInvoice] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [editingId, setEditingId] = useState(null);

  // THREE DOT MENU STATE
  const [openMenuId, setOpenMenuId] = useState(null);

  // PAYMENT MODAL STATE
  const [paymentInvoiceId, setPaymentInvoiceId] = useState(null);

  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    date: getLocalDateInput(),
    method: "Bank Transfer",
    reference: "",
  });

  // RECEIPT MODAL STATE
  const [receiptInvoiceId, setReceiptInvoiceId] = useState(null);

  const paymentInvoice = invoices.find(
    (invoice) => invoice.backendId === paymentInvoiceId
  );

  const receiptInvoice = invoices.find(
    (invoice) => invoice.backendId === receiptInvoiceId
  );

  const paymentReceived = paymentInvoice
    ? getReceivedAmount(paymentInvoice)
    : 0;

  const paymentBalance = paymentInvoice
    ? Math.max(
        0,
        Number(paymentInvoice.amount || 0) - paymentReceived
      )
    : 0;

  // LOAD INVOICES AND PAYMENT HISTORY
  const loadInvoices = useCallback(async () => {
    try {
      const [invoiceResponse, paymentResponse] = await Promise.all([
        API.get("/invoices"),
        API.get("/payments"),
      ]);

      const backendInvoices = invoiceResponse.data.data || [];
      const backendPayments = paymentResponse.data.data || [];

      const paymentsByInvoice = backendPayments.reduce((acc, payment) => {
        const invId = String(payment.invoice?._id || payment.invoice || "");
        if (!invId) return acc;
        if (!acc[invId]) acc[invId] = [];
        acc[invId].push(mapPayment(payment));
        return acc;
      }, {});

      const mappedInvoices = backendInvoices.map((invoice) => {
        const payments = paymentsByInvoice[String(invoice._id)] || [];
        return mapInvoice(invoice, payments);
      });

      setInvoices(mappedInvoices);
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to load invoices."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // LOAD CUSTOMERS
  const loadCustomers = useCallback(async () => {
    try {
      const response = await API.get("/users/customers");

      setCustomers(response.data.data || []);
    } catch (error) {
      console.error(
        "Customers loading failed:",
        error.response?.data?.message || error.message
      );
    }
  }, []);

  useEffect(() => {
    loadInvoices();
    loadCustomers();
  }, [loadInvoices, loadCustomers]);

  // CLOSE ACTION MENU ON OUTSIDE CLICK OR ESCAPE
  useEffect(() => {
    if (!openMenuId) return;

    const handleOutsideClick = (event) => {
      if (!event.target.closest(".invoice-actions-menu")) {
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

  // OPEN NEW INVOICE
  const openCreateInvoice = () => {
    setEditingId(null);
    setSelectedInvoice(null);

    setEditorInvoice({
      id: "",
      customer: "",
      customerName: "",
      customerAddress: "",
      customerCity: "",
      customerPhone: "",
      billingMonth: "",
      month: "",
      monthInput: "",
      date: getLocalDateInput(),
      dueDate: "",
      items: [
        { description: "Monthly Rent", amount: "" },
        { description: "Others", amount: "0" },
      ],
      amount: 0,
      status: "Pending",
      deliveryStatus: "Draft",
      payments: [],
    });
  };

  // UPDATE INVOICE DATA
  const handleInvoiceChange = (updatedInvoice) => {
    setEditorInvoice(updatedInvoice);
  };

  // ADD ITEM ROW
  const addItemRow = () => {
    setEditorInvoice((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { description: "", amount: "" },
      ],
    }));
  };

  // REMOVE ITEM ROW
  const removeItemRow = (index) => {
    setEditorInvoice((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  // VALIDATE INVOICE
  const validateInvoice = () => {
    const invoiceNumber = String(editorInvoice.id || "").trim();

    if (!invoiceNumber) {
      alert("Please enter an Invoice Number.");
      return false;
    }

    if (invoiceNumber.length > 6) {
      alert("Invoice Number cannot exceed 6 characters.");
      return false;
    }

    const duplicateNumber = invoices.some(
      (invoice) =>
        invoice.id.trim().toLowerCase() === invoiceNumber.toLowerCase() &&
        invoice.backendId !== editingId
    );

    if (duplicateNumber) {
      alert("This Invoice Number already exists.");
      return false;
    }

    if (!editorInvoice.customer) {
      alert("Please select a Customer.");
      return false;
    }

    if (
      !editorInvoice.monthInput ||
      !editorInvoice.date ||
      !editorInvoice.dueDate
    ) {
      alert(
        "Please complete Billing Month, Invoice Date and Due Date."
      );
      return false;
    }

    if (editorInvoice.dueDate < editorInvoice.date) {
      alert("Due Date cannot be earlier than Invoice Date.");
      return false;
    }

    const validItems = editorInvoice.items.every(
      (item) =>
        String(item.description || "").trim() !== "" &&
        item.amount !== "" &&
        Number.isFinite(Number(item.amount)) &&
        Number(item.amount) >= 0
    );

    if (!validItems) {
      alert("Please complete all item descriptions and amounts.");
      return false;
    }

    const total = calculateTotal(editorInvoice.items);

    if (total <= 0) {
      alert("Invoice total must be greater than zero.");
      return false;
    }

    return true;
  };

  // PREPARE BACKEND PAYLOAD
  const prepareInvoicePayload = () => {
    const items = editorInvoice.items.map((item) => ({
      description: item.description.trim(),
      amount: Number(item.amount),
    }));

    const rentItem = items.find(
      (item) =>
        item.description.toLowerCase() === "monthly rent"
    );

    return {
      invoiceNumber: String(editorInvoice.id).trim(),
      customer: editorInvoice.customer,
      billingMonth: editorInvoice.monthInput,
      invoiceDate: editorInvoice.date,
      dueDate: editorInvoice.dueDate,
      rentAmount: rentItem?.amount || 0,
      totalAmount: calculateTotal(items),
      items,
    };
  };

  // SAVE OR UPDATE INVOICE
  const saveInvoice = async (deliveryStatus) => {
    if (savingRef.current) return;

    if (!validateInvoice()) return;

    savingRef.current = true;
    setSavingInvoice(true);

    try {
      const payload = prepareInvoicePayload();

      let emailSent;

      if (editingId) {
        const response = await API.put(`/invoices/${editingId}`, {
          ...payload,
          deliveryStatus,
        });

        emailSent = response.data.emailSent;
      } else {
        // Send status is included in the create request so the invoice is
        // created and emailed in a single operation (no duplicate submit).
        const response = await API.post("/invoices", {
          ...payload,
          deliveryStatus,
        });

        emailSent = response.data.emailSent;
      }

      setEditorInvoice(null);
      setEditingId(null);

      await loadInvoices();

      if (deliveryStatus === "Sent") {
        alert(
          emailSent === false
            ? "Invoice sent, but the email could not be delivered. Please check the email settings or try again."
            : "Invoice sent successfully."
        );
      } else {
        alert("Invoice saved as Draft.");
      }
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to save invoice."
      );
    } finally {
      savingRef.current = false;
      setSavingInvoice(false);
    }
  };

  // SAVE DRAFT
  const handleSaveDraft = () => {
    saveInvoice("Draft");
  };

  // SEND INVOICE FROM EDITOR
  const handleSendInvoice = () => {
    saveInvoice("Sent");
  };

  // DIRECT SEND FROM INVOICES TABLE
  const handleDirectSend = async (invoice) => {
    const confirmed = window.confirm(
      `Are you sure you want to send invoice ${invoice.id} to ${invoice.customerName || "this customer"}?`
    );

    if (!confirmed) return;

    try {
      setSendingInvoiceId(invoice.backendId);

      const response = await API.put(`/invoices/${invoice.backendId}`, {
        deliveryStatus: "Sent",
      });

      await loadInvoices();

      alert(
        response.data.emailSent === false
          ? "Invoice sent, but the email could not be delivered. Please check the email settings or try again."
          : "Invoice sent successfully."
      );
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to send invoice."
      );
    } finally {
      setSendingInvoiceId(null);
    }
  };

  // OPEN EXISTING INVOICE FOR EDITING
  const openEditInvoice = (invoice) => {
    setSelectedInvoice(null);
    setEditingId(invoice.backendId);

    setEditorInvoice({
      ...invoice,
      monthInput: invoice.billingMonth || invoice.monthInput || "",
      date: displayDateToInput(invoice.date),
      dueDate: displayDateToInput(invoice.dueDate),
      items: (invoice.items || []).map((item) => ({
        ...item,
        amount: String(item.amount ?? 0),
      })),
    });
  };

  // VIEW INVOICE + ACTIVITY LOG
  const handleViewInvoice = async (invoice) => {
    setEditorInvoice(null);

    // Open preview immediately
    setSelectedInvoice(invoice);

    // Save activity in backend
    try {
      await API.post(`/invoices/${invoice.backendId}/view`);
    } catch (error) {
      console.error(
        "Invoice view logging failed:",
        error.response?.data?.message || error.message
      );
    }
  };

  // OPEN PAYMENT FORM
  const openPaymentForm = (invoice) => {
    if (invoice.deliveryStatus !== "Sent") {
      alert("Payment can only be recorded for a Sent invoice.");
      return;
    }

    const balance =
      Number(invoice.amount || 0) - getReceivedAmount(invoice);

    if (balance <= 0) {
      alert("This invoice is already fully paid.");
      return;
    }

    setPaymentInvoiceId(invoice.backendId);

    setPaymentForm({
      amount: "",
      date: getLocalDateInput(),
      method: "Bank Transfer",
      reference: "",
    });
  };

  // RECORD PAYMENT IN BACKEND
  const handleRecordPayment = async () => {
    if (!paymentInvoice) return;

    const amount = Number(paymentForm.amount);

    if (
      !paymentForm.amount ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      alert("Please enter a valid payment amount.");
      return;
    }

    if (!paymentForm.date) {
      alert("Please select the payment date.");
      return;
    }

    if (amount > paymentBalance) {
      alert(
        `Payment cannot exceed the remaining balance of ${formatPKR(paymentBalance)}.`
      );
      return;
    }

    try {
      await API.post("/payments", {
        invoiceId: paymentInvoice.backendId,
        amountReceived: amount,
        paymentDate: paymentForm.date,
        paymentMethod: paymentForm.method,
        reference: paymentForm.reference.trim(),
      });

      setPaymentInvoiceId(null);

      await loadInvoices();

      alert("Payment recorded successfully.");
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to record payment."
      );
    }
  };

  // DELETE INVOICE
  const handleDeleteInvoice = async (backendId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this invoice?"
    );

    if (!confirmDelete) return;

    try {
      await API.delete(`/invoices/${backendId}`);

      await loadInvoices();

      alert("Invoice deleted successfully.");
    } catch (error) {
      alert(
        error.response?.data?.message ||
          "Unable to delete invoice."
      );
    }
  };

  // TOGGLE INVOICE ACTION MENU
  const toggleActionMenu = (invoiceId) => {
    setOpenMenuId((currentId) =>
      currentId === invoiceId ? null : invoiceId
    );
  };

  // INVOICE THREE DOT ACTION MENU
  const renderInvoiceMenu = (invoice) => (
    <div className="invoice-actions-menu">
      <button
        type="button"
        className="invoice-actions-trigger"
        onClick={() => toggleActionMenu(invoice.backendId)}
        aria-label="Invoice actions"
        aria-expanded={openMenuId === invoice.backendId}
        title="More actions"
      >
        <MoreVertical size={21} />
      </button>

      {openMenuId === invoice.backendId && (
        <div className="invoice-actions-dropdown">

          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              handleViewInvoice(invoice);
            }}
          >
            <Eye size={16} />
            <span>View Invoice</span>
          </button>

          {invoice.deliveryStatus === "Draft" && (
            <button
              type="button"
              disabled={sendingInvoiceId === invoice.backendId}
              onClick={() => {
                setOpenMenuId(null);
                handleDirectSend(invoice);
              }}
            >
              <Send size={16} />
              <span>
                {sendingInvoiceId === invoice.backendId
                  ? "Sending..."
                  : "Send Invoice"}
              </span>
            </button>
          )}

          <div className="invoice-actions-divider" />

          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              openPaymentForm(invoice);
            }}
          >
            <CircleDollarSign size={16} />
            <span>Record Payment</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              setReceiptInvoiceId(invoice.backendId);
            }}
          >
            <ReceiptText size={16} />
            <span>Payment History & Receipt</span>
          </button>

          <div className="invoice-actions-divider" />

          <button
            type="button"
            onClick={() => {
              setOpenMenuId(null);
              openEditInvoice(invoice);
            }}
          >
            <SquarePen size={16} />
            <span>Edit Invoice</span>
          </button>

          <button
            type="button"
            className="invoice-action-delete"
            onClick={() => {
              setOpenMenuId(null);
              handleDeleteInvoice(invoice.backendId);
            }}
          >
            <Trash2 size={16} />
            <span>Delete Invoice</span>
          </button>

        </div>
      )}
    </div>
  );

  // CANCEL EDITOR
  const closeEditor = () => {
    setEditorInvoice(null);
    setEditingId(null);
  };

  return (
    <main className="admin-main">

      {/* PAGE HEADER */}
      {!editorInvoice && (
        <>
          <div className="invoices-heading-row">
            <Header
              title="Invoices"
              subtitle="Create and manage customer invoices."
            />

            <button
              type="button"
              className="login-submit invoice-create-button"
              onClick={openCreateInvoice}
            >
              + Create Invoice
            </button>
          </div>

          {/* INVOICES TABLE */}
          <div className="invoice-table-container admin-invoices-container">
            <table className="invoice-table admin-invoices-table">
              <thead>
                <tr>
                  <th>Invoice No.</th>
                  <th>Billing Month</th>
                  <th>Invoice Date</th>
                  <th>Due Date</th>
                  <th>Amount</th>
                  <th>Payment Status</th>
                  <th>Delivery Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="invoice-empty">
                      Loading invoices...
                    </td>
                  </tr>
                ) : invoices.map((invoice) => {
                  const received = getReceivedAmount(invoice);

                  const paymentStatus = getPaymentStatus(
                    invoice.amount,
                    received
                  );

                  return (
                    <tr key={invoice.backendId}>
                      <td data-label="Invoice No.">{invoice.id}</td>
                      <td data-label="Billing Month">{invoice.month || "—"}</td>
                      <td data-label="Invoice Date">{formatDate(invoice.date)}</td>
                      <td data-label="Due Date">{formatDate(invoice.dueDate)}</td>
                      <td data-label="Amount">{formatPKR(invoice.amount)}</td>

                      <td data-label="Payment Status">
                        <span
                          className={`status ${paymentStatus
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {paymentStatus}
                        </span>
                      </td>

                      <td data-label="Delivery Status">
                        <span
                          className={`status ${
                            invoice.deliveryStatus?.toLowerCase() || "draft"
                          }`}
                        >
                          {invoice.deliveryStatus || "Draft"}
                        </span>
                      </td>

                      {/* THREE DOT ACTION MENU */}
                      <td data-label="Actions" className="invoice-actions">
                        {renderInvoiceMenu(invoice)}
                      </td>
                    </tr>
                  );
                })}

                {!loading && invoices.length === 0 && (
                  <tr>
                    <td colSpan="8" className="invoice-empty">
                      No invoices available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* EDITABLE INVOICE TEMPLATE */}
      {editorInvoice && (
        <InvoiceTemplate
          invoice={editorInvoice}
          customers={customers}
          editable={true}
          saving={savingInvoice}
          onInvoiceChange={handleInvoiceChange}
          onAddRow={addItemRow}
          onRemoveRow={removeItemRow}
          onSaveDraft={handleSaveDraft}
          onSend={handleSendInvoice}
          onCancel={closeEditor}
        />
      )}

      {/* READ-ONLY INVOICE PREVIEW */}
      {selectedInvoice && (
        <div className="invoice-modal">
          <div className="invoice-modal-content invoice-template-modal">
            <div className="invoice-preview-heading">
              <h2>Invoice Preview</h2>

              <button
                type="button"
                className="action-button"
                onClick={() => setSelectedInvoice(null)}
              >
                Close
              </button>
            </div>

            <InvoiceTemplate invoice={selectedInvoice} />
          </div>
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {paymentInvoice && (
        <div className="invoice-modal">
          <div className="invoice-modal-content payment-modal-content">
            <div className="invoice-preview-heading">
              <h2>Record Payment</h2>

              <button
                type="button"
                className="action-button"
                onClick={() => setPaymentInvoiceId(null)}
              >
                Close
              </button>
            </div>

            <div className="payment-detail">
              <p>
                <strong>Invoice:</strong> {paymentInvoice.id}
              </p>

              <p>
                <strong>Invoice Amount:</strong>{" "}
                {formatPKR(paymentInvoice.amount)}
              </p>

              <p>
                <strong>Received:</strong>{" "}
                {formatPKR(paymentReceived)}
              </p>

              <p>
                <strong>Remaining Balance:</strong>{" "}
                {formatPKR(paymentBalance)}
              </p>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleRecordPayment();
              }}
            >
              <label>
                Amount Received (PKR)

                <input
                  type="number"
                  min="1"
                  max={paymentBalance}
                  step="1"
                  value={paymentForm.amount}
                  onChange={(event) =>
                    setPaymentForm((prev) => ({
                      ...prev,
                      amount: event.target.value,
                    }))
                  }
                  placeholder="Enter received amount"
                  required
                />
              </label>

              <label>
                Payment Date

                <input
                  type="date"
                  value={paymentForm.date}
                  onChange={(event) =>
                    setPaymentForm((prev) => ({
                      ...prev,
                      date: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label>
                Payment Method

                <select
                  value={paymentForm.method}
                  onChange={(event) =>
                    setPaymentForm((prev) => ({
                      ...prev,
                      method: event.target.value,
                    }))
                  }
                  required
                >
                  <option>Bank Transfer</option>
                  <option>Cash</option>
                  <option>Cheque</option>
                  <option>Other</option>
                </select>
              </label>

              <label>
                Reference / Details (Optional)

                <input
                  type="text"
                  value={paymentForm.reference}
                  onChange={(event) =>
                    setPaymentForm((prev) => ({
                      ...prev,
                      reference: event.target.value,
                    }))
                  }
                  placeholder="Transaction ID or notes"
                />
              </label>

              <div className="payment-modal-actions">
                <button
                  type="button"
                  className="action-button"
                  onClick={() => setPaymentInvoiceId(null)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="payment-approve-button"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT HISTORY / RECEIPT MODAL */}
      {receiptInvoice && (
        <div className="invoice-modal">
          <div className="invoice-modal-content payment-modal-content receipt-modal-content">
            <div className="invoice-preview-heading receipt-modal-toolbar">
              <h2>Payment History & Receipt</h2>

              <div className="payment-modal-actions">
                <button
                  type="button"
                  className="action-button"
                  onClick={() => setReceiptInvoiceId(null)}
                >
                  Close
                </button>

                <button
                  type="button"
                  className="payment-approve-button"
                  onClick={() => window.print()}
                >
                  Print Receipt
                </button>
              </div>
            </div>

            <div className="receipt-print-area">
              <div className="receipt-heading">
                <h2>PAYMENT RECEIPT</h2>
                <p>Growmify</p>
              </div>

              <div className="receipt-details-grid">
                <div>
                  <span>Invoice Number</span>
                  <strong>{receiptInvoice.id}</strong>
                </div>

                <div>
                  <span>Billing Month</span>
                  <strong>
                    {getMonthName(receiptInvoice.billingMonth) || "—"}
                  </strong>
                </div>

                <div>
                  <span>Invoice Date</span>
                  <strong>{formatDate(receiptInvoice.date)}</strong>
                </div>

                <div>
                  <span>Due Date</span>
                  <strong>{formatDate(receiptInvoice.dueDate)}</strong>
                </div>
              </div>

              <div className="receipt-summary">
                <div>
                  <span>Invoice Total</span>
                  <strong>{formatPKR(receiptInvoice.amount)}</strong>
                </div>

                <div>
                  <span>Total Received</span>
                  <strong>
                    {formatPKR(getReceivedAmount(receiptInvoice))}
                  </strong>
                </div>

                <div>
                  <span>Balance Remaining</span>
                  <strong>
                    {formatPKR(
                      Math.max(
                        0,
                        Number(receiptInvoice.amount || 0) -
                          getReceivedAmount(receiptInvoice)
                      )
                    )}
                  </strong>
                </div>
              </div>

              <h3 className="receipt-history-title">
                Payment History
              </h3>

              {receiptInvoice.payments?.length > 0 ? (
                <table className="receipt-history-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Reference</th>
                    </tr>
                  </thead>

                  <tbody>
                    {receiptInvoice.payments.map((payment, index) => (
                      <tr key={payment.id || index}>
                        <td>{index + 1}</td>
                        <td>{formatDate(payment.date)}</td>
                        <td>{formatPKR(payment.amountReceived)}</td>
                        <td>{payment.method || "—"}</td>
                        <td>{payment.reference || "Not provided"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="receipt-no-payments">
                  No individual payment records have been added yet.
                </p>
              )}

              <p className="receipt-footer-note">
                This receipt summarizes the payments recorded against this invoice.
              </p>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}

export default Invoices;
