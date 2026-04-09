"use client";
import { useState } from "react";

interface Props {
  onUnlock: (masterPassword: string) => void;
}

export default function LoginScreen({ onUnlock }: Props) {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const r = await fetch("http://localhost:5001/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ masterPassword: pw }),
      });
      const d = await r.json();

      if (!r.ok) {
        setError(d.error || "Invalid master password.");
        setLoading(false);
        return;
      }
      onUnlock(pw);
    } catch {
      setError("Cannot connect to vault server. Is vault-api running?");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100 flex items-center justify-center p-4 relative overflow-hidden">

      {/* ── Animated background blobs ── */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        <div className="drift-a absolute top-[-80px] left-[-80px] w-[420px] h-[420px] rounded-full bg-indigo-200/50 blur-3xl" />
        <div className="drift-b absolute bottom-[-60px] right-[-60px] w-[380px] h-[380px] rounded-full bg-violet-200/50 blur-3xl" />
        <div className="drift-a absolute top-[40%] right-[10%] w-[200px] h-[200px] rounded-full bg-blue-200/40 blur-2xl" style={{ animationDelay: "-5s" }} />

        {/* Spinning decorative ring */}
        <div className="spin-slow absolute top-[12%] right-[14%] w-32 h-32 rounded-full border-2 border-indigo-300/30 border-dashed" />
        <div className="spin-slow absolute bottom-[18%] left-[12%] w-20 h-20 rounded-full border border-violet-300/25 border-dashed" style={{ animationDirection: "reverse" }} />

        {/* Dot grid pattern */}
        <svg className="absolute inset-0 w-full h-full opacity-[0.06]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="dots" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="#6366f1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>
      </div>

      {/* ── Animated lock illustration ── */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none opacity-[0.055]">
        {/* Outer pulse rings */}
        <div className="pulse-ring absolute inset-[-60px] rounded-full border-2 border-indigo-400" />
        <div className="pulse-ring absolute inset-[-30px] rounded-full border border-indigo-400" style={{ animationDelay: "-1.5s" }} />

        <svg
          className="lock-float w-72 h-72 text-indigo-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={0.6}
        >
          <path strokeLinecap="round" strokeLinejoin="round"
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>

      {/* ── Card ── */}
      <div className="w-full max-w-sm relative z-10 fade-up">

        {/* Logo */}
        <div className="flex flex-col items-center mb-7">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center mb-4 shadow-xl shadow-indigo-300/50">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Advanced Vault</h1>
          <p className="text-slate-500 text-sm mt-1">Your encrypted password manager</p>
        </div>

        {/* Login card */}
        <div className="bg-white/80 backdrop-blur-xl border border-slate-200 rounded-2xl p-6 shadow-xl shadow-slate-200/60">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">
                Master Password
              </label>
              <div className="relative">
                <input
                  type={show ? "text" : "password"}
                  value={pw}
                  onChange={(e) => { setPw(e.target.value); setError(""); }}
                  required
                  autoFocus
                  placeholder="Enter your master password..."
                  className={`w-full px-4 py-3.5 pr-12 bg-slate-50 border rounded-xl text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 transition font-mono tracking-wide ${
                    error
                      ? "border-rose-400 focus:ring-rose-300/50 bg-rose-50/40"
                      : "border-slate-200 focus:ring-indigo-300/60 focus:border-indigo-400"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-0.5"
                  tabIndex={-1}
                >
                  {show ? (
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

              {error && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-rose-500">
                  <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  {error}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!pw || loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-sm transition-all shadow-lg shadow-indigo-300/50 hover:shadow-indigo-400/60 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed disabled:scale-100 disabled:shadow-none flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                  </svg>
                  Unlock Vault
                </>
              )}
            </button>
          </form>
        </div>

        {/* Security info strip */}
        <div className="mt-4 bg-white/70 backdrop-blur border border-slate-200 rounded-xl px-4 py-3">
          <p className="text-xs text-slate-400 text-center mb-2 font-medium">Security Features</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { icon: "🔐", label: "AES-256-GCM" },
              { icon: "🧂", label: "scrypt KDF" },
              { icon: "💾", label: "Local only" },
            ].map(({ icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <span className="text-sm">{icon}</span>
                <span className="text-[10px] text-slate-500 font-medium">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {[
            { icon: "⏱", label: "Auto-locks in 5 min" },
            { icon: "📋", label: "Clipboard clears in 30s" },
          ].map(({ icon, label }) => (
            <div key={label} className="bg-white/70 backdrop-blur border border-slate-200 rounded-lg px-3 py-2 flex items-center gap-2">
              <span className="text-xs">{icon}</span>
              <span className="text-[10px] text-slate-500">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
