/**
 * Shared TypeScript types for API payloads.
 *
 * These mirror backend Pydantic schemas in `backend/app/schemas.py`, but
 * converted to camelCase and with strings instead of Python's Decimal
 * (backend serializes Decimal as JSON strings for precision).
 */

export type UserRole = "admin" | "viewer";
export type UserStatus = "pending" | "approved" | "rejected";
export type ReturnEntryMode = "percent" | "balance";
export type CapitalChangeType = "addition" | "withdrawal";

/** Money values arrive as strings from the API to preserve Decimal precision. */
export type MoneyStr = string;
/** Percentage as decimal fraction (e.g. "0.0123" for 1.23%). */
export type PctStr = string;

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  startingBalance: MoneyStr;
  joinDate: string;      // ISO date
  commissionRate: PctStr;
  createdAt: string;
  updatedAt: string;
}

export interface DailyReturn {
  date: string;
  grossPlPct: PctStr;
  entryMode: ReturnEntryMode;
  rawBalance: MoneyStr | null;
  enteredBy: string;
}

export interface CapitalChange {
  id: string;
  userId: string;
  date: string;
  amount: MoneyStr;
  type: CapitalChangeType;
  note: string | null;
}

export interface PlannedCapitalChange {
  id: string;
  userId: string;
  date: string;
  amount: MoneyStr;
  type: CapitalChangeType;
  note: string | null;
}

export interface MonthlyFee {
  id: string;
  userId: string;
  year: number;
  month: number;
  autoAmount: MoneyStr;
  autoDeductedOn: string;
  manualAmount: MoneyStr | null;
  manualDeductedOn: string | null;
  carryforwardUsed: MoneyStr;
  carryforwardRemaining: MoneyStr;
}

export interface DayState {
  date: string;
  priorBalance: MoneyStr;
  grossPl: MoneyStr;
  capitalNet: MoneyStr;
  feeDeducted: MoneyStr;
  closingBalance: MoneyStr;
}

export interface DashboardSummary {
  asOf: string;
  currentBalance: MoneyStr;
  deployedCapital: MoneyStr;
  mtdGrossPl: MoneyStr;
  mtdAccruedFee: MoneyStr;
  netBalance: MoneyStr;
  ytdGain: MoneyStr;
  avgDailyGainRate: PctStr;
  projectedYearEndBalance: MoneyStr;
}

// ---------- /dashboard/snapshot composite payload ------------------------
export interface DailyTile {
  label: "Today" | "Yesterday" | "Last day";
  tradingDate: string | null;
  grossPl: MoneyStr;
  grossPct: PctStr;
  netPl: MoneyStr;
  netPct: PctStr;
  avgGrossPctToDate: PctStr | null;
  avgNetPctToDate: PctStr | null;
}

/**
 * Projection figures derived from one specific daily-rate source
 * (lifetime = all history; trailing30 = last 30 non-zero trading days).
 * projectedGrossPl/NetPl is period-scope: month on MonthTile, year on YearTile.
 * yearProjectedGrossPct/NetPct is always year-scope (same number on both tiles
 * for a given rate — tells you "what %/yr does this rate imply for the year").
 */
export interface ProjectionDetail {
  dailyGrossRate: PctStr;
  dailyNetRate: PctStr;
  projectedGrossPl: MoneyStr;
  projectedNetPl: MoneyStr;
  yearProjectedGrossPct: PctStr;
  yearProjectedNetPct: PctStr;
  activeDays: number;
}

export interface MonthTile {
  year: number;
  month: number;
  // Realized (MTD)
  grossPl: MoneyStr;
  grossPct: PctStr;
  netPl: MoneyStr;
  netPct: PctStr;
  // Primary projection = lifetime-rate (backward-compat flat fields).
  avgDailyGrossRate: PctStr;
  avgDailyNetRate: PctStr;
  remainingTradingDays: number;
  totalTradingDays: number;
  projectedGrossPl: MoneyStr;
  projectedNetPl: MoneyStr;
  projectedGrossPct: PctStr;
  projectedNetPct: PctStr;
  projectionLifetime: ProjectionDetail;
  projectionTrailing30: ProjectionDetail | null;
  isClosed: boolean;          // true only on Day-1-of-new-month fallback:
                              // tile shows the just-completed prior month.
}

export interface YearTile {
  year: number;
  // Realized (YTD)
  grossPl: MoneyStr;
  grossPct: PctStr;
  netPl: MoneyStr;
  netPct: PctStr;
  // Primary projection = lifetime-rate (backward-compat flat fields).
  avgDailyGrossRate: PctStr;
  avgDailyNetRate: PctStr;
  remainingTradingDays: number;
  totalTradingDays: number;
  projectedGrossPl: MoneyStr;
  projectedNetPl: MoneyStr;
  projectedGrossPct: PctStr;
  projectedNetPct: PctStr;
  projectedYearEndBalance: MoneyStr;
  projectionLifetime: ProjectionDetail;
  projectionTrailing30: ProjectionDetail | null;
}

export interface DailyBarPoint {
  date: string;
  grossPl: MoneyStr;
  feePortion: MoneyStr;
  netPl: MoneyStr;
  grossPct: PctStr;
  netPct: PctStr;
}

export interface AnnualBarPoint {
  month: number;
  grossPl: MoneyStr;
  feePortion: MoneyStr;
  netPl: MoneyStr;
  grossPct: PctStr;
  netPct: PctStr;
}

export interface BalancePoint {
  date: string;
  closingBalance: MoneyStr;
  deployedCapital: MoneyStr;
}

export interface CapitalChangePoint {
  date: string;
  amount: MoneyStr;
  type: "addition" | "withdrawal";
}

export interface MonthTradingDaysPoint {
  month: number;
  tradingDays: number;
}

export interface AnnualProjectionTileData {
  startingBalance: MoneyStr;
  currentBalance: MoneyStr;
  projectedYearEndBalance: MoneyStr;
  projectedGrossPl: MoneyStr;
  projectedNetPl: MoneyStr;
  projectedGrossPct: PctStr;
  projectedNetPct: PctStr;
}

export interface DashboardSnapshot {
  asOf: string;
  currentBalance: MoneyStr;
  deployedCapital: MoneyStr;
  yesterday: DailyTile;
  month: MonthTile;
  year: YearTile;
  annualProjection: AnnualProjectionTileData;
  plannedChanges: PlannedCapitalChange[];
  monthlyBars: DailyBarPoint[];
  monthlyAvgGrossPl: MoneyStr;
  monthlyAvgNetPl: MoneyStr;
  annualBars: AnnualBarPoint[];
  annualAvgGrossPl: MoneyStr;
  annualAvgNetPl: MoneyStr;
  allTimeAvgGrossPl: MoneyStr;
  allTimeAvgNetPl: MoneyStr;
  balanceSeries: BalancePoint[];
  capitalChanges: CapitalChangePoint[];
  monthlyTradingDays: MonthTradingDaysPoint[];
}
