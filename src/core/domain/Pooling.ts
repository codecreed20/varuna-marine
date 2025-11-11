export interface Pool {
  id: string;
  year: number;
  totalCbBefore: number;
  totalCbAfter: number;
  createdAt: Date;
}

export interface PoolMember {
  id: string;
  poolId: string;
  shipId: string;
  cbBefore: number;
  cbAfter: number;
  createdAt: Date;
}

export interface CreatePoolRequest {
  year: number;
  members: Array<{
    shipId: string;
    cbBefore: number;
  }>;
}

export interface PoolValidationResult {
  valid: boolean;
  errors: string[];
  allocations?: Array<{
    shipId: string;
    cbBefore: number;
    cbAfter: number;
  }>;
}
