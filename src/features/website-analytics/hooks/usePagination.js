import { useCallback, useState } from 'react';
import useWebFilters from './useWebFilters';

const usePagination = ({ pageSize: initialPageSize = 10, resetKey = '' } = {}) => {
  const { filters } = useWebFilters();
  const key = `${JSON.stringify(filters)}|${resetKey}`;
  const [state, setState] = useState({ page: 1, pageSize: initialPageSize, key });

  if (state.key !== key) setState(current => ({ ...current, page: 1, key }));

  const setPage = useCallback(page => setState(current => ({ ...current, page })), []);
  const setPageSize = useCallback(
    pageSize => setState(current => ({ ...current, pageSize, page: 1 })),
    []
  );

  return {
    page: state.key === key ? state.page : 1,
    pageSize: state.pageSize,
    setPage,
    setPageSize,
  };
};

export default usePagination;
