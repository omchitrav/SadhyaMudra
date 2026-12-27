import { useState, type FormEvent } from "react";
import {
  depositToMyAccount,
  transferBetweenMyAccounts,
  withdrawFromMyAccount,
} from "../../transactions/api/transactionsApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import { formatMoney } from "../../../shared/utils/format";
import type { Account } from "../types/account";

type MoneyMovementCardProps = {
  accounts: Account[];
  onCompleted: () => Promise<void>;
  onUnauthorized: () => void;
};

type MovementMode = "deposit" | "withdraw" | "transfer";

function formatAccountLabel(account: Account): string {
  return `${account.accountType} •••• ${account.accountNumber.slice(-4)} (${formatMoney(account.balance, account.currency)})`;
}

export default function MoneyMovementCard({
  accounts,
  onCompleted,
  onUnauthorized,
}: MoneyMovementCardProps) {
  const [mode, setMode] = useState<MovementMode>("deposit");
  const [sourceAccountId, setSourceAccountId] = useState<string>(
    accounts[0] ? String(accounts[0].id) : "",
  );
  const [destinationAccountId, setDestinationAccountId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const activeSource =
    accounts.find((account) => String(account.id) === sourceAccountId) ??
    accounts[0];
  const destinationOptions = accounts.filter(
    (account) => account.id !== activeSource?.id,
  );
  const canTransfer = accounts.length >= 2;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!activeSource) {
      setError("Please select an account.");
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0.01) {
      setError("Enter a valid amount of at least 0.01.");
      return;
    }

    if (mode !== "deposit" && parsedAmount > activeSource.balance) {
      setError("Amount exceeds your available balance.");
      return;
    }

    if (mode === "transfer") {
      const parsedDestination = Number(destinationAccountId);
      if (!Number.isInteger(parsedDestination) || parsedDestination <= 0) {
        setError("Please select a destination account.");
        return;
      }
      if (parsedDestination === activeSource.id) {
        setError("Source and destination accounts must be different.");
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === "deposit") {
        await depositToMyAccount(activeSource.id, parsedAmount);
        setSuccess(
          `Deposited ${formatMoney(parsedAmount, activeSource.currency)} into •••• ${activeSource.accountNumber.slice(-4)}.`,
        );
      } else if (mode === "withdraw") {
        await withdrawFromMyAccount(activeSource.id, parsedAmount);
        setSuccess(
          `Withdrew ${formatMoney(parsedAmount, activeSource.currency)} from •••• ${activeSource.accountNumber.slice(-4)}.`,
        );
      } else {
        const parsedDestination = Number(destinationAccountId);
        await transferBetweenMyAccounts(
          activeSource.id,
          parsedDestination,
          parsedAmount,
        );
        const dest = accounts.find((acc) => acc.id === parsedDestination);
        setSuccess(
          `Transferred ${formatMoney(parsedAmount, activeSource.currency)} to ${dest ? `•••• ${dest.accountNumber.slice(-4)}` : `account #${parsedDestination}`}.`,
        );
      }

      setAmount("");
      await onCompleted();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setError(
        err instanceof Error ? err.message : "Could not complete request.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel money-card" aria-label="Move money">
      <div className="money-card-head">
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
            <path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4" />
          </svg>
        </span>
        <div>
          <h2 className="display-heading">Move money</h2>
          <p>Deposit, withdraw, or transfer between your Sadhya Mudra accounts.</p>
        </div>
      </div>

      <div className="money-tabs" role="tablist" aria-label="Money movement">
        {(["deposit", "withdraw", "transfer"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={mode === tab}
            disabled={tab === "transfer" && !canTransfer}
            className={mode === tab ? "money-tab active" : "money-tab"}
            onClick={() => {
              setMode(tab);
              setError("");
              setSuccess("");
            }}
          >
            {tab === "deposit"
              ? "Deposit"
              : tab === "withdraw"
                ? "Withdraw"
                : "Transfer"}
          </button>
        ))}
      </div>

      <form className="money-form" onSubmit={handleSubmit}>
        <div className="money-fields">
          <label>
            {mode === "transfer" ? "From account" : "Account"}
            <select
              value={activeSource ? String(activeSource.id) : ""}
              onChange={(event) => {
                setSourceAccountId(event.target.value);
                setError("");
              }}
              required
            >
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {formatAccountLabel(account)}
                </option>
              ))}
            </select>
          </label>

          {mode === "transfer" && (
            <label>
              To account
              <select
                value={destinationAccountId}
                onChange={(event) => {
                  setDestinationAccountId(event.target.value);
                  setError("");
                }}
                required
              >
                <option value="">Select destination…</option>
                {destinationOptions.map((account) => (
                  <option key={account.id} value={account.id}>
                    {formatAccountLabel(account)}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label>
            Amount ({activeSource?.currency ?? "INR"})
            <input
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
              required
            />
          </label>
        </div>

        {activeSource && (
          <p className="money-balance-hint tabular">
            Available balance:{" "}
            <strong>
              {formatMoney(activeSource.balance, activeSource.currency)}
            </strong>
            {!canTransfer && mode !== "transfer"
              ? " · Open a second account to enable transfers."
              : ""}
          </p>
        )}

        {error && (
          <p className="money-alert error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="money-alert success" role="status">
            {success}
          </p>
        )}

        <div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy
              ? "Processing…"
              : mode === "deposit"
                ? "Confirm deposit"
                : mode === "withdraw"
                  ? "Confirm withdrawal"
                  : "Confirm transfer"}
          </button>
        </div>
      </form>
    </section>
  );
}
