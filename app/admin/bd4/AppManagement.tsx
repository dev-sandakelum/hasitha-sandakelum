"use client";

import { useRefreshKey } from "../useAdminSync";
import { useEffect, useState } from "react";
import { Search, ChevronRight } from "lucide-react";
import s from "./bd4.module.css";
import {adminJson} from "../errors/issues";
import Posts from "./Posts";

type Student = {
  name: string | null;
  tg: string | null;
  date: string | null;
  dept: "ICT" | "ET" | "BST";
};

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const apps = [
  {name:"BD4",path:"apps/bd4",description:"Birthdays and posts"},
  {name:"clacX",path:"apps/clacx",description:"No management tools configured"},
];

export default function AppManagement({path}:{path:string}) {
  const [tab, setTab] = useState("Birthdays");
  const app=apps.find(item=>item.path===path);
  if(!app)return <section>
    <header><div><h1>App management</h1><p>{apps.length} applications</p></div></header>
    <div className={s.directory}>{apps.map(item=>
      <a key={item.path} href={"#"+item.path}><div><strong>{item.name}</strong><p>{item.description}</p></div><ChevronRight/></a>
    )}</div>
  </section>;
  return (
    <section className={s.page}>
      <header><div><h1>{app.name}</h1><p><a href="#apps">App management</a></p></div></header>
      {app.path==="apps/bd4"?<>
      <div className={s.tabs}>
        <nav aria-label="BD4">
          {["Birthdays", "Posts"].map((label) => (
            <button
              key={label}
              aria-pressed={tab === label}
              onClick={() => setTab(label)}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>
      {tab === "Posts" ? <Posts /> : <Birthdays />}
      </>:<p>{app.description}.</p>}
    </section>
  );
}

function Birthdays() {
  const revision = useRefreshKey("Birthdays");
  const [students, setStudents] = useState<Student[]>();
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const [query, search] = useState("");
  const [department, filter] = useState("All");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const students = await adminJson("/admin/bd4", {
          method: "POST",
          headers: { "X-PersonalHQ": "1" },
          signal: controller.signal,
        },{area:"BD4",operation:"Load birthdays",retry:()=>retry(n=>n+1),valid:Array.isArray});
        if(!controller.signal.aborted){setStudents(students);setError("")}
      } catch {
        if (!controller.signal.aborted) setError("Couldn’t load birthdays.");
      }
    }
    load();
    return () => controller.abort();
  }, [attempt,revision]);

  const term = query.trim().toLowerCase();
  const matches =
    students?.filter(
      (person) =>
        (department === "All" || person.dept === department) &&
        [person.name, person.tg].some((value) =>
          value?.toLowerCase().includes(term),
        ),
    ) ?? [];
  const birthdays = matches.filter((person) => person.date);
  const missing = matches.filter((person) => !person.date);

  return (
    <section className={s.page}>
      {error ? (
        <div role="alert">
          {error}
          <button
            onClick={() => {
              setError("");
              retry(attempt + 1);
            }}
          >
            Retry
          </button>
        </div>
      ) : !students ? (
        <p role="status">Loading birthdays…</p>
      ) : (
        <>
          <div className={s.toolbar}>
            <h2>
              Birthdays <span>{birthdays.length}</span>
            </h2>
            <label>
              <Search />
              <input
                type="search"
                aria-label="Search by name or TG number"
                placeholder="Name or TG number"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <div className={s.filters}>
              {["All", "ICT", "ET", "BST"].map((d) => (
                <button
                  key={d}
                  data-dept={d}
                  aria-pressed={department === d}
                  onClick={() => filter(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          {!matches.length && <p>No matching students.</p>}
          {months.map((month, index) => {
            const people = birthdays.filter(
              (p) => Number(p.date?.slice(0, 2)) === index + 1,
            );
            if (!people.length) return null;
            const dates = [...new Set(people.map((p) => p.date!))].sort();
            return (
              <section key={month}>
                <h3>
                  {month} <span>{people.length}</span>
                </h3>
                <div className={s.grid}>
                  {dates.map((date) => (
                    <article key={date}>
                      <time dateTime={date}>
                        {Number(date.slice(3))} {month}
                      </time>
                      {people
                        .filter((p) => p.date === date)
                        .map((person) => (
                          <Person
                            key={person.tg ?? person.name}
                            person={person}
                          />
                        ))}
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
          {!!missing.length && (
            <details>
              <summary>Birthday missing ({missing.length})</summary>
              <div className={s.grid}>
                {missing.map((person) => (
                  <Person key={person.tg} person={person} />
                ))}
              </div>
            </details>
          )}
        </>
      )}
    </section>
  );
}

function Person({ person }: { person: Student }) {
  return (
    <div className={s.person} data-dept={person.dept}>
      <strong>{person.name || person.tg}</strong>
      <small>
        {person.dept}
        {person.name && " · " + (person.tg ?? "TG number missing")}
      </small>
    </div>
  );
}
