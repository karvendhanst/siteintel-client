import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FILTER_OPERATORS, isWebDimension } from '../constants';

const PARAM = 'filter';
const OPERATORS = new Set(FILTER_OPERATORS.map(option => option.value));

const encode = filter => `${filter.dimension}|${filter.operator}|${filter.value}`;

const decode = raw => {
  const [dimension, operator, ...rest] = String(raw).split('|');
  const value = rest.join('|');
  if (!isWebDimension(dimension) || !OPERATORS.has(operator) || !value) return null;
  return { dimension, operator, value };
};

const useWebFilters = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawKey = searchParams.getAll(PARAM).join('\n');
  const filters = useMemo(
    () => (rawKey ? rawKey.split('\n').map(decode).filter(Boolean) : []),
    [rawKey]
  );

  const write = useCallback(
    next =>
      setSearchParams(
        previous => {
          const params = new URLSearchParams(previous);
          params.delete(PARAM);
          for (const filter of next) params.append(PARAM, encode(filter));
          return params;
        },
        { replace: true }
      ),
    [setSearchParams]
  );

  const addFilter = useCallback(
    filter => write([...filters.filter(item => item.dimension !== filter.dimension), filter]),
    [filters, write]
  );
  const removeFilter = useCallback(
    dimension => write(filters.filter(item => item.dimension !== dimension)),
    [filters, write]
  );
  const clearFilters = useCallback(() => write([]), [write]);

  return { filters, addFilter, removeFilter, clearFilters };
};

export default useWebFilters;
