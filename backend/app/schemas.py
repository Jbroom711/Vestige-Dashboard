"""Pydantic schemas for API request/response bodies.

Keep these separate from any DB/ORM representation. Money uses Decimal;
dates use date. camelCase conversion happens on the frontend side — API
uses snake_case consistently.
"""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Profile
# ---------------------------------------------------------------------------
UserRole = Literal["admin", "viewer"]
UserStatus = Literal["pending", "approved", "rejected"]


class ProfileOut(ORMModel):
    id: UUID
    email: str
    role: UserRole
    status: UserStatus
    starting_balance: Decimal
    join_date: date
    commission_rate: Decimal
    created_at: datetime
    updated_at: datetime


class ProfileUpdateSelf(BaseModel):
    starting_balance: Decimal | None = None
    join_date: date | None = None


class ProfileApprove(BaseModel):
    status: UserStatus
    role: UserRole | None = None


# ---------------------------------------------------------------------------
# Daily returns (admin-authored, shared)
# ---------------------------------------------------------------------------
ReturnEntryMode = Literal["percent", "balance"]


class DailyReturnOut(ORMModel):
    date: date
    gross_pl_pct: Decimal
    entry_mode: ReturnEntryMode
    raw_balance: Decimal | None
    entered_by: UUID


class DailyReturnCreate(BaseModel):
    """One of gross_pl_pct (percent mode) OR raw_balance (balance mode) is
    required. Backend validates."""
    date: date
    entry_mode: ReturnEntryMode
    gross_pl_pct: Decimal | None = None
    raw_balance: Decimal | None = None


# ---------------------------------------------------------------------------
# Capital changes
# ---------------------------------------------------------------------------
CapitalChangeType = Literal["addition", "withdrawal"]


class CapitalChangeOut(ORMModel):
    id: UUID
    user_id: UUID
    date: date
    amount: Decimal
    type: CapitalChangeType
    note: str | None


class CapitalChangeCreate(BaseModel):
    date: date
    amount: Decimal = Field(gt=0)
    type: CapitalChangeType
    note: str | None = None


# Planned capital changes (future events for projection)
class PlannedCapitalChangeOut(ORMModel):
    id: UUID
    user_id: UUID
    date: date
    amount: Decimal
    type: CapitalChangeType
    note: str | None


class PlannedCapitalChangeCreate(BaseModel):
    date: date
    amount: Decimal = Field(gt=0)
    type: CapitalChangeType
    note: str | None = None


# ---------------------------------------------------------------------------
# Monthly fees
# ---------------------------------------------------------------------------
class MonthlyFeeOut(ORMModel):
    id: UUID
    user_id: UUID
    year: int
    month: int
    auto_amount: Decimal
    auto_deducted_on: date
    manual_amount: Decimal | None
    manual_deducted_on: date | None
    carryforward_used: Decimal
    carryforward_remaining: Decimal


class MonthlyFeeOverride(BaseModel):
    """Clients send either field null to clear a prior override."""
    manual_amount: Decimal | None = None
    manual_deducted_on: date | None = None


# ---------------------------------------------------------------------------
# Dashboard (computed)
# ---------------------------------------------------------------------------
class DayStateOut(BaseModel):
    date: date
    prior_balance: Decimal
    gross_pl: Decimal
    capital_net: Decimal
    fee_deducted: Decimal
    closing_balance: Decimal


class DashboardSummary(BaseModel):
    as_of: date
    current_balance: Decimal
    deployed_capital: Decimal
    mtd_gross_pl: Decimal
    mtd_accrued_fee: Decimal
    net_balance: Decimal                     # current - accrued
    ytd_gain: Decimal
    avg_daily_gain_rate: Decimal
    projected_year_end_balance: Decimal


