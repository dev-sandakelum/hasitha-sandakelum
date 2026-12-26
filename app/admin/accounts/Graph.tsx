import { useLayoutEffect, useRef } from "react";
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from "d3-force";
import { Maximize, Minus, Plus } from "lucide-react";
import { key, relations, type Account, type Link, type Kind } from "./model";
import s from "./graph.module.css";
import { ProviderMark } from "./ProviderLogo";

const colors = {
  login: "#255bc5",
  recovery: "#b3530c",
  email: "#008473",
  related: "#8044c1",
};
const kinds = Object.keys(colors) as Kind[];
type Point = SimulationNodeDatum & { id: string; x: number; y: number };
export default function Graph({
  accounts,
  links,
  name,
  focus,
  select,
}: {
  accounts: Account[];
  links: Link[];
  name: (a: Account) => string;
  focus: string;
  select: (id: string) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const controls = useRef<{ fit: () => void; zoom: (factor: number) => void }>({
    fit: () => {},
    zoom: () => {},
  });
  const adjacent = new Set([focus]);
  for (const l of links)
    if (l.from === focus || l.to === focus) {
      adjacent.add(l.from);
      adjacent.add(l.to);
    }
  useLayoutEffect(() => {
    const surface = svg.current!;
    const world = surface.querySelector<SVGGElement>("[data-world]")!;
    const nodes = Array.from(
      surface.querySelectorAll<SVGGElement>("[data-node]"),
    );
    const lines = Array.from(
      surface.querySelectorAll<SVGPathElement>("[data-edge]"),
    );
    const points: Point[] = accounts.map((a, i) => ({
      id: a.id,
      x: Math.cos(i * 2.4) * Math.sqrt(i) * 82,
      y: Math.sin(i * 2.4) * Math.sqrt(i) * 64,
    }));
    const byId = new Map(points.map((p) => [p.id, p]));
    const edges = links.map((l) => ({
      source: byId.get(l.from)!,
      target: byId.get(l.to)!,
    }));
    const sim = forceSimulation(points)
      .stop()
      .force(
        "connections",
        forceLink<Point, (typeof edges)[number]>(edges)
          .distance(158)
          .strength(0.65),
      )
      .force("repel", forceManyBody().strength(-700))
      .force("space", forceCollide(69).iterations(2))
      .force("x", forceX(0).strength(0.055))
      .force("y", forceY(0).strength(0.12))
      .alphaDecay(0.055);
    let x = 0,
      y = 0,
      scale = 1,
      auto = true;
    const transform = () =>
      world.setAttribute("transform", `translate(${x} ${y}) scale(${scale})`);
    function fit() {
      auto = true;
      const xs = points.map((p) => p.x),
        ys = points.map((p) => p.y);
      const left = Math.min(...xs),
        right = Math.max(...xs),
        top = Math.min(...ys),
        bottom = Math.max(...ys);
      const w = surface.clientWidth,
        h = surface.clientHeight;
      scale = Math.min(1.2, w / (right - left + 164), h / (bottom - top + 156));
      x = (w - (left + right) * scale) / 2;
      y = (h - (top + bottom) * scale) / 2 - 8;
      transform();
    }
    function zoom(
      factor: number,
      cx = surface.clientWidth / 2,
      cy = surface.clientHeight / 2,
    ) {
      auto = false;
      const next = Math.max(0.03, Math.min(4, scale * factor));
      x = cx + ((x - cx) * next) / scale;
      y = cy + ((y - cy) * next) / scale;
      scale = next;
      transform();
    }
    controls.current = { fit, zoom };
    function paint() {
      points.forEach((p, i) =>
        nodes[i].setAttribute("transform", `translate(${p.x} ${p.y})`),
      );
      edges.forEach(({ source: a, target: b }, i) => {
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy) || 1;
        const u = dx / d,
          v = dy / d,
          bend = 8 + 12 * kinds.indexOf(links[i].kind);
        lines[i].setAttribute(
          "d",
          `M${a.x + u * 26} ${a.y + v * 26} Q${(a.x + b.x) / 2 - v * bend} ${(a.y + b.y) / 2 + u * bend} ${b.x - u * 27} ${b.y - v * 27}`,
        );
      });
      if (auto) fit();
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    sim.tick(reduced ? 120 : 8);
    paint();
    sim.on("tick", paint);
    if (!reduced) sim.restart();
    const observer = new ResizeObserver(fit);
    observer.observe(surface);
    let drag:
      | {
          pointer: number;
          px: number;
          py: number;
          point?: Point;
          moved: boolean;
        }
      | undefined;
    function down(e: PointerEvent) {
      if (e.button !== 0 || drag) return;
      const target = (e.target as Element).closest<SVGGElement>("[data-node]");
      drag = {
        pointer: e.pointerId,
        px: e.clientX,
        py: e.clientY,
        point: byId.get(target?.dataset.node ?? ""),
        moved: false,
      };
      (target ?? surface).setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent) {
      if (!drag || drag.pointer !== e.pointerId) return;
      const dx = e.clientX - drag.px,
        dy = e.clientY - drag.py;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      auto = false;
      drag.moved = true;
      drag.px = e.clientX;
      drag.py = e.clientY;
      const p = drag.point;
      if (p) {
        p.fx = p.x += dx / scale;
        p.fy = p.y += dy / scale;
        if (!reduced) sim.alpha(0.2).restart();
        paint();
      } else {
        x += dx;
        y += dy;
        transform();
      }
    }
    function end(e: PointerEvent) {
      if (!drag || drag.pointer !== e.pointerId) return;
      if (!drag.moved && e.type === "pointerup") select(drag.point?.id ?? "");
      drag = undefined;
    }
    function wheel(e: WheelEvent) {
      if (e.ctrlKey) return;
      e.preventDefault();
      const rect = surface.getBoundingClientRect();
      zoom(
        Math.exp(-e.deltaY * 0.0015),
        e.clientX - rect.left,
        e.clientY - rect.top,
      );
    }
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerup", end);
    surface.addEventListener("pointercancel", end);
    surface.addEventListener("wheel", wheel, { passive: false });
    return () => {
      sim.stop();
      observer.disconnect();
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerup", end);
      surface.removeEventListener("pointercancel", end);
      surface.removeEventListener("wheel", wheel);
    };
  }, [accounts, links, select]);
  const selected = accounts.find((a) => a.id === focus);
  return (
    <div className={s.frame}>
      <div className={s.legend}>
        {kinds
          .filter((k) => links.some((l) => l.kind === k))
          .map((k) => (
            <span key={k} style={{ color: colors[k] }}>
              {k === "related" ? "↔" : "→"} {relations[k][0]}
            </span>
          ))}
      </div>
      <svg
        ref={svg}
        className={s.surface}
        aria-label="Account connection mesh"
        onKeyDown={(e) => {
          if (e.key === "Escape") select("");
        }}
      >
        <defs>
          {kinds.map((k) => (
            <marker
              key={k}
              id={"arrow-" + k}
              markerWidth="6"
              markerHeight="6"
              refX="5"
              refY="3"
              orient="auto-start-reverse"
            >
              <path d="M0 0L6 3L0 6Z" fill={colors[k]} />
            </marker>
          ))}
        </defs>
        <g data-world="">
          {links.map((l) => (
            <path
              key={key(l)}
              data-edge=""
              fill="none"
              stroke={colors[l.kind]}
              strokeWidth={2}
              opacity={!focus || l.from === focus || l.to === focus ? 1 : 0.14}
              strokeDasharray={
                ["", "7 3", "2 3", "8 3 2 3"][kinds.indexOf(l.kind)]
              }
              markerEnd={"url(#arrow-" + l.kind + ")"}
              markerStart={
                l.kind === "related" ? "url(#arrow-related)" : undefined
              }
            />
          ))}
          {accounts.map((a) => {
            const title = name(a),
              provider = title.split(" · ")[0],
              label = a.label || a.handle;
            const active = focus === a.id;
            return (
              <g
                key={a.id}
                role="button"
                tabIndex={0}
                data-node={a.id}
                aria-label={title + " " + a.handle}
                aria-pressed={active}
                opacity={focus && !adjacent.has(a.id) ? 0.3 : 1}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select(a.id);
                  }
                }}
              >
                <title>
                  {title} · {a.handle}
                </title>
                <circle
                  r="24"
                  stroke={active ? "#244abd" : "#b5c8ed"}
                  strokeWidth="1.6"
                  strokeDasharray={a.archived ? "4 3" : undefined}
                  fill={active ? "#edf3ff" : a.archived ? "#eee" : "white"}
                />
                <g
                  transform="translate(-13 -13) scale(1.08333)"
                  aria-hidden="true"
                >
                  <ProviderMark provider={provider} />
                </g>
                <text y="43" fontSize="13" fontWeight="600" fill="#19263e">
                  {label.length > 16 ? label.slice(0, 15) + "…" : label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      {selected && (
        <output>
          {name(selected)} {selected.label && " · " + selected.handle}
          {selected.archived && " (archived)"}
        </output>
      )}
      <div className={s.controls}>
        <button
          aria-label="Zoom out"
          onClick={() => controls.current.zoom(0.8)}
        >
          <Minus />
        </button>
        <button aria-label="Fit mesh" onClick={() => controls.current.fit()}>
          <Maximize />
        </button>
        <button
          aria-label="Zoom in"
          onClick={() => controls.current.zoom(1.25)}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}
