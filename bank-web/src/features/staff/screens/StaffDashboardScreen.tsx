import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  fetchAccountTransactions,
  fetchCustomerAccounts,
  fetchStaffAccounts,
  fetchStaffCustomers,
  fetchStaffUsers,
} from "../api/staffApi";
import type { AuthSession } from "../../auth/api/authApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import { formatMoney, getInitials } from "../../../shared/utils/format";
import AppHeader from "../../../shared/layout/AppHeader";
import BranchActivitySummary from "../components/BranchActivitySummary";
import LoanManagementPanel from "../../loans/components/LoanManagementPanel";
import StaffAdminPanel from "../components/StaffAdminPanel";
import StaffAccessPanel from "../components/StaffAccessPanel";
import StaffReportsPanel from "../components/StaffReportsPanel";
import TransactionVolumeChart from "../components/TransactionVolumeChart";
import { fetchAllLoans } from "../../loans/api/loansApi";
import type { Loan } from "../../loans/types/loan";
import type { StaffCustomer } from "../types/staffCustomer";
import type { StaffAccount } from "../types/staffAccount";
import type { AccountTransaction } from "../../transactions/types/transaction";
import "./StaffDashboardScreen.css";

type StaffDashboardScreenProps = {
  customers: StaffCustomer[];
  session: AuthSession;
  isAdmin: boolean;
  basePath: "/staff" | "/admin";
  onCustomersChange: (customers: StaffCustomer[]) => void;
  onSignOut: () => void;
  onUnauthorized: () => void;
};

type StaffSection =
  | "overview"
  | "customers"
  | "accounts"
  | "transactions"
  | "operations"
  | "loans"
  | "staffAccess"
  | "reports"
  | "audit";

type DateFilter = "today" | "week" | "month" | "year";

const DATE_FILTER_OPTIONS: { key: DateFilter; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "Last week" },
  { key: "month", label: "Last month" },
  { key: "year", label: "Last year" },
];

type AuditEntry = {
  id: string;
  action: string;
  timestamp: string;
  actor: string;
};

const SECTION_LABELS: Record<StaffSection, string> = {
  overview: "Branch overview",
  customers: "Customers",
  accounts: "Accounts",
  transactions: "Transactions",
  operations: "Operations",
  loans: "Loans",
  staffAccess: "Staff access",
  reports: "Reports",
  audit: "Audit log",
};

const SECTION_SLUGS: Record<StaffSection, string> = {
  overview: "",
  customers: "/customers",
  accounts: "/accounts",
  transactions: "/transactions",
  operations: "/operations",
  loans: "/loans",
  staffAccess: "/access",
  reports: "/reports",
  audit: "/audit",
};

const ADMIN_SECTIONS = new Set<StaffSection>([
  "staffAccess",
  "reports",
  "audit",
]);

function resolveSection(pathname: string, basePath: string): StaffSection {
  const normalized = pathname.replace(/\/+$/, "");
  const suffix = normalized.startsWith(basePath)
    ? normalized.slice(basePath.length)
    : "";

  const match = (Object.entries(SECTION_SLUGS) as [StaffSection, string][]).find(
    ([, slug]) => slug === suffix,
  );
  return match ? match[0] : "overview";
}

