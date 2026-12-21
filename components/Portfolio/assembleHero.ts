import s from "./heroIntro.module.css";

type Point = [time: number, x: number, y: number];
const colors = ["#65e7ff", "#c2a1ff", "#70f2bf", "#ffbf68"];
const ease = "cubic-bezier(.22,.75,.21,1)";
const move = (x: number, y: number) => `translate(${x}px,${y}px)`;

// Use glyph boundaries so proportional text always reveals complete characters.
function letterEdges(element: Element) {
  const text = element.firstChild;
  if (!(text instanceof Text)) throw Error("Missing heading text");
  const range = document.createRange();
  range.setStart(text, 0);
  return Array.from({ length: text.length + 1 }, (_, index) => {
    range.setEnd(text, index);
    return range.getBoundingClientRect().right;
  });
}

export function assembleHero(
  home: HTMLElement,
  stage: HTMLElement,
  agents: HTMLElement,
  layers: HTMLElement,
  animations: Animation[],
  finish: () => void,
) {
  const width = home.clientWidth;
  const height = Math.min(home.clientHeight, innerHeight);
  const phone = width <= 690;
  const speed = phone ? 2500 / 4800 : 1;
  const count = phone ? 4 : width <= 1190 ? 8 : 20;
  const bottom = height - 82;
  const mergeX = width * (phone ? 0.16 : 0.5);
  if (!width || bottom < 160) throw Error("Insufficient space for the intro");

  // Read all target positions before adding frames or transforming the hero.
  function target(name: string) {
    const element = home.querySelector<HTMLElement | SVGElement>(
      `[data-layer="${name}"]`,
    );
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.top >= height) return;
    return { element, rect };
  }
  const location = target("location");
  const first = target("first");
  const last = target("last");
  const role = target("role");
  const copy = target("copy");
  const portrait = target("portrait");
  const waves = target("waves");
  const actions = target("actions");
  const shortcuts = target("shortcuts");
  const buttons = Array.from(actions?.element.children ?? []);
  const icons = Array.from(shortcuts?.element.children ?? []);
  const lastButton = buttons.at(-1)?.getBoundingClientRect();
  const lastIcon = icons.at(-1)?.getBoundingClientRect();
  if (!first || !last) throw Error("Heading unavailable");
  const greetingEdges = letterEdges(first.element);
  const surnameEdges = letterEdges(last.element);

  function add(className: string, color = "") {
    const node = document.createElement("div");
    node.className = className;
    node.style.color = color;
    stage.append(node);
    return node;
  }
  function play(
    element: Element,
    frames: Keyframe[],
    start: number,
    end: number,
    easing = ease,
    fill: FillMode = "backwards",
  ) {
    const animation = element.animate(frames, {
      delay: start * speed,
      duration: (end - start) * speed,
      easing,
      fill,
    });
    animations.push(animation);
    return animation;
  }
  let total = 0;
  let completed = 0;
  function track(animation: Animation) {
    total++;
    animation.onfinish = () => {
      layers.textContent = `${++completed}/${total} layers`;
    };
  }
  function frame(x: number, y: number, w: number, h: number, color: string) {
    const box = add(s.frame, color);
    Object.assign(box.style, {
      left: x + "px",
      top: y + "px",
      width: w + "px",
      height: h + "px",
    });
    return box;
  }
  const grid = add(s.grid);
  play(
    grid,
    [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }],
    0,
    4000,
    "linear",
    "both",
  );
  const word = add(s.word);
  word.textContent = "PORTFOLIO";
  play(
    word,
    [
      { opacity: 0, transform: "scale(.92)" },
      { opacity: 0.87, offset: 0.25 },
      { opacity: 0.36, offset: 0.34 },
      { opacity: 0.95, offset: 0.44 },
      { opacity: 0.9, offset: 0.64 },
      { opacity: 0, transform: "scale(1.03)" },
    ],
    320,
    1430,
    "linear",
    "both",
  );

  const left = Math.max(12, first.rect.left - 12);
  const top = Math.max(78, (location?.rect.top ?? first.rect.top) - 12);
  const right = width - left;
  const selection = frame(left, top, right - left, bottom - top, colors[0]);
  play(
    selection,
    [
      { transform: "scale(0)", opacity: 0 },
      { transform: "scale(1)", opacity: 1, offset: 0.7 },
      { transform: "scale(1)", opacity: 0 },
    ],
    330,
    1250,
    "linear",
    "both",
  );
  if (waves)
    track(play(waves.element, [{ opacity: 0 }, { opacity: 1 }], 520, 1450));

  function reveal(item: ReturnType<typeof target>, start: number) {
    if (item)
      track(
        play(
          item.element,
          [
            { opacity: 0, transform: "translateY(14px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          start,
          start + 390,
        ),
      );
  }
  reveal(location, 1080);
  reveal(role, 2050);
  reveal(copy, 2310);
  function typeLine(
    item: NonNullable<ReturnType<typeof target>>,
    edges: number[],
    start: number,
    end: number,
  ) {
    const { element, rect } = item;
    track(
      play(
        element,
        edges.map((x) => ({
          clipPath: `inset(0 ${rect.right - x}px 0 0)`,
          easing: "step-end",
        })),
        start,
        end,
        "linear",
      ),
    );
    const caret = add(s.caret, colors[1]);
    caret.style.height = rect.height * 0.85 + "px";
    const y = rect.top + 0.075 * rect.height;
    play(
      caret,
      edges.map((x) => ({
        transform: move(x, y),
        visibility: "visible",
        easing: "step-end",
      })),
      start,
      end,
      "linear",
      "none",
    );
  }
  typeLine(first, greetingEdges, 1190, 1610);
  typeLine(last, surnameEdges, 1740, 2070);

  const photoRoute: Point[] = [];
  if (portrait && portrait.element.querySelector("img")?.naturalWidth) {
    const r = portrait.rect;
    const dx = r.width * 0.14;
    const dy = r.height * 0.08;
    const x = r.left + r.width * 0.065;
    const y = Math.max(82, r.top + r.height * 0.06);
    const w = r.width * 0.87;
    const h = Math.min(bottom, r.bottom - 12) - y;
    const photo = [
      { transform: move(dx, dy) + " scale(.72)", opacity: 0 },
      { transform: move(dx, dy) + " scale(.72)", opacity: 1, offset: 0.14 },
      { transform: "scale(.72)", opacity: 1, offset: 0.54, easing: ease },
      { transform: "scale(1)", opacity: 1 },
    ];
    track(play(portrait.element, photo, 1650, 3290, "linear"));
    if (h > 60) {
      const box = frame(x, y, w, h, colors[2]);
      box.style.transformOrigin = `${r.left + r.width / 2 - x}px ${r.top + r.height / 2 - y}px`;
      play(box, photo, 1650, 3290, "linear");
      play(
        box,
        [{ opacity: 1 }, { opacity: 0 }],
        3290,
        3570,
        "linear",
        "forwards",
      );
      const handleX = x + w - w * 0.14;
      const handleY = y + h + (r.top + r.height / 2 - y - h) * 0.28;
      photoRoute.push(
        [1650, handleX + dx, handleY + dy],
        [1880, handleX + dx, handleY + dy],
        [2536, handleX, handleY],
        [3290, x + w, y + h],
      );
    }
  }
  function place(items: Element[], start: number) {
    items.forEach((item, index) => {
      const delay = start + index * 65;
      const animation = play(
        item,
        [
          { opacity: 0, transform: "translateY(12px) scale(.85)" },
          { opacity: 1, transform: "none" },
        ],
        delay,
        delay + 285,
      );
      if (index === items.length - 1) track(animation);
    });
  }
  place(buttons, 2800);
  place(icons, 3140);
  layers.textContent = `0/${total} layers`;
  let active = count;
  agents.textContent = active + " agents";

  const linkRoute: Point[] = [];
  if (actions && lastButton)
    linkRoute.push(
      [2790, actions.rect.left, actions.rect.top],
      [3040, lastButton.right, lastButton.bottom],
    );
  if (shortcuts && lastIcon)
    linkRoute.push(
      [3130, shortcuts.rect.left, shortcuts.rect.bottom],
      [3660, lastIcon.right, lastIcon.bottom],
      [3820, lastIcon.right, lastIcon.bottom + 5],
    );
  const leads: [string, Point[]][] = [
    [
      "Layout",
      [
        [330, left, top],
        [974, right, bottom],
        [1570, right - 15, top + 38],
      ],
    ],
    [
      "Type",
      [
        [1190, first.rect.left, first.rect.top],
        [1610, first.rect.right, first.rect.top],
        [1740, last.rect.left, last.rect.top],
        [2070, last.rect.right, last.rect.top],
        [2230, last.rect.right + 16, last.rect.bottom],
      ],
    ],
    ["Photo", photoRoute],
    ["Links", linkRoute],
  ];
  if (!phone) {
    leads.push([
      "Waves",
      [
        [510, width * 0.32, bottom - 8],
        [1450, width * 0.69, bottom - 20],
      ],
    ]);
    if (copy)
      leads.push([
        "Copy",
        [
          [2250, left, copy.rect.bottom],
          [2690, copy.rect.right, copy.rect.bottom],
        ],
      ]);
  }
  for (let i = 0; i < count; i++) {
    const pointer = add(s.pointer, colors[i % 4]);
    const lead = leads[i];
    const route = lead?.[1] ?? [];
    const margin = Math.max(18, left * (0.2 + ((i * 17) % 9) * 0.08));
    const side = i % 2 ? margin : width - margin;
    const lane = 92 + ((bottom - 92) * ((i * 7) % count)) / count;
    const size = route.length ? 1 : 0.66;
    const idle: Point[] = [
      [
        850 + i * 22,
        width * (0.1 + ((i * 13) % 19) * 0.042),
        i % 3 ? top : bottom - 36,
      ],
      [1480 + i * 40, side, lane],
      [
        2600 + i * 37,
        width * (0.08 + ((i * 7) % 17) * 0.05),
        i % 3 ? bottom : 86,
      ],
    ];
    const points: Point[] = [
      [0, side < width / 2 ? -30 : width + 30, lane],
      [240 + i * 21, side, lane],
      ...(route.length ? route : idle),
      [
        3860 + i * 9,
        side,
        90 + ((bottom - 90) * ((i * 3 + 1) % count)) / count,
      ],
      [4480 + i * 6, mergeX, bottom],
    ];
    const end = i === 0 ? 4800 : points[points.length - 1][0];
    const frames = points.map(([time, x, y], index) => ({
      offset: time / end,
      transform: move(x, y) + ` scale(${size})`,
      opacity: index === 0 ? 0 : size,
      easing:
        route.length && index >= 2 && index < route.length + 1 && time !== 2536
          ? "linear"
          : ease,
    }));
    if (i === 0) {
      frames.push({
        offset: 1,
        transform: move(mergeX, bottom) + " scale(.5)",
        opacity: 0,
        easing: ease,
      });
    }
    const flight = play(pointer, frames, 0, end, "linear", "both");
    flight.onfinish =
      i === 0
        ? finish
        : () => {
            pointer.remove();
            active--;
            agents.textContent = active === 1 ? "1 agent" : active + " agents";
          };
    if (route.length) {
      const label = document.createElement("span");
      label.dataset.name = lead[0];
      pointer.append(label);
      play(
        label,
        [
          { opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { opacity: 1, offset: 0.8 },
          { opacity: 0 },
        ],
        route[0][0] - 100,
        route[route.length - 1][0],
        "linear",
        "both",
      );
    }
  }
  play(stage, [{ opacity: 1 }, { opacity: 0 }], 4610, 4800, "linear", "both");
}
