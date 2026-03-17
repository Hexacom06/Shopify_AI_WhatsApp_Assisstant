
import { useEffect, useState } from 'react';
import * as api from '../api/client';

export function useBootstrap() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  useEffect(()=>{ api.bootstrap.get().then(setData).catch(setError).finally(()=>setLoading(false)); },[]);
  return { data, loading, error };
}
