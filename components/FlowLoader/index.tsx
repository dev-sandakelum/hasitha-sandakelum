"use client";

import { useEffect, useRef } from "react";
import { mountFlow } from "./engine";
import styles from "./flow.module.css";

export default function FlowLoader({
  activeMs = 10000,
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
    <div className={styles.stage} role="status" aria-label="Loading">
      <div ref={scene} className={styles.flow} aria-hidden="true">
        <canvas data-waves />
        <div data-orbit className={styles.orbit}>
          <canvas data-light className={styles.light} />
          <div data-portrait className={styles.portrait} />
        </div>
        <p data-subtitle className={styles.subtitle}>
          Hasitha Sandakelum is here
        </p>
      </div>
    </div>
  );
}
