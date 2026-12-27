import type { Account } from "../types/account";
import { apiFetch } from "../../../shared/api/apiClient";

export async function fetchMyAccounts(): Promise<Account[]> {
  const response = await apiFetch("/api/accounts/my");

  if (!response.ok) {
    throw new Error(`Could not load accounts (${response.status})`);
  }

  return (await response.json()) as Account[];
}
