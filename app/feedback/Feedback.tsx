"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import FlowLoader from "@/components/FlowLoader";
import { birthdayId } from "./birthday";
import Birthday from "./BirthdayForm";
import { forms } from "./forms";
import { submitFeedback } from "./actions";
import s from "./feedback.module.css";
import birthdayStyles from "./birthday.module.css";

export default function Feedback() {
  const ids = useSearchParams().getAll("id");
  const id = ids.length === 0 ? "example" : ids.length === 1 ? ids[0] : "";
  return <ResponseForm key={id} id={id} />;
}

function ResponseForm({ id }: { id: string }) {
  const form = forms.find(entry => entry.id === id);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<"ready" | "sending" | "sent">("ready");
  const [error, setError] = useState("");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setLoading(false), reduced ? 0 : 3500);
    return () => clearTimeout(timer);
  }, []);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus("sending");
    setError("");
    try {
      const problem = await submitFeedback(data);
      if (!problem) {
        setStatus("sent");
        return;
      }
      setError(problem);
    } catch {
      setError("Could not confirm delivery. Check your connection and try again.");
    }
    setStatus("ready");
  }

  if (loading && (form || id === birthdayId)) return <FlowLoader activeMs={2500} />;
  const birthday = id === birthdayId;
  const theme = birthday ? birthdayStyles : s;
  return <main className={theme.page}>
    <section className={theme.sheet}>
      <header className={s.author}><span aria-hidden />Hasitha Sandakelum</header>
      {birthday ? <Birthday send={send} status={status} error={error} /> : !form ? <>
        <h1>Form not found</h1>
        <Link href="/feedback?id=example">Open the example form</Link>
      </> : status === "sent" ? <div role="status">
        <h1>Thanks for your feedback.</h1>
        <Link href="/">Back to portfolio</Link>
      </div> : <>
        <h1>{form.title}</h1>
        <form onSubmit={send}>
          <input type="hidden" name="id" value={form.id} />
          <fieldset disabled={status==="sending"}>
            <legend>{form.question}</legend>
            <div className={s.scale}>
              {[1,2,3,4,5].map(n=><label key={n}>
                <input type="radio" name="rating" required value={n} />
                <span>{n}</span>
              </label>)}
            </div>
            <div className={s.ends}><span>Poor</span><span>Excellent</span></div>
            <label>{form.prompt}
              <textarea name="message" rows={4} maxLength={2000} required />
            </label>
            {error && <p role="alert">{error}</p>}
            <button>{status==="sending"?"Sending…":"Send feedback"}</button>
          </fieldset>
        </form>
      </>}
    </section>
  </main>;
}


