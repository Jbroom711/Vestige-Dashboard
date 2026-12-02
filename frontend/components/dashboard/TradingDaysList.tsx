import { monthName } from "@/lib/format";
import type { MonthTradingDaysPoint } from "@/lib/types";

/**
 * Compact Jan–Dec list of NYSE trading days per month for the current year.
 * Rendered as a responsive grid (2 cols mobile → 4 cols desktop) so the
 * whole year fits in a few short rows at the bottom of the dashboard.
 */
export default function TradingDaysList({
  rows,
  year,
}: {
  rows: MonthTradingDaysPoint[];
  year: number;
}) {
  const total = rows.reduce((acc, r) => acc + r.tradingDays, 0);
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <header className="mb-3 flex items-baseline justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {year} trading days
        </h2>
        <span className="text-xs tabular-nums text-zinc-400">{total} total</span>
      </header>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-3 lg:grid-cols-4">
        {rows.map((r) => (
          <li
            key={r.month}
            className="flex items-baseline justify-between border-b border-zinc-100 py-1 tabular-nums text-zinc-600 dark:border-zinc-800 dark:text-zinc-300"
          >
            <span>{monthName(r.month)}</span>
            <span className="font-medium text-zinc-800 dark:text-zinc-100">
              {r.tradingDays}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
