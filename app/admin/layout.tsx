import type { Metadata } from "next";
import ErrorCenter from "./errors/ErrorCenter";

export const metadata: Metadata = {
  title: "PersonalHQ | Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <><ErrorCenter/>{children}</>;
}
