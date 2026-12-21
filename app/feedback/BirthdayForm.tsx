import { useId } from "react";
import { builtIn, imageUrl, type Option } from "./model";

export function OptionImage({ id, option }: { id: string; option: Option }) {
  if (!option.image) return null;
  if (builtIn(option.image)) {
    const [, q, i] = option.image.split("-");
    return <Preview q={Number(q)} i={Number(i)} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={imageUrl(id, option.image)} alt={option.alt || option.label} />
  );
}

function Preview({ q, i }: { q: number; i: number }) {
  const theme = q === 9 ? i : 0;
  const [sky, base, ink] = [
    ["#373047", "#101629", "#ffe0a0"],
    ["#fcf4d9", "#b8d4e4", "#263456"],
    ["#fc7874", "#7425b4", "#fff89f"],
    ["#fff", "#eeeef1", "#202630"],
  ][theme];

  const id = useId();
  const w = 80;
  const wide = q === 10 && i > 0;
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor={base} />
        </linearGradient>
        <clipPath id={id + "clip"}>
          {wide ? (
            <rect width="80" height={i === 2 ? 100 : 61} />
          ) : (
            <circle cx="40" cy="33" r="22" />
          )}
        </clipPath>
      </defs>
      <svg
        x={(100 - w) / 2}
        width={w}
        height="100"
        viewBox="0 0 80 100"
        preserveAspectRatio="none"
      >
        <rect width="80" height="100" fill={`url(#${id})`} />
        {theme !== 3 && (
          <g>
            <path
              d="M0 44L18 24 43 48 64 32 80 47V100H0Z"
              fill={base}
              opacity=".72"
            />
            <path
              d="M0 60V34H14V60M64 60V34H80V60M0 39H80M0 47H80"
              stroke={ink}
              opacity=".5"
            />
          </g>
        )}
        <g clipPath={`url(#${id}clip)`}>
          <rect width="80" height="100" fill="#8c9ab8" />
          <g
            transform={
              wide && i === 2
                ? "translate(-28 -16) scale(1.7)"
                : "translate(0 0)"
            }
          >
            <path d="M12 68Q14 43 40 43T68 68" fill="#263757" />
            <circle cx="40" cy="32" r="12" fill="#efbb91" />
            <path
              d="M27 33Q24 13 42 18Q56 17 53 33L46 25Q40 32 27 33"
              fill="#202039"
            />
          </g>
        </g>
        {!wide && <circle cx="40" cy="33" r="22" stroke={ink} fill="none" />}
        {wide && i === 2 && (
          <rect y="60" width="80" height="40" fill="#0a1533" opacity=".65" />
        )}
        <g fill={ink} textAnchor="middle" fontFamily="Georgia,serif">
          <text x="40" y="72" fontSize="8">
            Happy Birthday
          </text>
          <path d="M21 79H59" stroke={ink} strokeWidth=".6" />
          <text x="40" y="89" fontSize="5">
            9th Batch
          </text>
        </g>
      </svg>
    </svg>
  );
}
