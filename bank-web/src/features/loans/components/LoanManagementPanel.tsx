import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  approveLoanRequest,
  calculateMonthlyEmi,
  createLoanRequest,
  fetchLoanCategories,
  rejectLoanRequest,
  updateLoanCategory,
} from "../api/loansApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import { formatMoney } from "../../../shared/utils/format";
import type { StaffCustomer } from "../../staff/types/staffCustomer";
import type { StaffAccount } from "../../staff/types/staffAccount";
import type { Loan, LoanCategory, LoanStatus, LoanType } from "../types/loan";
import "../../staff/components/StaffAdminPanel.css";
import "../screens/CustomerLoansScreen.css";

type LoanManagementPanelProps = {
  customers: StaffCustomer[];
  accounts: StaffAccount[];
  loans: Loan[];
  loading: boolean;
  canApprove: boolean;
  onLoansChanged: (message: string) => Promise<void>;
  onUnauthorized: () => void;
};

type FilterTab = "ALL" | LoanStatus;

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "ACTIVE", label: "Active" },
  { key: "REJECTED", label: "Rejected" },
  { key: "CLOSED", label: "Closed" },
];

const DEFAULT_RATES: Record<LoanType, string> = {
  PERSONAL: "12.5",
  HOME: "8.75",
  AUTO: "9.5",
  EDUCATION: "8.0",
};