function HeroBankArt() {
  return (
    <svg
      viewBox="0 0 430 210"
      className="staff-hero-art"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="sm-dots"
          width="15"
          height="15"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1" fill="#a7c1ff" opacity="0.34" />
        </pattern>
        <linearGradient id="sm-glass">
          <stop stopColor="#88adff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#6286f5" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id="sm-roof" x2="1" y2="1">
          <stop stopColor="#b2caff" />
          <stop offset="1" stopColor="#7297ff" />
        </linearGradient>
      </defs>
      <path d="M100 0H430V210H0Z" fill="url(#sm-dots)" />
      <g fill="none" stroke="#9db7ff" opacity="0.45">
        <ellipse
          cx="279"
          cy="113"
          rx="145"
          ry="42"
          transform="rotate(-25 279 113)"
        />
        <ellipse
          cx="279"
          cy="113"
          rx="147"
          ry="58"
          transform="rotate(23 279 113)"
          strokeDasharray="4 6"
        />
        <circle cx="280" cy="110" r="91" opacity="0.38" />
        <circle cx="280" cy="110" r="108" opacity="0.35" />
      </g>
      <g fill="#c2d4ff">
        <circle cx="153" cy="159" r="4" />
        <circle cx="394" cy="65" r="4" />
        <circle cx="380" cy="170" r="3" />
        <circle cx="188" cy="43" r="3" />
      </g>
      <g stroke="#c2d4ff" opacity="0.75">
        <path d="M148 66h13m-6.5-6.5v13m220 35h14m-7-7v14M199 184h9m-4.5-4.5v9" />
      </g>
      <g stroke="#a9c2ff" strokeWidth="1.25" strokeLinejoin="round">
        <path d="m206 90 69-43 76 41-1 11-143 1Z" fill="url(#sm-roof)" />
        <path d="m218 88 57-34 63 34Z" fill="url(#sm-glass)" />
        <path
          d="M214 98h127v9H214zM213 155h132v9H213zM204 164h149v10H204z"
          fill="url(#sm-glass)"
        />
        {[225, 254, 284, 314].map((x) => (
          <g key={x}>
            <path d={`M${x} 108h16v46h-16z`} fill="url(#sm-glass)" />
            <path d={`M${x + 5} 112v38m6-38v38`} opacity="0.55" />
          </g>
        ))}
        <circle cx="277" cy="76" r="6" fill="#567ded" />
      </g>
    </svg>
  );
}

