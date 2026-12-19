"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import NotFound from "@/components/NotFound";
import FlowLoader from "@/components/FlowLoader";
import { birthdayId } from "./birthday";
import Birthday from "./BirthdayForm";
import { forms } from "./forms";
import { feedbackSubmitted, submitFeedback } from "./actions";
import s from "./feedback.module.css";
import birthdayStyles from "./birthday.module.css";

export default function Feedback({ id }: { id: string }) {
  return <ResponseForm key={id} id={id} />;
}

function ResponseForm({ id }: { id: string }) {
  const form = forms.find(entry => entry.id === id);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<"checking"|"ready"|"failed">("checking");
  const [status, setStatus] = useState<"ready" | "sending" | "sent">("ready");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("feedback:"+id) : null;
    if (channel) channel.onmessage = () => setStatus("sent");
    const check = () => feedbackSubmitted(id);
    const pending = navigator.locks ? navigator.locks.request("feedback-session", check) : check();
    pending.then(sent => {
      if (!active) return;
      if (sent) setStatus("sent");
      setSession("ready");
    }).catch(() => { if (active) setSession("failed"); });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setLoading(false), reduced ? 0 : 3500);
    return () => { active = false; channel?.close(); clearTimeout(timer); };
  }, [id]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "ready") return;
    const data = new FormData(event.currentTarget);
    setStatus("sending");
    setError("");
    try {
      const problem = await submitFeedback(data);
      if (!problem) {
        setStatus("sent");
        if (typeof BroadcastChannel !== "undefined") {
          const channel = new BroadcastChannel("feedback:"+id);
          channel.postMessage("sent");
          channel.close();
        }
        return;
      }
      setError(problem);
    } catch {
      setError("Could not confirm delivery. Check your connection and try again.");
    }
    setStatus("ready");
  }

  if (loading || session === "checking") return <FlowLoader activeMs={2500} />;
  const birthday = id === birthdayId;
  if (!birthday && !form) return <NotFound form />;
  const theme = birthday ? birthdayStyles : s;
  if (session === "failed") return <main className={theme.page}><section className={theme.sheet}>
    <p role="alert">Could not check your submission. Please try again.</p>
    <button onClick={()=>location.reload()}>Retry</button>
  </section></main>;
  return <main className={theme.page}>
    <section className={theme.sheet}>
      <header className={s.author}><span aria-hidden />Hasitha Sandakelum</header>
      {!form ? <Birthday send={send} status={status} error={error} /> : status === "sent" ? <div role="status">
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


