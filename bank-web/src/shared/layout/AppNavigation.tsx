import { getInitials } from "../utils/format";
import "./AppNavigation.css";

type AppNavigationProps = {
  activeScreen: "accounts" | "transactions" | "loans" | "profile";
  hasSelectedAccount: boolean;
  username: string;
  onNavigate: (
    screen: "accounts" | "transactions" | "loans" | "profile",
  ) => void;
};

export default function AppNavigation({
  activeScreen,
  hasSelectedAccount,
  username,
  onNavigate,
}: AppNavigationProps) {
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar-brand">
        <div className="brand-mark" aria-hidden="true">
          S
        </div>
        <div>
          <strong>Sadhya Mudra</strong>
          <span>Personal banking</span>
        </div>
      </div>

      <p className="sidebar-label">PERSONAL BANKING</p>

      <nav className="sidebar-nav">
        <button
          type="button"
          className={
            activeScreen === "accounts" ? "sidebar-item active" : "sidebar-item"
          }
          aria-current={activeScreen === "accounts" ? "page" : undefined}
          onClick={() => onNavigate("accounts")}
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
            <rect x="3" y="5" width="18" height="15" rx="2" />
            <path d="M21 10h-6v5h6m-4-2.5h.01M4 5l13-3v3" />
          </svg>
          Accounts
        </button>

        <button
          type="button"
          className={
            activeScreen === "transactions"
              ? "sidebar-item active"
              : "sidebar-item"
          }
          aria-current={activeScreen === "transactions" ? "page" : undefined}
          disabled={!hasSelectedAccount}
          onClick={() => onNavigate("transactions")}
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
            activeScreen === "loans" ? "sidebar-item active" : "sidebar-item"
          }
          aria-current={activeScreen === "loans" ? "page" : undefined}
          onClick={() => onNavigate("loans")}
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
          Loans
        </button>

        <button
          type="button"
          className={
            activeScreen === "profile" ? "sidebar-item active" : "sidebar-item"
          }
          aria-current={activeScreen === "profile" ? "page" : undefined}
          onClick={() => onNavigate("profile")}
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
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2" />
          </svg>
          Profile
        </button>
      </nav>

      <button
        type="button"
        className="sidebar-user"
        onClick={() => onNavigate("profile")}
      >
        <span className="sidebar-avatar" aria-hidden="true">
          {getInitials(username)}
        </span>
        <span className="sidebar-user-meta">
          <strong>{username || "Customer"}</strong>
          <span>Personal account</span>
        </span>
      </button>
    </aside>
  );
}
