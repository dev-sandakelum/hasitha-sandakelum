import { Suspense } from "react";
import { notFound } from "next/navigation";
import FlowLoader from "@/components/FlowLoader";
import Feedback from "./Feedback";
import { catalog, isClosed } from "./store";

export const metadata = { title: "Feedback | Hasitha Sandakelum" };

type Params = Promise<{id?:string|string[]}>;
async function PublicForm({searchParams}:{searchParams:Params}){
  const {id}=await searchParams;
  if (typeof id !== "string" || !catalog.some(form => form.id === id)) notFound();
  let closed;
  try {
    closed = await isClosed(id);
  } catch {
    return <main style={{margin:"auto",padding:32}}>Feedback is temporarily unavailable. Please try again later.</main>;
  }
  if(closed){
    return <main style={{margin:"auto",padding:32}}><h1>This form is closed.</h1><p>It is no longer accepting feedback.</p></main>;
  }
  return <Feedback id={id}/>;
}
export default function FeedbackPage({searchParams}:{searchParams:Params}) {
  return <Suspense fallback={<FlowLoader />}><PublicForm searchParams={searchParams}/></Suspense>;
}
