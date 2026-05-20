/**
 * SignalIllustration — monochrome SVG. A bounded "screen" with tick marks,
 * a faded background trace, the main waveform, an animated scanner line
 * that sweeps left to right, and a gently pulsing leading-edge dot.
 *
 * Colors use `currentColor` so the parent controls the ink. In light
 * mode the parent sets text to near-black; in dark mode it sets text
 * to white. Animations live in globals.css.
 */
export function SignalIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 120"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        x="10" y="20" width="180" height="80" rx="2"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.12"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />

      <g stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <line x1="40"  y1="20" x2="40"  y2="24" />
        <line x1="70"  y1="20" x2="70"  y2="24" />
        <line x1="100" y1="20" x2="100" y2="24" />
        <line x1="130" y1="20" x2="130" y2="24" />
        <line x1="160" y1="20" x2="160" y2="24" />
      </g>

      <g stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <line x1="10" y1="45" x2="190" y2="45" />
        <line x1="10" y1="60" x2="190" y2="60" />
        <line x1="10" y1="75" x2="190" y2="75" />
      </g>

      <path
        d="M 10,68 C 25,55 40,72 55,62 S 85,52 100,65 S 130,75 145,55 S 175,48 190,60"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      <path
        d="M 10,72 C 25,48 45,68 60,55 S 90,82 105,50 S 135,68 150,42 S 175,62 190,55"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      <line
        className="signal-scanner"
        x1="10" y1="22" x2="10" y2="98"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeDasharray="2 3"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      <circle className="signal-pulse" cx="190" cy="55" r="3" fill="currentColor" />
    </svg>
  )
}
