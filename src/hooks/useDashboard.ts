import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

export function useDashboardSummary() {
  return useQuery({ queryKey: ["dashboardSummary"], queryFn: api.getDashboardSummary });
}

export function useRevenueTrend(months = 6) {
  return useQuery({
    queryKey: ["revenueTrend", months],
    queryFn: () => api.getRevenueTrend(months),
  });
}
