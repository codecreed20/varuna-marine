import { BankingRepository } from '../../../core/ports/BankingRepository';
import { BankEntry, BankingOperation, BankingResult } from '../../../core/domain/Banking';
import { getFunctionUrl, getHeaders } from './config';

export class BankingApiRepository implements BankingRepository {
  async getBankEntries(shipId: string, year: number): Promise<BankEntry[]> {
    const response = await fetch(
      `${getFunctionUrl('banking/records')}?shipId=${shipId}&year=${year}`,
      {
        headers: getHeaders(),
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch bank entries: ${response.statusText}`);
    }

    const data = await response.json();
    return data.entries.map(this.mapToBankEntry);
  }

  async getTotalBanked(shipId: string): Promise<number> {
    const response = await fetch(
      `${getFunctionUrl('banking/records')}?shipId=${shipId}`,
      {
        headers: getHeaders(),
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch total banked: ${response.statusText}`);
    }

    const data = await response.json();
    return data.entries.reduce(
      (sum: number, entry: Record<string, unknown>) => sum + (entry.remaining_amount as number),
      0
    );
  }

  async bankSurplus(operation: BankingOperation): Promise<BankingResult> {
    const response = await fetch(getFunctionUrl('banking/bank'), {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        ship_id: operation.shipId,
        year: operation.year,
        amount: operation.amount,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        cbBefore: 0,
        cbAfter: 0,
        error: error.error || response.statusText,
      };
    }

    const data = await response.json();
    return {
      success: true,
      cbBefore: data.cb_before,
      cbAfter: data.cb_after,
      bankedAmount: data.banked_amount,
    };
  }

  async applyBanked(operation: BankingOperation): Promise<BankingResult> {
    const response = await fetch(getFunctionUrl('banking/apply'), {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        ship_id: operation.shipId,
        year: operation.year,
        amount: operation.amount,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        cbBefore: 0,
        cbAfter: 0,
        error: error.error || response.statusText,
      };
    }

    const data = await response.json();
    return {
      success: true,
      cbBefore: data.cb_before,
      cbAfter: data.cb_after,
      appliedAmount: data.applied_amount,
    };
  }

  private mapToBankEntry(data: Record<string, unknown>): BankEntry {
    return {
      id: data.id as string,
      shipId: data.ship_id as string,
      year: data.year as number,
      amountGco2eq: data.amount_gco2eq as number,
      appliedAmount: data.applied_amount as number,
      remainingAmount: data.remaining_amount as number,
      createdAt: new Date(data.created_at as string),
    };
  }
}
