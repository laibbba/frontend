
import { useRef, useState, useLayoutEffect, useEffect } from "react";
import background from "../assets/invoice-background.png";
import API from "../services/api";

const PAGE_W = 793.7;
const PAGE_H = 1122.5;
const MIN_SCALE = 0.25;

const COMPANY = {
  name: "Growmify",
  address:
    "1st Floor Sahi Plaza, Adjacent to Kings Mall, Gujranwala, 52250, Pakistan",
  bankTitle: "GROWMIFY",
  bankIban: "PK48BAHL5663008100055901",
  bankName: "Bank AL Habib",
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(String(value).trim())
      ? `${String(value).trim()}T00:00:00`
      : value
  );

  if (isNaN(date.getTime())) return value;

  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

const toNumber = (value) =>
  Number(String(value ?? 0).replace(/[^0-9.]/g, "")) || 0;

const pkr = (number) =>
  `Pkr ${Number(number || 0).toLocaleString("en-US")}`;

function InvoiceTemplate({
  invoice,
  customers = [],
  editable = false,
  autoPrint = false,
  saving = false,
  onPrintComplete,
  onInvoiceChange,
  onAddRow,
  onRemoveRow,
  onSaveDraft,
  onSend,
  onCancel,
}) {
  const viewportRef = useRef(null);
  const autoPrintStarted = useRef(false);

  const [scale, setScale] = useState(1);
  const [printing, setPrinting] = useState(false);

  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (!element) return;

    const updateScale = () => {
      const availableWidth = element.clientWidth;
      const newScale = Math.min(1.2, availableWidth / PAGE_W);

      setScale(Math.max(MIN_SCALE, newScale));
    };

    updateScale();

    const observer = new ResizeObserver(updateScale);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const items = invoice?.items || [];

  const selectedCustomer = customers.find(
    (customer) => customer._id === invoice?.customer
  );

  const grandTotal = items.reduce(
    (total, item) => total + toNumber(item.amount),
    0
  );

  const updateField = (field, value) => {
    onInvoiceChange?.({
      ...invoice,
      [field]: value,
    });
  };

  const updateItem = (index, field, value) => {
    const updatedItems = items.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    );

    updateField("items", updatedItems);
  };

  // PRINT / SAVE PDF + ACTIVITY LOG
  const handlePrint = () => {
    if (printing) return;

    setPrinting(true);

    if (invoice?._id) {
      API.post(`/invoices/${invoice._id}/print`).catch((error) => {
        console.error(
          "Invoice print activity logging failed:",
          error.response?.data?.message || error.message
        );
      });
    }

    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      window.removeEventListener("afterprint", cleanup);
      setPrinting(false);
      onPrintComplete?.();
    };

    window.addEventListener("afterprint", cleanup);
    // Fallback for mobile browsers that do not fire afterprint reliably
    setTimeout(cleanup, 30000);

    window.print();
    setPrinting(false);
  };

  // AUTO PRINT WHEN OPENED FROM CUSTOMER INVOICES
  useEffect(() => {
    if (!autoPrint || autoPrintStarted.current || !invoice) return;

    autoPrintStarted.current = true;
    const rafId = requestAnimationFrame(() => {
      handlePrint();
    });

    return () => cancelAnimationFrame(rafId);
  }, [autoPrint, invoice]);

  if (!invoice) return null;

  return (
    <div className="inv-wrap">

      {/* TOP TOOLBAR */}
      {editable && (
        <div className="inv-edit-toolbar">
          <div className="inv-edit-heading">
            <h3>Create Invoice</h3>
            <p>Invoice #{invoice.id}</p>
          </div>

          <div className="inv-edit-actions">
            <button
              type="button"
              onClick={onSaveDraft}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Draft"}
            </button>

            <button
              type="button"
              onClick={onSend}
              disabled={saving}
            >
              {saving ? "Sending..." : "Send Invoice"}
            </button>

            <button
              type="button"
              className="inv-cancel-btn"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!editable && (
        <div className="inv-toolbar">
          <button
            type="button"
            onClick={handlePrint}
            disabled={printing}
          >
            {printing ? "Preparing..." : "Print / Save as PDF"}
          </button>
        </div>
      )}

      {/* INVOICE PAGE */}
      <div className="inv-viewport" ref={viewportRef}>
        <div
          className="inv-sizer"
          style={{
            width: PAGE_W * scale,
            height: PAGE_H * scale,
          }}
        >
          <div
            className="inv-scale"
            style={{ transform: `scale(${scale})` }}
          >
            <div
              className="inv-page"
              style={{ backgroundImage: `url(${background})` }}
            >

              {/* INVOICE HEADER */}
              <section className="inv-top">
                <div className="inv-party inv-from">
                  <b>Bill From</b>
                  <p>
                    {COMPANY.name}
                    <br />
                    {COMPANY.address}
                  </p>
                </div>

                {/* DYNAMIC CUSTOMER */}
                <div className="inv-party inv-to">
                  <b>Bill To</b>

                  {editable ? (
                    <>
                      <select
                        className="inv-edit-control"
                        value={invoice.customer || ""}
                        onChange={(e) => {
                          const selected = customers.find(
                            (customer) =>
                              customer._id === e.target.value
                          );

                          onInvoiceChange?.({
                            ...invoice,
                            customer: e.target.value,
                            customerName: selected?.name || "",
                            customerAddress:
                              selected?.address || "",
                            customerCity: selected?.city || "",
                            customerPhone: selected?.phone || "",
                          });
                        }}
                      >
                        <option value="">Select Customer</option>

                        {customers.map((customer) => (
                          <option
                            key={customer._id}
                            value={customer._id}
                          >
                            {customer.name}
                          </option>
                        ))}
                      </select>

                      <p>
                        {selectedCustomer?.name || ""}
                        <br />
                        {selectedCustomer?.address || ""}
                        <br />
                        {selectedCustomer?.city || ""}
                        <br />
                        {selectedCustomer?.phone || ""}
                      </p>
                    </>
                  ) : (
                    <p>
                      {invoice.customerName || "—"}
                      <br />
                      {invoice.customerAddress || ""}
                      <br />
                      {invoice.customerCity || ""}
                      <br />
                      {invoice.customerPhone || ""}
                    </p>
                  )}
                </div>

                <div className="inv-title">
                  <h2>INVOICE</h2>

                  <p className="inv-number-field">
                    Invoice #{" "}
                    {editable ? (
                      <input
                        type="text"
                        value={invoice.id || ""}
                        onChange={(e) =>
                          updateField("id", e.target.value)
                        }
                        className="inv-edit-control"
                        placeholder="Enter invoice number"
                      />
                    ) : (
                      invoice.id
                    )}
                  </p>

                  <p className="inv-date-field">
                    Invoice Date:{" "}
                    {editable ? (
                      <input
                        type="date"
                        value={invoice.date || ""}
                        onChange={(e) =>
                          updateField("date", e.target.value)
                        }
                        className="inv-edit-control"
                      />
                    ) : (
                      formatDate(invoice.date)
                    )}
                  </p>

                  <p className="inv-due-date">
                    Due Date:{" "}
                    {editable ? (
                      <input
                        type="date"
                        value={invoice.dueDate || ""}
                        onChange={(e) =>
                          updateField("dueDate", e.target.value)
                        }
                        className="inv-edit-control"
                      />
                    ) : (
                      formatDate(invoice.dueDate)
                    )}
                  </p>
                </div>
              </section>

              {/* BILLING MONTH */}
              {editable && (
                <div className="inv-month-editor">
                  <label>Billing Month:</label>

                  <input
                    type="month"
                    value={invoice.monthInput || ""}
                    onChange={(e) =>
                      updateField("monthInput", e.target.value)
                    }
                    className="inv-edit-control"
                  />
                </div>
              )}

              {/* INVOICE ITEMS */}
              <table className="inv-table">
                <colgroup>
                  <col style={{ width: "16.8mm" }} />
                  <col style={{ width: "95.1mm" }} />
                  <col style={{ width: "32.2mm" }} />
                  <col style={{ width: "33.3mm" }} />
                </colgroup>

                <thead>
                  <tr>
                    <th className="c">#</th>
                    <th>Description</th>
                    <th className="r">Price</th>
                    <th className="r">Total</th>
                  </tr>
                </thead>

                <tbody>
                  {items.map((item, index) => (
                    <tr key={index}>
                      <td className="c">
                        {String(index + 1).padStart(2, "0")}
                      </td>

                      <td>
                        {editable ? (
                          <div className="inv-description-editor">
                            <input
                              type="text"
                              value={item.description || ""}
                              onChange={(e) =>
                                updateItem(
                                  index,
                                  "description",
                                  e.target.value
                                )
                              }
                              placeholder="Enter description"
                              className="inv-edit-control"
                            />

                            {items.length > 1 && (
                              <button
                                type="button"
                                className="inv-remove-row"
                                onClick={() =>
                                  onRemoveRow?.(index)
                                }
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ) : (
                          item.description
                        )}
                      </td>

                      <td className="r">
                        {editable ? (
                          <input
                            type="number"
                            min="0"
                            value={item.amount ?? ""}
                            onChange={(e) =>
                              updateItem(
                                index,
                                "amount",
                                e.target.value
                              )
                            }
                            className="inv-edit-control inv-amount-input"
                          />
                        ) : (
                          pkr(item.amount)
                        )}
                      </td>

                      <td className="r">
                        {pkr(item.amount)}
                      </td>
                    </tr>
                  ))}

                  {/* ADD ROW BUTTON */}
                  {editable && (
                    <tr className="inv-add-row-line">
                      <td colSpan="4">
                        <button
                          type="button"
                          className="inv-add-row-btn"
                          onClick={onAddRow}
                        >
                          + Add Row
                        </button>
                      </td>
                    </tr>
                  )}

                  {/* GRAND TOTAL */}
                  <tr>
                    <td colSpan="3" className="r navy">
                      Grand Total
                    </td>

                    <td className="r navy">
                      {pkr(grandTotal)}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* BANK DETAILS */}
              <section className="inv-bank">
                <b className="navy">Bank Details</b>
                <p>Account Title: {COMPANY.bankTitle}</p>
                <p>Account Number/IBAN: {COMPANY.bankIban}</p>
                <p>Bank: {COMPANY.bankName}</p>
              </section>

              {/* BOTTOM ACTION BUTTONS */}
              {editable && (
                <div className="inv-bottom-actions">
                  <button
                    type="button"
                    className="inv-save-btn"
                    onClick={onSaveDraft}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save as Draft"}
                  </button>

                  <button
                    type="button"
                    className="inv-send-btn"
                    onClick={onSend}
                    disabled={saving}
                  >
                    {saving ? "Sending..." : "Send Invoice"}
                  </button>

                  <button
                    type="button"
                    className="inv-cancel-bottom-btn"
                    onClick={onCancel}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* FOOTER */}
              <p className="inv-note">
                *This is a computer generated slip and does not require any signatures.
              </p>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InvoiceTemplate;
