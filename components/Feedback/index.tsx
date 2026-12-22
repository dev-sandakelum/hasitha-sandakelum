"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import {
  Check,
  Clock3,
  Send,
  Star,
  LoaderCircle,
  Maximize2,
  X,
} from "lucide-react";
import s from "./feedback.module.css";

type LayoutProps = {
  title: ReactNode;
  intro?: string;
  time?: string;
  pending?: boolean;
  longTitle?: boolean;
  children: ReactNode;
};

export function FeedbackLayout({
  title,
  intro,
  time,
  pending,
  longTitle,
  children,
}: LayoutProps) {
  return (
    <main className={s.page}>
      <div className={s.layout} inert={pending}>
        <header className={s.header}>
          <Link className={s.author} href="/">
            <span aria-hidden />
            Hasitha Sandakelum
          </Link>
          <h1 className={longTitle ? s.longTitle : undefined}>{title}</h1>
          {intro && <p>{intro}</p>}
          {time && (
            <small>
              <Clock3 size={16} />
              {time}
            </small>
          )}
          <svg className={s.flight} viewBox="0 0 360 140" aria-hidden>
            <defs>
              <linearGradient id="fold" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#f3f6ff" />
                <stop offset="1" stopColor="#8992fc" />
              </linearGradient>
            </defs>
            <path
              d="M1 86C65 137 178 70 134 40C90 10 62 163 247 70"
              fill="none"
              stroke="#959cf7"
              strokeWidth="2"
              strokeDasharray="5 8"
              strokeLinecap="round"
            />
            <path fill="#6250d4" d="m261 60 11 43 61-89z" />
            <path fill="#a297fe" d="m272 103 6-35 55-54z" />
            <path
              fill="url(#fold)"
              d="m228 43 105-29-72 46zm50 25 55-54-24 82z"
            />
            <path
              fill="#c6c6ff"
              d="m41 31 3 9 9 3-9 3-3 9-3-9-9-3 9-3zm164 67 2 7 7 2-7 2-2 7-2-7-7-2 7-2zm-7-88 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
            />
          </svg>
        </header>
        <div className={s.content}>{children}</div>
      </div>
    </main>
  );
}

