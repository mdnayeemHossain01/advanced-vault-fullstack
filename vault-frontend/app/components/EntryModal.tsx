"use client";
import { useState, useEffect } from "react";
import PasswordStrength from "./PasswordStrength";

const CATEGORIES = ["General", "Social", "Finance", "Development", "Work", "Shopping", "Entertainment", "Other"];

interface Entry {
  id?: string;
  service?: string;
  category?: string;
  url?: string | null;
}

interface Props {
  masterPassword: string;
  entry?: Entry | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function EntryModal({ masterPassword, entry, onClose, onSaved }: Props) {
  const isEdit = !!entry?.id;

  const [service, setService] = useState(entry?.service || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState(entry?.category || "General");
  const [url, setUrl] = useState(entry?.url || "");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saved, setSaved] = useState(false);

  // Load decrypted data when editing
  useEffect(() => {
    if (isEdit && entry?.id) {
      setFetching(true);
      fetch("http://localhost:5001/api/passwords/get", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ masterPassword, id: entry.id }),
      })
        .then((r) => r.json())
        .then((d) => {
          setService(d.service || "");
          setPassword(d.password || "");
          setNotes(d.notes || "");
          setCategory(d.category || "General");
          setUrl(d.url || "");
          setFetching(false);
        });
    }
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    const r = await fetch("http://localhost:5001/api/generate-password", { method: "POST" });
    const d = await r.json();
    setPassword(d.password);
    setShowPassword(true);
    setGenerating(false);
  };

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!service.trim()) { setError("Service name is required."); return; }
    setLoading(true);
    setError("");

    const body: Record<string, string> = { masterPassword, service: service.trim(), category };
    if (isEdit) body.id = entry!.id!;
    if (password) body.password = password;
    if (notes) body.notes = notes;
    if (url) body.url = url;

    const r = await fetch("http://localhost:5001/api/passwords", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await r.json();
    setLoading(false);

    if (!r.ok) {
      setError(d.error || "Something went wrong.");
    } else {
      setSaved(true);
      setTimeout(() => {
        onSaved();
        onClose();
      }, 600);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(5,5,15,0.85)", backdropFilter: "blur(12px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[#13131e] border border-white/10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
        style={{ animation: "modalIn 0.2s ease" }}>

        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-white/5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              {isEdit ? "Edit Entry" : "New Password Entry"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEdit ? "Update your saved credentials" : "All passwords are encrypted before saving"}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {fetching ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">

            {/* Service */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Service Name *</label>
              <input
                value={service}
                onChange={(e) => setService(e.target.value)}
                required
                placeholder="e.g. GitHub, Netflix, Gmail"
                className="w-full px-4 py-3 bg-[#1a1a27] border border-white/8 rounded-xl text-white placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/40 transition"
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Password</label>
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={generating}
                  className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition disabled:opacity-50"
                >
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  {generating ? "Generating..." : "Auto-generate"}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isEdit ? "Leave blank to keep existing" : "Enter or auto-generate"}
                  className="w-full px-4 py-3 pr-11 bg-[#1a1a27] border border-white/8 rounded-xl text-white placeholder-slate-600 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/40 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
                >
                  {showPassword ? (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              <PasswordStrength password={password} />
            </div>

            {/* Category & URL */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Category</label>
                <div className="relative">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-4 py-3 bg-[#1a1a27] border border-white/8 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/40 transition appearance-none cursor-pointer"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <svg className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Website URL</label>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://"
                  className="w-full px-4 py-3 bg-[#1a1a27] border border-white/8 rounded-xl text-white placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/40 transition"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Notes <span className="text-slate-600 font-normal normal-case">(encrypted)</span></label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="2FA backup codes, hints, recovery keys..."
                rows={2}
                className="w-full px-4 py-3 bg-[#1a1a27] border border-white/8 rounded-xl text-white placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/40 transition resize-none"
              />
            </div>

            {error && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">{error}</p>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:border-white/20 text-sm font-medium transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || saved}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all shadow-lg ${
                  saved
                    ? "bg-emerald-600 text-white shadow-emerald-500/20"
                    : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
                }`}
              >
                {saved ? "✓ Saved!" : loading ? "Saving..." : isEdit ? "Save Changes" : "Add Entry"}
              </button>
            </div>
          </form>
        )}
      </div>

      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(12px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
