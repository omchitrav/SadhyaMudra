import SignInForm from "../components/SignInForm";
import type { AuthSession } from "../api/authApi";
import "./SignInScreen.css";

type SignInScreenProps = {
  message: string;
  onAuthenticated: (session: AuthSession) => Promise<void>;
};

export default function SignInScreen({
  message,
  onAuthenticated,
}: SignInScreenProps) {
  return (
    <section className="signin-page">
      <aside className="signin-hero hero-banner">
        <div className="signin-brand">
          <div className="brand-mark" aria-hidden="true">
            S
          </div>
          <span>Sadhya Mudra</span>
        </div>

        <div className="signin-hero-copy">
          <p className="signin-badge">
            <span aria-hidden="true" />
            Digital banking
          </p>
          <h1>Welcome to Sadhya Mudra.</h1>
          <p className="signin-hero-text">
            Manage everyday banking or oversee branch operations from one secure
            workspace.
          </p>
        </div>

        <p className="signin-hero-foot">Sadhya Mudra · Secure session access</p>
      </aside>

      <div className="signin-pane">
        <SignInForm
          initialMessage={message}
          onAuthenticated={onAuthenticated}
        />
      </div>
    </section>
  );
}
