
import { useEffect, useState } from 'react';
import * as api from '../api/client';

export function useSettings() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);

  useEffect(()=>{ refresh(); },[]);
  function refresh(){ setLoading(true); api.settings.get().then(setData).catch(setError).finally(()=>setLoading(false)); }
  async function save(next:any){ const res = await api.settings.put(next); setData(res); return res; }

  return { data, loading, error, refresh, save };
}
