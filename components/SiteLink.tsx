"use client";
import { useEffect, useState, type ComponentProps } from "react";
import { defaults, heroKeys, type LinkSettings, type Key } from "@/app/site-links/model";

const initial: LinkSettings = { ...defaults, hiddenInHero: [...heroKeys] };
let pending: Promise<LinkSettings> | undefined;
function load() {
  return (pending ??= fetch("/site-links", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : initial))
    .catch(() => initial)
    .finally(() => {
      pending = undefined;
    }));
}
export function useSiteLinks() {
  const [links, set] = useState(initial);
  useEffect(() => {
    let active = true;
    function refresh() {
      load().then((data) => {
        if (active) set(data);
      });
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, []);
  if (!links.linkedin && !links.email && links.contact === "/#contact")
    return { ...links, contact: "" };
  return links;
}

export default function SiteLink({
  name,
  children,
  ...props
}: Omit<ComponentProps<"a">, "href" | "name"> & { name: Key }) {
  const href = useSiteLinks()[name];
  return href ? (
    <a {...props} href={href}>
      {children}
    </a>
  ) : null;
}
