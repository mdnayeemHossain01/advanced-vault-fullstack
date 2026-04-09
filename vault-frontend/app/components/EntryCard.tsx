"use client";
import { useState, useEffect, useRef } from "react";

const CLIPBOARD_TTL = 30;

const CATEGORY_CONFIG: Record<string, { border: string; badge: string; dot: string; glow: string }> = {
  General:       { border: "#6366f1", badge: "bg-indigo-50 text-indigo-600 border-indigo-200",   dot: "bg-indigo-500", glow: "rgba(99,102,241,0.12)" },
  Social:        { border: "#ec4899", badge: "bg-pink-50 text-pink-600 border-pink-200",         dot: "bg-pink-500",   glow: "rgba(236,72,153,0.12)" },
  Finance:       { border: "#10b981", badge: "bg-emerald-50 text-emerald-600 border-emerald-200",dot: "bg-emerald-500",glow: "rgba(16,185,129,0.12)" },
  Development:   { border: "#8b5cf6", badge: "bg-violet-50 text-violet-600 border-violet-200",   dot: "bg-violet-500", glow: "rgba(139,92,246,0.12)" },
  Work:          { border: "#3b82f6", badge: "bg-blue-50 text-blue-600 border-blue-200",         dot: "bg-blue-500",   glow: "rgba(59,130,246,0.12)" },
  Shopping:      { border: "#f59e0b", badge: "bg-amber-50 text-amber-600 border-amber-200",      dot: "bg-amber-500",  glow: "rgba(245,158,11,0.12)" },
  Entertainment: { border: "#a855f7", badge: "bg-purple-50 text-purple-600 border-purple-200",   dot: "bg-purple-500", glow: "rgba(168,85,247,0.12)" },
  Other:         { border: "#94a3b8", badge: "bg-slate-100 text-slate-500 border-slate-200",     dot: "bg-slate-400",  glow: "rgba(148,163,184,0.10)" },
};

interface EntryMeta {
  id: string;
  service: string;
  username_set: boolean;
  category: string;
  url: string | null;
  updatedAt: string;
}

interface Props {
  entry: EntryMeta;
  masterPassword: string;
  onEdit: (entry: EntryMeta) => void;
  onDelete: (id: string) => void;
}

export default function EntryCard({ entry, masterPassword, onEdit, onDelete }: Props) {
  const [copying, setCopying] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => { if (countdownRef.current) clearInterval(countdownRef.current); };
  }, []);

  const startClipboardCountdown = () => {
    setCountdown(CLIPBOARD_TTL);
    countdownRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(countdownRef.current!);
          navigator.clipboard.writeText("").catch(() => {});
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const copyPassword = async () => {
    if (copying) return;
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCopying(true);
    try {
      const r = await fetch("http://localhost:5001/api/passwords/get", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ masterPassword, id: entry.id }),
      });
      const d = await r.json();
      if (d.password) {
        await navigator.clipboard.writeText(d.password);
        startClipboardCountdown();
      }
    } catch {
      // silently fail
    } finally {
      setCopying(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    await fetch(`http://localhost:5001/api/passwords/${entry.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ masterPassword }),
    });
    onDelete(entry.id);
  };

  const timeAgo = (iso: string) => {
    const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (d === 0) return "Today";
    if (d === 1) return "Yesterday";
    if (d < 30) return `${d}d ago`;
    return `${Math.floor(d / 30)}mo ago`;
  };

  const cfg = CATEGORY_CONFIG[entry.category] || CATEGORY_CONFIG.Other;
  const initials = entry.service.slice(0, 2).toUpperCase();
  const isCopied = countdown !== null;

  return (
    <div
      className="group relative bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4 hover:border-slate-300 hover:shadow-lg transition-all duration-200 overflow-hidden shadow-sm"
      onMouseEnter={e => (e.currentTarget.style.boxShadow = `0 8px 32px -8px ${cfg.glow}, 0 2px 8px rgba(0,0,0,0.06)`)}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = "")}
    >
      {/* Colored left accent bar */}
      <div className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full" style={{ backgroundColor: cfg.border }} />

      {/* Top row */}
      <div className="flex items-start justify-between gap-2 pl-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 border ${cfg.badge}`}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-800 truncate leading-tight">{entry.service}</p>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cfg.badge}`}>
                <span className={`w-1 h-1 rounded-full ${cfg.dot}`} />
                {entry.category}
              </span>
              <span className="text-[10px] text-slate-400">{timeAgo(entry.updatedAt)}</span>
            </div>
          </div>
        </div>

        {entry.url && (
          <a
            href={entry.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0 w-7 h-7 rounded-lg bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 flex items-center justify-center text-slate-400 hover:text-indigo-500 transition"
            title={entry.url}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        )}
      </div>

      {/* Copy password button */}
      <div className="pl-3 space-y-1.5">
        <button
          onClick={copyPassword}
          disabled={copying}
          className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
            isCopied
              ? "bg-emerald-50 border-emerald-200 text-emerald-600"
              : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600 active:scale-[0.98]"
          } disabled:opacity-50`}
        >
          {copying ? (
            <>
              <div className="w-3.5 h-3.5 border border-current border-t-transparent rounded-full animate-spin" />
              Decrypting...
            </>
          ) : isCopied ? (
            <>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy Password
            </>
          )}
        </button>

        {/* Clipboard wipe countdown */}
        {isCopied && (
          <div className="flex items-center gap-2 px-1">
            <div className="flex-1 h-0.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-1000"
                style={{ width: `${(countdown! / CLIPBOARD_TTL) * 100}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-400 tabular-nums flex-shrink-0">
              Clears in {countdown}s
            </span>
          </div>
        )}
      </div>

      {/* Edit / Delete */}
      {confirmDelete ? (
        <div className="pl-3 flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          <p className="text-xs text-rose-500 flex-1">Delete &ldquo;{entry.service}&rdquo;?</p>
          <button onClick={() => setConfirmDelete(false)} className="text-xs text-slate-400 hover:text-slate-600 px-2 py-1 transition">
            No
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="text-xs text-rose-500 hover:text-rose-600 font-semibold px-2 py-1 rounded-lg border border-rose-200 hover:border-rose-400 hover:bg-rose-50 transition disabled:opacity-50"
          >
            {deleting ? "Deleting..." : "Yes, delete"}
          </button>
        </div>
      ) : (
        <div className="pl-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <button
            onClick={() => onEdit(entry)}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit
          </button>
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
