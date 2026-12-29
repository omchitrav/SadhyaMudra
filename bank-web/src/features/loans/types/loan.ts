export type LoanType = "PERSONAL" | "HOME" | "AUTO" | "EDUCATION";

export type LoanStatus = "PENDING" | "ACTIVE" | "REJECTED" | "CLOSED";

export type LoanCategory = {
  loanType: LoanType;
  displayName: string;
  description: string;
  annualInterestRate: number;
  minAmount: number;
  maxAmount: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  currency: string;
  updatedAt?: string;
};

export type UpdateLoanCategoryPayload = {
  displayName: string;
  description: string;
  annualInterestRate: number;
  minAmount: number;
  maxAmount: number;
  minTenureMonths: number;
  maxTenureMonths: number;
};

export type Loan = {
  id: number;
  customerId: number;
  customerName?: string | null;
  accountId: number;
  accountNumber?: string | null;
  currency: string;
  loanType: LoanType;
  principalAmount: number;
  annualInterestRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  remainingBalance: number;
  purpose: string;
  status: LoanStatus;
  rejectionReason?: string | null;
  requestedBy: string;
  reviewedBy?: string | null;
  createdAt: string;
  disbursedAt?: string | null;
};

export type CreateLoanRequest = {
  customerId: number;
  accountId: number;
  loanType: LoanType;
  principalAmount: number;
  annualInterestRate: number;
  tenureMonths: number;
  purpose: string;
};
