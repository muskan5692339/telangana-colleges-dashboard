import type { WeeklyCollege } from "@/lib/inc13/types";

export function Inc13WeeklyChart({ weeks }: { weeks: WeeklyCollege[] }) {
  const width = 560;
  const height = 180;
  const padX = 28;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const points = weeks.map((week, index) => {
    const x = padX + (weeks.length === 1 ? innerW / 2 : (index / (weeks.length - 1)) * innerW);
    const y = padY + innerH - (Math.max(0, Math.min(100, week.attendancePct)) / 100) * innerH;
    return { x, y, week };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Weekly attendance percentage"
      className="h-44 w-full"
    >
      <line x1={padX} y1={padY} x2={padX} y2={height - padY} stroke="#d5dde6" />
      <line
        x1={padX}
        y1={height - padY}
        x2={width - padX}
        y2={height - padY}
        stroke="#d5dde6"
      />
      <polyline fill="none" stroke="#2C4869" strokeWidth="2.5" points={line} />
      {points.map((point) => (
        <g key={point.week.week}>
          <circle cx={point.x} cy={point.y} r="3.5" fill="#69AB4A" />
          <text
            x={point.x}
            y={height - 4}
            textAnchor="middle"
            fontSize="10"
            fill="#5c6b7a"
          >
            {point.week.week.replace("WK", "")}
          </text>
        </g>
      ))}
    </svg>
  );
}
