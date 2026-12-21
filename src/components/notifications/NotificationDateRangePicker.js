import React, { useEffect, useMemo, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";

const toInputDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const fromInputDate = (value) => {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};
const prettyDate = (value) => {
  const date = fromInputDate(value);
  return date ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "Select date";
};

export default function NotificationDateRangePicker({ open, from, to, onClose, onApply }) {
  const [draftFrom, setDraftFrom] = useState(from || "");
  const [draftTo, setDraftTo] = useState(to || "");
  const [month, setMonth] = useState(() => {
    const initial = fromInputDate(from) || new Date();
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });

  useEffect(() => {
    if (!open) return;
    const initial = fromInputDate(from) || new Date();
    setDraftFrom(from || "");
    setDraftTo(to || "");
    setMonth(new Date(initial.getFullYear(), initial.getMonth(), 1));
  }, [open, from, to]);

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);

  if (!open) return null;

  const chooseDate = (date) => {
    const value = toInputDate(date);
    if (!draftFrom || draftTo) {
      setDraftFrom(value);
      setDraftTo("");
    } else if (value < draftFrom) {
      setDraftTo(draftFrom);
      setDraftFrom(value);
    } else {
      setDraftTo(value);
    }
  };
  const shiftMonth = (amount) =>
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  const today = toInputDate(new Date());
  const incompleteRange = Boolean(draftFrom) !== Boolean(draftTo);

  return (
    <div className="absolute left-0 top-full z-[100] mt-2 w-[min(400px,calc(100vw-32px))] overflow-hidden border border-slate-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900" role="dialog" aria-label="Select date range">
      <div className="flex items-start justify-between bg-[#f4eddd] px-4 py-3 dark:bg-gray-800">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Select date range</h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-gray-300">Notifications update after you apply.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close date picker" className="flex h-8 w-8 items-center justify-center border border-[#d9c89f] text-slate-700 hover:bg-white"><FiX size={16} /></button>
      </div>

      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month" className="flex h-9 w-9 items-center justify-center border border-slate-200 text-slate-700 hover:border-[#BF9B53] dark:border-gray-700 dark:text-gray-200"><FiChevronLeft /></button>
          <div className="flex items-center gap-2">
            <select aria-label="Month" value={month.getMonth()} onChange={(event) => setMonth(new Date(month.getFullYear(), Number(event.target.value), 1))} className="h-9 border border-[#e5d7b8] bg-[#fffdf8] px-2 text-sm font-medium text-slate-800 dark:border-gray-700 dark:bg-gray-800 dark:text-white">
              {Array.from({ length: 12 }, (_, index) => <option key={index} value={index}>{new Date(2020, index, 1).toLocaleString("en-US", { month: "long" })}</option>)}
            </select>
            <select aria-label="Year" value={month.getFullYear()} onChange={(event) => setMonth(new Date(Number(event.target.value), month.getMonth(), 1))} className="h-9 border border-[#e5d7b8] bg-[#fffdf8] px-2 text-sm font-medium text-slate-800 dark:border-gray-700 dark:bg-gray-800 dark:text-white">
              {Array.from({ length: 11 }, (_, index) => month.getFullYear() - 5 + index).map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </div>
          <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month" className="flex h-9 w-9 items-center justify-center border border-slate-200 text-slate-700 hover:border-[#BF9B53] dark:border-gray-700 dark:text-gray-200"><FiChevronRight /></button>
        </div>

        <div className="mt-3 flex justify-end rounded-sm bg-[#fffdf8] px-2 py-2 text-xs font-semibold text-slate-700 dark:bg-gray-800 dark:text-gray-200">
          <span>{prettyDate(draftFrom)}</span><span className="mx-2 text-[#BF9B53]">→</span><span>{prettyDate(draftTo)}</span>
        </div>
        <div className="mt-3 grid grid-cols-7 text-center text-[11px] font-bold uppercase text-slate-500 dark:text-gray-400">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <span key={day} className="py-2">{day}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {cells.map((date) => {
            const value = toInputDate(date);
            const selected = value === draftFrom || value === draftTo;
            const inRange = draftFrom && draftTo && value > draftFrom && value < draftTo;
            const currentMonth = date.getMonth() === month.getMonth();
            return <button key={value} type="button" onClick={() => chooseDate(date)} aria-pressed={selected} className={`h-9 text-xs font-semibold transition ${selected ? "bg-[#BF9B53] text-white" : inRange ? "bg-[#f8edd1] text-slate-900 dark:bg-amber-900/50 dark:text-amber-100" : currentMonth ? "text-slate-800 hover:bg-[#f8edd1] dark:text-gray-200 dark:hover:bg-gray-800" : "text-slate-300 hover:bg-slate-50 dark:text-gray-600 dark:hover:bg-gray-800"}`}>{date.getDate()}</button>;
          })}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex gap-2">
            <button type="button" onClick={() => { setDraftFrom(today); setDraftTo(today); setMonth(new Date()); }} className="h-9 border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:border-[#BF9B53] dark:border-gray-700 dark:text-gray-200">Today</button>
            <button type="button" onClick={() => { setDraftFrom(""); setDraftTo(""); }} className="h-9 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100">Clear</button>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="h-9 border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800">Cancel</button>
            <button type="button" onClick={() => { if (!incompleteRange) onApply(draftFrom, draftTo); }} disabled={incompleteRange} className="h-9 bg-[#BF9B53] px-4 text-xs font-bold text-[#241b0d] hover:bg-[#ad8945] disabled:cursor-not-allowed disabled:opacity-40">Apply</button>
          </div>
        </div>
      </div>
    </div>
  );
}
