import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api/client';
import { PLACEHOLDER_KEYS } from '../utils/placeholderDocs';

type TemplateType = 'acr' | 'order';

type UseTemplateResult = {
  content: string;
  placeholders: string[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  save: (newContent: string, placeholders?: string[]) => Promise<void>;
};

// Small in-memory cache so switching tabs feels instant
const MEMO: Record<
  TemplateType,
  { content: string; placeholders: string[] } | undefined
> = {
  acr: undefined,
  order: undefined,
};

export function useTemplate(type: TemplateType): UseTemplateResult {
  const [content, setContent] = useState<string>(MEMO[type]?.content ?? '');
  const [placeholders, setPlaceholders] = useState<string[]>(
    MEMO[type]?.placeholders ?? []
  );
  const [loading, setLoading] = useState<boolean>(!MEMO[type]);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.templates.get(type); // expects { content, placeholders }
      const nextContent = (res?.content ?? '').toString();
      const nextPlaceholders: string[] = Array.isArray(res?.placeholders)
        ? res.placeholders
        : PLACEHOLDER_KEYS;

      MEMO[type] = { content: nextContent, placeholders: nextPlaceholders };
      if (mounted.current) {
        setContent(nextContent);
        setPlaceholders(nextPlaceholders);
      }
    } catch (e: any) {
      if (mounted.current) setError(e?.message || 'Failed to load template');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    // if not cached, load once; otherwise, use cache instantly
    if (!MEMO[type]) {
      void load();
    } else {
      setContent(MEMO[type]!.content);
      setPlaceholders(MEMO[type]!.placeholders);
      setLoading(false);
    }
  }, [type, load]);

  // Cross-instance sync: listen for "wa:template-updated" and refresh state if it's this type
  useEffect(() => {
    const onUpdated = (evt: any) => {
      const detail = evt?.detail || {};
      if (detail?.type !== type) return;

      const nextContent = (detail.content ?? '').toString();
      const nextPlaceholders: string[] =
        Array.isArray(detail.placeholders) && detail.placeholders.length
          ? detail.placeholders
          : MEMO[type]?.placeholders || PLACEHOLDER_KEYS;

      MEMO[type] = { content: nextContent, placeholders: nextPlaceholders };
      if (mounted.current) {
        setContent(nextContent);
        setPlaceholders(nextPlaceholders);
      }
    };

    window.addEventListener('wa:template-updated', onUpdated as any);
    return () =>
      window.removeEventListener('wa:template-updated', onUpdated as any);
  }, [type]);

  const save = useCallback(
    async (newContent: string, ph?: string[]) => {
      const payload = {
        content: (newContent ?? '').toString(),
        placeholders:
          Array.isArray(ph) && ph.length
            ? ph
            : placeholders.length
              ? placeholders
              : PLACEHOLDER_KEYS,
      };

      // 🔑 This must await the backend PUT; do not swallow errors
      const res = await api.templates.put(type, payload);
      const savedContent = (res?.content ?? payload.content).toString();
      const savedPlaceholders: string[] = Array.isArray(res?.placeholders)
        ? res.placeholders
        : payload.placeholders;

      // update cache + local state so UI uses the new message immediately
      MEMO[type] = { content: savedContent, placeholders: savedPlaceholders };
      if (mounted.current) {
        setContent(savedContent);
        setPlaceholders(savedPlaceholders);
      }

      // Notify listeners (e.g., the manual sender hook) that the template changed
      window.dispatchEvent(
        new CustomEvent('wa:template-updated', {
          detail: { type, content: savedContent },
        })
      );
    },
    [type, placeholders]
  );

  return {
    content,
    placeholders,
    loading,
    error,
    refresh: load,
    save,
  };
}