# ---------------------------------------------------------------------------
# /dashboard/snapshot — composite payload for the dashboard view
# ---------------------------------------------------------------------------
class DailyTile(BaseModel):
    """Yesterday (or last trading day) summary."""
    label: str                                # "Today", "Yesterday", or "Last day"
    trading_date: date | None                 # None if no history yet
    gross_pl: Decimal
    gross_pct: Decimal
    net_pl: Decimal                           # daily net = gross * 0.6 on wins, gross on losses
    net_pct: Decimal
    avg_gross_pct_to_date: Decimal | None     # null when fewer than 3 prior days
    avg_net_pct_to_date: Decimal | None


class ProjectionDetail(BaseModel):
    """Projection figures derived from one specific daily-rate source.

    Both Monthly and Yearly tiles expose two of these side-by-side:
      - lifetime: geo-mean of ALL non-zero trading days ever.
      - trailing30: geo-mean of the last 30 non-zero trading days (None when
        history has fewer than 30 non-zero days).

    projected_gross_pl / projected_net_pl are the period-scope projection:
    month-scope on MonthTile, year-scope on YearTile. Same walk function
    (project_year_with_plans), capped at month-end for Monthly — so
    Monthly's December projection equals the December slice of Yearly's.

    year_projected_*_pct is always year-scope (Option B): full-year
    projected % = (YTD realized + remainder projected with this rate) /
    year-start balance. Same number on both tiles for a given rate — it
    tells you "what pace does this daily rate imply for the full year."
    """
    daily_gross_rate: Decimal
    daily_net_rate: Decimal
    projected_gross_pl: Decimal
    projected_net_pl: Decimal
    year_projected_gross_pct: Decimal
    year_projected_net_pct: Decimal
    active_days: int  # number of non-zero trading days the rate is based on


class MonthTile(BaseModel):
    """Month-to-date aggregate plus full-month projection.

    projected_*_pl ($) use the lifetime daily rate compounded over remaining
    NYSE days × active_rate, fee at month-end. Same walk as YearTile.
    projection_lifetime + projection_trailing30 expose both rate views.
    """
    year: int
    month: int
    # Realized (MTD)
    gross_pl: Decimal
    gross_pct: Decimal                        # vs balance at start of month
    net_pl: Decimal
    net_pct: Decimal
    # Primary projection (lifetime-rate based — kept for backward compat)
    avg_daily_gross_rate: Decimal             # lifetime geo-mean daily gross %
    avg_daily_net_rate: Decimal               # lifetime geo-mean daily net %
    remaining_trading_days: int               # NYSE days from today to month-end
    total_trading_days: int                   # NYSE days in this month (full)
    projected_gross_pl: Decimal               # = projection_lifetime.projected_gross_pl
    projected_net_pl: Decimal                 # = projection_lifetime.projected_net_pl
    projected_gross_pct: Decimal              # = projection_lifetime.year_projected_gross_pct (Option B)
    projected_net_pct: Decimal                # = projection_lifetime.year_projected_net_pct
    # Side-by-side detail
    projection_lifetime: ProjectionDetail
    projection_trailing30: ProjectionDetail | None
    is_closed: bool = False                   # True when tile shows a fully-elapsed
                                              # prior month (Day-1-of-new-month
                                              # fallback). Frontend uses this to
                                              # drop the "E" suffix + MTD line and
                                              # label the top figure "Actual".


class YearTile(BaseModel):
    """Year-to-date aggregate plus full-year projection (monthly-fee model).

    Uses lifetime daily rate as the primary input to project_year_with_plans,
    compounded month-by-month with 40% fee at each month-end and active_rate
    scaling of NYSE days.
    """
    year: int
    # Realized (YTD)
    gross_pl: Decimal
    gross_pct: Decimal                        # vs balance at start of year
    net_pl: Decimal
    net_pct: Decimal
    # Primary projection (lifetime-rate based — kept for backward compat)
    avg_daily_gross_rate: Decimal             # lifetime geo-mean daily gross %
    avg_daily_net_rate: Decimal               # lifetime geo-mean daily net %
    remaining_trading_days: int               # NYSE days from today to Dec 31
    total_trading_days: int                   # NYSE days in this year
    projected_gross_pl: Decimal               # = projection_lifetime.projected_gross_pl
    projected_net_pl: Decimal                 # = projection_lifetime.projected_net_pl
    projected_gross_pct: Decimal              # = projection_lifetime.year_projected_gross_pct (Option B)
    projected_net_pct: Decimal                # = projection_lifetime.year_projected_net_pct
    projected_year_end_balance: Decimal       # kept for reference
    # Side-by-side detail
    projection_lifetime: ProjectionDetail
    projection_trailing30: ProjectionDetail | None


