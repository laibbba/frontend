import { useEffect } from "react";

export default function useResponsiveTables() {
  useEffect(() => {
    const labelTables = () => {
      document.querySelectorAll(".invoice-table").forEach((table) => {
        const heads = [...table.querySelectorAll("thead th")].map((th) =>
          th.textContent.trim()
        );

        table.querySelectorAll("tbody tr").forEach((row) => {
          [...row.children].forEach((cell, i) => {
            if (cell.colSpan > 1) {
              cell.classList.add("empty-cell"); // "No invoices found" wali row
            } else if (heads[i]) {
              cell.setAttribute("data-label", heads[i]);
            }
          });
        });
      });
    };

    labelTables();

    const observer = new MutationObserver(labelTables);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);
}