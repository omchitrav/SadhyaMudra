import { Outlet, useLocation, useNavigate } from "react-router-dom";
import AppHeader from "./AppHeader";
import AppNavigation from "./AppNavigation";
import type { Account } from "../../features/accounts/types/account";

type CustomerLayoutProps = {
  accounts: Account[];
  username: string;
  onSignOut: () => void;
};

export default function CustomerLayout({
  accounts,
  username,
  onSignOut,
}: CustomerLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const activeScreen: "accounts" | "transactions" | "loans" | "profile" =
    location.pathname.startsWith("/transactions")
      ? "transactions"
      : location.pathname.startsWith("/loans")
        ? "loans"
        : location.pathname.startsWith("/profile")
          ? "profile"
          : "accounts";

  const pageLabel =
    activeScreen === "transactions"
      ? "Transactions"
      : activeScreen === "loans"
        ? "Loans"
        : activeScreen === "profile"
          ? "Profile"
          : "Accounts";

  return (
    <div className="dashboard-layout">
      <AppNavigation
        activeScreen={activeScreen}
        hasSelectedAccount={accounts.length > 0}
        username={username}
        onNavigate={(nextScreen) => {
          if (nextScreen === "accounts") {
            navigate("/accounts");
          } else if (nextScreen === "loans") {
            navigate("/loans");
          } else if (nextScreen === "profile") {
            navigate("/profile");
          } else if (accounts.length > 0) {
            const match = location.pathname.match(/^\/transactions\/(\d+)$/);
            const targetId = match ? match[1] : String(accounts[0].id);
            navigate(`/transactions/${targetId}`);
          }
        }}
      />

      <div className="dashboard-main">
        <AppHeader
          workspace="Personal banking"
          page={pageLabel}
          onSignOut={onSignOut}
        />

        <div className="dashboard-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
