import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const userStr = localStorage.getItem("user");
  if (userStr) {
    try {
      const user = JSON.parse(userStr);
      if (user && user.id) {
        config.headers["X-User-Id"] = user.id;
      }
    } catch (e) {
      console.error("Failed to parse user from localStorage", e);
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || "An unexpected error occurred";
    console.error("API Error:", message, error.response?.data);
    return Promise.reject({ ...error, message });
  }
);

export const getAttachmentUrl = (id: string, download = false) => {
  const apiBase = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
  const userStr = localStorage.getItem("user");
  let userId = "";
  if (userStr) {
    try {
      const user = JSON.parse(userStr);
      if (user?.id) userId = user.id;
    } catch(e) {}
  }
  
  const params = new URLSearchParams();
  if (download) params.append("download", "true");
  if (userId) params.append("userId", userId);
  
  const query = params.toString() ? `?${params.toString()}` : "";
  return `${apiBase}/attachments/download/${id}${query}`;
};

export default api;
