import type { StaffCustomer } from "../types/staffCustomer";
import type { StaffAccount } from "../types/staffAccount";
import { formatMoney } from "../../../shared/utils/format";
import "./BranchActivitySummary.css";

type BranchActivitySummaryProps = {
  customers: StaffCustomer[];
  accounts: StaffAccount[];
  staffCount?: number;
};

export default function BranchActivitySummary({
  customers,
  accounts,
  staffCount,
}: BranchActivitySummaryProps) {
  const balancesByCurrency = accounts.reduce<Record<string, number>>(
    (totals, account) => {
      totals[account.currency] =
        (totals[account.currency] ?? 0) + account.balance;
      return totals;
    },
    {},
  );

  return (
    <section className="branch-summary" aria-label="Branch activity summary">
      <article className="branch-summary-card panel">
        <span className="kpi-icon kpi-teal" aria-hidden="true">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="9" cy="7" r="3" />
            <path d="M3 21v-3a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v3M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5v2" />
          </svg>
        </span>
        <span className="kpi-label">Customers</span>
        <strong className="kpi-value tabular">{customers.length}</strong>
        <span className="kpi-note">Active branch records</span>
      </article>

      <article className="branch-summary-card panel">
        <span className="kpi-icon kpi-violet" aria-hidden="true">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 9h18L12 3 3 9Zm0 12h18M5 17h14M7 10v7m5-7v7m5-7v7" />
          </svg>
        </span>
        <span className="kpi-label">Accounts</span>
        <strong className="kpi-value tabular">{accounts.length}</strong>
        <span className="kpi-note">Across all customers</span>
      </article>

      {staffCount !== undefined && (
        <article className="branch-summary-card panel">
          <span className="kpi-icon kpi-blue" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-10 2 2 4-4" />
            </svg>
          </span>
          <span className="kpi-label">Staff members</span>
          <strong className="kpi-value tabular">{staffCount}</strong>
          <span className="kpi-note">Registered staff &amp; admins</span>
        </article>
      )}

      {Object.entries(balancesByCurrency).map(([currency, amount]) => (
        <article className="branch-summary-card panel" key={currency}>
          <span className="kpi-icon kpi-blue" aria-hidden="true">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="5" width="18" height="15" rx="2" />
              <path d="M21 10h-6v5h6m-4-2.5h.01M4 5l13-3v3" />
            </svg>
          </span>
          <span className="kpi-label">Total balances · {currency}</span>
          <strong className="kpi-value tabular">
            {formatMoney(amount, currency)}
          </strong>
          <span className="kpi-note">Combined {currency} deposits</span>
        </article>
      ))}
    </section>
  );
}
