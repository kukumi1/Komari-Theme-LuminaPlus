import { useQuery } from "@tanstack/react-query";
import { getReturnRoutes, type NodeReturnRoutes } from "@/services/api";

// 回程每 6 小时才重新检测一次，5 分钟拉一次足够跟上；所有卡片共用这一份。
const RETURN_ROUTES_REFRESH_MS = 5 * 60_000;

export function useReturnRoutes() {
  return useQuery<Record<string, NodeReturnRoutes>>({
    queryKey: ["fluxlite-return-routes"],
    queryFn: ({ signal }) => getReturnRoutes({ signal }),
    staleTime: RETURN_ROUTES_REFRESH_MS,
    refetchInterval: RETURN_ROUTES_REFRESH_MS,
    retry: 1,
  });
}

export function useNodeReturnRoutes(uuid: string): NodeReturnRoutes | undefined {
  const { data } = useReturnRoutes();
  return data?.[uuid];
}
