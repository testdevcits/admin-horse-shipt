import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from "react";
import API from "../api/axios";
import { useAuth } from "./AuthContext";
import { getAdminSocket } from "../services/adminSocket";
import { readAdminNotifications } from "../services/adminNotificationTransport";

const AdminNotificationContext = createContext(null);
const defaultSummary = { total: 0, unread: 0, enabled: true };
const configuredPollMs = Number(process.env.REACT_APP_ADMIN_NOTIFICATION_POLL_MS);
const fallbackPollMs = Math.max(30000, configuredPollMs || 60000);

export const AdminNotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id || user?.id || "";
  const role = user?.role || "admin";
  const token = localStorage.getItem("adminToken") || "";
  const sessionKey = userId && token ? `${userId}:${role}:${token}` : "";
  const sessionRef = useRef(sessionKey);
  sessionRef.current = sessionKey;
  const socketRef = useRef(null);
  const snapshotRequestRef = useRef(null);
  const versionRef = useRef(0);
  const initializedSessionRef = useRef(null);
  const snapshotFingerprintRef = useRef(null);
  const startFallbackRef = useRef(() => {});
  const stopFallbackRef = useRef(() => {});
  const seenIdsRef = useRef(new Set());
  const [summary, setSummary] = useState(defaultSummary);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [latestNotification, setLatestNotification] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const applyNotificationSnapshot = useCallback((snapshot) => {
    if (snapshot?.summary) setSummary(snapshot.summary);
    const items = snapshot?.notifications || snapshot?.data;
    if (Array.isArray(items)) {
      items.forEach((item) => seenIdsRef.current.add(String(item._id)));
      setRecentNotifications(items.slice(0, 5));
    }
  }, []);

  const readNotifications = useCallback(async (params) => {
    if (!sessionKey || sessionRef.current !== sessionKey) throw new Error("Session ended");
    const result = await readAdminNotifications(
      socketRef.current, "horse_shipt:admin_notifications_list", params,
      async () => {
        if (sessionRef.current !== sessionKey) throw new Error("Session ended");
        return (await API.get("/admin/notifications", { params, timeout: 15000 })).data;
      }
    );
    if (sessionRef.current !== sessionKey) throw new Error("Session ended");
    return result;
  }, [sessionKey]);

  const refreshSummary = useCallback(({ force = false } = {}) => {
    if (!sessionKey || sessionRef.current !== sessionKey) return Promise.resolve();
    if (!force && snapshotRequestRef.current?.key === sessionKey) return snapshotRequestRef.current.promise;
    if (force) versionRef.current++;
    const version = versionRef.current;
    let usedFallback = false;
    setLoading(true);
    const promise = readAdminNotifications(
      socketRef.current, "horse_shipt:admin_notification_snapshot", {},
      async () => {
        if (sessionRef.current !== sessionKey) throw new Error("Session ended");
        usedFallback = true;
        startFallbackRef.current(true);
        return (await API.get("/admin/notifications/snapshot", { timeout: 10000 })).data;
      }
    ).then((snapshot) => {
      if (!usedFallback && sessionRef.current === sessionKey && socketRef.current?.connected) stopFallbackRef.current();
      if (sessionRef.current === sessionKey && versionRef.current === version) {
        const fingerprint = JSON.stringify([snapshot.summary,
          (snapshot.notifications || []).map((item) => [item._id, item.read])]);
        if (usedFallback && snapshotFingerprintRef.current !== null && snapshotFingerprintRef.current !== fingerprint) {
          setRefreshVersion((value) => value + 1);
        }
        snapshotFingerprintRef.current = fingerprint;
        applyNotificationSnapshot(snapshot);
      }
    }).catch(() => {
      // Keep the last snapshot on transient failure; fallback polling retries.
    }).finally(() => {
      if (snapshotRequestRef.current?.promise === promise) {
        snapshotRequestRef.current = null;
        if (sessionRef.current === sessionKey) setLoading(false);
      }
    });
    snapshotRequestRef.current = { key: sessionKey, promise };
    return promise;
  }, [sessionKey, applyNotificationSnapshot]);

  useEffect(() => {
    if (initializedSessionRef.current !== sessionKey) {
      initializedSessionRef.current = sessionKey;
      versionRef.current++;
      seenIdsRef.current = new Set();
      snapshotFingerprintRef.current = null;
      setSummary(defaultSummary);
      setRecentNotifications([]);
      setLatestNotification(null);
      setLoading(false);
    }
    if (!sessionKey) { socketRef.current = null; return undefined; }
    const socket = getAdminSocket({ user: { id: userId, role }, token });
    socketRef.current = socket;
    let disposed = false;
    let fallbackTimer;
    let fallbackInterval;
    let connectedOnce = false;
    const clearFallback = () => {
      clearTimeout(fallbackTimer);
      clearInterval(fallbackInterval);
      fallbackTimer = null;
      fallbackInterval = null;
    };
    const refreshIfVisible = () => {
      if (!disposed && document.visibilityState !== "hidden") refreshSummary();
    };
    const startFallback = (waitForNextPoll = false) => {
      if (fallbackTimer || fallbackInterval) return;
      fallbackTimer = setTimeout(() => {
        fallbackTimer = null;
        if (disposed) return;
        refreshIfVisible();
        fallbackInterval = setInterval(refreshIfVisible, fallbackPollMs);
      }, waitForNextPoll === true ? fallbackPollMs : 1500);
    };
    startFallbackRef.current = startFallback;
    stopFallbackRef.current = clearFallback;
    const handleConnect = () => {
      if (disposed) return;
      clearFallback();
      refreshSummary({ force: connectedOnce });
      if (connectedOnce) setRefreshVersion((version) => version + 1);
      connectedOnce = true;
    };
    const handleNotification = (payload) => {
      if (disposed) return;
      const items = (Array.isArray(payload?.notifications) ? payload.notifications : [])
        .filter((item) => String(item?.user?._id || item?.user) === String(userId))
        .filter((item) => {
          if (!item._id || seenIdsRef.current.has(String(item._id))) return false;
          seenIdsRef.current.add(String(item._id));
          return true;
        });
      if (!items.length) return;
      versionRef.current++;
      setSummary((prev) => ({ ...prev, total: prev.total + items.length,
        unread: prev.unread + items.filter((item) => !item.read).length }));
      setRecentNotifications((prev) => [...items, ...prev].slice(0, 5));
      setLatestNotification(items[0]);
      setRefreshVersion((version) => version + 1);
      // If an older initial snapshot was in flight, reconcile via socket once it finishes.
      const pending = snapshotRequestRef.current?.promise;
      if (pending) pending.then(() => { if (!disposed && socket?.connected) refreshSummary(); });
    };
    socket?.on("connect", handleConnect);
    socket?.on("disconnect", startFallback);
    socket?.on("connect_error", startFallback);
    socket?.on("horse_shipt:admin_notification", handleNotification);
    const handleVisibility = () => {
      if (!socket?.connected) refreshIfVisible();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    if (socket?.connected) handleConnect();
    else startFallback();
    return () => {
      disposed = true;
      clearFallback();
      startFallbackRef.current = () => {};
      stopFallbackRef.current = () => {};
      document.removeEventListener("visibilitychange", handleVisibility);
      socket?.off("connect", handleConnect);
      socket?.off("disconnect", startFallback);
      socket?.off("connect_error", startFallback);
      socket?.off("horse_shipt:admin_notification", handleNotification);
    };
  }, [sessionKey, userId, role, token, refreshSummary]);

  const value = useMemo(() => ({
    summary, unreadCount: summary.unread || 0, recentNotifications, latestNotification,
    loading, refreshVersion, refreshSummary, applyNotificationSnapshot, readNotifications,
  }), [summary, recentNotifications, latestNotification, loading, refreshVersion,
    refreshSummary, applyNotificationSnapshot, readNotifications]);
  return <AdminNotificationContext.Provider value={value}>{children}</AdminNotificationContext.Provider>;
};

export const useAdminNotifications = () => {
  const context = useContext(AdminNotificationContext);
  if (!context) throw new Error("useAdminNotifications must be used inside AdminNotificationProvider");
  return context;
};
