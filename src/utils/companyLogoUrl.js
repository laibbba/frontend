const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

const stripTrailingSlash = (value) =>
  String(value || "").replace(/\/+$/, "");

// Prefer the explicit server URL. When it is not configured, derive the
// backend origin from the API base URL instead of assuming localhost.
const API_ORIGIN = stripTrailingSlash(
  import.meta.env.VITE_SERVER_URL ||
    API_BASE_URL.replace(/\/api\/?$/i, "") ||
    (typeof window !== "undefined" ? window.location.origin : "")
);

/**
 * Build a public URL for a customer company logo.
 * New uploads are stored in MongoDB GridFS and served through the API;
 * legacy /uploads/company-logos/... paths keep working.
 */
export const getCompanyLogoUrl = (logoPath) => {
  if (!logoPath) return "";

  const value = String(logoPath).trim();

  if (/^(https?:\/\/|data:)/i.test(value)) {
    return value;
  }

  // Legacy rows store "/uploads/company-logos/<file>". Files are served by
  // the API route (same pattern as payment proofs) so it also works behind
  // serverless rewrites.
  const legacyMatch = value.match(
    /\/?uploads\/company-logos\/(.+)$/i
  );

  const cleanPath = (
    legacyMatch
      ? `api/users/company-logo/${legacyMatch[1]}`
      : value
  ).replace(/^\/+/, "");

  if (!cleanPath) return "";

  if (!API_ORIGIN) {
    return `/${cleanPath}`;
  }

  return `${API_ORIGIN}/${cleanPath}`;
};

export default getCompanyLogoUrl;
