"use client";

import { CALENDAR_WEEKS } from "@/lib/inc13/calendar";

export function Inc13WeekEndingSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (weekEnding: string) => void;
}) {
  return (
    <label className="block text-sm font-semibold text-[var(--color-navy)]" htmlFor={id}>
      Reporting week ending
      <select
        id={id}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 block h-11 w-full rounded-lg border border-[var(--color-curie-border)] bg-white px-2 text-sm font-normal"
      >
        <option value="">Choose the Saturday that ends the week</option>
        {CALENDAR_WEEKS.map((week) => (
          <option key={week.weekEnding} value={week.weekEnding}>
            {week.label}
          </option>
        ))}
      </select>
      <span className="mt-1 block text-[12px] font-normal text-[var(--color-curie-muted)]">
        Monday, Thursday, and Saturday count as one week.
      </span>
    </label>
  );
}
