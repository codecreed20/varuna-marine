import { PoolingRepository } from '../../../core/ports/PoolingRepository';
import { Pool, PoolMember, CreatePoolRequest, PoolValidationResult } from '../../../core/domain/Pooling';
import { getFunctionUrl, getHeaders } from './config';

export class PoolingApiRepository implements PoolingRepository {
  async createPool(request: CreatePoolRequest): Promise<{ pool: Pool; members: PoolMember[] }> {
    const response = await fetch(getFunctionUrl('pools'), {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create pool');
    }

    const data = await response.json();
    return {
      pool: this.mapToPool(data.pool),
      members: data.members.map(this.mapToPoolMember),
    };
  }

  async validatePool(request: CreatePoolRequest): Promise<PoolValidationResult> {
    const response = await fetch(getFunctionUrl('pools/validate'), {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error('Failed to validate pool');
    }

    const data = await response.json();
    return {
      valid: data.valid,
      errors: data.errors || [],
      allocations: data.allocations,
    };
  }

  async getPools(year: number): Promise<Pool[]> {
    const response = await fetch(`${getFunctionUrl('pools')}?year=${year}`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch pools');
    }

    const data = await response.json();
    return data.pools.map(this.mapToPool);
  }

  async getPoolMembers(poolId: string): Promise<PoolMember[]> {
    const response = await fetch(`${getFunctionUrl('pools')}/${poolId}/members`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch pool members');
    }

    const data = await response.json();
    return data.members.map(this.mapToPoolMember);
  }

  private mapToPool(data: Record<string, unknown>): Pool {
    return {
      id: data.id as string,
      year: data.year as number,
      totalCbBefore: data.total_cb_before as number,
      totalCbAfter: data.total_cb_after as number,
      createdAt: new Date(data.created_at as string),
    };
  }

  private mapToPoolMember(data: Record<string, unknown>): PoolMember {
    return {
      id: data.id as string,
      poolId: data.pool_id as string,
      shipId: data.ship_id as string,
      cbBefore: data.cb_before as number,
      cbAfter: data.cb_after as number,
      createdAt: new Date(data.created_at as string),
    };
  }
}
