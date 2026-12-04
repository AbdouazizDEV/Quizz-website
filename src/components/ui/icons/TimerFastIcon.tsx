import type { SVGProps } from 'react';

/** andrsrxn:timer-fast — icône Express (entraînement rapide). */
export function TimerFastIcon({
  height = '1em',
  width,
  className,
  ...props
}: SVGProps<SVGSVGElement>) {
  const size = width ?? height;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={height}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden={props['aria-hidden'] ?? true}
      {...props}
    >
      <path d="M0 0h24v24H0z" fill="none" />
      <g fill="none">
        <circle className="timer-fast-glow" cx="12" cy="13.4" r="8.82" fill="currentColor" opacity=".2" />
        <path
          className="timer-fast-stroke"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          d="M12 22.22a8.82 8.82 0 1 0-8.82-8.82M16.74 1.79H7.26m8.28 7.86l-4.13 4.13m-4.66 3.2H1.54m7.52 3.15h-5.2"
        />
      </g>
    </svg>
  );
}
