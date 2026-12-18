"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  FileText,
  MapPin,
  LayoutGrid,
  Clock,
  Code2,
  Layers,
  GraduationCap,
  Plus,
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
const links = ["Home", "About", "Skills", "Projects", "Journey", "Contact"];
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
export default function Portfolio() {
  const [menu, setMenu] = useState(false),
    [filter, setFilter] = useState("All"),
    [detail, setDetail] = useState("");
  const [active, setActive] = useState("Home");
  const [clock, setClock] = useState("UTC+5:30");
  const [year, setYear] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [sample, setSample] = useState(0);
  useEffect(() => {
    const update = () =>
      setActive(
        window.scrollY + innerHeight >=
          document.documentElement.scrollHeight - 2
          ? "Contact"
          : (links
              .filter(
                (link) =>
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
      setYear(new Intl.DateTimeFormat("en", { timeZone: "Asia/Colombo", year: "numeric" }).format(now));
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
  }, []);
  return (
    <div className={s.site}>
      <header data-solid={menu || active !== "Home"} className={s.header}>
        <div className={s.wrap}>
          <a className={s.brand} href="#home">
            Hasitha Sandakelum
          </a>
          <nav className={menu ? s.open : ""}>
            {links.map((x) => (
              <a
                aria-current={active === x ? "location" : undefined}
                key={x}
                href={"#" + x.toLowerCase()}
                onClick={() => setMenu(false)}
              >
                {x}
              </a>
            ))}
          </nav>
          <div className={s.headerActions}>
            <a
              className={s.cv}
              href="/cv"
              download
            >
              <FileText size={16} /> Download CV
            </a>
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
          <div className={s.wrap}>
            <div className={s.intro}>
              <span className={s.location}>
                <MapPin size={18} />
                Based in Sri Lanka
              </span>
              <h1>
                Hi, I’m Hasitha
                <br />
                <em>Sandakelum.</em>
              </h1>
              <p className={s.role}>
                Full-stack Developer <b /> Content Creator
              </p>
              <p>
                I’m a co-founder of{" "}
                <a onClick={() => setFilter("All")} href="#experience">
                  Ektazept
                </a>
                . I build open-source tools and share what I learn in Sinhala
                and English.
              </p>
              <div className={s.actions}>
                <a className={s.primary} href="#projects">
                  <LayoutGrid size={18} />
                  View projects
                </a>
                <a
                  className={s.secondary}
                  href="https://www.linkedin.com/in/hasitha-sandakelum/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <b className={s.in}>in</b>LinkedIn
                </a>
              </div>
            </div>
            <div className={s.portrait}>
              <Image
                src={base + "hasitha.webp"}
                width={1024}
                height={1536}
                priority
                alt="Hasitha wearing a white blazer"
              />
            </div>
            <a
              className={s.ambassador}
              onClick={() => setFilter("All")}
              href="#volunteering"
            >
              <Image
                src={base + "microsoft.svg"}
                width={28}
                height={28}
                alt=""
              />
              <span>
                <strong>Student Ambassador</strong>
                <small>Microsoft · Associate</small>
              </span>
            </a>
          </div>
          <svg
            className={s.waves}
            viewBox="0 0 1000 400"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="spectrum">
                <stop stopColor="#f94285" />
                <stop offset=".48" stopColor="#6034c4" />
                <stop offset="1" stopColor="#146aff" />
              </linearGradient>
            </defs>
            {Array.from({ length: 32 }, (_, i) => (
              <path
                key={i}
                d={`M-20 ${300 + i * 2} C180 ${500 - i * 5} 345 ${368 + i * 2} 600 ${352 + i} S945 ${365 + i} 1040 ${150 + i * 5} M-20 ${443 - i * 3} C350 ${460 - i * 3} 530 ${260 + i * 3} 810 ${350 - i * 0.5} Q980 420 1050 ${260 + i}`}
              />
            ))}
          </svg>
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
            <div className={s.projects}>
              {[
                [
                  "Chasse Studio",
                  "Next.js · React · Java",
                  "Write slides in React, preview them as you work, and use your phone as a remote over Wi-Fi.",
                ],
                [
                  "NexEra",
                  "Next.js · TypeScript · Firebase",
                  "A study space where university students can read notes, open PDFs, and test themselves with quizzes.",
                ],
              ].map(([name, stack, description], i) => (
                <article key={name} className={s.project}>
                  <div className={s.projectVisual} data-kind={i}>
                    <div className={s.mock}>
                      <div className={s.mockBar}>
                        {name}
                        <span>{i ? "●" : "Present"}</span>
                      </div>
                      <div className={s.mockInner}>
                        <div className={s.mockRail}>
                          {i ? (
                            <>
                              Subjects
                              <br />
                              My notes
                              <br />
                              Quizzes
                              <br />
                              Bookmarks
                            </>
                          ) : (
                            <>
                              <i />
                              <i />
                              <i />
                            </>
                          )}
                        </div>
                        {i ? (
                          <div className={s.notes}>
                            COMPUTER SCIENCE<h3>Data structures</h3>Notes　
                            Resources　 Quiz
                            <hr />
                            Linked lists <b>◯ — ◯ — ◯</b>
                          </div>
                        ) : (
                          <strong>
                            Ideas
                            <br />
                            in code.
                          </strong>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className={s.projectInfo}>
                    <span>{stack}</span>
                    <h3>{name}</h3>
                    <p>{description}</p>
                    <button
                      aria-label={"View " + name}
                      onClick={() => {
                        setDetail(name);
                        setSample(0);
                        dialog.current?.showModal();
                      }}
                    >
                      <Plus size={19} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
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
        <section id="contact" className={s.contact}>
          <div className={s.wrap}>
            <div>
              <Title small="Contact">
                Let’s <em>talk.</em>
              </Title>
              <p>
                Have a project in mind or a question about my work? Send me a
                message on LinkedIn.
              </p>
            </div>
            <a
              className={s.primary}
              href="https://www.linkedin.com/in/hasitha-sandakelum/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <b className={s.in}>in</b>Connect on LinkedIn
            </a>
          </div>
        </section>
      </main>
      <footer className={s.footer}>
        <div className={s.wrap}>
          <Image src={base + "monogram.svg"} alt="" width={32} height={26} />
          <span>© {year} Hasitha Sandakelum</span>
          <a href="#home">Back to top ↑</a>
        </div>
      </footer>
      <dialog
        ref={dialog}
        className={s.dialog}
        aria-label={detail}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        onKeyDown={(e) => {
          if (
            detail === "Chasse Studio" &&
            ["ArrowRight", "ArrowLeft"].includes(e.key)
          )
            setSample((sample + (e.key === "ArrowRight" ? 1 : 2)) % 3);
        }}
      >
        <div>
          <button onClick={() => dialog.current?.close()} aria-label="Close">
            <X />
          </button>
          <span>Featured project</span>
          <h2>{detail}</h2>
          <p>
            {detail === "Chasse Studio"
              ? "A presentation editor built with Next.js, React, and a Windows app. Your phone works as a remote."
              : "A learning platform for notes, PDFs, quizzes, and progress tracking."}
          </p>
          {detail === "Chasse Studio" ? (
            <>
              <strong data-slide={sample}>
                {
                  ["Ideas in code.", "Preview live.", "Present offline."][
                    sample
                  ]
                }
              </strong>
              {[0, 1, 2].map((i) => (
                <button
                  key={i}
                  aria-pressed={sample === i}
                  onClick={() => setSample(i)}
                >
                  {i + 1}
                </button>
              ))}
            </>
          ) : (
            <>
              <h3>
                Which data structure works on a first-in, first-out basis?
              </h3>
              {["Stack", "Queue", "Tree"].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={sample === i + 1}
                  onClick={() => setSample(i + 1)}
                >
                  {name}
                </button>
              ))}
              <p role="status">
                {
                  [
                    "",
                    "Try again. Stacks remove the newest item first.",
                    "Correct! Queues remove the oldest item first.",
                    "Try again. Trees organize items into branches.",
                  ][sample]
                }
              </p>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
