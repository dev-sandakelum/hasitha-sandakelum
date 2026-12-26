"use client";
import LinkLogo from "../LinkLogo";
import { PageLoader } from "../FlowLoader";
import HeroIntro from "./HeroIntro";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Download,
  MapPin,
  ArrowUpRight,
  ArrowDown,
  Mail,
  Clock,
  Code2,
  Layers,
  GraduationCap,
  Atom,
  Cloud,
  Hexagon,
  Triangle,
  Briefcase,
  Users,
  Menu,
  X,
} from "lucide-react";
import s from "./portfolio.module.css";

const base = "/portfolio/assets/";
import { catalog, sections as links, type Key } from "@/app/site-links/model";
import { useSiteLinks } from "@/components/SiteLink";
const history = [
  [
    "Experience",
    "Co-founder",
    "Ektazept",
    "Oct 2026 — Present",
    "Building software products with three teammates.",
  ],
  [
    "Experience",
    "Associate Trainee",
    "OREL IT",
    "Aug 2024 — Jan 2025",
    "Learning how software teams deliver projects.",
  ],
  [
    "Volunteering",
    "Microsoft Student Ambassador",
    "Microsoft Learn",
    "Jul 2026 — Present",
    "Helping students build applications with Microsoft technologies.",
  ],
  [
    "Volunteering",
    "ICT Representative",
    "University of Ruhuna",
    "Jul 2025 — Mar 2026",
    "Representing student concerns and sharing ICT news.",
  ],
  [
    "Education",
    "Bachelor of ICT",
    "University of Ruhuna",
    "Jul 2025 — Present",
    "",
  ],
  [
    "Education",
    "A/L in Information Technology",
    "Bandaranayake College, Gampaha",
    "Jul 2024",
    "",
  ],
];
function Title({
  small,
  children,
}: {
  small: string;
  children: React.ReactNode;
}) {
  return (
    <div className={s.title}>
      <span>{small}</span>
      <h2>{children}</h2>
    </div>
  );
}
export default function Portfolio({ children, memories, projects }: {
  projects: React.ReactNode;
  children: React.ReactNode;
  memories: React.ReactNode;
}) {
  const destinations = useSiteLinks();
  const hero = { ...destinations };
  for (const key of destinations.hiddenInHero ?? []) hero[key] = "";
  const hasContact = !!(destinations.linkedin || destinations.email);
  useEffect(() => {
    if (hasContact && location.hash === "#contact")
      document.getElementById("contact")?.scrollIntoView();
  }, [hasContact]);
  const [menu, setMenu] = useState(false),
    [filter, setFilter] = useState("All");
  const [active, setActive] = useState("Home");
  const [clock, setClock] = useState("UTC+5:30");
  const [year, setYear] = useState("");
  useEffect(() => {
    const update = () =>
      setActive(
        hasContact &&
          window.scrollY + innerHeight >=
            document.documentElement.scrollHeight - 2
          ? "Contact"
          : (links
              .filter(
                (link) =>
                  (link !== "Contact" || hasContact) &&
                  (document
                    .getElementById(link.toLowerCase())
                    ?.getBoundingClientRect().top ?? Infinity) < 145,
              )
              .pop() ?? "Home"),
      );
    const tick = () => {
      const now = new Date();
      setClock(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Colombo",
          hour: "numeric",
          minute: "2-digit",
        }).format(now),
      );
      setYear(
        new Intl.DateTimeFormat("en", {
          timeZone: "Asia/Colombo",
          year: "numeric",
        }).format(now),
      );
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    update();
    tick();
    const timer = setInterval(tick, 15000);
    window.addEventListener("scroll", update);
    window.addEventListener("keydown", escape);
    return () => {
      clearInterval(timer);
      window.removeEventListener("scroll", update);
      window.removeEventListener("keydown", escape);
    };
  }, [hasContact]);
  return (
    <div className={s.site}>
      <PageLoader>
        <HeroIntro />
      </PageLoader>
      <header data-solid={menu || active !== "Home"} className={s.header}>
        <div className={s.wrap}>
          {destinations.home ? (
            <a className={s.brand} href={destinations.home}>
              Hasitha Sandakelum
            </a>
          ) : (
            <span className={s.brand}>Hasitha Sandakelum</span>
          )}
          <nav className={menu ? s.open : ""}>
            {links.map(
              (x) =>
                destinations[x.toLowerCase() as Key] && (
                  <a
                    aria-current={active === x ? "location" : undefined}
                    key={x}
                    href={destinations[x.toLowerCase() as Key]}
                    onClick={() => setMenu(false)}
                  >
                    {x}
                  </a>
                ),
            )}
            {destinations.blogs ? <a href={destinations.blogs}>Blogs</a> : null}
          </nav>
          <div className={s.headerActions}>
            {destinations.cv ? (
              <a className={s.cv} href={destinations.cv} download>
                Download CV <Download size={16} />
              </a>
            ) : null}
            <button
              className={s.menu}
              aria-label="Toggle menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section id="home" className={s.hero}>
          <div data-layer="waves" className={s.waves} aria-hidden="true" />
          <div className={s.wrap}>
            <div className={s.intro}>
              <span className={s.location} data-layer="location">
                <MapPin size={16} />
                Based in Sri Lanka
              </span>
              <h1>
                <span data-layer="first">Hi, I’m Hasitha</span>
                <br />
                <em data-layer="last">Sandakelum.</em>
              </h1>
              <p className={s.role} data-layer="role">
                Full-stack Developer <b /> Content Creator
              </p>
              <p data-layer="copy">
                I build tools for students and share what I learn about
                web development and cloud technology.
              </p>
              <div className={s.actions} data-layer="actions">
                {hero.viewProjects ? (
                  <a className={s.primary} href={hero.viewProjects}>
                    View Projects
                    <ArrowUpRight size={18} />
                  </a>
                ) : null}
                {hero.linkedin ? (
                  <a
                    className={s.secondary}
                    href={hero.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <LinkLogo name="linkedin" /> LinkedIn
                  </a>
                ) : null}
              </div>
              <div className={s.shortcuts} data-layer="shortcuts">
                {hero.github ? (
                  <a
                    href={hero.github}
                    aria-label="GitHub"
                    title="GitHub"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.55v-2.14c-3.21.7-3.89-1.36-3.89-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.11-.75.41-1.26.74-1.55-2.56-.29-5.26-1.28-5.26-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a11 11 0 0 1 5.76 0c2.19-1.49 3.15-1.18 3.15-1.18.64 1.59.24 2.76.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.69-5.26 5.68.42.36.79 1.06.79 2.14v3.15c0 .31.2.67.79.55A11.5 11.5 0 0 0 12 .7Z" />
                    </svg>
                  </a>
                ) : null}
                {hero.vscode ? (
                  <a
                    href={hero.vscode}
                    aria-label="Developer skills"
                    title="Developer skills"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#087acc"
                        d="M1 7l3-2 13 10V9L4 19l-3-2 6-5z"
                      />
                      <path
                        fill="#19aaff"
                        d="M1 17L17 1l6 3v16l-6 3L1 7l3-2 13 11V8L4 19z"
                      />
                      <path fill="#087acc" d="M17 1l6 3v16l-6 3z" />
                    </svg>
                  </a>
                ) : null}
                {hero.microsoft ? (
                  <a
                    href={hero.microsoft}
                    onClick={() => setFilter("Volunteering")}
                    aria-label="Microsoft volunteering"
                    title="Microsoft volunteering"
                  >
                    <Image
                      src={base + "microsoft.svg"}
                      width={20}
                      height={20}
                      alt=""
                    />
                  </a>
                ) : null}
                {hero.youtube ? (
                  <a
                    href={hero.youtube}
                    aria-label="YouTube"
                    title="YouTube"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect
                        y="3.5"
                        width="24"
                        height="17"
                        rx="5"
                        fill="#ff0025"
                      />
                      <path d="M10 8.5v7l6-3.5z" fill="white" />
                    </svg>
                  </a>
                ) : null}
                {(["whatsapp", "x", "instagram", "threads"] as const).map(name =>
                  hero[name] && (
                    <a key={name} href={hero[name]} aria-label={catalog[name][0]} title={catalog[name][0]}>
                      <LinkLogo name={name} />
                    </a>
                  )
                )}
                {hero.email ? (
                  <a href={hero.email} aria-label="Email" title="Email">
                    <Mail />
                  </a>
                ) : null}
              </div>
            </div>
            <div className={s.portrait} data-layer="portrait">
              <Image
                src={base + "hasitha-glass.webp"}
                width={1254}
                height={1254}
                unoptimized
                preload
                alt="Hasitha wearing a white blazer"
              />
            </div>
            {destinations.about && (
              <a href={destinations.about} className={s.explore}>
                <ArrowDown size={16} /> Scroll to explore
              </a>
            )}
          </div>
        </section>
        <section id="about" className={s.about}>
          <div className={s.wrap}>
            <div>
              <Title small="About me">
                Get to know <em>me.</em>
              </Title>
              <p>
                I’m an ICT undergraduate at the{" "}
                <strong>University of Ruhuna</strong>. I like building tools for
                problems I run into as a student, from keeping notes in one
                place to presenting slides from my phone.
              </p>
              <p>
                I joined the <strong>Microsoft Student Ambassador</strong>{" "}
                program in July 2026 and reached Associate level that September.
                I help other students get started with Microsoft tools.
              </p>
            </div>
            <div className={s.facts}>
              {[
                ["Years coding", "3+"],
                ["Projects built", "10+"],
                ["Education", "Bachelor of ICT"],
                ["Sri Lanka time", clock],
              ].map(([label, value], i) => {
                const Icon = [Code2, Layers, GraduationCap, Clock][i];
                return (
                  <div key={label}>
                    <span>
                      <Icon size={20} />
                      {label}
                    </span>
                    <strong>{value}</strong>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        <section id="skills" className={s.skills}>
          <div className={s.wrap}>
            <h2>Tech stack</h2>
            <ul>
              {[
                "React",
                "Next.js",
                "TypeScript",
                "Three.js",
                "Node.js",
                "Cloud & AI",
              ].map((x, i) => {
                const Icon = [Atom, null, null, Triangle, Hexagon, Cloud][i];
                return (
                  <li key={x}>
                    {Icon ? <Icon size={30} /> : <b>{i === 1 ? "N" : "TS"}</b>}
                    {x}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
        <section id="projects" className={s.section}>
          <div className={s.wrap}>
            <Title small="My work">
              Featured <em>projects.</em>
            </Title>
            {projects}
          </div>
        </section>
        <section id="journey" className={s.section}>
          <div className={s.wrap}>
            <div className={s.journeyHead}>
              <Title small="Timeline">
                My <em>journey.</em>
              </Title>
              <div className={s.filters}>
                {["All", "Experience", "Volunteering", "Education"].map((x) => (
                  <button
                    key={x}
                    aria-pressed={filter === x}
                    onClick={() => setFilter(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
            </div>
            <div className={s.timeline}>
              {["Experience", "Volunteering", "Education"].map((kind, i) => {
                const Icon = [Briefcase, Users, GraduationCap][i];
                return (
                  <section
                    id={kind.toLowerCase()}
                    key={kind}
                    hidden={filter !== "All" && filter !== kind}
                  >
                    <h3>
                      <Icon />
                      {kind}
                    </h3>
                    {history
                      .filter((x) => x[0] === kind)
                      .map(([, title, place, date, description]) => (
                        <article key={title}>
                          <time>{date}</time>
                          <h4>{title}</h4>
                          <p className={s.place}>{place}</p>
                          {place === "Microsoft Learn" && (
                            <aside>
                              Promoted to Associate in September 2026
                            </aside>
                          )}
                          {description && <p>{description}</p>}
                        </article>
                      ))}
                  </section>
                );
              })}
            </div>
          </div>
        </section>
        {memories}
        {destinations.blogs && children}
        <section
          hidden={!destinations.linkedin && !destinations.email}
          id="contact"
          className={s.contact}
        >
          <div className={s.wrap}>
            <div>
              <Title small="Contact">
                Let’s <em>talk.</em>
              </Title>
              <p>Have a project in mind or a question about my work?</p>
            </div>
            {destinations.linkedin ? (
              <a
                className={s.primary}
                href={destinations.linkedin}
                target="_blank"
                rel="noopener noreferrer"
              >
                <b className={s.in}>in</b>Connect on LinkedIn
              </a>
            ) : destinations.email ? (
              <a href={destinations.email} className={s.primary}>
                <Mail />
                Email me
              </a>
            ) : null}
          </div>
        </section>
      </main>
      <footer className={s.footer}>
        <div className={s.wrap}>
          <Image src={base + "monogram.svg"} alt="" width={32} height={26} />
          <span>© {year} Hasitha Sandakelum</span>
          {destinations.home ? (
            <a href={destinations.home}>Back to top ↑</a>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
