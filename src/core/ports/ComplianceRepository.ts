import { ComplianceBalance, AdjustedComplianceBalance } from '../domain/ComplianceBalance';

export interface ComplianceRepository {
  getComplianceBalance(shipId: string, year: number): Promise<ComplianceBalance | null>;
  getAdjustedComplianceBalance(shipId: string, year: number): Promise<AdjustedComplianceBalance | null>;
  saveComplianceBalance(cb: Omit<ComplianceBalance, 'id' | 'createdAt' | 'updatedAt'>): Promise<ComplianceBalance>;
}
