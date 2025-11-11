import { Pool, PoolMember, CreatePoolRequest, PoolValidationResult } from '../domain/Pooling';

export interface PoolingRepository {
  createPool(request: CreatePoolRequest): Promise<{ pool: Pool; members: PoolMember[] }>;
  validatePool(request: CreatePoolRequest): Promise<PoolValidationResult>;
  getPools(year: number): Promise<Pool[]>;
  getPoolMembers(poolId: string): Promise<PoolMember[]>;
}
