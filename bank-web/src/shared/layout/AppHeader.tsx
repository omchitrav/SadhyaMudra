import type { ReactNode } from "react";

type AppHeaderProps = {
  workspace: string;
  page: string;
  actions?: ReactNode;
  onSignOut?: () => void;
};

export default function AppHeader({
  workspace,
  page,
  actions,
  onSignOut,
}: AppHeaderProps) {
  return (
    <header className="topbar">
      <div className="topbar-breadcrumb">
        <span>{workspace}</span>
        <span className="topbar-sep" aria-hidden="true">
          /
        </span>
        <strong>{page}</strong>
      </div>

      <div className="topbar-actions">
        {actions}

        {onSignOut && (
          <button type="button" className="btn" onClick={onSignOut}>
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 4H5v16h5m0-8h10m-4-4 4 4-4 4" />
            </svg>
            Log out
          </button>
        )}
      </div>
    </header>
  );
}
