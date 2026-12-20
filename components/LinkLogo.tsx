import Image from "next/image";
import { Link2, Mail, FileText, BookOpen, House, Folder } from "lucide-react";
import type { Key } from "@/app/site-links/model";

const brands = {
 x: <path fill="currentColor" d="M3 3h5.5l4.9 6.6L19.1 3h2l-6.8 7.9L21.5 21H16l-5.4-7.4L4.2 21h-2l7.5-8.7L3 3Zm3 1.6L16.9 19.4h1.7L7.7 4.6Z"/>,
 instagram: <g stroke="#e24787" strokeWidth="2.2" fill="none"><rect x="2.4" y="2.4" width="19.2" height="19.2" rx="5.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.7" cy="6.4" r="1" fill="#e24787" stroke="none"/></g>,
 threads: <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M20.2 7.3C18.8 3.8 16 2 12 2 5.8 2 3.6 6.6 3.6 12S6.2 22 12 22c5.1 0 8.4-2.5 8.4-6.1 0-3.1-3.1-5-7.4-5-3.2 0-4.9 1.5-4.9 3.4 0 1.8 1.4 3 3.4 3 3 0 4.4-2.4 4.4-6.1 0-3.1-1.3-4.7-3.9-4.7-1.5 0-2.6.6-3.4 1.6"/>,
 whatsapp: <><path fill="#168b4c" d="M12 1a11 11 0 0 0-9.6 16.4L1 23l5.8-1.5A11 11 0 1 0 12 1Z"/><path fill="white" d="M8.2 5.9c-.6-.2-1.6.2-2 1.1-.9 1.8.2 4 2 6.1 2.1 2.4 5.7 4.6 7.8 4.2 1.3-.2 2.2-1.4 2.1-2.6l-3.2-1.6-1.4 1.6c-2.1-.9-3.5-2.2-4.5-4l1.1-1.4Z"/></>,
 github: <g fill="#18181b"><path d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.55v-2.14c-3.21.7-3.89-1.36-3.89-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.11-.75.41-1.26.74-1.55-2.56-.29-5.26-1.28-5.26-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.16 1.18a11 11 0 0 1 5.76 0c2.19-1.49 3.15-1.18 3.15-1.18.64 1.59.24 2.76.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.69-5.26 5.68.42.36.79 1.06.79 2.14v3.15c0 .31.2.67.79.55A11.5 11.5 0 0 0 12 .7Z" /></g>,
 vscode: <><path
                        fill="#087acc"
                        d="M1 7l3-2 13 10V9L4 19l-3-2 6-5z"
                      />
                      <path
                        fill="#19aaff"
                        d="M1 17L17 1l6 3v16l-6 3L1 7l3-2 13 11V8L4 19z"
                      />
                      <path fill="#087acc" d="M17 1l6 3v16l-6 3z" /></>,
 youtube: <><rect
                        y="3.5"
                        width="24"
                        height="17"
                        rx="5"
                        fill="#ff0025"
                      />
                      <path d="M10 8.5v7l6-3.5z" fill="white" /></>,
 linkedin: <>
   <rect x="1" y="1" width="22" height="22" rx="3" fill="#0a66c2"/>
   <circle cx="6.5" cy="7" r="1.8" fill="white"/>
   <path fill="white" d="M5 10h3v9H5zm5 0h3v1.25C14 9.5 19.5 8 19.5 14v5h-3v-4.6c0-3-3.5-2.8-3.5 0V19h-3z"/>
 </>
};
export default function LinkLogo({name}:{name:Key}){
 if(name==="microsoft")return <Image src="/portfolio/assets/microsoft.svg" width={18} height={18} alt=""/>;
 if(name in brands)return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">{brands[name as keyof typeof brands]}</svg>;
 const Icon = ({email:Mail,contact:Mail,cv:FileText,blogs:BookOpen,home:House,portfolio:House,projects:Folder,viewProjects:Folder} as Partial<Record<Key,typeof Link2>>)[name]??Link2;
 return <Icon size={18} aria-hidden="true"/>;
}
