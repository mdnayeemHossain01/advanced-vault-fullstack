"use client";
import { useState, useEffect, useCallback } from "react";
import EntryCard from "./EntryCard";
import EntryModal from "./EntryModal";

interface EntryMeta {
  id: string;
  service: string;
  username_set: boolean;
  category: string;
  url: string | null;
  updatedAt: string;
}

interface Props {
  masterPassword: string;
  onLock: () => void;
}

export default function Dashboard({ masterPassword, onLock }: Props) {
  const [entries, setEntries] = useState<EntryMeta[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<EntryMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [listRes, catRes] = await Promise.all([
        fetch("http://localhost:5001/api/passwords/list"),
        fetch("http://localhost:5001/api/passwords/categories"),
      ]);

      if (!listRes.ok) throw new Error("Failed to load entries");
      const listData = await listRes.json();
      const catData = await catRes.json();

      if (!Array.isArray(listData.entries)) {
        throw new Error("Backend is outdated — please restart vault-api server.");
      }

      setEntries(listData.entries);
      setCategories(catData.categories || []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Cannot connect to backend.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const filtered = entries.filter((e) => {
    const matchesCategory = activeCategory === "All" || e.category === activeCategory;
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      e.service.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      (e.url?.toLowerCase().includes(q) ?? false);
    return matchesCategory && matchesSearch;
  });

  const handleEdit = (entry: EntryMeta) => {
    setEditingEntry(entry);
    setModalOpen(true);
  };

  const handleDelete = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const handleAdd = () => {
    setEditingEntry(null);
    setModalOpen(true);
  };

  const allCategories = ["All", ...categories];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/60 text-slate-800">

      {/* Top Nav */}
      <nav className="border-b border-slate-200/80 bg-white/80 backdrop-blur-xl sticky top-0 z-10 shadow-sm shadow-slate-100">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-300/40">
              <svg className="w-[18px] h-[18px] text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div>
              <span className="font-bold text-slate-800 text-sm tracking-tight">Advanced Vault</span>
              <span className="ml-2 text-xs text-slate-400">{entries.length} {entries.length === 1 ? "entry" : "entries"}</span>
            </div>
            {/* Security badge */}
            <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200">
              <svg className="w-3 h-3 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span className="text-[10px] font-semibold text-emerald-600">AES-256 Encrypted</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAdd}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-indigo-300/40 hover:shadow-indigo-400/50 hover:scale-[1.02] active:scale-[0.98]"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add Entry
            </button>
            <button
              onClick={onLock}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-500 hover:border-rose-300 hover:bg-rose-50 text-xs font-medium transition-all"
              title="Lock vault (also locks after 5 min inactivity)"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Lock
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-5 py-6 space-y-5">
        {/* Error Banner */}
        {error && (
          <div className="flex items-center gap-3 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-sm shadow-sm">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{error}</span>
            <button onClick={fetchEntries} className="ml-auto text-xs underline hover:no-underline text-rose-500">Retry</button>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <svg className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services, categories, URLs..."
            className="w-full pl-11 pr-10 py-3 bg-white border border-slate-200 rounded-2xl text-slate-700 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300/60 focus:border-indigo-400 transition shadow-sm"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Category Pills */}
        {allCategories.length > 1 && (
          <div className="flex gap-2 flex-wrap">
            {allCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                  activeCategory === cat
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-300/40"
                    : "bg-white border border-slate-200 text-slate-500 hover:border-indigo-300 hover:text-indigo-600 shadow-sm"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-slate-400 text-sm">Loading vault...</p>
          </div>
        ) : error ? null : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-28 text-center">
            <div className="w-20 h-20 rounded-3xl bg-white border border-slate-200 flex items-center justify-center mb-5 shadow-sm">
              <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <p className="text-slate-700 font-semibold text-lg">
              {search ? "No results found" : "Vault is empty"}
            </p>
            <p className="text-slate-400 text-sm mt-1.5 max-w-xs">
              {search ? `No entries match "${search}"` : "Start adding your passwords to keep them safe and encrypted"}
            </p>
            {!search && (
              <button
                onClick={handleAdd}
                className="mt-6 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl transition shadow-md shadow-indigo-300/40"
              >
                Add your first entry
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                masterPassword={masterPassword}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <EntryModal
          masterPassword={masterPassword}
          entry={editingEntry}
          onClose={() => { setModalOpen(false); setEditingEntry(null); }}
          onSaved={fetchEntries}
        />
      )}
    </div>
  );
}
