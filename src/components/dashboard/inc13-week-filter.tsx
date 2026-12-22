"use client";

import { CALENDAR_WEEKS } from "@/lib/inc13/calendar";

export function Inc13WeekFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (weekEnding: string) => void;
}) {
  const selected = CALENDAR_WEEKS.find((week) => week.weekEnding === value);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-[var(--color-navy)]">
        Week
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="mt-1 block h-11 w-full rounded-lg border border-[var(--color-curie-border)] bg-white px-2 text-sm font-normal md:max-w-md"
        >
          <option value="all">All weeks</option>
          {CALENDAR_WEEKS.map((week) => (
            <option key={week.weekEnding} value={week.weekEnding}>
              {week.label}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm text-[var(--color-curie-muted)]">
        A week is Monday, Thursday, and Saturday. The week ends on Saturday.
      </p>
      {selected ? (
        <ul className="text-sm text-[var(--color-navy)]">
          {selected.sessions.map((session) => (
            <li key={session.column}>{session.label}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
