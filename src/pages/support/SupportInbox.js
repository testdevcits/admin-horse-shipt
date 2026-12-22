import CustomDropdown from "../../components/common/CustomDropdown";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import ClearSearchButton from "../../components/common/ClearSearchButton";
import { FiClock, FiRefreshCcw, FiSend, FiUser } from "react-icons/fi";
import API from "../../api/axios";
import Button from "../../components/common/Button";

const statusLabels = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
};

const statusStyles = {
  open: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200",
  in_progress: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200",
  resolved: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200",
};

const tabs = [
  { label: "Shipper Tickets", value: "shipper" },
  { label: "Customer Tickets", value: "customer" },
];

const statusOptions = [
  { label: "All Status", value: "" },
  { label: "Open", value: "open" },
  { label: "In Progress", value: "in_progress" },
  { label: "Resolved", value: "resolved" },
];

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "N/A";

const requesterName = (ticket) =>
  ticket.requester?.name || ticket.requester?.email || "Unknown user";

const getTicketNumber = (ticket) =>
  ticket?._id ? `HS-${ticket._id.slice(-6).toUpperCase()}` : "HS-NEW";

const SupportInbox = () => {
  const [role, setRole] = useState("shipper");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [tickets, setTickets] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [statusDraft, setStatusDraft] = useState("");
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (type, message) => {
    setToastMessage({ type, message });
    window.setTimeout(() => setToastMessage(current => current?.message === message ? null : current), 3500);
  };

  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket._id === selectedId) || null,
    [selectedId, tickets]
  );

  useEffect(() => {
    setStatusDraft(selectedTicket?.status || "");
  }, [selectedTicket?._id, selectedTicket?.status]);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.get("/admin/support", {
        params: {
          role,
          status: status || undefined,
          search: search || undefined,
          limit: 50,
        },
      });
      const nextTickets = res.data?.data || [];
      setTickets(nextTickets);
      setSelectedId((current) => {
        if (nextTickets.some((ticket) => ticket._id === current)) return current;
        return nextTickets[0]?._id || null;
      });
    } catch (error) {
      showToast("error", error.response?.data?.message || "Failed to load support tickets.");
    } finally {
      setLoading(false);
    }
  }, [role, search, status]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const replaceTicket = (updatedTicket) => {
    setTickets((prev) =>
      prev.map((ticket) =>
        ticket._id === updatedTicket._id ? updatedTicket : ticket
      )
    );
  };

  const updateStatus = async (nextStatus) => {
    if (!selectedTicket || !nextStatus || nextStatus === selectedTicket.status) return;
    setSaving(true);
    try {
      const res = await API.patch(`/admin/support/${selectedTicket._id}/status`, {
        status: nextStatus,
      });
      replaceTicket(res.data?.data);
      setStatusDraft(res.data?.data?.status || nextStatus);
      showToast("success", "Ticket status updated.");
    } catch (error) {
      showToast("error", error.response?.data?.message || "Failed to update ticket.");
    } finally {
      setSaving(false);
    }
  };

  const sendReply = async (event) => {
    event.preventDefault();
    if (!selectedTicket || !reply.trim()) return;
    setSaving(true);
    try {
      const res = await API.post(`/admin/support/${selectedTicket._id}/reply`, {
        message: reply,
      });
      replaceTicket(res.data?.data);
      setReply("");
      showToast("success", "Reply sent successfully.");
    } catch (error) {
      showToast("error", error.response?.data?.message || "Failed to send reply.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="support-inbox-page -mx-2 space-y-3 text-[#20201e] md:-mx-3 lg:-mx-4">
      {toastMessage && <div role="status" aria-live="polite" className={`fixed right-5 top-5 z-[100] rounded-lg border px-4 py-3 text-sm font-semibold shadow-lg ${toastMessage.type === "error" ? "border-red-200 bg-white text-red-700" : "border-green-200 bg-white text-green-700"}`}>{toastMessage.message}</div>}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-xl font-bold text-gray-800 dark:text-white">Support Tickets</h1><p className="text-sm text-gray-500 dark:text-gray-400">Review user queries, reply, and update ticket status.</p></div>
        <div className="flex items-center gap-2 rounded-lg border border-[#e8e1d6] bg-white p-1">
          {tabs.map(tab => <button key={tab.value} type="button" onClick={() => { setRole(tab.value); setSelectedId(null); }} className={`rounded-md px-3 py-2 text-sm font-semibold ${role === tab.value ? "bg-[#BF9B53] text-white" : "text-gray-600 hover:bg-[#faf8f4]"}`}>{tab.label}<span className="ml-1.5 rounded-full bg-black/10 px-1.5 py-0.5 text-sm">{role === tab.value ? tickets.length : ""}</span></button>)}
          <Button variant="outline" icon={<FiRefreshCcw size={13}/>} onClick={loadTickets} loading={loading} className="min-h-8 px-2">Refresh</Button>
        </div>
      </header>
      <div className="grid min-h-[620px] items-stretch gap-3 rounded-xl border border-[#e4e7ed] bg-[#f0f3f9] p-3 lg:grid-cols-[230px_minmax(340px,1fr)_205px]">
        <aside className="flex min-w-0 flex-col overflow-hidden rounded-md border border-[#e4e7ed] bg-white">
          <div className="space-y-2 border-b border-[#eee9df] bg-[#faf8f4] p-2">
            <div className="relative"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search subject, category, or message" className="h-9 w-full rounded border border-[#e8e1d6] bg-white px-2 pr-8 text-sm outline-none focus:border-[#bf9948]"/><ClearSearchButton value={search} onClear={() => setSearch("")} /></div>
            <CustomDropdown value={status} onChange={event => setStatus(event.target.value)} className="h-8 w-full rounded border border-[#e8e1d6] bg-white px-2 text-sm">{statusOptions.map(option => <option key={option.value || "all"} value={option.value}>{option.label}</option>)}</CustomDropdown>
            <p className="px-1 text-sm font-bold uppercase tracking-wide text-slate-500">{role} tickets · {tickets.length}</p>
          </div>
          <div className="flex-1 overflow-y-auto">{loading ? <p className="p-3 text-sm text-slate-500">Loading tickets…</p> : tickets.length === 0 ? <p className="p-3 text-sm text-slate-500">No support tickets found.</p> : tickets.map(ticket => <button type="button" key={ticket._id} onClick={() => setSelectedId(ticket._id)} className={`block w-full border-b border-[#f0eee9] p-3 text-left hover:bg-[#faf8f4] ${selectedId === ticket._id ? "bg-[#fbf6e8]" : ""}`}><div className="flex justify-between gap-2"><span className="truncate text-sm font-bold">{requesterName(ticket)}</span><span className="shrink-0 text-sm text-slate-400">{formatDate(ticket.lastMessageAt).split(",")[0]}</span></div><p className="mt-1 truncate text-sm font-medium">{ticket.subject}</p><div className="mt-1 flex items-center gap-2"><span className={`rounded px-1.5 py-0.5 text-sm font-bold ${statusStyles[ticket.status]}`}>{statusLabels[ticket.status]}</span><span className="text-sm font-semibold text-[#806229]">{getTicketNumber(ticket)}</span></div></button>)}</div>
        </aside>
        <section className="flex min-w-0 flex-col overflow-hidden rounded-md border border-[#e4e7ed] bg-white">
          {selectedTicket ? <>
            <div className="flex items-center justify-between gap-3 border-b border-[#eee9df] px-3 py-3"><div className="min-w-0"><h2 className="truncate text-sm font-bold">{selectedTicket.subject}</h2><p className="text-sm text-slate-500">{getTicketNumber(selectedTicket)} · {selectedTicket.category}</p></div><span className={`shrink-0 rounded-full px-2 py-1 text-sm font-bold ${statusStyles[selectedTicket.status]}`}>{statusLabels[selectedTicket.status]}</span></div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-[#f8f5ee] p-3">{(selectedTicket.messages || []).map((item, index) => { const isAdmin = item.senderRole === "admin"; return <div key={item._id || `${item.createdAt}-${index}`} className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}><div className={`max-w-[88%] rounded border px-3 py-2 ${isAdmin ? "border-[#f0e4c6] bg-[#f6edd8]" : "border-[#e8e1d6] bg-white"}`}><p className="mb-1 text-sm text-slate-500">{isAdmin ? "You" : requesterName(selectedTicket)} · {formatDate(item.createdAt)}</p><p className="whitespace-pre-wrap break-words text-sm leading-5">{item.message}</p></div></div>; })}{(!selectedTicket.messages || selectedTicket.messages.length === 0) && <p className="py-8 text-center text-sm text-slate-500">No messages on this ticket yet.</p>}</div>
            {selectedTicket.status !== "resolved" && <form onSubmit={sendReply} className="flex flex-col gap-2 border-t border-[#e8e1d6] p-3 sm:flex-row sm:items-center"><textarea value={reply} onChange={event => setReply(event.target.value)} rows={2} placeholder="Write a reply" className="h-12 min-h-12 w-full min-w-0 flex-1 resize-y rounded border border-[#e8e1d6] bg-[#faf8f4] px-2.5 py-2 text-sm outline-none focus:border-[#BF9B53]" maxLength={3000}/><Button type="submit" icon={<FiSend size={14}/>} loading={saving} disabled={!reply.trim()} className="h-12 shrink-0 self-end whitespace-nowrap rounded bg-[#BF9B53] px-3 py-2 text-sm text-white hover:bg-[#a6813f]">Send Reply</Button></form>}
          </> : <div className="flex flex-1 items-center justify-center gap-2 p-8 text-center text-sm text-gray-500"><FiClock/>Select a ticket.</div>}
        </section>
        <aside className="space-y-2">{selectedTicket ? <>
          <section className="rounded-md border border-[#e4e7ed] bg-white p-3"><p className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">{role}</p><div className="flex items-center gap-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5ebcf] text-[#987632]"><FiUser size={14}/></span><div className="min-w-0"><p className="truncate text-sm font-bold">{requesterName(selectedTicket)}</p><p className="truncate text-sm text-slate-500">{selectedTicket.requester?.email || "No email"}</p></div></div></section>
          <section className="space-y-2 rounded-md border border-[#e4e7ed] bg-white p-3"><p className="text-sm font-bold uppercase tracking-wide text-slate-500">Ticket</p><div className="flex justify-between gap-2 text-sm"><span className="text-slate-500">Ticket ID</span><b className="text-[#806229]">{getTicketNumber(selectedTicket)}</b></div><div className="flex justify-between gap-2 text-sm"><span className="text-slate-500">Category</span><b>{selectedTicket.category}</b></div><div className="flex justify-between gap-2 text-sm"><span className="text-slate-500">Opened</span><b>{formatDate(selectedTicket.createdAt)}</b></div><div className="flex justify-between gap-2 text-sm"><span className="text-slate-500">Updated</span><b>{formatDate(selectedTicket.lastMessageAt)}</b></div></section>
          <section className="space-y-2 rounded-md border border-[#e4e7ed] bg-white p-3"><p className="text-sm font-bold uppercase tracking-wide text-slate-500">Status</p><CustomDropdown value={statusDraft} onChange={event => setStatusDraft(event.target.value)} disabled={saving} className="h-8 w-full rounded border border-[#e8e1d6] bg-white px-2 text-sm">{statusOptions.filter(option => option.value).map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</CustomDropdown><Button size="sm" loading={saving} disabled={!statusDraft || statusDraft === selectedTicket.status} onClick={() => updateStatus(statusDraft)} className="w-full rounded bg-[#BF9B53] px-2 py-1.5 text-sm text-white hover:bg-[#a6813f]">Update Status</Button></section>
        </> : <div className="rounded-md border border-[#e4e7ed] bg-white p-4 text-center text-sm text-slate-500">Ticket details appear here.</div>}</aside>
      </div>
    </div>
  );
};

export default SupportInbox;
