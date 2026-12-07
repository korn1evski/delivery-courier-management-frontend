import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { RunSnapshot } from '../api/types';

export type StreamStatus = 'connecting' | 'live' | 'closed' | 'error';

/**
 * Subscribes to a run's Server-Sent Events stream and returns the latest snapshot.
 * The backend sends a snapshot after every virtual minute and after every command.
 */
export function useRunStream(runId: string | null, initial: RunSnapshot | null) {
  const [snapshot, setSnapshot] = useState<RunSnapshot | null>(initial);
  const [status, setStatus] = useState<StreamStatus>('connecting');

  useEffect(() => {
    setSnapshot(initial);
  }, [initial]);

  useEffect(() => {
    if (!runId) {
      setStatus('closed');
      return;
    }
    setStatus('connecting');
    const source = new EventSource(api.runStreamUrl(runId));

    source.addEventListener('snapshot', (event) => {
      const next = JSON.parse((event as MessageEvent<string>).data) as RunSnapshot;
      setSnapshot(next);
      setStatus('live');
      if (next.summary.state === 'FINISHED') {
        // The server closes finished streams; close here too so the browser does not reconnect.
        source.close();
        setStatus('closed');
      }
    });
    source.onerror = () => {
      if (source.readyState === EventSource.CLOSED) {
        setStatus('error');
      } else {
        setStatus('connecting');
      }
    };

    return () => source.close();
  }, [runId]);

  return { snapshot, setSnapshot, status };
}
