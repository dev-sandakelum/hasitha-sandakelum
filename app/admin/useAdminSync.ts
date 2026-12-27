"use client";

import { useEffect, useState } from "react";
import { adminJson, changeEvent, type Context } from "./errors/issues";

type Area = Context["area"] | "Birthdays";
type Versions = Partial<Record<Area, string>>;
const eventName = "personalhq:refresh";

// One lightweight check per visible workspace. Each active manager reloads
// its own authenticated data only when its revision changes or we reconnect.
export function useAdminSync() {
  useEffect(() => {
    const controller = new AbortController();
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel("personalhq:changes");
    } catch { /* Revision checks also cover isolated browser contexts. */ }
    let previous: Versions | undefined;
    let pending = false;
    let missed = false;
    const invalidate = (area?: Area) =>
      window.dispatchEvent(new CustomEvent(eventName, { detail: area }));
    if (channel) channel.onmessage = ({ data }) => invalidate(data);
    // A single channel per workspace avoids echoing a save back to its sender.
    const announce = (event: Event) => channel?.postMessage((event as CustomEvent<Area>).detail);
    window.addEventListener(changeEvent, announce);
    async function check() {
      if (pending || document.hidden || !navigator.onLine) return;
      pending = true;
      try {
        const { versions }: { versions: Versions } = await adminJson("/admin/sync", {
          headers: { "X-PersonalHQ": "1" }, signal: controller.signal,
        }, {
          area: "Admin", operation: "Sync", background: true,
          valid: v => !!v.versions && typeof v.versions === "object",
        });
        if (controller.signal.aborted) return;
        if (missed) invalidate();
        else if (previous) {
          for (const area of Object.keys({ ...previous, ...versions }) as Area[]) {
            if (previous[area] !== versions[area]) invalidate(area);
          }
        }
        previous = versions;
        missed = false;
      } catch {
        missed = true;
      } finally {
        pending = false;
      }
    }
    let timer: number;
    function resume() {
      if (document.hidden || !navigator.onLine) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => invalidate(), 100);
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) resume();
    }
    void check();
    const interval = window.setInterval(check, 10000);
    window.addEventListener("focus", resume);
    window.addEventListener("pageshow", restore);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      window.removeEventListener(changeEvent, announce);
      channel?.close();
      window.clearInterval(interval);
      window.clearTimeout(timer);
      window.removeEventListener("focus", resume);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);
}

export function useRefreshKey(area: Area) {
  const [revision, refresh] = useState(0);
  useEffect(() => {
    function receive(event: Event) {
      const target = (event as CustomEvent<Area>).detail;
      if (!target || target === area) refresh(n => n + 1);
    }
    window.addEventListener(eventName, receive);
    return () => window.removeEventListener(eventName, receive);
  }, [area]);
  return revision;
}
