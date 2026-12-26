import "server-only";
import { loadDocument, saveDocument } from "../documents";
import { catalog, studio, nexera, type Project } from "./model";

const initial: Project[] = [
  {
    id: studio,
    name: "Chassé Studio",
    stack: "Next.js · React · Java",
    description:
      "Write slides in React, preview them as you work, and use your phone as a remote over Wi-Fi.",
    details:
      "A presentation editor built with Next.js, React, and a Windows app. Your phone works as a remote.",
    visible: true,
    url: "",
    cover: "chasse-window.png",
  },
  {
    id: nexera,
    name: "NexEra",
    stack: "Next.js · TypeScript · Firebase",
    description:
      "A study space where university students can read notes, open PDFs, and test themselves with quizzes.",
    details:
      "A learning platform for notes, PDFs, quizzes, and progress tracking.",
    visible: true,
    url: "",
    cover: "nexera.jpg",
  },
];

export async function projects(write?: { items: Project[]; version: string }) {
  if (write)
    return {
      items: write.items,
      version: await saveDocument(
        "projects.json",
        JSON.stringify(write.items),
        write.version,
      ),
    };
  const file = await loadDocument("projects.json");
  return file
    ? { items: catalog.parse(JSON.parse(file.payload)), version: file.version }
    : { items: initial, version: "" };
}
