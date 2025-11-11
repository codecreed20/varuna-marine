import { ComplianceRepository } from '../../../core/ports/ComplianceRepository';
import { ComplianceBalance, AdjustedComplianceBalance } from '../../../core/domain/ComplianceBalance';
import { getFunctionUrl, getHeaders } from './config';

export class ComplianceApiRepository implements ComplianceRepository {
  async getComplianceBalance(shipId: string, year: number): Promise<ComplianceBalance | null> {
    const response = await fetch(
      `${getFunctionUrl('compliance/cb')}?shipId=${shipId}&year=${year}`,
      {
        headers: getHeaders(),
      }
    );

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Failed to fetch compliance balance: ${response.statusText}`);
    }

    const data = await response.json();
    return this.mapToComplianceBalance(data.cb);
  }

  async getAdjustedComplianceBalance(
    shipId: string,
    year: number
  ): Promise<AdjustedComplianceBalance | null> {
    const response = await fetch(
      `${getFunctionUrl('compliance/adjusted-cb')}?shipId=${shipId}&year=${year}`,
      {
        headers: getHeaders(),
      }
    );

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Failed to fetch adjusted CB: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      shipId: data.ship_id,
      year: data.year,
      originalCB: data.original_cb,
      adjustedCB: data.adjusted_cb,
      bankedApplied: data.banked_applied,
    };
  }

  async saveComplianceBalance(
    cb: Omit<ComplianceBalance, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<ComplianceBalance> {
    const response = await fetch(getFunctionUrl('compliance/cb'), {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        ship_id: cb.shipId,
        year: cb.year,
        cb_gco2eq: cb.cbGco2eq,
        target_intensity: cb.targetIntensity,
        actual_intensity: cb.actualIntensity,
        energy_in_scope: cb.energyInScope,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to save compliance balance: ${response.statusText}`);
    }

    const data = await response.json();
    return this.mapToComplianceBalance(data.cb);
  }

  private mapToComplianceBalance(data: Record<string, unknown>): ComplianceBalance {
    return {
      id: data.id as string,
      shipId: data.ship_id as string,
      year: data.year as number,
      cbGco2eq: data.cb_gco2eq as number,
      targetIntensity: data.target_intensity as number,
      actualIntensity: data.actual_intensity as number,
      energyInScope: data.energy_in_scope as number,
      createdAt: new Date(data.created_at as string),
      updatedAt: new Date(data.updated_at as string),
    };
  }
}
