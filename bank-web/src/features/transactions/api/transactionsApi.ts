import type { AccountTransaction } from "../types/transaction";
import { apiFetch } from "../../../shared/api/apiClient";

async function readErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  const body = await response.json().catch(() => null);
  return body?.error ?? body?.message ?? fallback;
}

export async function fetchMyTransactions(
  accountId: number,
): Promise<AccountTransaction[]> {
  const response = await apiFetch(`/api/accounts/my/${accountId}/transactions`);

  if (!response.ok) {
    throw new Error(`Could not load transactions (${response.status})`);
  }

  return (await response.json()) as AccountTransaction[];
}

export async function depositToMyAccount(
  accountId: number,
  amount: number,
): Promise<AccountTransaction> {
  const response = await apiFetch(
    `/api/accounts/my/${accountId}/transactions/deposit`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    },
  );

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Deposit failed (${response.status})`),
    );
  }

  return (await response.json()) as AccountTransaction;
}

export async function withdrawFromMyAccount(
  accountId: number,
  amount: number,
): Promise<AccountTransaction> {
  const response = await apiFetch(
    `/api/accounts/my/${accountId}/transactions/withdraw`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    },
  );

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Withdrawal failed (${response.status})`,
      ),
    );
  }

  return (await response.json()) as AccountTransaction;
}

export async function transferBetweenMyAccounts(
  sourceAccountId: number,
  destinationAccountId: number,
  amount: number,
): Promise<AccountTransaction> {
  const response = await apiFetch(
    `/api/accounts/my/${sourceAccountId}/transactions/transfer`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destinationAccountId, amount }),
    },
  );

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, `Transfer failed (${response.status})`),
    );
  }

  return (await response.json()) as AccountTransaction;
}
