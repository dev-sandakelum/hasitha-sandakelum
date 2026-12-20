import { useState } from "react";
import { createPortal } from "react-dom";
import Feedback from "../feedback/Feedback";
import type { Definition } from "../feedback/model";
import s from "./feedbackEditor.module.css";

export default function FeedbackPreview({
  id,
  form,
}: {
  id: string;
  form: Definition;
}) {
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [source] = useState(() => {
    const styles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"],style'),
    )
      .map((node) => node.outerHTML)
      .join("");
    return (
      '<!doctype html><html lang="en"><head><base target="_blank">' +
      styles +
      "</head><body></body></html>"
    );
  });
  // Use a separate viewport so public breakpoints and scroll progress work inside admin.
  return (
    <>
      <iframe
        title="Feedback preview"
        className={s.preview}
        srcDoc={source}
        onLoad={(event) => {
          const frame = event.currentTarget.contentDocument;
          if (!frame) return;
          frame.documentElement.className = document.documentElement.className;
          setBody(frame.body);
        }}
      />
      {body &&
        createPortal(
          <Feedback id={id} version={0} form={form} preview />,
          body,
        )}
    </>
  );
}
