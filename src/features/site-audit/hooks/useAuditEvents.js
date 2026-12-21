import { useEffect, useRef } from 'react';

const EVENT_TYPES = [
  'connected',
  'audit.snapshot',
  'audit.started',
  'audit.progress',
  'audit.crawl.completed',
  'audit.lighthouse.started',
  'audit.lighthouse.progress',
  'audit.completed',
  'audit.failed',
  'audit.cancelled',
  'audit.change',
];

export function useAuditEvents(url, { enabled = true, onEvent } = {}) {
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!enabled || !url) return undefined;

    const source = new EventSource(url, { withCredentials: true });

    const handleEvent = (type) => (event) => {
      try {
        const data = event.data ? JSON.parse(event.data) : {};
        onEventRef.current?.({ type, ...data });
      } catch {
        // ignore malformed payload
      }
    };

    const listeners = EVENT_TYPES.map((type) => {
      const fn = handleEvent(type);
      source.addEventListener(type, fn);
      return [type, fn];
    });

    return () => {
      for (const [type, fn] of listeners) {
        source.removeEventListener(type, fn);
      }
      source.close();
    };
  }, [url, enabled]);
}
