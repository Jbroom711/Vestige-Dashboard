import { formatMoney, formatPercent, formatSignedPercent } from "@/lib/format";
import type { ProjectionDetail, YearTile } from "@/lib/types";

const BAR_HEIGHT_PX = 280;

/**
 * Yearly tile. Bar = projected full-year gross. Right side is a single
 * narrow column with YTD ($) and Full Est. ($) stacked vertically, colored
 * to match the header labels ("YTD" black/bold, "Full (E)" grey/bold).
 */
export default function YearlyBarTile({ data }: { data: YearTile }) {
  const projGross = Number(data.projectedGrossPl);
  const projNet = Number(data.projectedNetPl);
  const projGrossPct = Number(data.projectedGrossPct);
  const projNetPct = Number(data.projectedNetPct);
  const positive = projGross > 0;

  return (
    <div className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <header className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-3xl font-bold text-zinc-800 dark:text-zinc-100 lg:text-2xl">
          {data.year}
        </h2>
        <p className="text-sm text-zinc-500">
          {data.totalTradingDays - data.remainingTradingDays} of {data.totalTradingDays} trading days
        </p>
      </header>

      <div className="mt-auto flex items-end justify-start gap-[11px] sm:justify-center">
        <div className="relative ml-4 shrink-0 sm:ml-0" style={{ height: BAR_HEIGHT_PX, width: 130 }}>
          <div
            className="absolute bottom-0 left-0 flex w-full flex-col overflow-hidden rounded-lg shadow-inner"
            style={{ height: BAR_HEIGHT_PX }}
          >
            {positive ? (
              <>
                <div className="flex flex-[2] flex-col items-center justify-start bg-emerald-300 pt-2 dark:bg-emerald-400">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-[#666666]">
                    Gross
                  </span>
                  <span className="text-[28px] font-bold tabular-nums text-[#666666]">
                    {formatSignedPercent(projGrossPct, 1)}
                  </span>
                </div>
                <div className="flex flex-[3] flex-col items-center justify-start bg-emerald-700 pt-2 dark:bg-emerald-600">
                  <span className="text-[11px] font-medium uppercase tracking-wide text-white/80">
                    Net
                  </span>
                  <span className="text-[28px] font-bold tabular-nums text-white">
                    {formatSignedPercent(projNetPct, 1)}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-start bg-zinc-200 pt-2 dark:bg-zinc-700">
                <span className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                  No projection
                </span>
                <span className="text-2xl font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">
                  —
                </span>
              </div>
            )}
          </div>
        </div>

        <DollarColumn data={data} />
      </div>
    </div>
  );
}

function DollarColumn({ data }: { data: YearTile }) {
  return (
    <div className="flex flex-col" style={{ height: BAR_HEIGHT_PX }}>
      <DollarPair
        flex={2}
        ytd={Number(data.grossPl)}
        lifetime={data.projectionLifetime}
        trailing30={data.projectionTrailing30}
        tone="gross"
      />
      <DollarPair
        flex={3}
        ytd={Number(data.netPl)}
        lifetime={data.projectionLifetime}
        trailing30={data.projectionTrailing30}
        tone="net"
      />
    </div>
  );
}

function DollarPair({
  flex,
  ytd,
  lifetime,
  trailing30,
  tone,
}: {
  flex: number;
  ytd: number;
  lifetime: ProjectionDetail;
  trailing30: ProjectionDetail | null;
  tone: "gross" | "net";
}) {
  const color = tone === "gross" ? "text-[#666666]" : "text-[#015c40]";
  const lifetimeFull =
    tone === "gross" ? Number(lifetime.projectedGrossPl) : Number(lifetime.projectedNetPl);
  const t30Full = trailing30
    ? tone === "gross"
      ? Number(trailing30.projectedGrossPl)
      : Number(trailing30.projectedNetPl)
    : null;
  return (
    <div className="flex flex-col items-start justify-start pt-2" style={{ flex }}>
      {/* Spacer mirrors the in-bar "Gross"/"Net" label baseline. */}
      <span className="invisible text-[11px] font-medium uppercase tracking-wide">
        .
      </span>

      {/* Line 1 — YTD realized */}
      <span className={`whitespace-nowrap text-xl font-bold tabular-nums ${color}`}>
        {formatMoney(ytd)} <span className="text-xs font-semibold uppercase">YTD</span>
      </span>

      {/* Line 2 — Lifetime projected E */}
      <ProjRow
        amount={lifetimeFull}
        labelPrefix={`LTD (t${lifetime.activeDays})`}
        detail={lifetime}
        tone={tone}
        color={color}
      />
      {/* Line 3 — Trailing-30 projected E (when we have ≥30 days of history) */}
      {trailing30 && t30Full !== null ? (
        <ProjRow
          amount={t30Full}
          labelPrefix="t30"
          detail={trailing30}
          tone={tone}
          color={color}
        />
      ) : null}
    </div>
  );
}

function ProjRow({
  amount,
  labelPrefix,
  detail,
  tone,
  color,
}: {
  amount: number;
  labelPrefix: string;
  detail: ProjectionDetail;
  tone: "gross" | "net";
  color: string;
}) {
  const pctYr =
    tone === "gross" ? detail.yearProjectedGrossPct : detail.yearProjectedNetPct;
  const pctDay = tone === "gross" ? detail.dailyGrossRate : detail.dailyNetRate;
  return (
    <div className="mt-1 flex flex-col items-start leading-tight">
      <span className={`whitespace-nowrap text-xl font-bold tabular-nums ${color}`}>
        {formatMoney(amount)} <span className="text-xs font-bold">E</span>
      </span>
      <span className="whitespace-nowrap text-[10px] font-normal tabular-nums text-zinc-400 dark:text-zinc-500">
        {labelPrefix} {formatPercent(pctYr, 1)}/yr · {formatPercent(pctDay, 3)}/day
      </span>
    </div>
  );
}
