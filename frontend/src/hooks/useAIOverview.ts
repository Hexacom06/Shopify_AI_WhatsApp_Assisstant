
import { useEffect, useState } from 'react';
import * as api from '../api/client';

export function useAIOverview(params?: Record<string,any>) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  useEffect(()=>{ setLoading(true); api.ai.overview(params).then(setData).catch(setError).finally(()=>setLoading(false)); },[JSON.stringify(params||{})]);
  return { data, loading, error };
}
