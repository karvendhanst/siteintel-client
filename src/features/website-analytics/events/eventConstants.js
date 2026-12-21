import { useEffect, useState } from 'react';

export const OPERATOR_LABELS = {
  equals: 'equals',
  not_equals: 'does not equal',
  contains: 'contains',
  not_contains: 'does not contain',
  starts_with: 'starts with',
  ends_with: 'ends with',
  one_of: 'is one of',
  matches_regex: 'matches regex',
  eq: '=',
  neq: '≠',
  gt: '>',
  gte: '≥',
  lt: '<',
  lte: '≤',
  is_true: 'is true',
  is_false: 'is false',
};

export const EVENT_SOURCES = {
  automatic: { label: 'Automatic', color: 'default' },
  tracked: { label: 'Tracked', color: 'info' },
  custom_event: { label: 'Custom event', color: 'secondary' },
};

export const COUNTING_METHODS = [
  { value: 'event', label: 'Once per event', hint: 'Every matching event counts' },
  { value: 'session', label: 'Once per session', hint: 'At most one per session' },
];

export const CUSTOM_EVENT_NAME = /^[a-z][a-z0-9_]{0,39}$/;

export const useDebouncedValue = (value, delayMs = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
};

export const defaultValueFor = (type, operator) => {
  if (type === 'boolean') return null;
  if (operator === 'one_of') return [];
  return '';
};
