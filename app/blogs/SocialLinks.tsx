"use client";

import LinkLogo from "@/components/LinkLogo";
import { useSiteLinks } from "@/components/SiteLink";
import { catalog, type Key } from "../site-links/model";
import { available } from "./social";
import s from "./blog.module.css";

export default function SocialLinks({ names }: { names: Key[] }) {
  const links = useSiteLinks();
  const visible = names.filter(key => available(key, links));
  if (!visible.length) return null;
  return (
    <div className={s.socialLinks} role="group" aria-label="Social links">
      {visible.map(key => (
        <a key={key} href={links[key]} target={links[key].startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">
          <LinkLogo name={key} />
          {catalog[key][0]}
        </a>
      ))}
    </div>
  );
}
