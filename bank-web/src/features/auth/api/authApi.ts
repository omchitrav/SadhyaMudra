import {
  apiFetch,
  ensureCsrfCookie,
  UnauthorizedError,
} from "../../../shared/api/apiClient";

export type UserRole = "CUSTOMER" | "STAFF" | "ADMIN";
export type LoginType = "CUSTOMER" | "STAFF";

export type AuthSession = {
  username: string;
  displayName?: string;
  role: UserRole;
};

export type CustomerLoginChallenge = {
  challengeId: string;
  maskedPhone: string;
};

export type SendOtpResponse = {
  message: string;
  expiresInSeconds: number;
};

async function readErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  const body = await response.json().catch(() => null);
  return body?.error ?? body?.message ?? fallback;
}

export async function startCustomerLogin(
  username: string,
  password: string,
): Promise<CustomerLoginChallenge> {
  await ensureCsrfCookie();

  const response = await apiFetch("/api/auth/customer/start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Sign-in failed (${response.status})`),
    );
  }

  return (await response.json()) as CustomerLoginChallenge;
}

export async function sendCustomerOtp(
  challengeId: string,
  phoneNumber: string,
): Promise<SendOtpResponse> {
  await ensureCsrfCookie();

  const response = await apiFetch("/api/auth/customer/send-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ challengeId, phoneNumber }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not verify phone number (${response.status})`,
      ),
    );
  }

  return (await response.json()) as SendOtpResponse;
}

export async function verifyCustomerOtp(
  challengeId: string,
  otp: string,
): Promise<AuthSession> {
  await ensureCsrfCookie();

  const response = await apiFetch("/api/auth/customer/verify-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ challengeId, otp }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `OTP verification failed (${response.status})`,
      ),
    );
  }

  return (await response.json()) as AuthSession;
}

export async function loginStaff(
  username: string,
  password: string,
): Promise<AuthSession> {
  await ensureCsrfCookie();

  const response = await apiFetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      loginType: "STAFF" satisfies LoginType,
      identifier: username,
      password,
    }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Sign-in failed (${response.status})`),
    );
  }

  return (await response.json()) as AuthSession;
}

export async function fetchCurrentSession(): Promise<AuthSession | null> {
  try {
    const response = await apiFetch("/api/auth/me");
    if (!response.ok) {
      throw new Error(`Could not verify session (${response.status})`);
    }
    return (await response.json()) as AuthSession;
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return null;
    }
    throw error;
  }
}

export async function logout(): Promise<void> {
  try {
    await apiFetch("/api/auth/logout", {
      method: "POST",
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return;
    }
    throw error;
  }
}
