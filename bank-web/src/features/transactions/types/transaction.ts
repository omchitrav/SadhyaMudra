export type AccountTransaction = {
  id: number;
  accountId: number;
  type: string;
  amount: number;
  balanceAfter: number;
  createdAt: string;
  transferReference: string | null;
};