"use client";

import { useEffect, useRef, useState } from "react";
import { mountFlow } from "./engine";
import styles from "./flow.module.css";

export function PageLoader({ pending = false }: { pending?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    async function ready() {
      await document.fonts.ready;
      if (active) setLoaded(true);
    }
    if (document.readyState === "complete") void ready();
    else window.addEventListener("load", ready, { once: true });
    return () => {
      active = false;
      window.removeEventListener("load", ready);
    };
  }, []);
  return pending || !loaded ? <FlowLoader /> : null;
}

export default function FlowLoader({
  activeMs = Infinity,
  pauseMs = 5000,
}: {
  activeMs?: number;
  pauseMs?: number;
}) {
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scene.current) return mountFlow(scene.current, activeMs, pauseMs);
  }, [activeMs, pauseMs]);

  return (
    <div className={styles.stage} data-continuous={!Number.isFinite(activeMs)} role="status" aria-label="Loading">
      <div ref={scene} className={styles.flow} aria-hidden="true">
        <canvas data-waves />
        <div data-orbit className={styles.orbit}>
          <canvas data-light className={styles.light} />
          <div data-portrait className={styles.portrait} />
        </div>
        <p data-subtitle className={styles.subtitle}>
          Hasitha Sandakelum here
        </p>
      </div>
    </div>
  );
}
