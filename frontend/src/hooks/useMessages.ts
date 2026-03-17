
import { useEffect, useState } from 'react';
import * as api from '../api/client';

export function useMessages(params?: Record<string,any>) {
  const [list, setList] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  useEffect(()=>{ setLoading(true); api.messages.list(params).then(setList).catch(setError).finally(()=>setLoading(false)); },[JSON.stringify(params||{})]);
  const batchReply = (body:any)=> api.messages.batchReply(body);
  return { list, loading, error, batchReply };
}
