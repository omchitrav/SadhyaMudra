import type { StaffCustomer } from "../types/staffCustomer";
import type { StaffAccount } from "../types/staffAccount";
import type { AccountTransaction } from "../../transactions/types/transaction";
import { formatMoney } from "../../../shared/utils/format";

type StaffReportsPanelProps = {
  customers: StaffCustomer[];
  accounts: StaffAccount[];
  transactions: AccountTransaction[];
  onExportMessage: (message: string) => void;
};

function escapeCsvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  const safe = /^\s*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

function downloadCsv(filename: string, rows: Array<Array<string | number | null>>) {
  const csv = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function StaffReportsPanel({
  customers,
  accounts,
  transactions,
  onExportMessage,
}: StaffReportsPanelProps) {
  const totalsByCurrency = accounts.reduce<Record<string, number>>(
    (acc, account) => {
      acc[account.currency] = (acc[account.currency] ?? 0) + account.balance;
      return acc;
    },
    {},
  );

  const countByType = accounts.reduce<Record<string, number>>((acc, account) => {
    acc[account.accountType] = (acc[account.accountType] ?? 0) + 1;
    return acc;
  }, {});

  const countByStatus = accounts.reduce<Record<string, number>>(
    (acc, account) => {
      acc[account.status] = (acc[account.status] ?? 0) + 1;
      return acc;
    },
    {},
  );

  function exportCustomers() {
    downloadCsv("sadhya-mudra-customers.csv", [
      ["ID", "Full Name", "Username", "Email", "Created At"],
      ...customers.map((c) => [c.id, c.fullName, c.username, c.email, c.createdAt]),
    ]);
    onExportMessage("Customers CSV downloaded.");
  }

  function exportAccounts() {
    downloadCsv("sadhya-mudra-accounts.csv", [
      [
        "ID",
        "Customer ID",
        "Account Number",
        "Type",
        "Currency",
        "Balance",
        "Status",
        "Created At",
      ],
      ...accounts.map((a) => [
        a.id,
        a.customerId,
        a.accountNumber,
        a.accountType,
        a.currency,
        a.balance.toFixed(2),
        a.status,
        a.createdAt,
      ]),
    ]);
    onExportMessage("Accounts CSV downloaded.");
  }

  function exportTransactions() {
    if (transactions.length === 0) return;
    downloadCsv("sadhya-mudra-all-transactions.csv", [
      ["ID", "Account ID", "Type", "Amount", "Balance After", "Reference", "Created At"],
      ...transactions.map((t) => [
        t.id,
        t.accountId,
        t.type,
        t.amount.toFixed(2),
        t.balanceAfter.toFixed(2),
        t.transferReference,
        t.createdAt,
      ]),
    ]);
    onExportMessage(`Exported ${transactions.length} transactions to CSV.`);
  }

  return (
    <div className="reports-stack">
      <div className="reports-summary-grid">
        <section className="panel report-card">
          <h2 className="display-heading">Deposits by currency</h2>
          <dl className="report-list">
            {Object.entries(totalsByCurrency).length === 0 ? (
              <p className="staff-empty">No accounts loaded yet.</p>
            ) : (
              Object.entries(totalsByCurrency).map(([currency, amount]) => (
                <div className="report-row" key={currency}>
                  <dt>{currency}</dt>
                  <dd className="tabular">
                    {formatMoney(amount, currency)}
                  </dd>
                </div>
              ))
            )}
          </dl>
        </section>

        <section className="panel report-card">
          <h2 className="display-heading">Accounts by type</h2>
          <dl className="report-list">
            {Object.entries(countByType).length === 0 ? (
              <p className="staff-empty">No accounts loaded yet.</p>
            ) : (
              Object.entries(countByType).map(([type, count]) => (
                <div className="report-row" key={type}>
                  <dt>{type}</dt>
                  <dd className="tabular">{count}</dd>
                </div>
              ))
            )}
          </dl>
        </section>

        <section className="panel report-card">
          <h2 className="display-heading">Accounts by status</h2>
          <dl className="report-list">
            {Object.entries(countByStatus).length === 0 ? (
              <p className="staff-empty">No accounts loaded yet.</p>
            ) : (
              Object.entries(countByStatus).map(([status, count]) => (
                <div className="report-row" key={status}>
                  <dt>
                    <span
                      className={`status-pill ${status.toUpperCase() === "ACTIVE" ? "positive" : ""}`}
                    >
                      {status}
                    </span>
                  </dt>
                  <dd className="tabular">{count}</dd>
                </div>
              ))
            )}
          </dl>
        </section>
      </div>

      <section className="panel report-card">
        <h2 className="display-heading">Export reports</h2>
        <p className="staff-section-subtitle">
          Download live branch records as CSV files for auditing or review.
        </p>

        <div className="report-export-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={exportCustomers}
            disabled={customers.length === 0}
          >
            Export customers ({customers.length})
          </button>

          <button
            type="button"
            className="btn"
            onClick={exportAccounts}
            disabled={accounts.length === 0}
          >
            Export accounts ({accounts.length})
          </button>

          <button
            type="button"
            className="btn"
            onClick={exportTransactions}
            disabled={transactions.length === 0}
          >
            Export transactions ({transactions.length})
          </button>
        </div>
      </section>
    </div>
  );
}
