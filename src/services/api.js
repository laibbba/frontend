import axios from "axios";

const CACHE_PREFIX = "ims_api_cache:";

const canUseStorage = () => {
  try {
    return typeof window !== "undefined" && !!window.sessionStorage;
  } catch {
    return false;
  }
};

const cacheKey = (url, params) => {
  const p = params ? JSON.stringify(params) : "";
  return `${CACHE_PREFIX}${url}?${p}`;
};

export const getCachedResponse = (url, config = {}) => {
  if (!canUseStorage()) return null;
  try {
    const raw = window.sessionStorage.getItem(cacheKey(url, config.params));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.data ?? null;
  } catch {
    return null;
  }
};

export const setCachedResponse = (url, config = {}, data) => {
  if (!canUseStorage()) return;
  try {
    window.sessionStorage.setItem(
      cacheKey(url, config.params),
      JSON.stringify({ ts: Date.now(), data })
    );
  } catch {
    // ignore quota / privacy errors
  }
};

export const clearApiCache = (predicate) => {
  if (!canUseStorage()) return;
  try {
    const keys = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => {
      if (!predicate || predicate(k)) window.sessionStorage.removeItem(k);
    });
  } catch {
    // ignore
  }
};

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Handle file uploads (FormData)
    if (config.data instanceof FormData) {
      if (config.headers.delete) {
        config.headers.delete("Content-Type");
      } else {
        delete config.headers["Content-Type"];
        delete config.headers["content-type"];
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => {
    try {
      const method = (response.config?.method || "get").toLowerCase();
      const url = response.config?.url || "";
      if (method === "get" && response.status === 200) {
        setCachedResponse(url, response.config, response.data);
      } else if (["post", "put", "patch", "delete"].includes(method)) {
        // Data changed; clear cached GETs so next view revalidates.
        clearApiCache();
      }
    } catch {
      // never block the response
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";

    // Clear stale credentials and let AuthGuard show the sign-in screen.
    if (status === 401 && !requestUrl.includes("/auth/login")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      clearApiCache();
      window.dispatchEvent(new Event("auth:unauthorized"));
    }

    return Promise.reject(error);
  }
);

export default API;
