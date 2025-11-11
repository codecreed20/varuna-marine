export interface BankEntry {
  id: string;
  shipId: string;
  year: number;
  amountGco2eq: number;
  appliedAmount: number;
  remainingAmount: number;
  createdAt: Date;
}

export interface BankingOperation {
  shipId: string;
  year: number;
  amount: number;
}

export interface BankingResult {
  success: boolean;
  cbBefore: number;
  cbAfter: number;
  bankedAmount?: number;
  appliedAmount?: number;
  error?: string;
}
