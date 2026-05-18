/**
 * VelocityIllustration — monochrome SVG. A horizontal axis with tick
 * marks, a rising trail of dots connected by a path, a leading marker,
 * and a pulse ring expanding outward from the leader on a loop.
 * Animation lives in globals.css (.velocity-ring).
 */
export function VelocityIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 120"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Horizontal axis */}
      <line
        x1="10" y1="95" x2="190" y2="95"
        stroke="#1a1a1a"
        strokeOpacity="0.18"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* Axis tick marks */}
      <g stroke="#1a1a1a" strokeOpacity="0.22" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <line x1="40"  y1="95" x2="40"  y2="99" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="70"  y1="95" x2="70"  y2="99" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="100" y1="95" x2="100" y2="99" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="130" y1="95" x2="130" y2="99" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="160" y1="95" x2="160" y2="99" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Trail dots with rising opacity */}
      <circle cx="20"  cy="85" r="1.5" fill="#1a1a1a" opacity="0.2"  />
      <circle cx="40"  cy="82" r="1.5" fill="#1a1a1a" opacity="0.3"  />
      <circle cx="60"  cy="76" r="1.5" fill="#1a1a1a" opacity="0.4"  />
      <circle cx="80"  cy="68" r="1.5" fill="#1a1a1a" opacity="0.5"  />
      <circle cx="100" cy="58" r="1.5" fill="#1a1a1a" opacity="0.65" />
      <circle cx="120" cy="48" r="1.5" fill="#1a1a1a" opacity="0.85" />

      {/* Connecting line through trail */}
      <path
        d="M 20,85 L 40,82 L 60,76 L 80,68 L 100,58 L 120,48 L 145,36"
        fill="none"
        stroke="#1a1a1a"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* Pulse ring around leader — animated */}
      <circle
        className="velocity-ring"
        cx="145" cy="36" r="4"
        fill="none"
        stroke="#1a1a1a"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />

      {/* Leading marker */}
      <circle cx="145" cy="36" r="4" fill="#1a1a1a" />

      {/* Forward arrow */}
      <line
        x1="153" y1="36" x2="172" y2="36"
        stroke="#1a1a1a"
        strokeOpacity="0.3"
        strokeWidth="1"
        strokeDasharray="2 2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M 169,32 L 174,36 L 169,40"
        fill="none"
        stroke="#1a1a1a"
        strokeOpacity="0.3"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
