import FlowLoader from "@/components/FlowLoader";

export const metadata = { title: "Loading preview", robots: { index: false, follow: false } };

export default function LoadingPreview() {
  return <FlowLoader activeMs={10000} pauseMs={5000} />;
}
