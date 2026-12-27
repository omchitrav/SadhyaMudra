import { useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { fetchMyTransactions } from "../api/transactionsApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import { formatMoney } from "../../../shared/utils/format";
import type { Account } from "../../accounts/types/account";
import type { AccountTransaction } from "../types/transaction";
import "./TransactionScreen.css";

type TransactionsScreenProps = {
  accounts: Account[];
  onUnauthorized: () => void;
};

export default function TransactionsScreen({
  accounts,
  onUnauthorized,
}: TransactionsScreenProps) {
  const { accountId: accountIdParam } = useParams();
  const parsedId = Number(accountIdParam);
  const isValidAccountId =
    Boolean(accountIdParam) && Number.isInteger(parsedId) && parsedId > 0;
  const accountId = isValidAccountId ? parsedId : 0;

  const selectedAccount = accounts.find((account) => account.id === accountId);
  const accountNumber = selectedAccount?.accountNumber;
  const currency = selectedAccount?.currency ?? "INR";

  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("Loading transactions…");

  useEffect(() => {
    if (!isValidAccountId) return;
    let cancelled = false;

    async function loadTransactions() {
      setMessage("Loading transactions…");

      try {
        const data = await fetchMyTransactions(accountId);
        if (!cancelled) {
          setTransactions(data);
          setMessage(data.length === 0 ? "No transactions yet." : "");
        }
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          if (!cancelled) onUnauthorized();
          return;
        }
        if (!cancelled) {
          setTransactions([]);
          setMessage(
            error instanceof Error
              ? error.message
              : "Could not load transactions.",
          );
        }
      }
    }

    void loadTransactions();

    return () => {
      cancelled = true;
    };
  }, [accountId, isValidAccountId, onUnauthorized]);

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return transactions;

    return transactions.filter((transaction) =>
      [
        transaction.type.replaceAll("_", " "),
        transaction.transferReference ?? "",
        String(transaction.id),
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [search, transactions]);

  if (!isValidAccountId) {
    return <Navigate to="/accounts" replace />;
  }

  return (
    <section className="transactions-screen">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Account activity</p>
          <h1 className="display-heading">Transactions</h1>
          <p className="transactions-account">
            {accountNumber
              ? `Account ending in •••• ${accountNumber.slice(-4)} · ${currency}`
              : `Account #${accountId}`}
          </p>
        </div>
      </div>

      <section className="panel table-panel">
        <div className="table-toolbar">
          <div>
            <h2 className="display-heading">Transaction history</h2>
            <p className="table-subtitle">
              {transactions.length} recorded transaction
              {transactions.length === 1 ? "" : "s"}
            </p>
          </div>

          <label className="table-search">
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
              aria-label="Search transactions"
              placeholder="Search transactions"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        {message && (
          <p className="table-status" role="status">
            {message}
          </p>
        )}

        {transactions.length > 0 && (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Transaction</th>
                  <th scope="col">Date</th>
                  <th scope="col" className="align-right">
                    Amount
                  </th>
                  <th scope="col" className="align-right">
                    Balance after
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((transaction) => {
                  const isCredit = transaction.type
                    .toUpperCase()
                    .includes("DEPOSIT");

                  return (
                    <tr key={transaction.id}>
                      <td>
                        <div className="txn-cell">
                          <span
                            className={`txn-icon ${isCredit ? "credit" : ""}`}
                            aria-hidden="true"
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              {isCredit ? (
                                <path d="M17 7 7 17m10 0H7V7" />
                              ) : (
                                <path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4" />
                              )}
                            </svg>
                          </span>
                          <div>
                            <strong>
                              {transaction.type.replaceAll("_", " ")}
                            </strong>
                            <span>
                              Ref #{transaction.id}
                              {transaction.transferReference
                                ? ` · ${transaction.transferReference}`
                                : ""}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="muted-cell">
                        {new Date(transaction.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td
                        className={`align-right amount-cell tabular ${
                          isCredit ? "positive-amount" : ""
                        }`}
                      >
                        {formatMoney(transaction.amount, currency)}
                      </td>
                      <td className="align-right muted-cell tabular">
                        {formatMoney(transaction.balanceAfter, currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredTransactions.length === 0 && (
              <p className="table-status">
                No transactions match your search.
              </p>
            )}
          </div>
        )}
      </section>
    </section>
  );
}
