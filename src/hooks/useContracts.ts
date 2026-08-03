import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Contract } from "../types";

export function useContracts(filters?: { roomId?: string; tenantId?: string }) {
  return useQuery({
    queryKey: ["contracts", filters?.roomId ?? "all", filters?.tenantId ?? "all"],
    queryFn: () => api.getContracts(filters),
  });
}

export function useCreateContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Contract, "id" | "ContractID" | "Status">) => api.createContract(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contracts"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
    },
  });
}
