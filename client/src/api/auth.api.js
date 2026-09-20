import client from "./client.js";

const authApi = {
  register: (payload) => client.post("/auth/register", payload).then((response) => response.data),
  login: (email, password) => client.post("/auth/login", { email, password }).then((response) => response.data),
  me: () => client.get("/auth/me").then((response) => response.data),
  logout: () => client.post("/auth/logout").then((response) => response.data),
  forgotPassword: (email) => client.post("/auth/forgot-password", { email }).then((response) => response.data),
  resetPassword: (token, newPassword) =>
    client.post("/auth/reset-password", { token, newPassword }).then((response) => response.data),
  changePassword: (currentPassword, newPassword) =>
    client.post("/auth/change-password", { currentPassword, newPassword }).then((response) => response.data),
};

export default authApi;
