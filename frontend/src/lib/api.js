/* Thin fetch wrapper around the Express API. */

const TOKEN_KEY = "stockly.token";
const USER_KEY = "stockly.user";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const userStore = {
  get: () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      return null;
    }
  },
  set: (user) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  clear: () => localStorage.removeItem(USER_KEY),
};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

let unauthorizedHandler = null;
export const onUnauthorized = (handler) => {
  unauthorizedHandler = handler;
};

const readMessage = (data, status) => {
  if (!data) return `Request failed (${status})`;
  if (typeof data.message === "string") return data.message;
  if (data.message && typeof data.message === "object") {
    return Object.values(data.message).filter(Boolean).join(" · ");
  }
  if (typeof data.error === "string") return data.error;
  return `Request failed (${status})`;
};

const query = (params = {}) => {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    search.append(key, value);
  });

  const serialized = search.toString();
  return serialized ? `?${serialized}` : "";
};

async function request(path, { method = "GET", body, auth = true, signal } = {}) {
  const headers = {};
  const token = tokenStore.get();

  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const options = { method, headers, signal };

  if (body instanceof FormData) {
    options.body = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(path, options);
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Cannot reach the API server. Is it running?", 0, null);
  }

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text.slice(0, 200) };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      tokenStore.clear();
      userStore.clear();
      unauthorizedHandler?.();
    }

    throw new ApiError(readMessage(data, response.status), response.status, data);
  }

  return data;
}

export const api = {
  health: () => request("/api/health", { auth: false }),

  auth: {
    register: (payload) => request("/auth/register", { method: "POST", body: payload, auth: false }),
    login: (payload) => request("/auth/login", { method: "POST", body: payload, auth: false }),
    me: () => request("/auth/me"),
  },

  products: {
    list: (params) => request(`/api/product${query(params)}`),
    analysis: () => request("/api/product/analysis"),
    create: (formData) => request("/api/product", { method: "POST", body: formData }),
    update: (id, formData) => request(`/api/product/${id}`, { method: "PATCH", body: formData }),
    remove: (id) => request(`/api/product/${id}`, { method: "DELETE" }),
  },

  inventory: {
    stockIn: (id, quantity) =>
      request(`/api/quantity/stock-in/${id}`, { method: "POST", body: { quantity } }),
    stockOut: (id, quantity) =>
      request(`/api/quantity/stock-out/${id}`, { method: "POST", body: { quantity } }),
    lowStock: () => request("/api/quantity/low-stock"),
    outOfStock: () => request("/api/quantity/out-stock"),
    movements: (params) => request(`/api/quantity/movements${query(params)}`),
  },

  orders: {
    list: (params) => request(`/api/order${query(params)}`),
    create: (payload) => request("/api/order", { method: "POST", body: payload }),
    get: (id) => request(`/api/order/${id}`),
    setStatus: (id, status) => request(`/api/order/${id}`, { method: "PATCH", body: { status } }),
  },
};
