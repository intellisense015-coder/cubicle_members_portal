"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => { const saved = window.localStorage.getItem("cubicle-theme"); const next = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; setDark(next); document.documentElement.classList.toggle("dark", next); document.documentElement.dataset.theme = next ? "dark" : "light"; }, []);
  const toggle = () => { const next = !dark; setDark(next); document.documentElement.classList.toggle("dark", next); document.documentElement.dataset.theme = next ? "dark" : "light"; window.localStorage.setItem("cubicle-theme", next ? "dark" : "light"); };
  return <button onClick={toggle} className={`inline-flex items-center justify-center rounded-2xl border border-forest/10 bg-warm-white/70 p-2.5 text-forest transition hover:bg-sage-pale ${compact ? "h-10 w-10" : "gap-2 px-3"}`} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Switch to light mode" : "Switch to dark mode"}>{dark ? <Sun size={17}/> : <Moon size={17}/>} {!compact && <span className="hidden text-xs font-semibold sm:inline">{dark ? "Light" : "Dark"}</span>}</button>;
}
