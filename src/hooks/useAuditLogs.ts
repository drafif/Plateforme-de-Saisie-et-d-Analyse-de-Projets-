/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuditLogEntry } from '../types';
import { platformApi, type AuditLogQuery } from '../services/platformApi';

interface AuditLogsState {
  entries: AuditLogEntry[];
  total: number;
  loading: boolean;
  error: string | null;
}

/** Charge une page du journal ; `refreshKey` force un rechargement sans changer la requête. */
export function useAuditLogs(query: AuditLogQuery, refreshKey = 0) {
  const [state, setState] = useState<AuditLogsState>({
    entries: [],
    total: 0,
    loading: true,
    error: null,
  });
  const latestRequest = useRef(0);
  const queryKey = JSON.stringify(query);

  const reload = useCallback(async () => {
    // Une réponse tardive ne doit pas écraser celle d'une requête plus récente
    const request = ++latestRequest.current;
    try {
      const { entries, total } = await platformApi.fetchAuditLogs(
        JSON.parse(queryKey) as AuditLogQuery
      );
      if (request !== latestRequest.current) return;
      setState({ entries, total, loading: false, error: null });
    } catch (error) {
      if (request !== latestRequest.current) return;
      const message =
        error instanceof Error ? error.message : "Chargement du journal d'audit impossible.";
      setState((prev) => ({ ...prev, loading: false, error: message }));
    }
  }, [queryKey]);

  useEffect(() => {
    setState((prev) => ({ ...prev, loading: true }));
    void reload();
    return () => {
      latestRequest.current++;
    };
  }, [reload, refreshKey]);

  return { ...state, reload };
}
