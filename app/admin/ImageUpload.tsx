"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert, CloudUpload, X } from "lucide-react";
import { maxBytes } from "../blogs/images";
import s from "./imageUpload.module.css";
import {adminJson,report,type Context} from "./errors/issues";

type Status = {
  name: string;
  phase: "uploading" | "done" | "error";
  message: string;
};

export function useImageUpload() {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    if (status?.phase !== "done") return;
    const timer = window.setTimeout(() => setStatus(null), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function uploadImage(url: string, file: File, field: "key" | "src") {
    const name = file.name;
    setStatus({ name, phase: "uploading", message: "Uploading image…" });
    try {
      const ctx:Context={area:url.startsWith("/admin/blog")?"Blogs":url.startsWith("/admin/feedback")?"Feedback":url.startsWith("/admin/projects")?"Projects":"Memories",operation:"Upload image",write:true};
      if (file.size > maxBytes) {
        report(ctx,"ADM-FILE-001");
        throw Error("Choose an image up to 4 MB.");
      }
      const data = await adminJson(url, {
        method: "POST",
        headers: { "x-personalhq": "1" },
        body: file,
      },{...ctx,valid:v=>typeof v[field]==="string"&&!!v[field]});
      const image = data[field];
      setStatus({ name, phase: "done", message: "Image uploaded" });
      return image;
    } catch (error) {
      const message = error instanceof TypeError || !(error instanceof Error)
        ? "Check your connection and retry."
        : error.message;
      setStatus({ name, phase: "error", message });
      throw Error(message);
    }
  }

  const Icon = status?.phase === "done" ? Check : status?.phase === "error" ? CircleAlert : CloudUpload;
  const indicator = status && (
    <div className={s.indicator} data-phase={status.phase}>
      <span aria-hidden><Icon /></span>
      <div role={status.phase === "error" ? "alert" : "status"} aria-atomic="true">
        <strong>{status.message}</strong>
        <small>{status.name}</small>
      </div>
      {status.phase !== "uploading" && (
        <button type="button" aria-label="Dismiss upload status" onClick={() => setStatus(null)}>
          <X />
        </button>
      )}
    </div>
  );
  return { uploadImage, indicator };
}
