import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Contract } from "../types";

export function useContracts(filters?: { roomId?: string; tenantId?: string }) {
  return useQuery({
    queryKey: ["contracts", filters?.roomId ?? "all", filters?.tenantId ?? "all"],
    queryFn: () => api.getContracts(filters),
  });
}

function invalidateContractRelated(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["contracts"] });
  queryClient.invalidateQueries({ queryKey: ["payments"] });
  queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
  queryClient.invalidateQueries({ queryKey: ["revenueTrend"] });
}

export function useCreateContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Contract, "id" | "ContractID" | "Status">) => api.createContract(data),
    onSuccess: () => invalidateContractRelated(queryClient),
  });
}

export function useUpdateContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ contractId, data }: { contractId: string; data: Parameters<typeof api.updateContract>[1] }) =>
      api.updateContract(contractId, data),
    onSuccess: () => invalidateContractRelated(queryClient),
  });
}

export function useDeleteContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (contractId: string) => api.deleteContract(contractId),
    onSuccess: () => invalidateContractRelated(queryClient),
  });
}
