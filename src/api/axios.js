import axios from "axios";
import { coalesceRequests } from "./coalesceRequests";
import { API_BASE_URL } from "../config/api";

const API = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

export const clearPendingAdminRequests = coalesceRequests(API, () => localStorage.getItem("adminToken"));

// Attach admin token automatically
API.interceptors.request.use(
  (config) => {
    if (config.method && config.method.toLowerCase() !== "get") clearPendingAdminRequests();
    const token = localStorage.getItem("adminToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default API;
