import { BankEntry, BankingOperation, BankingResult } from '../domain/Banking';

export interface BankingRepository {
  getBankEntries(shipId: string, year: number): Promise<BankEntry[]>;
  getTotalBanked(shipId: string): Promise<number>;
  bankSurplus(operation: BankingOperation): Promise<BankingResult>;
  applyBanked(operation: BankingOperation): Promise<BankingResult>;
}
