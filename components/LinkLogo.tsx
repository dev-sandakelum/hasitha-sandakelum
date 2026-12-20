import Image from "next/image";
import { Link2, Mail, FileText, BookOpen, House, Folder } from "lucide-react";
import type { Key } from "@/app/site-links/model";

const brands = {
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
