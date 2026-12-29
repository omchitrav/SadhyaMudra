import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import CustomerLayout from "./shared/layout/CustomerLayout";
import SignInScreen from "./features/auth/screens/SignInScreen";
import AccountsScreen from "./features/accounts/screens/AccountScreen";
import CustomerLoansScreen from "./features/loans/screens/CustomerLoansScreen";
import TransactionsScreen from "./features/transactions/screens/TransactionScreen";
import ProfileScreen from "./features/profile/screens/ProfileScreen";
import StaffDashboardScreen from "./features/staff/screens/StaffDashboardScreen";
import {
  fetchCurrentSession,
  logout,
  type AuthSession,
} from "./features/auth/api/authApi";
import { fetchMyAccounts } from "./features/accounts/api/accountApi";
import { fetchStaffCustomers } from "./features/staff/api/staffApi";
import { UnauthorizedError } from "./shared/api/apiClient";
import type { Account } from "./features/accounts/types/account";
import type { StaffCustomer } from "./features/staff/types/staffCustomer";
import "./App.css";

export default function App() {
  const navigate = useNavigate();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [staffCustomers, setStaffCustomers] = useState<StaffCustomer[]>([]);
  const [message, setMessage] = useState("");
  const [restoringSession, setRestoringSession] = useState(true);

  const resetToSignIn = useCallback(
    (nextMessage = "") => {
      setSession(null);
      setAccounts([]);
      setStaffCustomers([]);
      setMessage(nextMessage);
      navigate("/signin", { replace: true });
    },
    [navigate],
  );

  const handleUnauthorized = useCallback(() => {
    resetToSignIn("Your session expired. Please sign in again.");
  }, [resetToSignIn]);

  const refreshMyAccounts = useCallback(async () => {
    try {
      const loadedAccounts = await fetchMyAccounts();
      setAccounts(loadedAccounts);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        handleUnauthorized();
      }
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const currentSession = await fetchCurrentSession();
        if (!currentSession || cancelled) return;

        if (currentSession.role === "CUSTOMER") {
          const loadedAccounts = await fetchMyAccounts();
          if (!cancelled) {
            setSession(currentSession);
            setAccounts(loadedAccounts);
            setStaffCustomers([]);
          }
        } else {
          const loadedCustomers = await fetchStaffCustomers();
          if (!cancelled) {
            setSession(currentSession);
            setAccounts([]);
            setStaffCustomers(loadedCustomers);
          }
        }
      } catch (error) {
        if (!cancelled && !(error instanceof UnauthorizedError)) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Could not verify your session.",
          );
        }
      } finally {
        if (!cancelled) {
          setRestoringSession(false);
        }
      }
    }

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthenticated = useCallback(
    async (nextSession: AuthSession) => {
      setMessage("");
      try {
        if (nextSession.role === "CUSTOMER") {
          const loadedAccounts = await fetchMyAccounts();
          setSession(nextSession);
          setAccounts(loadedAccounts);
          setStaffCustomers([]);
          navigate("/accounts", { replace: true });
        } else {
          const loadedCustomers = await fetchStaffCustomers();
          setSession(nextSession);
          setAccounts([]);
          setStaffCustomers(loadedCustomers);
          navigate(nextSession.role === "ADMIN" ? "/admin" : "/staff", {
            replace: true,
          });
        }
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          resetToSignIn("Session could not be initialized. Please try again.");
        } else {
          setMessage(
            error instanceof Error
              ? error.message
              : "Could not load your dashboard.",
          );
        }
      }
    },
    [navigate, resetToSignIn],
  );

  async function signOut() {
    try {
      await logout();
    } catch {
      // Clear local UI state even if the server session is already gone.
    }
    resetToSignIn("");
  }

  const homePath = !session
    ? "/signin"
    : session.role === "CUSTOMER"
      ? "/accounts"
      : session.role === "ADMIN"
        ? "/admin"
        : "/staff";

  return (
    <main className="app-shell">
      {restoringSession ? (
        <p className="session-loading" role="status">
          Checking session…
        </p>
      ) : (
        <Routes>
          <Route
            path="/signin"
            element={
              session ? (
                <Navigate to={homePath} replace />
              ) : (
                <SignInScreen
                  message={message}
                  onAuthenticated={handleAuthenticated}
                />
              )
            }
          />

          <Route
            path="/staff/*"
            element={
              session?.role === "STAFF" ? (
                <StaffDashboardScreen
                  customers={staffCustomers}
                  session={session}
                  isAdmin={false}
                  basePath="/staff"
                  onCustomersChange={setStaffCustomers}
                  onSignOut={signOut}
                  onUnauthorized={handleUnauthorized}
                />
              ) : (
                <Navigate to={homePath} replace />
              )
            }
          />

          <Route
            path="/admin/*"
            element={
              session?.role === "ADMIN" ? (
                <StaffDashboardScreen
                  customers={staffCustomers}
                  session={session}
                  isAdmin
                  basePath="/admin"
                  onCustomersChange={setStaffCustomers}
                  onSignOut={signOut}
                  onUnauthorized={handleUnauthorized}
                />
              ) : (
                <Navigate to={homePath} replace />
              )
            }
          />

          <Route
            element={
              session?.role === "CUSTOMER" ? (
                <CustomerLayout
                  accounts={accounts}
                  username={session.displayName ?? session.username}
                  onSignOut={signOut}
                />
              ) : (
                <Navigate to={homePath} replace />
              )
            }
          >
            <Route
              path="/accounts"
              element={
                <AccountsScreen
                  accounts={accounts}
                  onViewTransactions={(accountId) =>
                    navigate(`/transactions/${accountId}`)
                  }
                  onAccountsChanged={refreshMyAccounts}
                  onUnauthorized={handleUnauthorized}
                />
              }
            />
            <Route
              path="/transactions/:accountId"
              element={
                <TransactionsScreen
                  accounts={accounts}
                  onUnauthorized={handleUnauthorized}
                />
              }
            />
            <Route
              path="/loans"
              element={
                <CustomerLoansScreen onUnauthorized={handleUnauthorized} />
              }
            />
            <Route
              path="/profile"
              element={<ProfileScreen onUnauthorized={handleUnauthorized} />}
            />
          </Route>

          <Route path="*" element={<Navigate to={homePath} replace />} />
        </Routes>
      )}
    </main>
  );
}
