import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import type { AttendanceSession, AttendanceRecord } from "../types";

export function useAttendanceSessions() {
  return useQuery<AttendanceSession[]>({
    queryKey: ["attendance"],
    queryFn: async () => {
      const { data } = await api.get("/attendance");
      return data;
    },
  });
}

export function useAttendanceSession(id?: string) {
  return useQuery<AttendanceSession>({
    queryKey: ["attendance", id],
    queryFn: async () => {
      const { data } = await api.get(`/attendance/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateAttendanceSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Omit<AttendanceSession, "id" | "records" | "createdAt" | "updatedAt">) => {
      const { data } = await api.post("/attendance", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance"] }),
  });
}

export function useUpdateAttendanceSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<AttendanceSession> & { id: string }) => {
      const { data } = await api.put(`/attendance/${id}`, payload);
      return data;
    },
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
      qc.invalidateQueries({ queryKey: ["attendance", v.id] });
    },
  });
}

export function useDeleteAttendanceSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/attendance/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attendance"] }),
  });
}

export function useSaveAttendanceRecords() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ sessionId, records }: { sessionId: string; records: AttendanceRecord[] }) => {
      const { data } = await api.put(`/attendance/${sessionId}/records`, records);
      return data;
    },
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ["attendance", v.sessionId] });
    },
  });
}
