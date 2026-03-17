
import { useEffect, useState } from 'react';
import * as api from '../api/client';

export function useFlows() {
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  useEffect(()=>{ api.flows.list().then(setList).catch(setError).finally(()=>setLoading(false)); },[]);
  return { list, loading, error };
}
