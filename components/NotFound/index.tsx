import Link from "@/components/SiteLink";
import { ArrowLeft } from "lucide-react";
import styles from "./not-found.module.css";

export default function NotFound({ form = false }: { form?: boolean }) {
  return (
    <main className={styles.page}>
      <div className={styles.code} aria-hidden="true">
        4<span />4
      </div>
      <h1>{form ? "Form not found" : "Page not found"}</h1>
      <p>{form ? "Check the form link or ask the sender for a new one." : "This page may have moved, or the link may be incomplete."}</p>
      <Link className={styles.back} name="portfolio">
        <ArrowLeft size={18} aria-hidden /> Back to portfolio
      </Link>
      {form && <Link name="example" className={styles.example}>Open the example form</Link>}
    </main>
  );
}
