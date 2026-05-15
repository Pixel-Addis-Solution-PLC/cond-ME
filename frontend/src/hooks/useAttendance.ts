import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import type { AttendanceRecord } from "../types";

export function useAttendanceRecords(nodeId: string) {
  return useQuery<AttendanceRecord[]>({
    queryKey: ["attendance-records", { nodeId }],
    queryFn: async () => {
      const { data } = await api.get(`/attendance/node/${nodeId}`);
      return data;
    },
    enabled: !!nodeId,
  });
}

export function useSaveAttendanceRecords() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: async ({ nodeId, records }: { nodeId: string; records: AttendanceRecord[] }) => {
      const { data } = await api.put(`/attendance/node/${nodeId}/records`, records);
      return data as AttendanceRecord[];
    },
    onSuccess: (data, variables) => {
      const key = ["attendance-records", { nodeId: variables.nodeId }] as const;
      const next = Array.isArray(data)
        ? [...data].sort((a, b) => (a.no ?? 0) - (b.no ?? 0))
        : [];
      // PUT already returns the canonical list. Do not invalidate+refetch GET here:
      // a refetch can return [] (e.g. cached/stale GET) and overwrite this cache, which
      // then resets AttendanceSection draft via the records → draft sync effect.
      qc.setQueryData(key, next);
    },
  });
}
