import { useState } from "react";

export const DEFAULT_PAGE_SIZE = 10;

export function usePagination<T>(data: T[] | undefined, pageSize = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const total = data?.length ?? 0;
  const paged = (data ?? []).slice((page - 1) * pageSize, page * pageSize);
  return { page, setPage, pageSize, total, paged };
}
