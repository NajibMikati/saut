/**
 * AgentsIllustration — monochrome SVG. Four agent "modules" connected to a
 * shared horizontal bus, with a single data packet flowing left → right
 * along the bus on a loop. Animation lives in globals.css (.agents-packet).
 */
export function AgentsIllustration({ className }: { className?: string }) {
  const modules = [34, 82, 130, 178] // x-centers
  return (
    <svg
      viewBox="0 0 200 120"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {modules.map(cx => (
        <g key={cx}>
          {/* Tick marks above module */}
          <g stroke="#1a1a1a" strokeOpacity="0.3" strokeWidth="1" vectorEffect="non-scaling-stroke">
            <line x1={cx - 5} y1="28" x2={cx - 5} y2="31" strokeLinecap="round" strokeLinejoin="round" />
            <line x1={cx}     y1="28" x2={cx}     y2="31" strokeLinecap="round" strokeLinejoin="round" />
            <line x1={cx + 5} y1="28" x2={cx + 5} y2="31" strokeLinecap="round" strokeLinejoin="round" />
          </g>

          {/* Module body */}
          <rect
            x={cx - 14} y="35" width="28" height="28" rx="2"
            fill="none"
            stroke="#1a1a1a"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />

          {/* Inner indicator */}
          <circle cx={cx} cy="49" r="2.5" fill="#1a1a1a" />

          {/* Dashed connector to bus */}
          <line
            x1={cx} y1="63" x2={cx} y2="80"
            stroke="#1a1a1a"
            strokeOpacity="0.25"
            strokeWidth="1"
            strokeDasharray="1 2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ))}

      {/* Horizontal bus */}
      <line
        x1="20" y1="80" x2="192" y2="80"
        stroke="#1a1a1a"
        strokeOpacity="0.25"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* Bus endcaps */}
      <line
        x1="20" y1="76" x2="20" y2="84"
        stroke="#1a1a1a"
        strokeOpacity="0.25"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1="192" y1="76" x2="192" y2="84"
        stroke="#1a1a1a"
        strokeOpacity="0.25"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />

      {/* Animated data packet */}
      <rect className="agents-packet" x="0" y="76" width="6" height="8" rx="1" fill="#1a1a1a" />
    </svg>
  )
}
