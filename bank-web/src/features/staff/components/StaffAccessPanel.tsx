import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  createStaffUser,
  fetchStaffUsers,
  updateStaffUserRole,
  updateStaffUserStatus,
} from "../api/staffApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import { getInitials } from "../../../shared/utils/format";
import type { StaffRole, StaffUser } from "../types/staffUser";
import "./StaffAdminPanel.css";

type StaffAccessPanelProps = {
  currentUsername: string;
  onAction: (message: string) => void;
  onUnauthorized: () => void;
};

export default function StaffAccessPanel({
  currentUsername,
  onAction,
  onUnauthorized,
}: StaffAccessPanelProps) {
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Create staff ID form state
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("STAFF");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadStaffDirectory = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await fetchStaffUsers();
      setStaffUsers(data);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setLoadError(
        error instanceof Error
          ? error.message
          : "Could not load staff accounts.",
      );
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    void loadStaffDirectory();
  }, [loadStaffDirectory]);

  async function handleCreateStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError("");

    if (password.length < 8) {
      setCreateError("Temporary password must be at least 8 characters.");
      return;
    }

    setCreating(true);
    try {
      const created = await createStaffUser({
        fullName: fullName.trim(),
        username: username.trim().toLowerCase(),
        password,
        role,
      });

      setStaffUsers((previous) => [created, ...previous]);
      setFullName("");
      setUsername("");
      setPassword("");
      setRole("STAFF");
      onAction(`Staff ID "${created.username}" created (${created.role}).`);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setCreateError(
        error instanceof Error ? error.message : "Could not create staff ID.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleRoleChange(member: StaffUser, nextRole: StaffRole) {
    if (nextRole === member.role) return;
    setUpdatingId(member.id);
    setLoadError("");

    try {
      const updated = await updateStaffUserRole(member.id, nextRole);
      setStaffUsers((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
      onAction(`Updated "${updated.username}" role to ${updated.role}.`);
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setLoadError(
        error instanceof Error ? error.message : "Could not update staff role.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleToggleStatus(member: StaffUser) {
    setUpdatingId(member.id);
    setLoadError("");

    try {
      const updated = await updateStaffUserStatus(member.id, !member.enabled);
      setStaffUsers((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
      onAction(
        `Staff ID "${updated.username}" ${updated.enabled ? "enabled" : "disabled"}.`,
      );
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setLoadError(
        error instanceof Error
          ? error.message
          : "Could not update staff status.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="admin-grid">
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
              <circle cx="9" cy="7" r="3" />
              <path d="M3 21v-3a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v3M19 8v6m-3-3h6" />
            </svg>
          </span>
          <div>
            <h2 className="display-heading">Create staff ID</h2>
            <p>
              Issue a new branch staff login with a role and temporary password.
            </p>
          </div>
        </div>

        <form className="admin-form" onSubmit={handleCreateStaff}>
          <div className="admin-field-row">
            <label>
              Full name
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="e.g. Rohan Deshmukh"
                maxLength={100}
                required
              />
            </label>

            <label>
              Staff username
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="e.g. rohan.branch"
                maxLength={60}
                autoComplete="off"
                required
              />
            </label>

            <label>
              Temporary password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Min 8 characters"
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>

            <label>
              Access tier
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as StaffRole)}
              >
                <option value="STAFF">STAFF (Branch oversight)</option>
                <option value="ADMIN">ADMIN (Full administration)</option>
              </select>
            </label>
          </div>

          {createError && (
            <p className="admin-error" role="alert">
              {createError}
            </p>
          )}

          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={creating}
            >
              {creating ? "Creating staff ID…" : "Create staff ID"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel staff-section admin-card-wide">
        <div className="staff-section-toolbar">
          <div>
            <h2 className="display-heading">Staff directory</h2>
            <p className="staff-section-subtitle">
              {staffUsers.length} registered staff account
              {staffUsers.length === 1 ? "" : "s"}
            </p>
          </div>

          <button
            type="button"
            className="btn"
            onClick={() => void loadStaffDirectory()}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>

        {loadError && (
          <p className="staff-empty" role="alert">
            {loadError}
          </p>
        )}

        {loading && staffUsers.length === 0 ? (
          <p className="staff-empty" role="status">
            Loading staff accounts…
          </p>
        ) : staffUsers.length === 0 && !loadError ? (
          <p className="staff-empty">
            No database staff IDs created yet. Create the first staff account
            above.
          </p>
        ) : (
          <div className="staff-rows">
            {staffUsers.map((member) => {
              const isSelf =
                member.username.toLowerCase() === currentUsername.toLowerCase();
              return (
                <article className="staff-customer-row" key={member.id}>
                  <div className="staff-row-main">
                    <span className="staff-row-avatar" aria-hidden="true">
                      {getInitials(member.fullName)}
                    </span>
                    <div>
                      <strong>{member.fullName}</strong>
                      <span>
                        @{member.username} · {member.role} · Added{" "}
                        {new Date(member.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <div className="staff-customer-contact">
                    <span
                      className={`status-pill ${member.enabled ? "positive" : "pending"}`}
                    >
                      {member.enabled ? "Active" : "Disabled"}
                    </span>
                  </div>

                  <select
                    className="staff-account-select"
                    aria-label={`Role for ${member.username}`}
                    value={member.role}
                    disabled={updatingId === member.id || isSelf}
                    onChange={(event) =>
                      void handleRoleChange(
                        member,
                        event.target.value as StaffRole,
                      )
                    }
                  >
                    <option value="STAFF">STAFF</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>

                  <button
                    type="button"
                    className="btn"
                    disabled={updatingId === member.id || isSelf}
                    title={
                      isSelf
                        ? "You cannot disable your own active session"
                        : undefined
                    }
                    onClick={() => void handleToggleStatus(member)}
                  >
                    {updatingId === member.id
                      ? "Saving…"
                      : member.enabled
                        ? "Disable"
                        : "Enable"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
