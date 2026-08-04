import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Tenant } from "../types";

export function useTenants(roomId?: string) {
  return useQuery({
    queryKey: ["tenants", roomId ?? "all"],
    queryFn: () => api.getTenants(roomId),
  });
}

function invalidateTenantRelated(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["tenants"] });
  queryClient.invalidateQueries({ queryKey: ["rooms"] });
  queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
}

export function useAddTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Tenant, "id" | "TenantID" | "Status">) => api.addTenant(data),
    onSuccess: () => invalidateTenantRelated(queryClient),
  });
}

export function useUpdateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, data }: { tenantId: string; data: Partial<Tenant> }) =>
      api.updateTenant(tenantId, data),
    onSuccess: () => invalidateTenantRelated(queryClient),
  });
}

export function useMoveOutTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tenantId: string) => api.moveOutTenant(tenantId),
    onSuccess: () => invalidateTenantRelated(queryClient),
  });
}

export function useDeleteTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tenantId: string) => api.deleteTenant(tenantId),
    onSuccess: () => invalidateTenantRelated(queryClient),
  });
}
