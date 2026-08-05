import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Room } from "../types";

export function useRooms() {
  return useQuery({ queryKey: ["rooms"], queryFn: api.getRooms });
}

export function useAddRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Room, "id" | "RoomID" | "Status">) => api.addRoom(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
    },
  });
}

export function useUpdateRoomStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, status }: { roomId: string; status: Room["Status"] }) =>
      api.updateRoomStatus(roomId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
    },
  });
}

export function useUpdateRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, data }: { roomId: string; data: Parameters<typeof api.updateRoom>[1] }) =>
      api.updateRoom(roomId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
    },
  });
}

export function useDeleteRoom() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roomId: string) => api.deleteRoom(roomId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardSummary"] });
    },
  });
}

export function useUploadRoomImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, imageBase64, mimeType, fileName }: { roomId: string; imageBase64: string; mimeType: string; fileName: string }) =>
      api.uploadRoomImage(roomId, imageBase64, mimeType, fileName),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });
}

export function useDeleteRoomImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ roomId, imageUrl }: { roomId: string; imageUrl: string }) =>
      api.deleteRoomImage(roomId, imageUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rooms"] });
    },
  });
}
