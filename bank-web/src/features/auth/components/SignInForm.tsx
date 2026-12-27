import { useState, type FormEvent } from "react";
import {
  loginStaff,
  sendCustomerOtp,
  startCustomerLogin,
  verifyCustomerOtp,
  type AuthSession,
  type LoginType,
} from "../api/authApi";
import { UnauthorizedError } from "../../../shared/api/apiClient";
import "./SignInForm.css";

type SignInFormProps = {
  initialMessage: string;
  onAuthenticated: (session: AuthSession) => Promise<void>;
};

type CustomerStep = "credentials" | "phone" | "otp";

export default function SignInForm({
  initialMessage,
  onAuthenticated,
}: SignInFormProps) {
  const [loginType, setLoginType] = useState<LoginType>("CUSTOMER");
  const [customerStep, setCustomerStep] = useState<CustomerStep>("credentials");

  // Shared / step fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");

  // UI feedback
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  function resetCustomerFlow() {
    setCustomerStep("credentials");
    setChallengeId("");
    setMaskedPhone("");
    setPhoneNumber("");
    setOtp("");
    setPassword("");
    setError("");
    setInfo("");
  }

  function switchTab(nextType: LoginType) {
    if (nextType === loginType) return;
    setLoginType(nextType);
    setUsername("");
    setPassword("");
    resetCustomerFlow();
  }

  async function handleCustomerCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");

    try {
      const challenge = await startCustomerLogin(username.trim(), password);
      setChallengeId(challenge.challengeId);
      setMaskedPhone(challenge.maskedPhone);
      setPassword("");
      setCustomerStep("phone");
      setInfo(`Confirm your registered mobile number (${challenge.maskedPhone}).`);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setError("Invalid username or password.");
      } else {
        setError(err instanceof Error ? err.message : "Sign-in failed.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handlePhoneConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");

    const digits = phoneNumber.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setError("Enter a valid phone number (10 to 15 digits).");
      setLoading(false);
      return;
    }

    try {
      const result = await sendCustomerOtp(challengeId, digits);
      setOtp("");
      setCustomerStep("otp");
      setInfo(
        result.message ||
          `OTP sent to ${maskedPhone}. Expires in ${Math.round(result.expiresInSeconds / 60)} min.`,
      );
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setError("Login challenge expired. Please start again.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Phone number did not match our records.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setLoading(true);
    setError("");
    setInfo("");

    try {
      const digits = phoneNumber.replace(/\D/g, "");
      const result = await sendCustomerOtp(challengeId, digits);
      setOtp("");
      setInfo(result.message || `New OTP sent to ${maskedPhone}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not resend OTP right now.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");

    const cleanedOtp = otp.replace(/\D/g, "");
    if (cleanedOtp.length !== 6) {
      setError("Enter the 6-digit OTP.");
      setLoading(false);
      return;
    }

    try {
      const session = await verifyCustomerOtp(challengeId, cleanedOtp);
      await onAuthenticated(session);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setError("Invalid or expired OTP. Please try again.");
      } else {
        setError(
          err instanceof Error ? err.message : "OTP verification failed.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleStaffLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");

    try {
      const session = await loginStaff(username.trim(), password);
      await onAuthenticated(session);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setError("Invalid username or password.");
      } else {
        setError(err instanceof Error ? err.message : "Sign-in failed.");
      }
    } finally {
      setLoading(false);
    }
  }

  const isCustomer = loginType === "CUSTOMER";
  const displayError = error || (!info ? initialMessage : "");

  return (
    <section className="signin-card panel">
      <p className="eyebrow">Secure workspace</p>
      <h2 className="display-heading">Sign in</h2>
      <p className="signin-subtitle">
        {isCustomer
          ? customerStep === "credentials"
            ? "Step 1 of 3 — Enter your username and password."
            : customerStep === "phone"
              ? "Step 2 of 3 — Re-enter your registered mobile number."
              : "Step 3 of 3 — Enter the 6-digit OTP to finish signing in."
          : "Use your branch staff or administrator username."}
      </p>

      <div className="login-tabs" role="tablist" aria-label="Sign-in type">
        <button
          type="button"
          role="tab"
          aria-selected={isCustomer}
          className={isCustomer ? "login-tab active" : "login-tab"}
          onClick={() => switchTab("CUSTOMER")}
        >
          Customer
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isCustomer}
          className={!isCustomer ? "login-tab active" : "login-tab"}
          onClick={() => switchTab("STAFF")}
        >
          Staff / Admin
        </button>
      </div>

      {isCustomer && (
        <ol className="otp-stepper" aria-label="Customer verification steps">
          <li
            className={
              customerStep === "credentials" ? "current" : "completed"
            }
          >
            1. Login
          </li>
          <li
            className={
              customerStep === "phone"
                ? "current"
                : customerStep === "otp"
                  ? "completed"
                  : ""
            }
          >
            2. Phone
          </li>
          <li className={customerStep === "otp" ? "current" : ""}>3. OTP</li>
        </ol>
      )}

      {!isCustomer && (
        <form onSubmit={handleStaffLogin}>
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              placeholder="Enter your username"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Signing in…" : "Sign in to Workspace"}
          </button>
        </form>
      )}

      {isCustomer && customerStep === "credentials" && (
        <form onSubmit={handleCustomerCredentials}>
          <label>
            Username
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              placeholder="Enter your username"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Checking…" : "Continue"}
          </button>
        </form>
      )}

      {isCustomer && customerStep === "phone" && (
        <form onSubmit={handlePhoneConfirm}>
          <label>
            Confirm registered phone number
            <input
              type="tel"
              inputMode="numeric"
              value={phoneNumber}
              onChange={(event) => setPhoneNumber(event.target.value)}
              autoComplete="tel"
              placeholder={maskedPhone || "10-digit mobile number"}
              pattern="[0-9 +\-]{10,15}"
              required
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Sending OTP…" : "Verify phone & Send OTP"}
          </button>

          <button
            type="button"
            className="btn signin-secondary-btn"
            onClick={resetCustomerFlow}
            disabled={loading}
          >
            Start over
          </button>
        </form>
      )}

      {isCustomer && customerStep === "otp" && (
        <form onSubmit={handleVerifyOtp}>
          <label>
            6-digit OTP
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(event) =>
                setOtp(event.target.value.replace(/\D/g, ""))
              }
              placeholder="000000"
              className="otp-input"
              required
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Verifying…" : "Verify OTP & Sign in"}
          </button>

          <div className="otp-actions">
            <button
              type="button"
              className="link-btn"
              onClick={() => void handleResendOtp()}
              disabled={loading}
            >
              Resend OTP
            </button>
            <button
              type="button"
              className="link-btn"
              onClick={resetCustomerFlow}
              disabled={loading}
            >
              Start over
            </button>
          </div>
        </form>
      )}

      {info && (
        <p className="signin-info" role="status">
          {info}
        </p>
      )}

      {displayError && (
        <p className="signin-status" role="alert">
          {displayError}
        </p>
      )}

      <p className="signin-note">
        Protected with HttpOnly session cookies, CSRF tokens, and customer OTP
        verification.
      </p>
    </section>
  );
}
