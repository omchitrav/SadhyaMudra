import { useEffect, useState, type FormEvent } from "react";
import { fetchMyProfile, updateMyProfile } from "../api/profileApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import { getInitials } from "../../../shared/utils/format";
import type { CustomerProfile } from "../types/profile";
import "./ProfileScreen.css";

type ProfileScreenProps = {
  onUnauthorized: () => void;
};

export default function ProfileScreen({ onUnauthorized }: ProfileScreenProps) {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("Loading profile…");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        const data = await fetchMyProfile();
        if (!cancelled) {
          setProfile(data);
          setFullName(data.fullName);
          setEmail(data.email);
          setMessage("");
        }
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          if (!cancelled) onUnauthorized();
          return;
        }
        if (!cancelled) {
          setMessage(
            error instanceof Error ? error.message : "Could not load profile.",
          );
        }
      }
    }

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [onUnauthorized]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const updated = await updateMyProfile(fullName, email);
      setProfile(updated);
      setFullName(updated.fullName);
      setEmail(updated.email);
      setEditing(false);
      setMessage("Profile updated.");
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      setMessage(
        error instanceof Error ? error.message : "Could not update profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    if (profile) {
      setFullName(profile.fullName);
      setEmail(profile.email);
    }
    setEditing(false);
    setMessage("");
  }

  return (
    <section className="profile-screen">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Personal details</p>
          <h1 className="display-heading">My profile</h1>
        </div>
      </div>

      {profile && (
        <section className="profile-summary panel" aria-label="Profile summary">
          <div className="profile-cover hero-banner" />
          <div className="profile-summary-body">
            <div className="profile-identity">
              <span className="profile-avatar" aria-hidden="true">
                {getInitials(profile.fullName)}
              </span>
              <h2 className="display-heading">{profile.fullName}</h2>
              <p>
                {profile.username ? `@${profile.username} · ` : ""}
                {profile.phoneNumber ? `${profile.phoneNumber} · ` : ""}Customer
                since {new Date(profile.createdAt).toLocaleDateString("en-IN")}
              </p>
            </div>
            <span className="status-pill positive">Active</span>
          </div>
        </section>
      )}

      {message && (
        <p className="profile-message" role="status">
          {message}
        </p>
      )}

      {profile && (
        <form className="profile-card panel" onSubmit={handleSave}>
          <div className="profile-card-head">
            <span className="profile-card-icon" aria-hidden="true">
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2" />
              </svg>
            </span>
            <div>
              <h2 className="display-heading">Contact details</h2>
              <p>Update your name and email address.</p>
            </div>
          </div>

          <div className="profile-fields">
            <label>
              Full name
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                disabled={!editing || saving}
                required
                maxLength={100}
              />
            </label>

            <label>
              Username
              <input value={profile.username ?? "Not set"} disabled />
            </label>

            <label>
              Phone number (for OTP)
              <input value={profile.phoneNumber ?? "Not set"} disabled />
            </label>

            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={!editing || saving}
                required
                maxLength={255}
              />
            </label>

            <label>
              Customer since
              <input
                value={new Date(profile.createdAt).toLocaleDateString("en-IN")}
                disabled
              />
            </label>
          </div>

          <div className="profile-actions">
            {editing ? (
              <>
                <button
                  key="save"
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
                <button
                  key="cancel"
                  type="button"
                  className="btn"
                  onClick={cancelEdit}
                  disabled={saving}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                key="edit"
                type="button"
                className="btn btn-primary"
                onClick={() => setEditing(true)}
              >
                Edit profile
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
