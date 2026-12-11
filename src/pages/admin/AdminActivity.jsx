
import { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Activity,
  CheckCircle,
  XCircle,
} from "lucide-react";
import Header from "../../components/Header";
import API, { getCachedResponse } from "../../services/api";

function AdminActivity() {
  const [activities, setActivities] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    successful: 0,
    failed: 0,
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [filters, setFilters] = useState({
    search: "",
    action: "",
    module: "",
    status: "",
    startDate: "",
    endDate: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchActivities = async (page = pagination.page) => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: pagination.limit,
      };

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params[key] = value;
      });

      const response = await API.get("/activity-logs/admin", { params });

      if (response.data.success) {
        setActivities(response.data.data || []);
        setSummary(
          response.data.summary || {
            total: 0,
            successful: 0,
            failed: 0,
          }
        );
        setPagination(
          response.data.pagination || {
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 1,
          }
        );
      }
    } catch (err) {
      console.error("Failed to fetch admin activities:", err);
      setError(
        err.response?.data?.message || "Unable to load activity logs."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities(1);
    // Initial load only. Filters are applied using the Apply Filters button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const applyFilters = () => {
    fetchActivities(1);
  };

  const clearFilters = () => {
    const clearedFilters = {
      search: "",
      action: "",
      module: "",
      status: "",
      startDate: "",
      endDate: "",
    };

    setFilters(clearedFilters);

    // Fetch using cleared filters immediately.
    const loadAll = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await API.get("/activity-logs/admin", {
          params: { page: 1, limit: pagination.limit },
        });

        if (response.data.success) {
          setActivities(response.data.data || []);
          setSummary(
            response.data.summary || {
              total: 0,
              successful: 0,
              failed: 0,
            }
          );
          setPagination(
            response.data.pagination || {
              page: 1,
              limit: 10,
              total: 0,
              totalPages: 1,
            }
          );
        }
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load activity logs."
        );
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusClass = (status) => {
    return status === "Success" ? "success" : "failed";
  };

  const getActionLabel = (action) => {
    if (!action) return "—";

    return action
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  return (
    <main className="admin-main activity-page">
      <Header
        title="Admin Activity"
        subtitle="View and monitor activities performed by administrators."
      />

      <section className="activity-summary-grid">
        <div className="activity-summary-card">
          <div className="activity-summary-icon total">
            <Activity size={21} />
          </div>
          <div>
            <p>Total Activities</p>
            <h3>{summary.total}</h3>
          </div>
        </div>

        <div className="activity-summary-card">
          <div className="activity-summary-icon successful">
            <CheckCircle size={21} />
          </div>
          <div>
            <p>Successful</p>
            <h3>{summary.successful}</h3>
          </div>
        </div>

        <div className="activity-summary-card">
          <div className="activity-summary-icon failed">
            <XCircle size={21} />
          </div>
          <div>
            <p>Failed</p>
            <h3>{summary.failed}</h3>
          </div>
        </div>
      </section>

      <section className="activity-filter-card">
        <div className="activity-section-heading">
          <div>
            <h2>Activity Records</h2>
            <p>Search and filter administrator activity logs.</p>
          </div>

          <button
            type="button"
            className="activity-refresh-btn"
            onClick={() => fetchActivities(1)}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className="activity-filters">
          <div className="activity-search-field">
            <Search size={17} />
            <input
              type="text"
              name="search"
              placeholder="Search activity..."
              value={filters.search}
              onChange={handleFilterChange}
              onKeyDown={(e) => {
                if (e.key === "Enter") applyFilters();
              }}
            />
          </div>

          <select
            name="module"
            value={filters.module}
            onChange={handleFilterChange}
          >
            <option value="">All Modules</option>
            <option value="Authentication">Authentication</option>
            <option value="Password">Password</option>
            <option value="Invoice">Invoice</option>
            <option value="Payment">Payment</option>
            <option value="Customer">Customer</option>
            <option value="System">System</option>
          </select>

          <select
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
          >
            <option value="">All Statuses</option>
            <option value="Success">Success</option>
            <option value="Failed">Failed</option>
          </select>

          <input
            type="text"
            name="action"
            placeholder="Action"
            value={filters.action}
            onChange={handleFilterChange}
          />

          <div className="activity-date-filter">
            <label>From</label>
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
            />
          </div>

          <div className="activity-date-filter">
            <label>To</label>
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
            />
          </div>

          <button
            type="button"
            className="activity-apply-btn"
            onClick={applyFilters}
            disabled={loading}
          >
            Apply Filters
          </button>

          <button
            type="button"
            className="activity-clear-btn"
            onClick={clearFilters}
            disabled={loading}
          >
            Clear
          </button>
        </div>
      </section>

      {error && (
        <div className="activity-error">
          {error}
        </div>
      )}

      <section className="activity-table-card">
        <div className="activity-table-wrapper">
          <table className="activity-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Admin</th>
                <th>Action</th>
                <th>Module</th>
                <th>Description</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="activity-table-message">
                    Loading activities...
                  </td>
                </tr>
              ) : activities.length === 0 ? (
                <tr>
                  <td colSpan="6" className="activity-table-message">
                    No admin activities found.
                  </td>
                </tr>
              ) : (
                activities.map((item) => (
                  <tr key={item._id}>
                    <td data-label="Date & Time">{formatDate(item.createdAt)}</td>

                    <td data-label="Admin">
                      <div className="activity-user">
                        <strong>{item.userName || "Admin"}</strong>
                        <span>{item.userEmail || "—"}</span>
                      </div>
                    </td>

                    <td data-label="Action">{getActionLabel(item.action)}</td>

                    <td data-label="Module">
                      <span className="activity-module">
                        {item.module || "—"}
                      </span>
                    </td>

                    <td data-label="Description" className="activity-description">
                      {item.description || "—"}
                    </td>

                    <td data-label="Status">
                      <span
                        className={`activity-status ${getStatusClass(
                          item.status
                        )}`}
                      >
                        {item.status || "Unknown"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="activity-pagination">
          <span>
            Showing {activities.length} of {pagination.total} activities
          </span>

          <div className="activity-pagination-controls">
            <button
              type="button"
              onClick={() => fetchActivities(pagination.page - 1)}
              disabled={loading || pagination.page <= 1}
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>

            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              type="button"
              onClick={() => fetchActivities(pagination.page + 1)}
              disabled={
                loading || pagination.page >= pagination.totalPages
              }
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

export default AdminActivity;
