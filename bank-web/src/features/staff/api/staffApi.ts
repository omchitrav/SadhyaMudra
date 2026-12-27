import type {
  CreateCustomerPayload,
  StaffCustomer,
} from "../types/staffCustomer";
import type { StaffAccount } from "../types/staffAccount";
import type {
  CreateStaffUserRequest,
  StaffRole,
  StaffUser,
} from "../types/staffUser";
import type { AccountTransaction } from "../../transactions/types/transaction";
import { apiFetch } from "../../../shared/api/apiClient";

async function readErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  const body = await response.json().catch(() => null);
  return body?.error ?? body?.message ?? fallback;
}

export async function fetchStaffCustomers(): Promise<StaffCustomer[]> {
  const response = await apiFetch("/api/staff/customers");

  if (!response.ok) {
    throw new Error(`Could not load customers (${response.status})`);
  }

  return (await response.json()) as StaffCustomer[];
}

export async function fetchCustomerAccounts(
  customerId: number,
): Promise<StaffAccount[]> {
  const response = await apiFetch(`/api/accounts/customer/${customerId}`);

  if (!response.ok) {
    throw new Error(`Could not load accounts (${response.status})`);
  }

  return (await response.json()) as StaffAccount[];
}

export async function fetchAccountTransactions(
  accountId: number,
): Promise<AccountTransaction[]> {
  const response = await apiFetch(`/api/accounts/${accountId}/transactions`);

  if (!response.ok) {
    throw new Error(`Could not load transactions (${response.status})`);
  }

  return (await response.json()) as AccountTransaction[];
}

export async function fetchStaffUsers(): Promise<StaffUser[]> {
  const response = await apiFetch("/api/admin/staff");

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not load staff directory (${response.status})`,
      ),
    );
  }

  return (await response.json()) as StaffUser[];
}

export async function createStaffUser(
  payload: CreateStaffUserRequest,
): Promise<StaffUser> {
  const response = await apiFetch("/api/admin/staff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not create staff ID (${response.status})`,
      ),
    );
  }

  return (await response.json()) as StaffUser;
}

export async function updateStaffUserRole(
  staffId: number,
  role: StaffRole,
): Promise<StaffUser> {
  const response = await apiFetch(`/api/admin/staff/${staffId}/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not update staff role (${response.status})`,
      ),
    );
  }

  return (await response.json()) as StaffUser;
}

export async function updateStaffUserStatus(
  staffId: number,
  enabled: boolean,
): Promise<StaffUser> {
  const response = await apiFetch(`/api/admin/staff/${staffId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ enabled }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not update staff status (${response.status})`,
      ),
    );
  }

  return (await response.json()) as StaffUser;
}

export async function fetchStaffAccounts(): Promise<StaffAccount[]> {
  const response = await apiFetch("/api/staff/accounts");

  if (!response.ok) {
    throw new Error(`Could not load accounts (${response.status})`);
  }

  return (await response.json()) as StaffAccount[];
}

export async function createCustomer(
  payload: CreateCustomerPayload,
): Promise<StaffCustomer> {
  const response = await apiFetch("/api/customers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not create customer (${response.status})`,
      ),
    );
  }

  return (await response.json()) as StaffCustomer;
}

export async function createAccount(
  customerId: number,
  accountType: "SAVINGS" | "CHECKING",
  currency: string,
): Promise<StaffAccount> {
  const response = await apiFetch("/api/accounts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ customerId, accountType, currency }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not open account (${response.status})`,
      ),
    );
  }

  return (await response.json()) as StaffAccount;
}

export async function depositToAccount(
  accountId: number,
  amount: number,
): Promise<AccountTransaction> {
  const response = await apiFetch(
    `/api/accounts/${accountId}/transactions/deposit`,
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

export async function withdrawFromAccount(
  accountId: number,
  amount: number,
): Promise<AccountTransaction> {
  const response = await apiFetch(
    `/api/accounts/${accountId}/transactions/withdraw`,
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

export async function transferBetweenAccounts(
  sourceAccountId: number,
  destinationAccountId: number,
  amount: number,
): Promise<AccountTransaction> {
  const response = await apiFetch(
    `/api/accounts/${sourceAccountId}/transactions/transfer`,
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