export default function LoanManagementPanel({
  customers,
  accounts,
  loans,
  loading,
  canApprove,
  onLoansChanged,
  onUnauthorized,
}: LoanManagementPanelProps) {
  // Create request form state
  const [customerId, setCustomerId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [loanType, setLoanType] = useState<LoanType>("PERSONAL");
  const [principalAmount, setPrincipalAmount] = useState("");
  const [annualInterestRate, setAnnualInterestRate] = useState(
    DEFAULT_RATES.PERSONAL,
  );
  const [tenureMonths, setTenureMonths] = useState("24");
  const [purpose, setPurpose] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Review & category rates state
  const [categories, setCategories] = useState<LoanCategory[]>([]);
  const [savingCategory, setSavingCategory] = useState<LoanType | null>(null);
  const [categoryError, setCategoryError] = useState("");
  const [filter, setFilter] = useState<FilterTab>(
    canApprove ? "PENDING" : "ALL",
  );
  const [busyLoanId, setBusyLoanId] = useState<number | null>(null);
  const [rejectingLoanId, setRejectingLoanId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        const result = await fetchLoanCategories();
        if (!cancelled) {
          setCategories(result);
          const matching = result.find((c) => c.loanType === loanType);
          if (matching) {
            setAnnualInterestRate(String(matching.annualInterestRate));
          }
        }
      } catch (err) {
        if (err instanceof UnauthorizedError && !cancelled) {
          onUnauthorized();
        }
      }
    }

    void loadCategories();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onUnauthorized]);

  function updateCategoryField(
    type: LoanType,
    field: keyof LoanCategory,
    value: string | number,
  ) {
    setCategories((prev) =>
      prev.map((cat) =>
        cat.loanType === type ? { ...cat, [field]: value } : cat,
      ),
    );
  }

  async function handleSaveCategory(category: LoanCategory) {
    setSavingCategory(category.loanType);
    setCategoryError("");

    try {
      const updated = await updateLoanCategory(category.loanType, {
        displayName: category.displayName.trim(),
        description: category.description.trim(),
        annualInterestRate: Number(category.annualInterestRate),
        minAmount: Number(category.minAmount),
        maxAmount: Number(category.maxAmount),
        minTenureMonths: Number(category.minTenureMonths),
        maxTenureMonths: Number(category.maxTenureMonths),
      });
      setCategories((prev) =>
        prev.map((cat) =>
          cat.loanType === updated.loanType ? updated : cat,
        ),
      );
      if (updated.loanType === loanType) {
        setAnnualInterestRate(String(updated.annualInterestRate));
      }
      await onLoansChanged(
        `${updated.displayName} rate updated to ${updated.annualInterestRate}% p.a.`,
      );
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setCategoryError(
        err instanceof Error
          ? err.message
          : "Could not save loan category rate.",
      );
    } finally {
      setSavingCategory(null);
    }
  }

  const customerAccounts = useMemo(() => {
    const parsed = Number(customerId);
    if (!Number.isInteger(parsed) || parsed <= 0) return [];
    return accounts.filter((account) => account.customerId === parsed);
  }, [accounts, customerId]);

  const selectedAccount = accounts.find(
    (account) => String(account.id) === accountId,
  );
  const previewCurrency = selectedAccount?.currency ?? "INR";

  const previewEmi = useMemo(
    () =>
      calculateMonthlyEmi(
        Number(principalAmount) || 0,
        Number(annualInterestRate) || 0,
        Number(tenureMonths) || 0,
      ),
    [annualInterestRate, principalAmount, tenureMonths],
  );

  const filteredLoans = useMemo(() => {
    if (filter === "ALL") return loans;
    return loans.filter((loan) => loan.status === filter);
  }, [filter, loans]);

  const pendingCount = loans.filter((loan) => loan.status === "PENDING").length;
  const activeCount = loans.filter((loan) => loan.status === "ACTIVE").length;

  async function handleCreateRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const parsedCustomer = Number(customerId);
    const parsedAccount = Number(accountId);
    const parsedPrincipal = Number(principalAmount);
    const parsedRate = Number(annualInterestRate);
    const parsedTenure = Number(tenureMonths);

    if (!Number.isInteger(parsedCustomer) || parsedCustomer <= 0) {
      setFormError("Please select a customer.");
      return;
    }
    if (!Number.isInteger(parsedAccount) || parsedAccount <= 0) {
      setFormError("Please select a disbursement account for this customer.");
      return;
    }
    if (!Number.isFinite(parsedPrincipal) || parsedPrincipal < 1000) {
      setFormError("Principal amount must be at least 1,000.");
      return;
    }
    if (!Number.isFinite(parsedRate) || parsedRate <= 0 || parsedRate > 50) {
      setFormError("Interest rate must be between 0.01% and 50%.");
      return;
    }
    if (!Number.isInteger(parsedTenure) || parsedTenure < 1 || parsedTenure > 360) {
      setFormError("Tenure must be between 1 and 360 months.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createLoanRequest({
        customerId: parsedCustomer,
        accountId: parsedAccount,
        loanType,
        principalAmount: parsedPrincipal,
        annualInterestRate: parsedRate,
        tenureMonths: parsedTenure,
        purpose: purpose.trim(),
      });

      setPrincipalAmount("");
      setPurpose("");
      await onLoansChanged(
        `Loan request #${created.id} (${created.loanType}) submitted for Admin approval.`,
      );
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setFormError(
        err instanceof Error ? err.message : "Could not submit loan request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApprove(loan: Loan) {
    setBusyLoanId(loan.id);
    setActionError("");

    try {
      await approveLoanRequest(loan.id);
      await onLoansChanged(
        `Loan #${loan.id} approved and disbursed (${formatMoney(loan.principalAmount, loan.currency)}).`,
      );
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setActionError(
        err instanceof Error ? err.message : "Could not approve loan.",
      );
    } finally {
      setBusyLoanId(null);
    }
  }

  async function handleConfirmReject(loan: Loan) {
    setBusyLoanId(loan.id);
    setActionError("");

    try {
      await rejectLoanRequest(loan.id, rejectionReason.trim());
      setRejectingLoanId(null);
      setRejectionReason("");
      await onLoansChanged(`Loan request #${loan.id} rejected.`);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setActionError(
        err instanceof Error ? err.message : "Could not reject loan.",
      );
    } finally {
      setBusyLoanId(null);
    }
  }

  return (
    <div className="admin-grid">
      {canApprove && categories.length > 0 && (
        <section className="panel admin-card admin-card-wide">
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
                <path d="M12 20V10M18 20V4M6 20v-4" />
              </svg>
            </span>
            <div>
              <h2 className="display-heading">Loan category rates &amp; rules</h2>
              <p>
                Changes update the customer loan categories and EMI calculator
                immediately.
              </p>
            </div>
          </div>

          {categoryError && (
            <p className="admin-error" role="alert">
              {categoryError}
            </p>
          )}

          <div className="category-editor-grid">
            {categories.map((category) => (
              <div className="category-editor-item admin-form" key={category.loanType}>
                <div className="loan-category-top">
                  <strong>{category.loanType}</strong>
                  <span className="status-pill positive tabular">
                    {category.annualInterestRate}% p.a.
                  </span>
                </div>

                <label>
                  Display name
                  <input
                    value={category.displayName}
                    onChange={(event) =>
                      updateCategoryField(
                        category.loanType,
                        "displayName",
                        event.target.value,
                      )
                    }
                  />
                </label>

                <label>
                  Description
                  <input
                    value={category.description}
                    onChange={(event) =>
                      updateCategoryField(
                        category.loanType,
                        "description",
                        event.target.value,
                      )
                    }
                  />
                </label>

                <div className="admin-field-row">
                  <label>
                    Rate (% p.a.)
                    <input
                      type="number"
                      step="0.05"
                      min="0.01"
                      max="50"
                      value={category.annualInterestRate}
                      onChange={(event) =>
                        updateCategoryField(
                          category.loanType,
                          "annualInterestRate",
                          Number(event.target.value),
                        )
                      }
                    />
                  </label>
                  <label>
                    Min amount
                    <input
                      type="number"
                      min="1000"
                      step="1000"
                      value={category.minAmount}
                      onChange={(event) =>
                        updateCategoryField(
                          category.loanType,
                          "minAmount",
                          Number(event.target.value),
                        )
                      }
                    />
                  </label>
                  <label>
                    Max amount
                    <input
                      type="number"
                      min="1000"
                      step="1000"
                      value={category.maxAmount}
                      onChange={(event) =>
                        updateCategoryField(
                          category.loanType,
                          "maxAmount",
                          Number(event.target.value),
                        )
                      }
                    />
                  </label>
                  <label>
                    Min months
                    <input
                      type="number"
                      min="1"
                      max="360"
                      value={category.minTenureMonths}
                      onChange={(event) =>
                        updateCategoryField(
                          category.loanType,
                          "minTenureMonths",
                          Number(event.target.value),
                        )
                      }
                    />
                  </label>
                  <label>
                    Max months
                    <input
                      type="number"
                      min="1"
                      max="360"
                      value={category.maxTenureMonths}
                      onChange={(event) =>
                        updateCategoryField(
                          category.loanType,
                          "maxTenureMonths",
                          Number(event.target.value),
                        )
                      }
                    />
                  </label>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={savingCategory === category.loanType}
                  onClick={() => void handleSaveCategory(category)}
                >
                  {savingCategory === category.loanType
                    ? "Saving…"
                    : `Save ${category.loanType}`}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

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
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <div>
            <h2 className="display-heading">New loan request</h2>
            <p>
              Submit a customer loan request for Admin review and allocation.
            </p>
          </div>
        </div>

        <form className="admin-form" onSubmit={handleCreateRequest}>
          <div className="admin-field-row">
            <label>
              Customer
              <select
                value={customerId}
                onChange={(event) => {
                  setCustomerId(event.target.value);
                  setAccountId("");
                  setFormError("");
                }}
                required
              >
                <option value="">Select customer…</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    #{customer.id} · {customer.fullName}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Disbursement account
              <select
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                disabled={!customerId || customerAccounts.length === 0}
                required
              >
                <option value="">
                  {!customerId
                    ? "Select customer first…"
                    : customerAccounts.length === 0
                      ? "No accounts for customer"
                      : "Select account…"}
                </option>
                {customerAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    #{account.id} · {account.accountType} ••••{" "}
                    {account.accountNumber.slice(-4)} ({account.currency})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Loan type
              <select
                value={loanType}
                onChange={(event) => {
                  const next = event.target.value as LoanType;
                  setLoanType(next);
                  const live = categories.find((c) => c.loanType === next);
                  setAnnualInterestRate(
                    live ? String(live.annualInterestRate) : DEFAULT_RATES[next],
                  );
                }}
              >
                <option value="PERSONAL">PERSONAL</option>
                <option value="HOME">HOME</option>
                <option value="AUTO">AUTO</option>
                <option value="EDUCATION">EDUCATION</option>
              </select>
            </label>
          </div>

          <div className="admin-field-row">
            <label>
              Principal amount ({previewCurrency})
              <input
                type="number"
                inputMode="decimal"
                min="1000"
                step="100"
                value={principalAmount}
                onChange={(event) => setPrincipalAmount(event.target.value)}
                placeholder="e.g. 250000"
                required
              />
            </label>

            <label>
              Annual interest rate (%)
              <input
                type="number"
                inputMode="decimal"
                min="0.01"
                max="50"
                step="0.05"
                value={annualInterestRate}
                onChange={(event) => setAnnualInterestRate(event.target.value)}
                required
              />
            </label>

            <label>
              Tenure (months)
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max="360"
                value={tenureMonths}
                onChange={(event) => setTenureMonths(event.target.value)}
                required
              />
            </label>
          </div>

          <label>
            Purpose / branch notes
            <input
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
              placeholder="e.g. Home renovation, vehicle purchase, tuition fees"
              maxLength={200}
              required
            />
          </label>

          {previewEmi > 0 && (
            <div className="loan-emi-preview">
              <span>Estimated monthly EMI</span>
              <strong className="tabular">
                {formatMoney(previewEmi, previewCurrency)} / mo
              </strong>
            </div>
          )}

          {formError && (
            <p className="admin-error" role="alert">
              {formError}
            </p>
          )}

          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Submitting…" : "Submit loan request"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel staff-section admin-card-wide">
        <div className="staff-section-toolbar">
          <div>
            <h2 className="display-heading">Loan requests &amp; allocations</h2>
            <p className="staff-section-subtitle">
              {pendingCount} pending · {activeCount} active
            </p>
          </div>

          <div
            className="txn-filter-tabs"
            role="tablist"
            aria-label="Loan status filter"
          >
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={filter === tab.key}
                className={
                  filter === tab.key
                    ? "txn-filter-tab active"
                    : "txn-filter-tab"
                }
                onClick={() => setFilter(tab.key)}
              >
                {tab.label}
                {tab.key === "PENDING" && pendingCount > 0
                  ? ` (${pendingCount})`
                  : ""}
              </button>
            ))}
          </div>
        </div>

        {actionError && (
          <p className="staff-empty" role="alert">
            {actionError}
          </p>
        )}

        {loading && loans.length === 0 ? (
          <p className="staff-empty" role="status">
            Loading loans…
          </p>
        ) : filteredLoans.length === 0 ? (
          <p className="staff-empty">No loans match this filter.</p>
        ) : (
          <div className="staff-rows">
            {filteredLoans.map((loan) => {
              const statusClass =
                loan.status === "ACTIVE"
                  ? "positive"
                  : loan.status === "PENDING"
                    ? "pending"
                    : "";

              return (
                <article
                  className="staff-customer-row"
                  key={loan.id}
                  style={{ flexWrap: "wrap" }}
                >
                  <div>
                    <strong>
                      #{loan.id} · {loan.loanType} loan —{" "}
                      {loan.customerName ?? `Customer #${loan.customerId}`}
                    </strong>
                    <span>
                      {loan.annualInterestRate}% p.a. · {loan.tenureMonths} mo ·
                      EMI {formatMoney(loan.monthlyEmi, loan.currency)} · Req by{" "}
                      {loan.requestedBy}
                    </span>
                    <span>
                      {loan.purpose}
                      {loan.rejectionReason
                        ? ` · Rejected: ${loan.rejectionReason}`
                        : ""}
                    </span>
                  </div>

                  <div className="staff-customer-contact">
                    <strong className="tabular">
                      {formatMoney(loan.principalAmount, loan.currency)}
                    </strong>
                    <span className={`status-pill ${statusClass}`}>
                      {loan.status}
                    </span>
                  </div>

                  {canApprove && loan.status === "PENDING" && (
                    <div className="loan-review-actions">
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busyLoanId === loan.id}
                        onClick={() => void handleApprove(loan)}
                      >
                        {busyLoanId === loan.id
                          ? "Processing…"
                          : "Approve & Disburse"}
                      </button>
                      <button
                        type="button"
                        className="btn"
                        disabled={busyLoanId === loan.id}
                        onClick={() => {
                          setRejectingLoanId(
                            rejectingLoanId === loan.id ? null : loan.id,
                          );
                          setRejectionReason("");
                        }}
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  {canApprove &&
                    rejectingLoanId === loan.id &&
                    loan.status === "PENDING" && (
                      <div className="loan-reject-box">
                        <input
                          value={rejectionReason}
                          onChange={(event) =>
                            setRejectionReason(event.target.value)
                          }
                          placeholder="Reason for rejection (optional)"
                          maxLength={200}
                        />
                        <button
                          type="button"
                          className="btn"
                          disabled={busyLoanId === loan.id}
                          onClick={() => void handleConfirmReject(loan)}
                        >
                          Confirm reject
                        </button>
                      </div>
                    )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