class DailyBarPoint(BaseModel):
    """One bar in the month-of-day chart. For trading days that haven't
    elapsed yet, all fields are 0 (rendered as no-bar but the x-axis
    tick is still drawn)."""
    date: date
    gross_pl: Decimal
    fee_portion: Decimal                      # gross - net (0 on losing days)
    net_pl: Decimal
    gross_pct: Decimal                        # gross_pl / prior_balance
    net_pct: Decimal                          # net_pl / prior_balance


class AnnualBarPoint(BaseModel):
    """One bar in the year-by-month chart. For months that haven't started
    yet, all fields are 0."""
    month: int                                # 1-12
    gross_pl: Decimal
    fee_portion: Decimal
    net_pl: Decimal
    gross_pct: Decimal                        # month_gross / balance_at_month_start
    net_pct: Decimal                          # month_net / balance_at_month_start


class BalancePoint(BaseModel):
    date: date
    closing_balance: Decimal
    deployed_capital: Decimal


class CapitalChangePoint(BaseModel):
    """Capital deposit or withdrawal annotation for the Overview chart."""
    date: date
    amount: Decimal
    type: Literal["addition", "withdrawal"]


class MonthTradingDaysPoint(BaseModel):
    """NYSE trading-day count for one calendar month (Jan-Dec) of a year."""
    month: int                                # 1-12
    trading_days: int


class AnnualProjectionTile(BaseModel):
    """Year-end projection that incorporates the user's planned future
    deposits/withdrawals. When the user has no plans, this equals the
    Yearly tile's Full Est. Same monthly-fee compounding model, but the
    walk applies each planned capital change on its date so subsequent
    days compound on the adjusted balance."""
    starting_balance: Decimal                 # user's profile starting_balance
    current_balance: Decimal                  # latest closing balance
    projected_year_end_balance: Decimal
    projected_gross_pl: Decimal               # full-year gross $ (incl. plans' compounding contribution)
    projected_net_pl: Decimal                 # full-year net $ (after monthly fees)
    projected_gross_pct: Decimal              # gross / current_balance (so "% from today")
    projected_net_pct: Decimal


class DashboardSnapshot(BaseModel):
    as_of: date
    current_balance: Decimal
    deployed_capital: Decimal
    yesterday: DailyTile
    month: MonthTile
    year: YearTile
    annual_projection: AnnualProjectionTile
    planned_changes: list[PlannedCapitalChangeOut]  # so the Annual tile can render the form
    monthly_bars: list[DailyBarPoint]         # current-month days, padded with zeros for non-elapsed trading days
    monthly_avg_gross_pl: Decimal             # for the bar-chart trendline ($ avg) — elapsed days only
    monthly_avg_net_pl: Decimal
    annual_bars: list[AnnualBarPoint]         # 12 entries (Jan-Dec); zeros for non-elapsed months
    annual_avg_gross_pl: Decimal              # avg monthly gross across elapsed months
    annual_avg_net_pl: Decimal
    all_time_avg_gross_pl: Decimal            # for the daily-tile reference line
    all_time_avg_net_pl: Decimal
    balance_series: list[BalancePoint]        # all-time, oldest first
    capital_changes: list[CapitalChangePoint] # historical deposits/withdrawals, oldest first
    monthly_trading_days: list[MonthTradingDaysPoint]  # Jan-Dec of as_of's year
