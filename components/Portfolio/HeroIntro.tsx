import { useLayoutEffect, useRef } from "react";
import { ChevronsRight, Layers, MousePointer2 } from "lucide-react";
import { assembleHero } from "./assembleHero";
import s from "./heroIntro.module.css";

export default function HeroIntro() {
  const overlay = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const agents = useRef<HTMLSpanElement>(null);
  const layers = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const root = overlay.current;
    const scene = stage.current;
    const button = skip.current;
    const home = document.getElementById("home");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (
      !root ||
      !scene ||
      !button ||
      !home ||
      !agents.current ||
      !layers.current ||
      motion.matches ||
      scrollY > 0 ||
      (location.hash && location.hash !== "#home") ||
      document.activeElement !== document.body ||
      !home.animate
    )
      return;

    const controller = new AbortController();
    const { signal } = controller;
    const animations: Animation[] = [];
    function finish() {
      controller.abort();
      for (const animation of animations) {
        animation.onfinish = null;
        animation.cancel();
      }
      scene?.replaceChildren();
      if (root) root.hidden = true;
    }
    try {
      root.hidden = false;
      assembleHero(
        home,
        scene,
        agents.current,
        layers.current,
        animations,
        finish,
      );
      button.addEventListener("click", finish, { signal });
      window.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "Escape") finish();
        },
        { signal },
      );
      for (const event of ["pointerdown", "focusin"]) {
        window.addEventListener(
          event,
          (e) => {
            if (!button.contains(e.target as Node)) finish();
          },
          { signal, capture: true },
        );
      }
      for (const event of ["resize", "scroll", "hashchange", "pagehide"]) {
        window.addEventListener(event, finish, { signal, passive: true });
      }
      motion.addEventListener("change", finish, { signal });
    } catch {
      finish();
    }
    return finish;
  }, []);

  return (
    <div className={s.overlay} ref={overlay} hidden>
      <div ref={stage} aria-hidden="true" />
      <div className={s.bar}>
        <div aria-hidden="true">
          <MousePointer2 size={15} />
          <span ref={agents} />
          <Layers size={15} />
          <span ref={layers} />
        </div>
        <button ref={skip} type="button">
          Skip intro <ChevronsRight size={15} />
        </button>
      </div>
    </div>
  );
}
