import type { Account } from "../types/account";
import { formatMoney } from "../../../shared/utils/format";

type AccountCardProps = {
  account: Account;
  onViewTransactions: (accountId: number) => void;
};

export default function AccountCard({
  account,
  onViewTransactions,
}: AccountCardProps) {
  const formattedBalance = formatMoney(account.balance, account.currency);

  const isPositive = account.status.toUpperCase() === "ACTIVE";

  return (
    <article className="account-card panel">
      <div className="account-card-top">
        <span className="account-icon" aria-hidden="true">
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
        <span className={`status-pill ${isPositive ? "positive" : ""}`}>
          {account.status}
        </span>
      </div>

      <h2 className="account-type display-heading">{account.accountType}</h2>
      <p className="account-number">
        Account ending in •••• {account.accountNumber.slice(-4)}
      </p>

      <strong className="account-balance tabular">{formattedBalance}</strong>
      <p className="account-balance-label">Available balance</p>

      <div className="account-card-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onViewTransactions(account.id)}
        >
          View transactions
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 12h15m-6-6 6 6-6 6" />
          </svg>
        </button>
      </div>
    </article>
  );
}
