import type { Account } from "../types/account";
import AccountCard from "../components/AccountCard";
import DashboardSummary from "../components/DashboardSummary";
import MoneyMovementCard from "../components/MoneyMovementCard";
import "./AccountsScreen.css";

type AccountsScreenProps = {
  accounts: Account[];
  onViewTransactions: (accountId: number) => void;
  onAccountsChanged: () => Promise<void>;
  onUnauthorized: () => void;
};

export default function AccountsScreen({
  accounts,
  onViewTransactions,
  onAccountsChanged,
  onUnauthorized,
}: AccountsScreenProps) {
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <section className="accounts">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{today}</p>
          <h1 className="display-heading">Your accounts</h1>
        </div>
        <span className="accounts-count">
          {accounts.length} account{accounts.length === 1 ? "" : "s"}
        </span>
      </div>

      {accounts.length === 0 ? (
        <div className="panel accounts-empty">
          <p>No accounts are available yet.</p>
        </div>
      ) : (
        <>
          <DashboardSummary accounts={accounts} />

          <div className="account-grid">
            {accounts.map((account) => (
              <AccountCard
                key={account.id}
                account={account}
                onViewTransactions={onViewTransactions}
              />
            ))}
          </div>

          <MoneyMovementCard
            accounts={accounts}
            onCompleted={onAccountsChanged}
            onUnauthorized={onUnauthorized}
          />
        </>
      )}
    </section>
  );
}