export default function StaffDashboardScreen({
  customers,
  session,
  isAdmin,
  basePath,
  onCustomersChange,
  onSignOut,
  onUnauthorized,
}: StaffDashboardScreenProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const activeSection = resolveSection(location.pathname, basePath);

  const goToSection = useCallback(
    (section: StaffSection) => {
      navigate(`${basePath}${SECTION_SLUGS[section]}`);
    },
    [basePath, navigate],
  );

  const [periodDays, setPeriodDays] = useState(30);
  const [txnFilter, setTxnFilter] = useState<DateFilter>("month");
  const [search, setSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(
    null,
  );
  const [customerAccounts, setCustomerAccounts] = useState<StaffAccount[]>([]);
  const [accountsMessage, setAccountsMessage] = useState("");
  const [allAccounts, setAllAccounts] = useState<StaffAccount[]>([]);
  const [allTransactions, setAllTransactions] = useState<AccountTransaction[]>(
    [],
  );
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState("");
  const [accountSearch, setAccountSearch] = useState("");
  const [accountMessage, setAccountMessage] = useState("Loading accounts…");
  const [notice, setNotice] = useState("");
  const [staffCount, setStaffCount] = useState<number | undefined>(undefined);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loansLoading, setLoansLoading] = useState(false);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);

  const displayName = session.displayName ?? session.username;

  const appendAudit = useCallback(
    (action: string) => {
      setAuditEntries((previous) => [
        {
          id: `${Date.now()}-${previous.length + 1}`,
          action,
          timestamp: new Date().toLocaleString("en-IN"),
          actor: displayName || "Admin",
        },
        ...previous,
      ]);
    },
    [displayName],
  );

  useEffect(() => {
    let cancelled = false;

    async function loadAccounts() {
      try {
        const result = await fetchStaffAccounts();
        if (!cancelled) {
          setAllAccounts(result);
          setAccountMessage("");
        }
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          if (!cancelled) onUnauthorized();
          return;
        }
        if (!cancelled) {
          setAccountMessage(
            error instanceof Error ? error.message : "Could not load accounts.",
          );
        }
      }
    }

    void loadAccounts();
    return () => {
      cancelled = true;
    };
  }, [onUnauthorized]);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;

    async function loadStaffCount() {
      try {
        const result = await fetchStaffUsers();
        if (!cancelled) {
          setStaffCount(result.length);
        }
      } catch (error) {
        if (error instanceof UnauthorizedError && !cancelled) {
          onUnauthorized();
        }
      }
    }

    void loadStaffCount();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, onUnauthorized]);

  const loadLoans = useCallback(async () => {
    setLoansLoading(true);
    try {
      const result = await fetchAllLoans();
      setLoans(result);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
      }
    } finally {
      setLoansLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    void loadLoans();
  }, [loadLoans]);

  const pendingLoanCount = loans.filter(
    (loan) => loan.status === "PENDING",
  ).length;

  useEffect(() => {
    if (allAccounts.length === 0) {
      setAllTransactions([]);
      return;
    }
    let cancelled = false;

    async function loadAllTransactions() {
      setTransactionsLoading(true);
      setTransactionsError("");
      try {
        const batches = await Promise.all(
          allAccounts.map((acc) => fetchAccountTransactions(acc.id)),
        );
        if (!cancelled) {
          const sorted = batches
            .flat()
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            );
          setAllTransactions(sorted);
        }
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          if (!cancelled) onUnauthorized();
          return;
        }
        if (!cancelled) {
          setTransactionsError(
            error instanceof Error
              ? error.message
              : "Could not load transactions.",
          );
        }
      } finally {
        if (!cancelled) {
          setTransactionsLoading(false);
        }
      }
    }

    void loadAllTransactions();
    return () => {
      cancelled = true;
    };
  }, [allAccounts, onUnauthorized]);

  const refreshAfterMutation = useCallback(
    async (message: string) => {
      setNotice(message);
      appendAudit(message);
      try {
        const [nextCustomers, nextAccounts] = await Promise.all([
          fetchStaffCustomers(),
          fetchStaffAccounts(),
        ]);
        onCustomersChange(nextCustomers);
        setAllAccounts(nextAccounts);
        setAccountMessage("");

        if (selectedCustomerId !== null) {
          const nextCustomerAccounts =
            await fetchCustomerAccounts(selectedCustomerId);
          setCustomerAccounts(nextCustomerAccounts);
        }
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          onUnauthorized();
        }
      }
    },
    [appendAudit, onCustomersChange, onUnauthorized, selectedCustomerId],
  );

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;

    return customers.filter((customer) =>
      [
        customer.fullName,
        customer.phoneNumber ?? "",
        customer.username ?? "",
        customer.email,
        String(customer.id),
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [customers, search]);

  const filteredAccounts = useMemo(() => {
    const query = accountSearch.trim().toLowerCase();
    if (!query) return allAccounts;

    return allAccounts.filter((account) =>
      [
        String(account.id),
        String(account.customerId),
        account.accountNumber,
        account.accountType,
        account.currency,
        account.status,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [allAccounts, accountSearch]);

  const accountById = useMemo(
    () => new Map(allAccounts.map((account) => [account.id, account])),
    [allAccounts],
  );

  const primaryCurrency = allAccounts[0]?.currency ?? "INR";

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    let cutoffMs = 0;

    if (txnFilter === "today") {
      const startOfToday = new Date(now);
      startOfToday.setHours(0, 0, 0, 0);
      cutoffMs = startOfToday.getTime();
    } else if (txnFilter === "week") {
      cutoffMs = now.getTime() - 7 * 86_400_000;
    } else if (txnFilter === "month") {
      cutoffMs = now.getTime() - 30 * 86_400_000;
    } else {
      cutoffMs = now.getTime() - 365 * 86_400_000;
    }

    return allTransactions.filter(
      (txn) => new Date(txn.createdAt).getTime() >= cutoffMs,
    );
  }, [allTransactions, txnFilter]);

  async function openCustomer(customerId: number) {
    setSelectedCustomerId(customerId);
    setCustomerAccounts([]);
    setAccountsMessage("Loading accounts…");
    goToSection("customers");

    try {
      const result = await fetchCustomerAccounts(customerId);
      setCustomerAccounts(result);
      setAccountsMessage(
        result.length === 0 ? "No accounts for this customer." : "",
      );
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setAccountsMessage(
        error instanceof Error ? error.message : "Could not load accounts.",
      );
    }
  }

  if (!isAdmin && ADMIN_SECTIONS.has(activeSection)) {
    return <Navigate to={basePath} replace />;
  }

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const isAdminSection = ADMIN_SECTIONS.has(activeSection);
  const pageTitle =
    activeSection === "overview" && isAdmin
      ? "Branch admin overview"
      : SECTION_LABELS[activeSection];

  return (
    <div className="dashboard-layout">
      <aside className="sidebar" aria-label="Staff navigation">
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            S
          </div>
          <div>
            <strong>Sadhya Mudra</strong>
            <span>
              {isAdmin ? "Branch administration" : "Branch operations"}
            </span>
          </div>
        </div>

        <p className="sidebar-label">BRANCH OVERSIGHT</p>
        <nav className="sidebar-nav" aria-label="Branch oversight">
          <button
            type="button"
            className={
              activeSection === "overview"
                ? "sidebar-item active"
                : "sidebar-item"
            }
            aria-current={activeSection === "overview" ? "page" : undefined}
            onClick={() => goToSection("overview")}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
            Overview
          </button>

          <button
            type="button"
            className={
              activeSection === "customers"
                ? "sidebar-item active"
                : "sidebar-item"
            }
            aria-current={activeSection === "customers" ? "page" : undefined}
            onClick={() => goToSection("customers")}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="9" cy="7" r="3" />
              <path d="M3 21v-3a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v3M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5v2" />
            </svg>
            Customers
          </button>

          <button
            type="button"
            className={
              activeSection === "accounts"
                ? "sidebar-item active"
                : "sidebar-item"
            }
            aria-current={activeSection === "accounts" ? "page" : undefined}
            onClick={() => goToSection("accounts")}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 9h18L12 3 3 9Zm0 12h18M5 17h14M7 10v7m5-7v7m5-7v7" />
            </svg>
            Accounts
          </button>

          <button
            type="button"
            className={
              activeSection === "transactions"
                ? "sidebar-item active"
                : "sidebar-item"
            }
            aria-current={activeSection === "transactions" ? "page" : undefined}
            onClick={() => goToSection("transactions")}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4" />
            </svg>
            Transactions
          </button>

          <button
            type="button"
            className={
              activeSection === "operations"
                ? "sidebar-item active"
                : "sidebar-item"
            }
            aria-current={activeSection === "operations" ? "page" : undefined}
            onClick={() => goToSection("operations")}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-10 2 2 4-4" />
            </svg>
            Operations
          </button>

          <button
            type="button"
            className={
              activeSection === "loans" ? "sidebar-item active" : "sidebar-item"
            }
            aria-current={activeSection === "loans" ? "page" : undefined}
            onClick={() => goToSection("loans")}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 10h18M6 6h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm5 7h2" />
            </svg>
            Loans
            {pendingLoanCount > 0 && (
              <span className="sidebar-badge">{pendingLoanCount}</span>
            )}
          </button>
        </nav>

        {isAdmin && (
          <>
            <p className="sidebar-label">ADMIN TOOLS</p>
            <nav className="sidebar-nav" aria-label="Admin tools">
              <button
                type="button"
                className={
                  activeSection === "staffAccess"
                    ? "sidebar-item active"
                    : "sidebar-item"
                }
                aria-current={
                  activeSection === "staffAccess" ? "page" : undefined
                }
                onClick={() => goToSection("staffAccess")}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="7" r="3" />
                  <path d="M3 21v-3a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v3M19 8v6m-3-3h6" />
                </svg>
                Staff access
              </button>

              <button
                type="button"
                className={
                  activeSection === "reports"
                    ? "sidebar-item active"
                    : "sidebar-item"
                }
                aria-current={activeSection === "reports" ? "page" : undefined}
                onClick={() => goToSection("reports")}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6" />
                </svg>
                Reports
              </button>

              <button
                type="button"
                className={
                  activeSection === "audit"
                    ? "sidebar-item active"
                    : "sidebar-item"
                }
                aria-current={activeSection === "audit" ? "page" : undefined}
                onClick={() => goToSection("audit")}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                Audit log
                {auditEntries.length > 0 && (
                  <span className="sidebar-badge">{auditEntries.length}</span>
                )}
              </button>
            </nav>
          </>
        )}

        <div className="sidebar-user">
          <span className="sidebar-avatar" aria-hidden="true">
            {getInitials(displayName)}
          </span>
          <span className="sidebar-user-meta">
            <strong>{displayName || "Staff"}</strong>
            <span>{isAdmin ? "Administrator" : "Branch Staff"}</span>
          </span>
        </div>
      </aside>

      <div className="dashboard-main">
        <AppHeader
          workspace={isAdminSection ? "Admin tools" : "Workspace"}
          page={pageTitle}
          onSignOut={onSignOut}
        />

        <div className="dashboard-content staff-dashboard">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{today}</p>
              <h1 className="display-heading">{pageTitle}</h1>
            </div>

            {activeSection === "overview" && (
              <div className="heading-controls">
                <select
                  className="staff-account-select"
                  aria-label="Date range"
                  value={periodDays}
                  onChange={(event) => setPeriodDays(Number(event.target.value))}
                >
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                </select>
              </div>
            )}
          </div>

          {activeSection === "overview" && (
            <>
              <section className="staff-hero hero-banner">
                <HeroBankArt />
                <div className="staff-hero-content">
                  <span className="hero-pill">
                    <span aria-hidden="true" />
                    {isAdmin ? "BRANCH ADMIN" : "BRANCH STAFF"}
                  </span>
                  <h2>Welcome back, {displayName || "team"}.</h2>
                  <p>
                    {isAdmin
                      ? "Oversee customers, staff, accounts, role allocation, and reports across Sadhya Mudra."
                      : "Manage customers, open accounts, and inspect transactions across your branch."}
                  </p>
                  <div className="staff-hero-actions">
                    <button
                      type="button"
                      className="btn hero-light-btn"
                      onClick={() => goToSection("operations")}
                    >
                      Open operations
                    </button>
                  </div>
                </div>
              </section>

              <BranchActivitySummary
                customers={customers}
                accounts={allAccounts}
                staffCount={isAdmin ? staffCount : undefined}
              />

              <TransactionVolumeChart
                transactions={allTransactions}
                currency={primaryCurrency}
                periodDays={periodDays}
              />

              {isAdmin && (
                <section className="panel admin-activity-card">
                  <div>
                    <h2 className="display-heading">Admin activity</h2>
                    <p className="staff-section-subtitle">
                      {auditEntries.length === 0
                        ? "No admin changes recorded in this session yet."
                        : `${auditEntries.length} recorded change${auditEntries.length === 1 ? "" : "s"} in this session.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => goToSection("audit")}
                  >
                    View audit log →
                  </button>
                </section>
              )}
            </>
          )}

          {activeSection === "customers" && (
            <>
              <section className="panel staff-section">
                <div className="staff-section-toolbar">
                  <div>
                    <h2 className="display-heading">Customer directory</h2>
                    <p className="staff-section-subtitle">
                      {filteredCustomers.length} matching customer
                      {filteredCustomers.length === 1 ? "" : "s"}
                    </p>
                  </div>

                  <label className="staff-search">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="10" cy="10" r="6" />
                      <path d="m15 15 5 5" />
                    </svg>
                    <input
                      type="search"
                      aria-label="Search customers"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Name, phone, email, or ID"
                    />
                  </label>
                </div>

                <div className="staff-rows">
                  {filteredCustomers.map((customer) => (
                    <article className="staff-customer-row" key={customer.id}>
                      <div className="staff-row-main">
                        <span className="staff-row-avatar" aria-hidden="true">
                          {getInitials(customer.fullName)}
                        </span>
                        <div>
                          <strong>{customer.fullName}</strong>
                          <span>
                            ID {customer.id} ·{" "}
                            {customer.phoneNumber ?? "No phone"}
                          </span>
                        </div>
                      </div>

                      <div className="staff-customer-contact">
                        <span>{customer.email}</span>
                      </div>

                      <button
                        type="button"
                        className="btn"
                        onClick={() => openCustomer(customer.id)}
                      >
                        Open customer
                      </button>
                    </article>
                  ))}

                  {filteredCustomers.length === 0 && (
                    <p className="staff-empty">
                      No customers match your search.
                    </p>
                  )}
                </div>
              </section>

              {selectedCustomerId !== null && (
                <section className="panel staff-section">
                  <div className="staff-section-toolbar">
                    <h2 className="display-heading">
                      Accounts for customer #{selectedCustomerId}
                    </h2>
                  </div>

                  {accountsMessage && (
                    <p className="staff-empty" role="status">
                      {accountsMessage}
                    </p>
                  )}

                  <div className="staff-rows">
                    {customerAccounts.map((account) => {
                      const isActive = account.status.toUpperCase() === "ACTIVE";
                      return (
                        <article
                          key={account.id}
                          className="staff-customer-row"
                        >
                          <div>
                            <strong>
                              {account.accountType} · {account.currency}
                            </strong>
                            <span>
                              Account ending ••••{" "}
                              {account.accountNumber.slice(-4)}
                            </span>
                          </div>

                          <div className="staff-customer-contact">
                            <strong className="tabular">
                              {formatMoney(account.balance, account.currency)}
                            </strong>
                            <span
                              className={`status-pill ${isActive ? "positive" : ""}`}
                            >
                              {account.status}
                            </span>
                          </div>

                          <button
                            type="button"
                            className="btn"
                            onClick={() => goToSection("transactions")}
                          >
                            View transactions
                          </button>
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}

          {activeSection === "accounts" && (
            <section className="panel staff-section">
              <div className="staff-section-toolbar">
                <div>
                  <h2 className="display-heading">All accounts</h2>
                  <p className="staff-section-subtitle">
                    {filteredAccounts.length} matching account
                    {filteredAccounts.length === 1 ? "" : "s"}
                  </p>
                </div>

                <label className="staff-search">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="10" cy="10" r="6" />
                    <path d="m15 15 5 5" />
                  </svg>
                  <input
                    type="search"
                    aria-label="Search accounts"
                    value={accountSearch}
                    onChange={(event) => setAccountSearch(event.target.value)}
                    placeholder="Search accounts…"
                  />
                </label>
              </div>

              {accountMessage && (
                <p className="staff-empty" role="status">
                  {accountMessage}
                </p>
              )}

              <div className="staff-rows">
                {filteredAccounts.map((account) => {
                  const isActive = account.status.toUpperCase() === "ACTIVE";
                  return (
                    <article key={account.id} className="staff-customer-row">
                      <div>
                        <strong>
                          {account.accountType} · {account.currency}
                        </strong>
                        <span>
                          Account ending •••• {account.accountNumber.slice(-4)}{" "}
                          · Customer #{account.customerId}
                        </span>
                      </div>

                      <div className="staff-customer-contact">
                        <strong className="tabular">
                          {formatMoney(account.balance, account.currency)}
                        </strong>
                        <span
                          className={`status-pill ${isActive ? "positive" : ""}`}
                        >
                          {account.status}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn"
                        onClick={() => goToSection("transactions")}
                      >
                        View transactions
                      </button>
                    </article>
                  );
                })}
                {filteredAccounts.length === 0 && !accountMessage && (
                  <p className="staff-empty">No accounts match your search.</p>
                )}
              </div>
            </section>
          )}

          {activeSection === "transactions" && (
            <section className="panel staff-section">
              <div className="staff-section-toolbar">
                <div>
                  <h2 className="display-heading">All transactions</h2>
                  <p className="staff-section-subtitle">
                    {filteredTransactions.length} transaction
                    {filteredTransactions.length === 1 ? "" : "s"} in selected
                    period
                  </p>
                </div>

                <div
                  className="txn-filter-tabs"
                  role="tablist"
                  aria-label="Transaction period"
                >
                  {DATE_FILTER_OPTIONS.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      role="tab"
                      aria-selected={txnFilter === option.key}
                      className={
                        txnFilter === option.key
                          ? "txn-filter-tab active"
                          : "txn-filter-tab"
                      }
                      onClick={() => setTxnFilter(option.key)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {transactionsError && (
                <p className="staff-empty" role="alert">
                  {transactionsError}
                </p>
              )}

              {transactionsLoading && allTransactions.length === 0 ? (
                <p className="staff-empty" role="status">
                  Loading transactions…
                </p>
              ) : filteredTransactions.length === 0 ? (
                <p className="staff-empty">
                  No transactions found for this period.
                </p>
              ) : (
                <div className="staff-rows">
                  {filteredTransactions.map((transaction) => {
                    const account = accountById.get(transaction.accountId);
                    const currency = account?.currency ?? primaryCurrency;

                    return (
                      <article
                        key={transaction.id}
                        className="staff-customer-row"
                      >
                        <div>
                          <strong className="capitalize">
                            {transaction.type.replaceAll("_", " ")}
                          </strong>
                          <span>
                            {account
                              ? `Account •••• ${account.accountNumber.slice(-4)} · Customer #${account.customerId}`
                              : `Account #${transaction.accountId}`}{" "}
                            ·{" "}
                            {new Date(transaction.createdAt).toLocaleString(
                              "en-IN",
                            )}
                          </span>
                        </div>

                        <div className="staff-customer-contact">
                          <strong className="tabular">
                            {formatMoney(transaction.amount, currency)}
                          </strong>
                          <span className="tabular">
                            Balance after:{" "}
                            {formatMoney(transaction.balanceAfter, currency)}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeSection === "operations" && (
            <StaffAdminPanel
              customers={customers}
              accounts={allAccounts}
              onDataChanged={refreshAfterMutation}
              onUnauthorized={onUnauthorized}
            />
          )}

          {activeSection === "loans" && (
            <LoanManagementPanel
              customers={customers}
              accounts={allAccounts}
              loans={loans}
              loading={loansLoading}
              canApprove={isAdmin}
              onLoansChanged={async (msg) => {
                await loadLoans();
                await refreshAfterMutation(msg);
              }}
              onUnauthorized={onUnauthorized}
            />
          )}

          {activeSection === "staffAccess" && isAdmin && (
            <StaffAccessPanel
              currentUsername={session.username}
              onAction={(msg) => {
                setNotice(msg);
                appendAudit(msg);
                void fetchStaffUsers()
                  .then((list) => setStaffCount(list.length))
                  .catch(() => {});
              }}
              onUnauthorized={onUnauthorized}
            />
          )}

          {activeSection === "reports" && isAdmin && (
            <StaffReportsPanel
              customers={customers}
              accounts={allAccounts}
              transactions={allTransactions}
              onExportMessage={(msg) => {
                setNotice(msg);
                appendAudit(msg);
              }}
            />
          )}

          {activeSection === "audit" && isAdmin && (
            <section className="panel staff-section">
              <div className="staff-section-toolbar">
                <div>
                  <h2 className="display-heading">Session audit log</h2>
                  <p className="staff-section-subtitle">
                    Admin actions performed during this browser session.
                  </p>
                </div>
              </div>

              <div className="staff-rows">
                {auditEntries.map((entry) => (
                  <article className="staff-customer-row" key={entry.id}>
                    <div>
                      <strong>{entry.action}</strong>
                      <span>
                        Actor: {entry.actor} · {entry.timestamp}
                      </span>
                    </div>
                    <span className="status-pill positive">Recorded</span>
                  </article>
                ))}
                {auditEntries.length === 0 && (
                  <p className="staff-empty">
                    No admin actions have been recorded yet.
                  </p>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      {notice && (
        <div className="staff-toast" role="status">
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
