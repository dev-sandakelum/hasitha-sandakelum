"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { mountFlow } from "./engine";
import styles from "./flow.module.css";

export function PageLoader({ pending = false, children }: {
  pending?: boolean;
  children?: React.ReactNode;
}) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    const minimum = new Promise<void>((resolve) => {
      timer = window.setTimeout(resolve, 2000);
    });
    async function ready() {
      await Promise.all([document.fonts.ready, minimum]);
      if (active) setLoaded(true);
    }
    if (document.readyState === "complete") void ready();
    else window.addEventListener("load", ready, { once: true });
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("load", ready);
    };
  }, []);
  return pending || !loaded ? <FlowLoader /> : children ?? null;
}

export default function FlowLoader({
  activeMs = Infinity,
  pauseMs = 5000,
}: {
  activeMs?: number;
  pauseMs?: number;
}) {
  const scene = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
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
