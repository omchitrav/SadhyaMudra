import { useState, type FormEvent } from "react";
import {
  createAccount,
  createCustomer,
  depositToAccount,
  transferBetweenAccounts,
  withdrawFromAccount,
} from "../api/staffApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import { formatMoney } from "../../../shared/utils/format";
import type { StaffCustomer } from "../types/staffCustomer";
import type { StaffAccount } from "../types/staffAccount";
import "./StaffAdminPanel.css";

type StaffAdminPanelProps = {
  customers: StaffCustomer[];
  accounts: StaffAccount[];
  onDataChanged: (message: string) => Promise<void>;
  onUnauthorized: () => void;
};

type MovementMode = "deposit" | "withdraw" | "transfer";

function formatAccountOption(account: StaffAccount): string {
  const formatted = formatMoney(account.balance, account.currency);
  return `#${account.id} · ${account.accountType} •••• ${account.accountNumber.slice(-4)} (${formatted})`;
}

export default function StaffAdminPanel({
  customers,
  accounts,
  onDataChanged,
  onUnauthorized,
}: StaffAdminPanelProps) {
  // Create customer state
  const [fullName, setFullName] = useState("");
  const [customerUsername, setCustomerUsername] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [customerPassword, setCustomerPassword] = useState("");
  const [customerBusy, setCustomerBusy] = useState(false);
  const [customerError, setCustomerError] = useState("");

  // Open account state
  const [accountCustomerId, setAccountCustomerId] = useState<string>("");
  const [accountType, setAccountType] = useState<"SAVINGS" | "CHECKING">(
    "SAVINGS",
  );
  const [currency, setCurrency] = useState("INR");
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountError, setAccountError] = useState("");

  // Money movement state
  const [movementMode, setMovementMode] = useState<MovementMode>("deposit");
  const [sourceAccountId, setSourceAccountId] = useState<string>("");
  const [destinationAccountId, setDestinationAccountId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [movementBusy, setMovementBusy] = useState(false);
  const [movementError, setMovementError] = useState("");

  async function handleCreateCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCustomerError("");

    const digits = phoneNumber.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setCustomerError("Enter a valid phone number (10 to 15 digits).");
      return;
    }

    if (customerPassword.length < 8) {
      setCustomerError("Temporary password must be at least 8 characters.");
      return;
    }

    setCustomerBusy(true);

    try {
      const created = await createCustomer({
        fullName: fullName.trim(),
        username: customerUsername.trim().toLowerCase(),
        phoneNumber: digits,
        email: email.trim().toLowerCase(),
        password: customerPassword,
      });
      setFullName("");
      setCustomerUsername("");
      setPhoneNumber("");
      setEmail("");
      setCustomerPassword("");
      setAccountCustomerId(String(created.id));
      await onDataChanged(
        `Customer "${created.fullName}" created (#${created.id}, @${created.username ?? customerUsername}).`,
      );
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setCustomerError(
        error instanceof Error ? error.message : "Could not create customer.",
      );
    } finally {
      setCustomerBusy(false);
    }
  }

  async function handleOpenAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAccountError("");

    const parsedCustomerId = Number(accountCustomerId);
    if (!Number.isInteger(parsedCustomerId) || parsedCustomerId <= 0) {
      setAccountError("Please select a customer.");
      return;
    }

    const normalizedCurrency = currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
      setAccountError("Currency must be a 3-letter code (e.g. INR).");
      return;
    }

    setAccountBusy(true);
    try {
      const created = await createAccount(
        parsedCustomerId,
        accountType,
        normalizedCurrency,
      );
      setSourceAccountId(String(created.id));
      await onDataChanged(
        `${created.accountType} account opened ending •••• ${created.accountNumber.slice(-4)}.`,
      );
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setAccountError(
        error instanceof Error ? error.message : "Could not open account.",
      );
    } finally {
      setAccountBusy(false);
    }
  }

  async function handleMoneyMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMovementError("");

    const parsedSource = Number(sourceAccountId);
    const parsedAmount = Number(amount);

    if (!Number.isInteger(parsedSource) || parsedSource <= 0) {
      setMovementError("Please select an account.");
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount < 0.01) {
      setMovementError("Enter a valid amount of at least 0.01.");
      return;
    }

    if (movementMode === "transfer") {
      const parsedDestination = Number(destinationAccountId);
      if (!Number.isInteger(parsedDestination) || parsedDestination <= 0) {
        setMovementError("Please select a destination account.");
        return;
      }
      if (parsedDestination === parsedSource) {
        setMovementError("Source and destination accounts must be different.");
        return;
      }
    }

    setMovementBusy(true);
    try {
      if (movementMode === "deposit") {
        await depositToAccount(parsedSource, parsedAmount);
        setAmount("");
        await onDataChanged(`Deposit recorded on account #${parsedSource}.`);
      } else if (movementMode === "withdraw") {
        await withdrawFromAccount(parsedSource, parsedAmount);
        setAmount("");
        await onDataChanged(`Withdrawal recorded on account #${parsedSource}.`);
      } else {
        const parsedDestination = Number(destinationAccountId);
        await transferBetweenAccounts(
          parsedSource,
          parsedDestination,
          parsedAmount,
        );
        setAmount("");
        await onDataChanged(
          `Transfer completed from account #${parsedSource} to #${parsedDestination}.`,
        );
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setMovementError(
        error instanceof Error ? error.message : "Operation failed.",
      );
    } finally {
      setMovementBusy(false);
    }
  }

  const destinationOptions = accounts.filter(
    (account) => String(account.id) !== sourceAccountId,
  );

  return (
    <div className="admin-grid">
      <section className="panel admin-card">
        <div className="admin-card-head">
          <span className="admin-icon kpi-teal" aria-hidden="true">
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="7" r="3" />
              <path d="M3 21v-3a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v3M19 8v6m-3-3h6" />
            </svg>
          </span>
          <div>
            <h2 className="display-heading">Create customer</h2>
            <p>Register a new customer record in Sadhya Mudra.</p>
          </div>
        </div>

        <form className="admin-form" onSubmit={handleCreateCustomer}>
          <div className="admin-field-row">
            <label>
              Full name
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="e.g. Aarav Kulkarni"
                maxLength={100}
                required
              />
            </label>

            <label>
              Username (login ID)
              <input
                value={customerUsername}
                onChange={(event) => setCustomerUsername(event.target.value)}
                placeholder="e.g. aarav.k"
                maxLength={60}
                autoComplete="off"
                required
              />
            </label>

            <label>
              Phone number (for OTP)
              <input
                type="tel"
                inputMode="numeric"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder="10-digit mobile number"
                pattern="[0-9 +\-]{10,15}"
                required
              />
            </label>
          </div>

          <div className="admin-field-row">
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="aarav@example.com"
                maxLength={255}
                required
              />
            </label>

            <label>
              Temporary password
              <input
                type="password"
                value={customerPassword}
                onChange={(event) => setCustomerPassword(event.target.value)}
                placeholder="Min 8 characters"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>
          </div>

          {customerError && (
            <p className="admin-error" role="alert">
              {customerError}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={customerBusy}
          >
            {customerBusy ? "Creating…" : "Create customer"}
          </button>
        </form>
      </section>

      <section className="panel admin-card">
        <div className="admin-card-head">
          <span className="admin-icon kpi-violet" aria-hidden="true">
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 9h18L12 3 3 9Zm0 12h18M5 17h14M7 10v7m5-7v7m5-7v7" />
            </svg>
          </span>
          <div>
            <h2 className="display-heading">Open account</h2>
            <p>Attach a new savings or checking account to a customer.</p>
          </div>
        </div>

        <form className="admin-form" onSubmit={handleOpenAccount}>
          <label>
            Customer
            <select
              value={accountCustomerId}
              onChange={(event) => setAccountCustomerId(event.target.value)}
              required
            >
              <option value="">Select a customer…</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  #{customer.id} · {customer.fullName}
                </option>
              ))}
            </select>
          </label>

          <div className="admin-field-row">
            <label>
              Account type
              <select
                value={accountType}
                onChange={(event) =>
                  setAccountType(event.target.value as "SAVINGS" | "CHECKING")
                }
              >
                <option value="SAVINGS">SAVINGS</option>
                <option value="CHECKING">CHECKING</option>
              </select>
            </label>

            <label>
              Currency
              <input
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                placeholder="INR"
                maxLength={3}
                pattern="[A-Za-z]{3}"
                required
              />
            </label>
          </div>

          {accountError && (
            <p className="admin-error" role="alert">
              {accountError}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={accountBusy || customers.length === 0}
          >
            {accountBusy ? "Opening…" : "Open account"}
          </button>
        </form>
      </section>

      <section className="panel admin-card admin-card-wide">
        <div className="admin-card-head">
          <span className="admin-icon kpi-blue" aria-hidden="true">
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4" />
            </svg>
          </span>
          <div>
            <h2 className="display-heading">Money movement</h2>
            <p>Post deposits, withdrawals, or internal account transfers.</p>
          </div>
        </div>

        <div className="movement-tabs" role="tablist" aria-label="Operation">
          {(["deposit", "withdraw", "transfer"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={movementMode === mode}
              className={movementMode === mode ? "movement-tab active" : "movement-tab"}
              onClick={() => {
                setMovementMode(mode);
                setMovementError("");
              }}
            >
              {mode === "deposit"
                ? "Deposit"
                : mode === "withdraw"
                  ? "Withdraw"
                  : "Transfer"}
            </button>
          ))}
        </div>

        <form className="admin-form" onSubmit={handleMoneyMovement}>
          <div className="admin-field-row">
            <label>
              {movementMode === "transfer" ? "From account" : "Account"}
              <select
                value={sourceAccountId}
                onChange={(event) => setSourceAccountId(event.target.value)}
                required
              >
                <option value="">Select an account…</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {formatAccountOption(account)}
                  </option>
                ))}
              </select>
            </label>

            {movementMode === "transfer" && (
              <label>
                To account
                <select
                  value={destinationAccountId}
                  onChange={(event) =>
                    setDestinationAccountId(event.target.value)
                  }
                  required
                >
                  <option value="">Select destination…</option>
                  {destinationOptions.map((account) => (
                    <option key={account.id} value={account.id}>
                      {formatAccountOption(account)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label>
              Amount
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

          {movementError && (
            <p className="admin-error" role="alert">
              {movementError}
            </p>
          )}

          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={movementBusy || accounts.length === 0}
            >
              {movementBusy
                ? "Processing…"
                : movementMode === "deposit"
                  ? "Post deposit"
                  : movementMode === "withdraw"
                    ? "Post withdrawal"
                    : "Execute transfer"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
