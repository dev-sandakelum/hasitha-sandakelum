"use client";

import { useEffect, useState, type FormEvent } from "react";
import Markdown from "react-markdown";
import {
  FeedbackLayout,
  Panel,
  Question,
  Rating,
  TextAnswer,
  Submit,
  Choices,
} from "@/components/Feedback";
import Link from "@/components/SiteLink";
import { PageLoader } from "@/components/FlowLoader";
import { OptionImage } from "./BirthdayForm";
import {
  type Definition,
  type Block,
  visibleBlocks,
  readAnswers,
  isRating,
} from "./model";
import { feedbackSubmitted, submitFeedback } from "./actions";

type Props = {
  id: string;
  form: Definition;
  version: number;
  preview?: boolean;
  submitted?: boolean;
};

function sections(blocks: Block[]) {
  const groups: { section?: Block; items: Block[] }[] = [];
  for (const block of blocks) {
    if (block.type === "Section") groups.push({ section: block, items: [] });
    else {
      if (!groups.length) groups.push({ items: [] });
      groups.at(-1)!.items.push(block);
    }
  }
  return groups.length
    ? groups
    : [{ section: undefined, items: [] as Block[] }];
}

function Help({ text }: { text?: string }) {
  return text ? (
    <Markdown
      allowedElements={["p", "strong", "em", "code", "a", "br"]}
      unwrapDisallowed
    >
      {text}
    </Markdown>
  ) : null;
}

export default function Feedback(props: Props) {
  return (
    <ResponseForm
      key={[props.id, props.version].join(":")}
      {...props}
    />
  );
}

function ResponseForm({ id, form, version, preview, submitted }: Props) {
  const [values, setValues] = useState(new Map<string, string[]>());
  const [session, setSession] = useState<"checking" | "ready" | "failed">(
    preview || submitted !== undefined ? "ready" : "checking",
  );

  const [status, setStatus] = useState<"ready" | "sending" | "sent">(
    submitted ? "sent" : "ready",
  );
  const [error, setError] = useState("");

  useEffect(() => {
    if (preview) return;
    let active = true;
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("feedback:" + id)
        : null;
    if (channel) channel.onmessage = () => setStatus("sent");
    if (submitted !== undefined) return () => channel?.close();
    const check = () =>
      active ? feedbackSubmitted(id) : Promise.resolve(false);
    const pending = navigator.locks
      ? navigator.locks.request("feedback-session", check)
      : check();
    pending
      .then((sent) => {
        if (!active) return;
        if (sent) setStatus("sent");
        setSession("ready");
      })
      .catch(() => {
        if (active) setSession("failed");
      });
    return () => {
      active = false;
      channel?.close();
    };
  }, [id, preview, submitted]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "ready") return;
    const data = new FormData(event.currentTarget);
    try {
      readAnswers(form, data);
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    if (preview) {
      setStatus("sent");
      return;
    }
    setStatus("sending");
    setError("");
    try {
      const problem = await submitFeedback(data);
      if (!problem) {
        setStatus("sent");
        if (typeof BroadcastChannel !== "undefined") {
          const channel = new BroadcastChannel("feedback:" + id);
          channel.postMessage("sent");
          channel.close();
        }
        return;
      }
      setError(problem);
    } catch {
      setError(
        "Could not confirm delivery. Check your connection and try again.",
      );
    }
    setStatus("ready");
  }

  if (session === "failed" && submitted === undefined) {
    return (
      <FeedbackLayout title="Let’s try again">
        <Panel>
          <p role="alert">Could not check your submission. Please try again.</p>
          <button onClick={() => location.reload()}>Retry</button>
        </Panel>
      </FeedbackLayout>
    );
  }

  if (submitted || status === "sent") {
    return (
      <FeedbackLayout
        title={
          <>
            Thanks for your <em>feedback!</em>
          </>
        }
      >
        <Panel>
          <p role="status">
            {preview
              ? "Preview complete. No response was recorded."
              : "Your response has been saved."}
          </p>
          {preview ? (
            <button
              onClick={() => {
                setValues(new Map());
                setStatus("ready");
              }}
            >
              Try again
            </button>
          ) : (
            <Link name="portfolio">Back to portfolio</Link>
          )}
        </Panel>
      </FeedbackLayout>
    );
  }

  const sending = status === "sending";
  // A session cookie can refresh server props while the visitor is answering.
  const checking = session === "checking" && submitted === undefined;
  const visible = visibleBlocks(form.blocks, values);
  const questions = visible.filter((b) => b.type !== "Section");
  const required = questions.flatMap((b, i) => (b.required ? [i + 1] : []));
  const guidance = !required.length
    ? "All questions optional"
    : required.length === questions.length
      ? "All questions required"
      : "Required: " + required.join(", ");
  const split = form.title.includes(": ")
    ? form.title.indexOf(": ") + 1
    : form.title.indexOf(" ");
  const title =
    split < 0 ? (
      form.title
    ) : (
      <>
        {form.title.slice(0, split)} <em>{form.title.slice(split + 1)}</em>
      </>
    );
  const groups = sections(visible);

  function answer(block: Block) {
    const name = "field-" + block.id;
    if (isRating(block.type))
      return (
        <Rating
          name={name}
          stars={block.type === "Stars"}
          required={block.required}
        />
      );
    if (block.options) {
      const options = block.options;
      return (
        <Choices
          name={name}
          options={options}
          required={block.required}
          multiple={block.type === "Multiple choice"}
          preview={
            block.type === "Picture choice"
              ? (i) => <OptionImage id={id} option={options[i]} />
              : undefined
          }
          onSelect={(selected) => {
            const next = new Map(values).set(block.id, selected);
            const shown = new Set(
              visibleBlocks(form.blocks, next).map((b) => b.id),
            );
            for (const key of next.keys())
              if (!shown.has(key)) next.delete(key);
            setValues(next);
          }}
        />
      );
    }
    return (
      <TextAnswer
        title={block.title}
        name={name}
        limit={block.limit!}
        multiline={block.type === "Paragraph"}
        required={block.required}
        placeholder={block.placeholder ?? ""}
      />
    );
  }

  return (
    <>
      {!preview && <PageLoader pending={checking} />}
      <FeedbackLayout
        pending={checking}
        title={title || "Untitled form"}
        longTitle={form.title.length > 22}
        intro={form.intro}
        time={[form.time, guidance].filter(Boolean).join(" · ")}
      >
        <form onSubmit={send}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="version" value={version} />
          <fieldset disabled={sending}>
            {groups.map(({ section, items }, index) => (
              <Panel key={section?.id ?? "first"} title={section?.title}>
                <Help text={section?.help} />
                {items.map((block) => (
                  <Question
                    key={block.id}
                    title={block.title}
                    required={block.required}
                    number={
                      questions.length > 2
                        ? questions.indexOf(block) + 1
                        : undefined
                    }
                  >
                    <Help text={block.help} />
                    {answer(block)}
                  </Question>
                ))}
                {index === groups.length - 1 && (
                  <Submit sending={sending} error={error} />
                )}
              </Panel>
            ))}
          </fieldset>
        </form>
      </FeedbackLayout>
    </>
  );
}
