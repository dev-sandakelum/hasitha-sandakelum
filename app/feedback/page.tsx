import { Suspense } from "react";
import FlowLoader from "@/components/FlowLoader";
import Feedback from "./Feedback";

export const metadata = { title: "Feedback | Hasitha Sandakelum" };

export default function FeedbackPage() {
  return <Suspense fallback={<FlowLoader />}><Feedback /></Suspense>;
}
