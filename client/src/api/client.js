import axios from "axios";

const TOKEN_KEY = "flowtwin.token";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

let onUnauthorized = null;

const tokenStore = {
  read: () => localStorage.getItem(TOKEN_KEY),
  write: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

client.interceptors.request.use((config) => {
  const token = tokenStore.read();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const accountInactive = status === 403 && error.response?.data?.message === "User account is not active.";
    if ((status === 401 || accountInactive) && onUnauthorized) {
      onUnauthorized();
    }

    const message = error.response?.data?.message
      || (error.request ? "Cannot reach the FlowTwin API. Start the complete development stack and try again." : error.message);
    const apiError = new Error(message);
    apiError.status = status;
    apiError.code = error.code;
    apiError.isNetworkError = !error.response;
    return Promise.reject(apiError);
  }
);

const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

export default client;
export { tokenStore, setUnauthorizedHandler };
