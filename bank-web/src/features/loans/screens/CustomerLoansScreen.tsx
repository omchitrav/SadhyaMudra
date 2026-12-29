import { useEffect, useMemo, useState } from "react";
import {
  calculateMonthlyEmi,
  fetchLoanCategories,
  fetchMyLoans,
} from "../api/loansApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import { formatMoney } from "../../../shared/utils/format";
import type { Loan, LoanCategory, LoanType } from "../types/loan";
import "./CustomerLoansScreen.css";

type CustomerLoansScreenProps = {
  onUnauthorized: () => void;
};

export default function CustomerLoansScreen({
  onUnauthorized,
}: CustomerLoansScreenProps) {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [categories, setCategories] = useState<LoanCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Interactive calculator state driven by Admin-configured category rates
  const [selectedType, setSelectedType] = useState<LoanType>("PERSONAL");
  const [calcAmount, setCalcAmount] = useState(100000);
  const [calcTenure, setCalcTenure] = useState(24);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const [loansData, categoriesData] = await Promise.all([
          fetchMyLoans(),
          fetchLoanCategories(),
        ]);
        if (!cancelled) {
          setLoans(
            loansData.filter(
              (loan) => loan.status === "ACTIVE" || loan.status === "CLOSED",
            ),
          );
          setCategories(categoriesData);
          if (categoriesData.length > 0) {
            const first = categoriesData[0];
            setSelectedType(first.loanType);
            setCalcAmount(
              Math.min(Math.max(100000, first.minAmount), first.maxAmount),
            );
            setCalcTenure(
              Math.min(
                Math.max(24, first.minTenureMonths),
                first.maxTenureMonths,
              ),
            );
          }
        }
      } catch (err) {
        if (err instanceof UnauthorizedError) {
          if (!cancelled) onUnauthorized();
          return;
        }
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load loan information.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [onUnauthorized]);

  const activeCategory = useMemo(
    () =>
      categories.find((cat) => cat.loanType === selectedType) ??
      categories[0] ??
      null,
    [categories, selectedType],
  );

  function selectCategory(category: LoanCategory) {
    setSelectedType(category.loanType);
    setCalcAmount((prev) =>
      Math.min(Math.max(prev, category.minAmount), category.maxAmount),
    );
    setCalcTenure((prev) =>
      Math.min(
        Math.max(prev, category.minTenureMonths),
        category.maxTenureMonths,
      ),
    );
  }

  const calcCurrency = activeCategory?.currency ?? "INR";
  const calcRate = activeCategory?.annualInterestRate ?? 0;
  const clampedAmount = activeCategory
    ? Math.min(
        Math.max(calcAmount, activeCategory.minAmount),
        activeCategory.maxAmount,
      )
    : calcAmount;
  const clampedTenure = activeCategory
    ? Math.min(
        Math.max(calcTenure, activeCategory.minTenureMonths),
        activeCategory.maxTenureMonths,
      )
    : calcTenure;

  const monthlyEmi = useMemo(
    () => calculateMonthlyEmi(clampedAmount, calcRate, clampedTenure),
    [calcRate, clampedAmount, clampedTenure],
  );
  const totalPayable = monthlyEmi * clampedTenure;
  const totalInterest = Math.max(0, totalPayable - clampedAmount);
  const principalShare =
    totalPayable > 0 ? Math.round((clampedAmount / totalPayable) * 100) : 100;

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
          <p className="eyebrow">Loan information &amp; calculator</p>
          <h1 className="display-heading">Loans</h1>
        </div>
        <span className="accounts-count">
          {loans.length} allocated loan{loans.length === 1 ? "" : "s"}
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
            Explore available loan categories and estimate your EMI below. To
            submit a request, please contact your Sadhya Mudra branch staff —
            approved loans appear under <em>My allocated loans</em>.
          </p>
        </div>
      </div>

      {error && (
        <p className="loans-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="panel loans-empty">
          <p role="status">Loading loan information…</p>
        </div>
      ) : (
        <>
          {categories.length > 0 && (
            <section className="loans-section-block">
              <div className="loans-subheading">
                <h2 className="display-heading">Loan categories &amp; rates</h2>
                <p>Select a category to calculate estimated monthly EMI.</p>
              </div>

              <div className="loan-categories-grid">
                {categories.map((category) => {
                  const isSelected =
                    activeCategory?.loanType === category.loanType;
                  return (
                    <button
                      key={category.loanType}
                      type="button"
                      className={`panel loan-category-card ${isSelected ? "selected" : ""}`}
                      onClick={() => selectCategory(category)}
                    >
                      <div className="loan-category-top">
                        <strong className="display-heading">
                          {category.displayName}
                        </strong>
                        <span className="status-pill positive tabular">
                          {category.annualInterestRate}% p.a.
                        </span>
                      </div>
                      <p className="loan-category-desc">
                        {category.description}
                      </p>
                      <div className="loan-category-limits tabular">
                        <span>
                          {formatMoney(category.minAmount, category.currency)} –{" "}
                          {formatMoney(category.maxAmount, category.currency)}
                        </span>
                        <span>
                          {category.minTenureMonths}–{category.maxTenureMonths}{" "}
                          months
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeCategory && (
                <section
                  className="panel loan-calc-card"
                  aria-label="Loan EMI calculator"
                >
                  <div className="loan-calc-inputs">
                    <div>
                      <p className="eyebrow">EMI estimator</p>
                      <h2 className="display-heading">
                        {activeCategory.displayName} calculator
                      </h2>
                      <p className="loan-category-desc">
                        Using current Sadhya Mudra rate of{" "}
                        <strong>
                          {activeCategory.annualInterestRate}% p.a.
                        </strong>{" "}
                        set by administration.
                      </p>
                    </div>

                    <label className="calc-field">
                      <span className="calc-field-head">
                        <span>Loan amount</span>
                        <strong className="tabular">
                          {formatMoney(clampedAmount, calcCurrency)}
                        </strong>
                      </span>
                      <input
                        type="range"
                        min={activeCategory.minAmount}
                        max={activeCategory.maxAmount}
                        step={Math.max(
                          1000,
                          Math.round(
                            (activeCategory.maxAmount -
                              activeCategory.minAmount) /
                              100,
                          ),
                        )}
                        value={clampedAmount}
                        onChange={(event) =>
                          setCalcAmount(Number(event.target.value))
                        }
                      />
                      <span className="calc-range-labels tabular">
                        <span>
                          {formatMoney(activeCategory.minAmount, calcCurrency)}
                        </span>
                        <span>
                          {formatMoney(activeCategory.maxAmount, calcCurrency)}
                        </span>
                      </span>
                    </label>

                    <label className="calc-field">
                      <span className="calc-field-head">
                        <span>Tenure</span>
                        <strong className="tabular">
                          {clampedTenure} months
                        </strong>
                      </span>
                      <input
                        type="range"
                        min={activeCategory.minTenureMonths}
                        max={activeCategory.maxTenureMonths}
                        step={1}
                        value={clampedTenure}
                        onChange={(event) =>
                          setCalcTenure(Number(event.target.value))
                        }
                      />
                      <span className="calc-range-labels tabular">
                        <span>{activeCategory.minTenureMonths} mo</span>
                        <span>{activeCategory.maxTenureMonths} mo</span>
                      </span>
                    </label>
                  </div>

                  <div className="loan-calc-result">
                    <span className="calc-emi-label">Estimated monthly EMI</span>
                    <strong className="calc-emi-value tabular">
                      {formatMoney(monthlyEmi, calcCurrency)}
                    </strong>

                    <div className="calc-split-bar" aria-hidden="true">
                      <span
                        className="calc-bar-principal"
                        style={{ width: `${principalShare}%` }}
                      />
                    </div>
                    <div className="calc-split-legend">
                      <span>
                        <i className="dot-principal" /> Principal (
                        {principalShare}%)
                      </span>
                      <span>
                        <i className="dot-interest" /> Interest (
                        {100 - principalShare}%)
                      </span>
                    </div>

                    <dl className="calc-breakdown">
                      <div>
                        <dt>Principal amount</dt>
                        <dd className="tabular">
                          {formatMoney(clampedAmount, calcCurrency)}
                        </dd>
                      </div>
                      <div>
                        <dt>Total interest</dt>
                        <dd className="tabular">
                          {formatMoney(totalInterest, calcCurrency)}
                        </dd>
                      </div>
                      <div className="calc-total-row">
                        <dt>Total payable</dt>
                        <dd className="tabular">
                          {formatMoney(totalPayable, calcCurrency)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </section>
              )}
            </section>
          )}

          <section className="loans-section-block">
            <div className="loans-subheading">
              <h2 className="display-heading">My allocated loans</h2>
              <p>Read-only summary of loans approved and allocated to you.</p>
            </div>

            {activeLoans.length > 0 && (
              <section className="loans-summary-grid" aria-label="Loan summary">
                <article className="panel loan-kpi">
                  <span className="kpi-label">Active loans</span>
                  <strong className="kpi-value tabular">
                    {activeLoans.length}
                  </strong>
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

            {loans.length === 0 ? (
              <div className="panel loans-empty">
                <p>
                  You do not have any allocated loans right now. To apply for a
                  loan, please contact your Sadhya Mudra branch staff.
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
                        <span className="loan-meta-label">
                          Remaining balance
                        </span>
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
                          <dd className="tabular">
                            {loan.annualInterestRate}% p.a.
                          </dd>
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
                              ? new Date(loan.disbursedAt).toLocaleDateString(
                                  "en-IN",
                                )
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
        </>
      )}
    </section>
  );
}
