import type { CustomerProfile } from "../types/profile";
import { apiFetch } from "../../../shared/api/apiClient";

export async function fetchMyProfile(): Promise<CustomerProfile> {
  const response = await apiFetch("/api/customers/me");

  if (!response.ok) {
    throw new Error(`Could not load profile (${response.status})`);
  }

  return (await response.json()) as CustomerProfile;
}

export async function updateMyProfile(
  fullName: string,
  email: string,
): Promise<CustomerProfile> {
  const response = await apiFetch("/api/customers/me", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fullName, email }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(
      body?.message ??
        body?.error ??
        `Profile update failed (${response.status})`,
    );
  }

  return (await response.json()) as CustomerProfile;
}
