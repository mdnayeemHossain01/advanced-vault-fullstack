"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import LoginScreen from "./components/LoginScreen";
import Dashboard from "./components/Dashboard";

const INACTIVITY_LIMIT = 5 * 60 * 1000; // 5 minutes

export default function Home() {
  const [masterPassword, setMasterPassword] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lock = useCallback(() => {
    setMasterPassword("");
    setIsUnlocked(false);
  }, []);

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(lock, INACTIVITY_LIMIT);
  }, [lock]);

  useEffect(() => {
    if (!isUnlocked) return;

    // Start inactivity timer
    resetTimer();

    // Reset on any user activity
    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];
    events.forEach(e => window.addEventListener(e, resetTimer, { passive: true }));

    // Lock immediately when tab goes to background
    const handleVisibility = () => {
      if (document.hidden) lock();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach(e => window.removeEventListener(e, resetTimer));
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isUnlocked, resetTimer, lock]);

  const handleUnlock = (pw: string) => {
    setMasterPassword(pw);
    setIsUnlocked(true);
  };

  if (!isUnlocked) return <LoginScreen onUnlock={handleUnlock} />;
  return <Dashboard masterPassword={masterPassword} onLock={lock} />;
}
