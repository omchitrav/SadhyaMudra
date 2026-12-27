import { useState } from "react";
import type { Account } from "../types/account";
import { formatMoney } from "../../../shared/utils/format";
import "./DashboardSummary.css";

type DashboardSummaryProps = {
  accounts: Account[];
};

export default function DashboardSummary({
  accounts,
}: DashboardSummaryProps) {
  const [showBalances, setShowBalances] = useState(true);

  const totalsByCurrency = accounts.reduce<Record<string, number>>(
    (totals, account) => {
      totals[account.currency] =
        (totals[account.currency] ?? 0) + account.balance;
      return totals;
    },
    {},
  );

  const entries = Object.entries(totalsByCurrency);

  return (
    <section
      className="dashboard-summary hero-banner"
      aria-label="Account summary"
    >
      <div className="hero-summary-head">
        <span className="hero-pill">
          <span aria-hidden="true" />
          PERSONAL BANKING
        </span>

        <button
          type="button"
          className="hero-toggle"
          aria-label={showBalances ? "Hide balances" : "Show balances"}
          onClick={() => setShowBalances((visible) => !visible)}
        >
          {showBalances ? (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
          ) : (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m3 3 18 18M10 6.2c.6-.1 1.3-.2 2-.2 6.5 0 10 6 10 6a18 18 0 0 1-3 3.3m-3.2 2a11 11 0 0 1-3.8.7C5.5 18 2 12 2 12a18 18 0 0 1 4-4" />
            </svg>
          )}
          <span>{showBalances ? "Hide" : "Show"}</span>
        </button>
      </div>

      <div className="hero-summary-grid">
        {entries.map(([currency, amount]) => (
          <article className="hero-metric" key={currency}>
            <span className="hero-metric-label">
              Total available balance · {currency}
            </span>
            <strong className="hero-metric-value tabular">
              {showBalances ? formatMoney(amount, currency) : "••••••"}
            </strong>
            <span className="hero-metric-note">
              Across your {currency} accounts
            </span>
          </article>
        ))}

        <article className="hero-metric hero-count">
          <span className="hero-metric-label">Total accounts</span>
          <strong className="hero-metric-value tabular">
            {accounts.length}
          </strong>
          <span className="hero-metric-note">
            Active account{accounts.length === 1 ? "" : "s"} linked
          </span>
        </article>
      </div>
    </section>
  );
}
