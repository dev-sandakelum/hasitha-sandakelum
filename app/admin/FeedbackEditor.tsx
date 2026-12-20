import { useEffect, useRef, useState } from "react";
import { Eye, FileText, PenLine, Plus } from "lucide-react";
import {
  type Block,
  type Kind,
  type Saved,
  type Draft,
  parse,
  serialize,
  problem,
  kinds,
  definition,
} from "../feedback/model";
import FeedbackPreview from "./FeedbackPreview";
import FeedbackBlocks, { icons, newBlock } from "./FeedbackBlocks";
import s from "./feedbackEditor.module.css";
import blog from "../blogs/blog.module.css";
import tools from "./blocks.module.css";

const views = { Details: FileText, Editor: PenLine, Preview: Eye };
export type View = keyof typeof views;
type Props = {
  initial: Saved;
  start: View;
  close: () => void;
  save: (action: string, form: Saved) => Promise<Saved>;
};

export default function FeedbackEditor({ initial, start, close, save }: Props) {
  const [view, show] = useState(start);
  const [mode, setMode] = useState("Blocks");
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial.draft);
  const [blocks, setBlocks] = useState(() => parse(initial.draft.source));
  const [syntax, setSyntax] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, notify] = useState("");
  const pane = useRef<HTMLDivElement>(null);
  const dirty = draft !== saved.draft;
  const form = {
    title: draft.title,
    intro: draft.intro,
    time: draft.time,
    blocks,
  };
  const issue = syntax || problem(form);

  useEffect(() => {
    if (!dirty && !busy) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    function leave(e: Event) {
      if (busy || !confirm("Discard unsaved changes?")) e.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    window.addEventListener("feedback-leave", leave);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("feedback-leave", leave);
    };
  }, [dirty, busy]);

  function update(fields: Partial<Draft>) {
    setDraft({ ...draft, ...fields });
    setError("");
    notify("");
  }
  function change(next: Block[]) {
    setBlocks(next);
    update({ source: serialize(next) });
  }
  function source(value: string) {
    update({ source: value });
    try {
      setBlocks(parse(value));
      setSyntax("");
    } catch (e) {
      setSyntax((e as Error).message);
    }
  }
  function insert(kind: Kind) {
    const block = newBlock(kind);
    change([...blocks, block]);
    if (mode === "Markdown") setMode("Split");
    requestAnimationFrame(() => {
      const card = document.getElementById("block-" + block.id);
      card?.scrollIntoView({ block: "center" });
      card
        ?.querySelector<HTMLInputElement>("input[placeholder]")
        ?.focus({ preventScroll: true });
    });
  }
  async function persist(action: "save" | "publish" | "unpublish") {
    if (syntax || (action === "publish" && issue)) {
      setError(issue || syntax);
      return;
    }
    if (
      action === "unpublish" &&
      !confirm("Unpublish this form and save your edits as a draft?")
    )
      return;
    if (
      action === "publish" &&
      !confirm(saved.published ? "Publish your changes?" : "Publish this form?")
    )
      return;
    setBusy(true);
    setError("");
    notify("");
    try {
      definition(draft);
      const result = await save("feedback-" + action, { ...saved, draft });
      setSaved(result);
      setDraft(result.draft);
      notify(
        action === "publish"
          ? "Published. Copy the public link from All forms."
          : action === "save"
            ? "Draft saved."
            : "Form unpublished.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function upload(file: File, done: (image: string) => void) {
    setBusy(true);
    setError("");
    notify("");
    try {
      if (file.size > 4194304) throw Error("Choose an image up to 4 MB.");
      const result = await fetch("/admin/feedback-image?form=" + saved.id, {
        method: "POST",
        headers: { "x-personalhq": "1" },
        body: file,
      });
      const data = await result.json().catch(() => null);
      if (!result.ok || !data?.key)
        throw Error(
          data?.error || "Image upload failed. Check your session and retry.",
        );
      done(data.key);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={blog.workspace}>
      <fieldset disabled={busy} className={blog.dock} aria-label="Form tools">
        <div className={tools.palette}>
          {(Object.keys(views) as View[]).map((name) => {
            const Icon = views[name];
            return (
              <button
                key={name}
                aria-label={name}
                aria-pressed={view === name}
                onClick={() => {
                  show(name);
                  pane.current?.scrollTo(0, 0);
                }}
              >
                <Icon />
              </button>
            );
          })}
        </div>
        {view === "Editor" && (
          <div className={tools.palette}>
            {kinds.map((kind) => {
              const Icon = icons[kind];
              return (
                <button
                  key={kind}
                  aria-label={"Add " + kind}
                  disabled={!!syntax}
                  onClick={() => insert(kind)}
                >
                  <Icon />
                </button>
              );
            })}
          </div>
        )}
      </fieldset>
      <div className={blog.document} ref={pane}>
        <section className={blog.manager} data-writing="true">
          <header className={blog.blogBar}>
            <h1>{view === "Details" ? "Form details" : view}</h1>
            <button
              disabled={busy}
              onClick={() => {
                if (!dirty || confirm("Discard unsaved changes?")) close();
              }}
            >
              All forms
            </button>
            {saved.published && (
              <button disabled={busy} onClick={() => persist("unpublish")}>
                Unpublish
              </button>
            )}
            <button disabled={busy} onClick={() => persist("save")}>
              Save draft
            </button>
            <button disabled={busy} onClick={() => persist("publish")}>
              {saved.published ? "Publish changes" : "Publish"}
            </button>
          </header>
          <p role="status">{busy ? "Working…" : notice}</p>
          {error && <p role="alert">{error}</p>}
          <fieldset disabled={busy} className={s.body}>
            {view === "Details" && (
              <div className={s.details}>
                <label>
                  Form title
                  <input
                    value={draft.title}
                    maxLength={160}
                    placeholder="Untitled form"
                    onChange={(e) => update({ title: e.target.value })}
                  />
                </label>
                <label>
                  Introduction
                  <textarea
                    rows={4}
                    maxLength={2000}
                    value={draft.intro}
                    onChange={(e) => update({ intro: e.target.value })}
                  />
                </label>
                <label>
                  Completion time (optional)
                  <input
                    value={draft.time}
                    maxLength={80}
                    placeholder="1 minute"
                    onChange={(e) => update({ time: e.target.value })}
                  />
                </label>
                <button onClick={() => show("Editor")}>
                  Edit questions <PenLine />
                </button>
              </div>
            )}
            {view === "Editor" && (
              <div className={tools.editor}>
                <div className={tools.toolbar}>
                  <strong>Questions</strong>
                  {["Blocks", "Split", "Markdown"].map((name) => (
                    <button
                      key={name}
                      aria-pressed={mode === name}
                      onClick={() => setMode(name)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                {syntax && (
                  <p role="alert">
                    {syntax} Fix the Markdown to continue editing blocks.
                  </p>
                )}
                <div className={tools.panes} data-mode={mode}>
                  {mode !== "Markdown" && (
                    <fieldset disabled={!!syntax}>
                      <FeedbackBlocks
                        id={saved.id}
                        blocks={blocks}
                        change={change}
                        upload={upload}
                      />
                      {!blocks.length && (
                        <p>
                          Choose a question type from the toolbar to get
                          started.
                        </p>
                      )}
                      <button
                        className={tools.append}
                        onClick={() => insert("Short answer")}
                      >
                        <Plus />
                        Add short answer
                      </button>
                    </fieldset>
                  )}
                  {mode !== "Blocks" && (
                    <textarea
                      className={tools.source}
                      aria-label="Form Markdown"
                      spellCheck={false}
                      value={draft.source}
                      onChange={(e) => source(e.target.value)}
                    />
                  )}
                </div>
              </div>
            )}
            {view === "Preview" &&
              (issue ? (
                <p role="alert">{issue}</p>
              ) : (
                <FeedbackPreview id={saved.id} form={form} />
              ))}
          </fieldset>
        </section>
      </div>
    </div>
  );
}
