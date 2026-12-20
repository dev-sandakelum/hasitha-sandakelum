"use client";

import { useEffect, useState } from "react";
import s from "./blog.module.css";

type Heading = { title: string; id: string; depth: number };

export default function Outline({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState("");
  useEffect(() => {
    const sections = headings.map(({ id }) => document.getElementById(id));
    function update() {
      let current = "";
      for (const section of sections) {
        if (!section) continue;
        if (section.getBoundingClientRect().top > 90) break;
        current = section.id;
      }
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2)
        current = headings[headings.length - 1].id;
      setActive(current);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [headings]);

  const links = headings.map(({ title, id, depth }) => (
    <a key={id} href={"#" + id} data-depth={depth}
      aria-current={active === id ? "location" : undefined}>{title}</a>
  ));
  return (
    <>
      <details className={s.inlineOutline}>
        <summary>On this page</summary>
        {links}
      </details>
      <div className={s.rail}>
        <nav aria-label="On this page">
          <strong>On this page</strong>
          {links}
        </nav>
      </div>
    </>
  );
}