export function Panel({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className={s.panel}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

type QuestionProps = {
  title: string;
  number?: number;
  required?: boolean;
  children: ReactNode;
};

export function Question({ title, number, required, children }: QuestionProps) {
  return (
    <fieldset className={s.question}>
      <legend>
        {number && <span>{number}. </span>}
        {title}
        {required && (
          <abbr title="Required" aria-label="required">
            {" "}
            *
          </abbr>
        )}
      </legend>
      {children}
    </fieldset>
  );
}

const moods = [
  { label: "Poor", color: "#ff838c", mouth: "M12 28Q20 16 28 28" },
  { label: "Fair", color: "#ffad78", mouth: "M14 27Q20 22 26 27" },
  { label: "Okay", color: "#ffda76", mouth: "M14 26H26" },
  { label: "Good", color: "#84dfce", mouth: "M12 23Q20 33 28 23" },
  { label: "Excellent", color: "#b5a1ff", mouth: "M11 22C13 34 27 34 29 22Z" },
];

function Face({ index }: { index: number }) {
  const mood = moods[index];
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={s.face}>
      <circle cx="20" cy="20" r="19" fill={mood.color} />
      <g stroke="#211e3c" strokeWidth="2.5" strokeLinecap="round" fill="none">
        <path
          d={index === 4 ? "M10 17q3-6 6 0m8 0q3-6 6 0" : "M13 15v2m14-2v2"}
        />
        <path d={mood.mouth} fill={index === 4 ? "#211e3c" : "none"} />
      </g>
    </svg>
  );
}

export function Rating({
  name,
  stars = false,
  required,
}: {
  name: string;
  stars?: boolean;
  required?: boolean;
}) {
  const [value, setValue] = useState(0);
  return (
    <div className={s.rating}>
      {moods.map(({ label }, index) => (
        <label key={label}>
          <input
            type="radio"
            name={name}
            required={required}
            value={index + 1}
            checked={value === index + 1}
            onClick={() => {
              if (value === index + 1) setValue(0);
            }}
            aria-label={`${index + 1} out of 5, ${label}`}
            onChange={() => setValue(index + 1)}
          />
          {stars ? (
            <Star fill={index < value ? "currentColor" : "none"} />
          ) : (
            <Face index={index} />
          )}
          {label}
        </label>
      ))}
    </div>
  );
}

type ChoicesProps = {
  name: string;
  options: { id: string; label: string; image?: string }[];
  multiple?: boolean;
  required?: boolean;
  preview?: (index: number) => ReactNode;
  onSelect: (options: string[]) => void;
};

export function Choices({
  name,
  options,
  multiple,
  required,
  preview,
  onSelect,
}: ChoicesProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const viewer = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  function select(option: string) {
    const next = selected.includes(option)
      ? selected.filter((id) => id !== option)
      : multiple
        ? [...selected, option]
        : [option];
    setSelected(next);
    onSelect(next);
  }

  return (
    <>
      {multiple && <p className={s.hint}>Select all that apply</p>}
      <div
        className={preview ? s.gallery : s.choices}
        data-short={options.every((option) => option.label.length <= 12)}
      >
        {options.map(({ id, label, image }, index) => {
          const choice = (
            <label key={id}>
              {multiple ? (
                <input
                  type="checkbox"
                  name={name}
                  value={id}
                  required={required && !selected.length}
                  checked={selected.includes(id)}
                  onChange={() => select(id)}
                />
              ) : (
                <input
                  type="radio"
                  name={name}
                  value={id}
                  required={required}
                  checked={selected.includes(id)}
                  onClick={() => {
                    if (selected.includes(id)) select(id);
                  }}
                  onChange={() => select(id)}
                />
              )}
              <span aria-hidden>
                <Check size={13} strokeWidth={3} />
              </span>
              {preview?.(index)}
              {label}
            </label>
          );
          if (!preview) return choice;
          return (
            <div className={s.picture} key={id}>
              {choice}
              {image && (
                <button
                  type="button"
                  className={s.expand}
                  aria-label={`View full image for ${label}`}
                  aria-haspopup="dialog"
                  onClick={() => {
                    setExpanded(index);
                    viewer.current?.showModal();
                  }}
                >
                  <Maximize2 size={17} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {preview && (
        <dialog
          ref={viewer}
          className={s.viewer}
          aria-label="Full image preview"
          onClose={() => {
            drag.current = null;
            setExpanded(null);
          }}
          onPointerDown={(event) => {
            if (
              !event.isPrimary ||
              event.button !== 0 ||
              (event.target as Element).closest("button")
            )
              return;
            drag.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
            };
            (event.target as Element).setPointerCapture(event.pointerId);
          }}
          onPointerUp={(event) => {
            const start = drag.current;
            drag.current = null;
            if (
              start?.id === event.pointerId &&
              Math.hypot(event.clientX - start.x, event.clientY - start.y) >= 60
            ) {
              event.currentTarget.close();
            }
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onDragStart={(event) => event.preventDefault()}
          onClick={(event) => {
            if (
              !(event.target as Element).closest("img, svg, figcaption, button")
            )
              event.currentTarget.close();
          }}
        >
          <button
            type="button"
            aria-label="Close preview"
            onClick={() => viewer.current?.close()}
          >
            <X size={22} />
          </button>
          {expanded !== null && (
            <figure>
              {preview(expanded)}
              <figcaption>{options[expanded].label}</figcaption>
            </figure>
          )}
        </dialog>
      )}
    </>
  );
}

type TextProps = {
  name: string;
  title: string;
  placeholder: string;
  limit: number;
  required?: boolean;
  multiline?: boolean;
};

export function TextAnswer({
  name,
  title,
  placeholder,
  limit,
  required,
  multiline,
}: TextProps) {
  const [length, setLength] = useState(0);
  const props = {
    name,
    "aria-label": title,
    placeholder,
    maxLength: limit,
    required,
  };
  if (!multiline) return <input className={s.line} type="text" {...props} />;
  return (
    <div className={s.comment}>
      <textarea
        rows={4}
        {...props}
        onChange={(event) => setLength(event.target.value.length)}
      />
      <small>
        {length} / {limit}
      </small>
    </div>
  );
}

export function Submit({
  sending,
  error,
}: {
  sending: boolean;
  error: string;
}) {
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={sending}>
        {sending ? (
          <LoaderCircle className={s.spin} size={19} />
        ) : (
          <Send size={18} />
        )}
        {sending ? "Sending…" : "Send feedback"}
      </button>
    </>
  );
}
