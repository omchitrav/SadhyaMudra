import { apiFetch } from "../../../shared/api/apiClient";
import type {
  CreateLoanRequest,
  Loan,
  LoanCategory,
  LoanType,
  UpdateLoanCategoryPayload,
} from "../types/loan";

async function readErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  const body = await response.json().catch(() => null);
  return body?.error ?? body?.message ?? fallback;
}

export function calculateMonthlyEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const monthlyRate = annualRatePercent / 12 / 100;
  if (monthlyRate === 0) {
    return Math.round((principal / tenureMonths) * 100) / 100;
  }
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  const emi = (principal * monthlyRate * factor) / (factor - 1);
  return Math.round(emi * 100) / 100;
}

export async function fetchMyLoans(): Promise<Loan[]> {
  const response = await apiFetch("/api/loans/my");

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not load loans (${response.status})`,
      ),
    );
  }

  return (await response.json()) as Loan[];
}

export async function fetchAllLoans(): Promise<Loan[]> {
  const response = await apiFetch("/api/staff/loans");

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not load loans (${response.status})`,
      ),
    );
  }

  return (await response.json()) as Loan[];
}

export async function createLoanRequest(
  payload: CreateLoanRequest,
): Promise<Loan> {
  const response = await apiFetch("/api/staff/loans", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not submit loan request (${response.status})`,
      ),
    );
  }

  return (await response.json()) as Loan;
}

export async function approveLoanRequest(loanId: number): Promise<Loan> {
  const response = await apiFetch(`/api/admin/loans/${loanId}/approve`, {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not approve loan (${response.status})`,
      ),
    );
  }

  return (await response.json()) as Loan;
}

export async function rejectLoanRequest(
  loanId: number,
  reason: string,
): Promise<Loan> {
  const response = await apiFetch(`/api/admin/loans/${loanId}/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not reject loan (${response.status})`,
      ),
    );
  }

  return (await response.json()) as Loan;
}

export async function fetchLoanCategories(): Promise<LoanCategory[]> {
  const response = await apiFetch("/api/loans/categories");

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not load loan categories (${response.status})`,
      ),
    );
  }

  return (await response.json()) as LoanCategory[];
}

export async function updateLoanCategory(
  loanType: LoanType,
  payload: UpdateLoanCategoryPayload,
): Promise<LoanCategory> {
  const response = await apiFetch(`/api/admin/loans/categories/${loanType}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(
        response,
        `Could not update loan category (${response.status})`,
      ),
    );
  }

  return (await response.json()) as LoanCategory;
}
