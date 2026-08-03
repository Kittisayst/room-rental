import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";

export function usePayments(filters?: { period?: string; status?: string; contractId?: string }) {
  return useQuery({
    queryKey: ["payments", filters?.period ?? "all", filters?.status ?? "all", filters?.contractId ?? "all"],
    queryFn: () => api.getPayments(filters),
  });
}

export function useRecordPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ paymentIds, paidDate }: { paymentIds: string[]; paidDate?: string }) =>
      api.recordPayment(paymentIds, paidDate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
    },
  });
}
