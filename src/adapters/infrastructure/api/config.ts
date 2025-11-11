export const API_CONFIG = {
  baseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
};

export function getHeaders(): HeadersInit {
  return {
    'Authorization': `Bearer ${API_CONFIG.anonKey}`,
    'Content-Type': 'application/json',
  };
}

export function getFunctionUrl(functionName: string): string {
  return `${API_CONFIG.baseUrl}/functions/v1/${functionName}`;
}
