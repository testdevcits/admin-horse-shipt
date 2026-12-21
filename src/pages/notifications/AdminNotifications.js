import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiBell,
  FiCheck,
  FiFileText,
  FiMessageCircle,
  FiPackage,
  FiSearch,
  FiTrash2,
  FiTruck,
  FiCalendar,
  FiX,
} from "react-icons/fi";
import API from "../../api/axios";
import ConfirmModal from "../../components/common/ConfirmModal";
import Pagination from "../../components/common/Pagination";
import Toast from "../../components/common/Toast";
import { useAdminNotifications } from "../../context/AdminNotificationContext";
import useDebouncedValue from "../../hooks/useDebouncedValue";
import NotificationDateRangePicker from "../../components/notifications/NotificationDateRangePicker";
import CustomDropdown from "../../components/common/CustomDropdown";

const roles = [
  { label: "All", value: "" },
  { label: "Super Admin", value: "super-admin" },
  { label: "Shipper", value: "shipper" },
  { label: "Customer", value: "customer" },
];
const categories = [
  { label: "All", value: "" },
  { label: "Quote", value: "quote" },
  { label: "Shipment", value: "shipment" },
  { label: "Vehicle", value: "vehicle" },
  { label: "Chat", value: "chat" },
];
const dayKey = (value) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};
const formatDay = (value) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).toUpperCase();
const formatTime = (value) =>
  new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
const formatDateRangeValue = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const notificationIcon = (notification) => {
  const text = `${notification.event || ""} ${notification.type || ""}`.toLowerCase();
  if (text.includes("chat") || text.includes("message")) return FiMessageCircle;
  if (text.includes("vehicle") || text.includes("driver")) return FiTruck;
  if (text.includes("shipment")) return FiPackage;
  return FiFileText;
};
const displayRole = (role) =>
  ({ "super-admin": "Super-Admin", admin: "Admin", shipper: "Shipper", customer: "Customer" })[
    role || ""
  ] || "Admin";

