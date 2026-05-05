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
    mutationFn: async ({ nodeId, records }: { nodeId: string; records: AttendanceRecord[] }) => {
      const { data } = await api.put(`/attendance/node/${nodeId}/records`, records);
      return data;
    },
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ["attendance-records", { nodeId: v.nodeId }] });
    },
  });
}
