import { useEffect, useState } from "react";
import { fetchMyLoans } from "../api/loansApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import { formatMoney } from "../../../shared/utils/format";
import type { Loan } from "../types/loan";
import "./CustomerLoansScreen.css";

type CustomerLoansScreenProps = {
  onUnauthorized: () => void;
};

export default function CustomerLoansScreen({
  onUnauthorized,
}: CustomerLoansScreenProps) {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadLoans() {
      setLoading(true);
      setError("");

      try {
        const data = await fetchMyLoans();
        if (!cancelled) {
          // Only show allocated loans (ACTIVE / CLOSED) to customers.
          setLoans(
            data.filter(
              (loan) => loan.status === "ACTIVE" || loan.status === "CLOSED",
            ),
          );
        }
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          if (!cancelled) onUnauthorized();
          return;
        }
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load your loans.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadLoans();
    return () => {
      cancelled = true;
    };
  }, [onUnauthorized]);

  const activeLoans = loans.filter((loan) => loan.status === "ACTIVE");
  const totalRemainingByCurrency = activeLoans.reduce<Record<string, number>>(
    (totals, loan) => {
      totals[loan.currency] =
        (totals[loan.currency] ?? 0) + loan.remainingBalance;
      return totals;
    },
    {},
  );

  return (
    <section className="loans-screen">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Allocated facilities</p>
          <h1 className="display-heading">My loans</h1>
        </div>
        <span className="accounts-count">
          {loans.length} loan{loans.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="loans-branch-note panel" role="note">
        <span className="loan-note-icon" aria-hidden="true">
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
          <strong>Need a new loan or want to change loan terms?</strong>
          <p>
            Please contact your Sadhya Mudra branch staff. Once approved and
            allocated by our team, your loan details will appear here
            automatically.
          </p>
        </div>
      </div>

      {activeLoans.length > 0 && (
        <section className="loans-summary-grid" aria-label="Loan summary">
          <article className="panel loan-kpi">
            <span className="kpi-label">Active loans</span>
            <strong className="kpi-value tabular">{activeLoans.length}</strong>
          </article>

          {Object.entries(totalRemainingByCurrency).map(
            ([currency, amount]) => (
              <article className="panel loan-kpi" key={currency}>
                <span className="kpi-label">
                  Remaining balance · {currency}
                </span>
                <strong className="kpi-value tabular">
                  {formatMoney(amount, currency)}
                </strong>
              </article>
            ),
          )}
        </section>
      )}

      {error && (
        <p className="loans-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="panel loans-empty">
          <p role="status">Loading your allocated loans…</p>
        </div>
      ) : loans.length === 0 ? (
        <div className="panel loans-empty">
          <p>
            You do not have any allocated loans right now. To apply for a loan,
            please visit or contact your Sadhya Mudra branch staff.
          </p>
        </div>
      ) : (
        <div className="loans-grid">
          {loans.map((loan) => {
            const isActive = loan.status === "ACTIVE";
            return (
              <article className="panel loan-card" key={loan.id}>
                <div className="loan-card-top">
                  <div>
                    <p className="loan-card-eyebrow">Loan #{loan.id}</p>
                    <h2 className="display-heading">
                      {loan.loanType} loan
                    </h2>
                  </div>
                  <span
                    className={`status-pill ${isActive ? "positive" : ""}`}
                  >
                    {loan.status}
                  </span>
                </div>

                <div className="loan-balance-block">
                  <span className="loan-meta-label">Remaining balance</span>
                  <strong className="loan-balance tabular">
                    {formatMoney(loan.remainingBalance, loan.currency)}
                  </strong>
                </div>

                <dl className="loan-details">
                  <div>
                    <dt>Principal amount</dt>
                    <dd className="tabular">
                      {formatMoney(loan.principalAmount, loan.currency)}
                    </dd>
                  </div>
                  <div>
                    <dt>Monthly EMI</dt>
                    <dd className="tabular">
                      {formatMoney(loan.monthlyEmi, loan.currency)}
                    </dd>
                  </div>
                  <div>
                    <dt>Interest rate</dt>
                    <dd className="tabular">{loan.annualInterestRate}% p.a.</dd>
                  </div>
                  <div>
                    <dt>Tenure</dt>
                    <dd className="tabular">{loan.tenureMonths} months</dd>
                  </div>
                  <div>
                    <dt>Linked account</dt>
                    <dd>
                      {loan.accountNumber
                        ? `•••• ${loan.accountNumber.slice(-4)}`
                        : `#${loan.accountId}`}
                    </dd>
                  </div>
                  <div>
                    <dt>Allocated on</dt>
                    <dd>
                      {loan.disbursedAt
                        ? new Date(loan.disbursedAt).toLocaleDateString("en-IN")
                        : "—"}
                    </dd>
                  </div>
                </dl>

                {loan.purpose && (
                  <p className="loan-purpose">Purpose: {loan.purpose}</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
