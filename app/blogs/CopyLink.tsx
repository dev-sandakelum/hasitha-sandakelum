"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import s from "./blog.module.css";

export default function CopyLink({ id }: { id: string }) {
  const [label, setLabel] = useState("Copy link");
  async function copy() {
    const url = new URL("/blogs?id=" + id, location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setLabel("Copied");
      setTimeout(() => setLabel("Copy link"), 2000);
    } catch {
      window.prompt("Copy article link", url);
    }
  }
  return (
    <button className={s.copy} onClick={copy} aria-label={label} title={label}>
      {label === "Copied" ? <Check size={16} /> : <Link2 size={16} />}
      <span aria-live="polite">{label}</span>
    </button>
  );
}
