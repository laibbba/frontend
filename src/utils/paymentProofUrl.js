const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

const stripTrailingSlash = (value) =>
  String(value || "").replace(/\/+$/, "");

// Prefer the explicit server URL. When it is not configured, derive the
// backend origin from the API base URL (e.g. https://api.example.com/api)
// instead of assuming localhost.
const API_ORIGIN = stripTrailingSlash(
  import.meta.env.VITE_SERVER_URL ||
    API_BASE_URL.replace(/\/api\/?$/i, "") ||
    (typeof window !== "undefined" ? window.location.origin : "")
);

/**
 * Build a URL for a payment proof file.
 * New uploads are stored in MongoDB GridFS and served through the API;
 * legacy values (full URLs or /uploads/... paths) keep working.
 */
export const getPaymentProofUrl = (fileName) => {
  if (!fileName) return "";

  const value = String(fileName).trim();

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const legacyMatch = value.match(
    /\/?uploads\/payment-proofs\/(.+)$/i
  );

  const cleanFileName = (
    legacyMatch ? legacyMatch[1] : value
  ).replace(/^\/+/, "");

  if (!cleanFileName) return "";

  if (!API_ORIGIN) {
    return `/uploads/payment-proofs/${encodeURIComponent(
      cleanFileName
    )}`;
  }

  return `${API_ORIGIN}/api/payment-proofs/file/${encodeURIComponent(
    cleanFileName
  )}`;
};

export const isPdfFile = (fileName) =>
  /\.pdf($|\?)/i.test(String(fileName || ""));

export default getPaymentProofUrl;