const AdminNotifications = () => {
  const {
    refreshVersion,
    refreshSummary,
    readNotifications,
    unreadCount,
    summary: headerSummary,
  } = useAdminNotifications();
  const [notifications, setNotifications] = useState([]);
  const [summary, setSummary] = useState({ total: 0, unread: 0, enabled: true });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, ids: [] });
  const [toast, setToast] = useState(null);
  const debouncedSearch = useDebouncedValue(search, 350);
  const requestVersion = useRef(0);

  const loadNotifications = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    try {
      const data = await readNotifications({
        page,
        limit: 10,
        includeUnread: false,
        search: debouncedSearch,
        role,
        status,
        category,
        from,
        to,
      });
      if (version !== requestVersion.current) return;
      setNotifications(Array.isArray(data?.data) ? data.data : []);
      setSummary(data?.summary || { total: 0, unread: 0, enabled: true });
      setPagination(data?.pagination || { page, limit: 10, total: 0, totalPages: 1 });
      setSelectedIds(new Set());
    } catch (error) {
      if (version !== requestVersion.current) return;
      setToast({
        type: "error",
        message: error?.response?.data?.message || "Failed to fetch notifications",
      });
      setNotifications([]);
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [readNotifications, page, debouncedSearch, role, status, category, from, to]);

  useEffect(() => {
    const timer = setTimeout(loadNotifications, 120);
    return () => {
      clearTimeout(timer);
      requestVersion.current += 1;
    };
  }, [loadNotifications, refreshVersion]);

  const groups = useMemo(() => {
    const grouped = [];
    notifications.forEach((notification) => {
      const key = dayKey(notification.createdAt);
      let group = grouped[grouped.length - 1];
      if (!group || group.key !== key) {
        group = { key, date: notification.createdAt, items: [] };
        grouped.push(group);
      }
      group.items.push(notification);
    });
    return grouped;
  }, [notifications]);

  const setFilter = (setter, value) => {
    setter(value);
    setPage(1);
    setSelectedIds(new Set());
  };
  const clearFilters = () => {
    setSearch("");
    setRole("");
    setStatus("");
    setCategory("");
    setFrom("");
    setTo("");
    setDatePickerOpen(false);
    setPage(1);
  };
  const toggleSelection = (id) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allSelected = notifications.length > 0 && selectedIds.size === notifications.length;
  const selectAll = () =>
    setSelectedIds(allSelected ? new Set() : new Set(notifications.map((item) => item._id)));

  const markRead = async (ids) => {
    if (!ids.length) return;
    setBusy(true);
    try {
      const response = await API.patch("/admin/notifications/read", { ids });
      const changed = response.data?.data?.modifiedCount || 0;
      await Promise.all([loadNotifications(), refreshSummary({ force: true })]);
      setToast({ type: "success", message: `${changed} notification${changed === 1 ? "" : "s"} marked as read.` });
    } catch {
      setToast({ type: "error", message: "Unable to mark notifications as read." });
    } finally {
      setBusy(false);
    }
  };
  const markAllRead = async () => {
    setBusy(true);
    try {
      const response = await API.patch("/admin/notifications/read", { all: true });
      const changed = response.data?.data?.modifiedCount || 0;
      await Promise.all([loadNotifications(), refreshSummary({ force: true })]);
      setToast({ type: "success", message: `${changed} notification${changed === 1 ? "" : "s"} marked as read.` });
    } catch {
      setToast({ type: "error", message: "Unable to mark all notifications as read." });
    } finally {
      setBusy(false);
    }
  };
  const confirmDelete = async () => {
    const ids = deleteConfirm.ids;
    if (!ids.length) return;
    setBusy(true);
    try {
      if (ids.length === 1) await API.delete(`/admin/notifications/${ids[0]}`);
      else await API.delete("/admin/notifications", { data: { ids } });
      setDeleteConfirm({ open: false, ids: [] });
      await Promise.all([loadNotifications(), refreshSummary({ force: true })]);
      setToast({ type: "success", message: `${ids.length} notification${ids.length === 1 ? "" : "s"} deleted.` });
    } catch (error) {
      setToast({ type: "error", message: error?.response?.data?.message || "Failed to delete notification." });
    } finally {
      setBusy(false);
    }
  };

  const totalCount = Math.max(headerSummary?.total || 0, summary.total || 0);
  const unread = Math.max(unreadCount || 0, headerSummary?.unread || 0, summary.unread || 0);
  const readCount = Math.max(totalCount - unread, 0);
  const isCustomRange = Boolean(from && to);
  const chipClass = (active) =>
    `inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition ${
      active
        ? "border-gray-900 bg-gray-900 text-white dark:border-[#BF9B53] dark:bg-[#BF9B53] dark:text-gray-950"
        : "border-slate-200 bg-white text-slate-700 hover:border-[#BF9B53] hover:text-[#997C42] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-[#BF9B53]"
    }`;
  const filterDropdownClass = "h-9 min-w-[150px] rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none transition hover:border-[#BF9B53] focus:border-[#BF9B53] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100";

  return (
    <div className="min-h-screen -m-4 bg-[#eef2f8] p-4 font-montserrat dark:bg-gray-950 sm:-m-6 sm:p-6">
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      <ConfirmModal
        show={deleteConfirm.open}
        title={deleteConfirm.ids.length > 1 ? "Delete Notifications" : "Delete Notification"}
        message={`Delete ${deleteConfirm.ids.length} notification${deleteConfirm.ids.length === 1 ? "" : "s"}? This action cannot be undone.`}
        confirmText={busy ? "Deleting..." : "Delete"}
        onCancel={() => !busy && setDeleteConfirm({ open: false, ids: [] })}
        onConfirm={confirmDelete}
      />

      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#997C42]">Admin Center</p>
          <h1 className="mt-1 text-2xl font-bold leading-none text-slate-900 dark:text-white">Notifications</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-gray-400">View shipment, quote, payment, and user notification activity.</p>
        </div>
        <div className="flex items-center gap-3 pb-0.5">
          <a href="/settings#email-preferences" className="text-sm font-semibold text-[#805e21] underline underline-offset-2">Email preferences</a>
          <button
            type="button"
            onClick={markAllRead}
            disabled={busy || unread === 0}
            className="inline-flex h-10 items-center gap-2 bg-[#BF9B53] px-4 text-sm font-bold text-[#241b0d] transition hover:bg-[#ad8945] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiCheck size={14} /> Mark all read ({unread})
          </button>
        </div>
      </header>

      {!summary.enabled ? (
        <section className="border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <FiBell className="mx-auto mb-3 text-4xl text-[#BF9B53]" />
          <h2 className="font-bold text-slate-800 dark:text-white">Admin notifications are turned off</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">Turn them on from Settings to view notification activity.</p>
        </section>
      ) : (
        <>
          <section className="mb-4 border border-slate-200 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex w-fit rounded-xl bg-slate-100 p-1 text-sm dark:bg-gray-800">
                {[
                  { label: "All", value: "", count: totalCount },
                  { label: "Unread", value: "unread", count: unread },
                  { label: "Read", value: "read", count: readCount },
                ].map((tab) => (
                  <button key={tab.label} type="button" onClick={() => setFilter(setStatus, tab.value)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 font-medium transition ${status === tab.value ? "bg-white text-slate-900 shadow-sm dark:bg-gray-700 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-gray-300 dark:hover:text-white"}`}>
                    {tab.label}<span className={`text-[10px] ${tab.value === "unread" && status === "unread" ? "rounded-full bg-[#b77b16] px-1.5 py-0.5 font-bold text-white" : "text-slate-500"}`}>{tab.count}</span>
                  </button>
                ))}
              </div>
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2.5 border border-slate-200 px-3 text-slate-400 focus-within:border-[#BF9B53] dark:border-gray-700 dark:bg-gray-950 dark:focus-within:border-[#BF9B53]">
                <FiSearch size={15} />
                <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                  placeholder="Search title, message, event, customer name, email or ID"
                  className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-gray-100 dark:placeholder:text-gray-500" />
                {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search"><FiX size={14} /></button>}
              </label>
            </div>

            <div className="relative z-10 mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 whitespace-nowrap pb-1">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">Role</span>
              <CustomDropdown aria-label="Filter notifications by role" value={role} onChange={(event) => setFilter(setRole, event.target.value)} className={filterDropdownClass}>
                {roles.map((item) => <option key={item.value || "all-role"} value={item.value}>{item.value ? item.label : "All roles"}</option>)}
              </CustomDropdown>
              <span className="ml-2 mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">Type</span>
              <CustomDropdown aria-label="Filter notifications by type" value={category} onChange={(event) => setFilter(setCategory, event.target.value)} className={filterDropdownClass}>
                {categories.map((item) => <option key={item.value || "all-type"} value={item.value}>{item.value ? item.label : "All types"}</option>)}
              </CustomDropdown>
              <span className="ml-2 mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">Date</span>
              <div className={`relative ${datePickerOpen ? "z-[90]" : "z-0"}`}>
                <button type="button" onClick={() => setDatePickerOpen((open) => !open)} className={chipClass(datePickerOpen || isCustomRange)}><FiCalendar size={13} /> {isCustomRange ? `${formatDateRangeValue(from)} – ${formatDateRangeValue(to)}` : "Custom range"}</button>
                <NotificationDateRangePicker
                  open={datePickerOpen}
                  from={from}
                  to={to}
                  onClose={() => setDatePickerOpen(false)}
                  onApply={(start, end) => { setFrom(start); setTo(end); setPage(1); setDatePickerOpen(false); }}
                />
              </div>
              {(search || role || status || category || from || to) && <button type="button" onClick={clearFilters} className="ml-auto shrink-0 text-sm font-semibold text-[#805e21] underline underline-offset-2">Clear filters</button>}
            </div>
          </section>

          <section className="overflow-hidden border border-slate-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 dark:border-gray-800">
              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-gray-200">
                <input type="checkbox" checked={allSelected} onChange={selectAll} disabled={loading || notifications.length === 0} className="h-3.5 w-3.5 accent-[#BF9B53]" />
                Select all on this page
              </label>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => markRead(Array.from(selectedIds))} disabled={!selectedIds.size || busy} className="h-9 border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">Mark read</button>
                <button type="button" onClick={() => setDeleteConfirm({ open: true, ids: Array.from(selectedIds) })} disabled={!selectedIds.size || busy} className="h-9 border border-red-200 px-3 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/40">Delete</button>
              </div>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_90px_70px_24px] gap-2 bg-slate-50 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:bg-gray-800 dark:text-gray-300 sm:grid-cols-[minmax(0,1fr)_100px_78px_24px]">
              <span className="pl-7 sm:pl-16">Notification</span><span>For</span><span>Time</span><span />
            </div>
            {loading ? <div className="p-8 text-center text-sm text-slate-500 dark:text-gray-400">Loading notifications…</div> : notifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-gray-400">No notifications found.</div>
            ) : groups.map((group) => (
              <div key={group.key}>
                <div className="flex items-center justify-between bg-[#edf1f6] px-4 py-2 text-[10px] font-bold uppercase tracking-wide text-slate-700 dark:bg-gray-800 dark:text-gray-200">
                  <span>{dayKey(group.date) === dayKey(new Date()) ? "Today · " : ""}{formatDay(group.date)}</span>
                  <span>{group.items.length} notification{group.items.length === 1 ? "" : "s"}</span>
                </div>
                {group.items.map((notification) => {
                  const Icon = notificationIcon(notification);
                  const label = displayRole(notification.role);
                  const roleStyle = label === "Customer" ? "bg-emerald-100 text-emerald-800" : label === "Shipper" ? "bg-blue-100 text-blue-800" : "bg-amber-100 text-amber-900";
                  return <article key={notification._id} className={`grid grid-cols-[16px_minmax(0,1fr)_90px_70px_24px] items-center gap-2 border-b border-slate-100 px-4 py-3 last:border-b-0 dark:border-gray-800 sm:grid-cols-[16px_minmax(0,1fr)_100px_78px_24px] ${notification.read ? "bg-white dark:bg-gray-900" : "bg-[#fffdf7] dark:bg-amber-950/20"}`}>
                    <input type="checkbox" checked={selectedIds.has(notification._id)} onChange={() => toggleSelection(notification._id)} disabled={busy} aria-label={`Select ${notification.title || "notification"}`} className="h-3.5 w-3.5 accent-[#BF9B53]" />
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-[#f4eddd] text-[#8a6829]"><Icon size={15} /></span>
                      <div className="min-w-0">
                        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          {!notification.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#b77b16]" />}
                          <strong className="text-[13px] font-bold leading-5 text-slate-900 dark:text-white">{notification.title || "Notification"}</strong>
                          <span className="max-w-full truncate bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-gray-800 dark:text-gray-300">{notification.event || notification.type || "general"}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-4 text-slate-600 dark:text-gray-300">{notification.message || "—"}</p>
                      </div>
                    </div>
                    <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${roleStyle}`}>{label}</span>
                    <time className="whitespace-nowrap text-[11px] text-slate-600 dark:text-gray-400">{formatTime(notification.createdAt)}</time>
                    <button type="button" onClick={() => setDeleteConfirm({ open: true, ids: [notification._id] })} disabled={busy} aria-label="Delete notification" className="flex h-7 w-6 items-center justify-center text-red-600 hover:bg-red-50 disabled:opacity-40"><FiTrash2 size={12} /></button>
                  </article>;
                })}
              </div>
            ))}
            <Pagination currentPage={pagination.page || page} totalPages={pagination.totalPages || 1} onPageChange={setPage} isLoading={loading || busy} />
          </section>
        </>
      )}
    </div>
  );
};

export default AdminNotifications;
