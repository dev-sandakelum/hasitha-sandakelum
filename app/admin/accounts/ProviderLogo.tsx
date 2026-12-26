import { useId } from "react";

// Shared 24-unit artwork for both the graph and inline account labels.
export function ProviderMark({ provider }: { provider: string }) {
  const id = useId();
  const brand = provider.toLowerCase().replace(/[^a-z0-9]/g, "");
  switch (brand) {
    case "google":
    case "gmail":
    case "googleworkspace":
      return (
        <g>
          <path
            fill="#4285f4"
            d="M23 12.2c0-.8-.1-1.6-.2-2.2H12v4.3h6.2a5.4 5.4 0 0 1-2.3 3.5l3.6 2.8c2.3-2.1 3.5-5 3.5-8.4"
          />
          <path
            fill="#34a853"
            d="M12 23.2c3.1 0 5.6-1 7.5-2.6l-3.6-2.8c-1 .7-2.3 1.1-3.9 1.1a6.9 6.9 0 0 1-6.5-4.8l-3.8 2.8A11.3 11.3 0 0 0 12 23.2"
          />
          <path
            fill="#fbbc05"
            d="M5.5 14.1a7 7 0 0 1 0-4.2L1.7 7a11.4 11.4 0 0 0 0 9.9Z"
          />
          <path
            fill="#ea4335"
            d="M5.5 9.9A6.9 6.9 0 0 1 12 5.1c1.8 0 3.4.6 4.7 1.8L20 3.7A11.6 11.6 0 0 0 1.7 7Z"
          />
        </g>
      );
    case "github":
      return (
        <path
          fill="#18181b"
          fillRule="evenodd"
          d="M12 .6a11.4 11.4 0 1 0 0 22.8A11.4 11.4 0 1 0 12 .6M6.7 8Q6 6 6.7 4.7q1.6 0 3.5 1.3a10 10 0 0 1 3.6 0q2-1.3 3.5-1.3Q18 6 17.3 8c3.7 4.1 1.1 9-3.5 9.4q1.1.8 1 2.6v3H9.2v-2q-3 .6-4-1.7-.6-1.2-1.6-1.7 1.3-.5 2.6 1 1.1 1.3 3 .7.1-1.1 1-1.9C5.6 17 3 12.1 6.7 8"
        />
      );
    case "vercel":
      return <path d="M12 2 24 22H0Z" fill="#090909" />;
    case "microsoft":
    case "outlook":
    case "microsoft365":
      return (
        <g>
          {["#f25022", "#7fba00", "#00a4ef", "#ffb900"].map((fill, i) => (
            <rect
              key={fill}
              x={1 + (i % 2) * 11.5}
              y={i < 2 ? 1 : 12.5}
              width="10.5"
              height="10.5"
              fill={fill}
            />
          ))}
        </g>
      );
    case "instagram":
    case "insta":
      return (
        <g>
          <defs>
            <radialGradient id={id} cx="20%" cy="100%" r="115%">
              <stop stopColor="#ffdb59" />
              <stop offset=".36" stopColor="#ff553a" />
              <stop offset=".7" stopColor="#d8178b" />
              <stop offset="1" stopColor="#6545d8" />
            </radialGradient>
          </defs>
          <rect
            x="1"
            y="1"
            width="22"
            height="22"
            rx="6"
            fill={"url(#" + id + ")"}
          />
          <g fill="none" stroke="white" strokeWidth="1.7">
            <rect x="4.3" y="4.3" width="15.4" height="15.4" rx="4.5" />
            <circle cx="12" cy="12" r="3.9" />
          </g>
          <circle cx="17" cy="7" r="1.1" fill="white" />
        </g>
      );
    default: {
      const hue = Array.from(brand || provider).reduce(
        (n, c) => (n * 31 + c.charCodeAt(0)) % 360,
        0,
      );
      const words = provider.trim().split(/\s+/);
      const initials =
        words.length > 1
          ? words
              .slice(0, 2)
              .map((w) => Array.from(w)[0])
              .join("")
          : Array.from(provider).slice(0, 2).join("");
      return (
        <g>
          <rect width="24" height="24" rx="7" fill={`hsl(${hue} 56% 37%)`} />
          <text
            x="12"
            y="16"
            fontSize="11"
            fontWeight="700"
            textAnchor="middle"
            fill="white"
          >
            {initials.toUpperCase()}
          </text>
        </g>
      );
    }
  }
}

export default function ProviderLogo({ provider }: { provider: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      style={{
        display: "inline-block",
        verticalAlign: "middle",
        marginRight: 4,
      }}
    >
      <ProviderMark provider={provider} />
    </svg>
  );
}
