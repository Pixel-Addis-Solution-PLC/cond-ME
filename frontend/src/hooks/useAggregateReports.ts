import { useQuery } from "@tanstack/react-query";
import api from "../lib/api";

export function useAggregateReports(projectId?: string, nodeId?: string) {
  return useQuery({
    queryKey: ["aggregate-reports", projectId, nodeId],
    queryFn: async () => {
      const { data } = await api.get("/attendance/reports", {
        params: { projectId, nodeId }
      });
      return data;
    }
  });
}
