import { Suspense } from "react";
import { notFound } from "next/navigation";
import FlowLoader from "@/components/FlowLoader";
import Feedback from "./Feedback";
import { FeedbackLayout, Panel } from "@/components/Feedback";
import { publicForm } from "./store";
import { cookies } from "next/headers";
import { feedbackSubmitted } from "./actions";

export const metadata = { title: "Feedback | Hasitha Sandakelum", robots: { index: false, follow: false } };

type Params = Promise<{ id?: string | string[] }>;
async function PublicForm({ searchParams }: { searchParams: Params }) {
  const { id } = await searchParams;
  if (typeof id !== "string") notFound();
  let current;
  let submitted;
  try {
    current = await publicForm(id);
    if (
      current &&
      !current.closed &&
      (await cookies()).get("feedback-session")?.value
    ) {
      submitted = await feedbackSubmitted(id);
    }
  } catch {
    return (
      <FeedbackLayout title="Feedback unavailable">
        <Panel>
          <p role="alert">Please try again later.</p>
        </Panel>
      </FeedbackLayout>
    );
  }
  if (!current) notFound();
  if (current.closed) {
    return (
      <FeedbackLayout title="This form is closed.">
        <Panel>
          <p>It is no longer accepting feedback.</p>
        </Panel>
      </FeedbackLayout>
    );
  }
  return (
    <Feedback
      id={id}
      form={current.form}
      version={current.version}
      submitted={submitted}
    />
  );
}
export default function FeedbackPage({
  searchParams,
}: {
  searchParams: Params;
}) {
  return (
    <Suspense fallback={<FlowLoader />}>
      <PublicForm searchParams={searchParams} />
    </Suspense>
  );
}
