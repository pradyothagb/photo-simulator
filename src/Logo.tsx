import { useId } from "react";

/** Aperture logo. Drawn with currentColor so it follows the colour mode. */
export default function Logo({ size = 24, title }: { size?: number; title?: string }) {
  const id = useId().replace(/:/g, "");
  const band = `band-${id}`;
  const blade = `blade-${id}`;
  return (
    <svg
      viewBox="-58.94 -58.94 117.87 117.87"
      width={size}
      height={size}
      style={{ flexShrink: 0 }}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <clipPath id={band}>
          <path
            clipRule="evenodd"
            d="M54.73 0A54.73 54.73 0 1 0 -54.73 0A54.73 54.73 0 1 0 54.73 0ZM40.92 0A40.92 40.92 0 1 1 -40.92 0A40.92 40.92 0 1 1 40.92 0Z"
          />
        </clipPath>
        <path id={blade} d="M68.31 -38.94A64.83 64.83 0 0 1 -34.77 24.14" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle r="56.33" strokeWidth="4.20" />
        <circle r="37.78" strokeWidth="7.27" />
        <g clipPath={`url(#${band})`} strokeWidth="4.18">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <use key={a} href={`#${blade}`} transform={`rotate(${a})`} />
          ))}
        </g>
      </g>
    </svg>
  );
}
