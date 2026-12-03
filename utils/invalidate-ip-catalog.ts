import type { QueryClient } from "@tanstack/react-query";
import { ipCatalogKeys } from "@/services/ip-catalog.queries";
/** Refresh ward/bed availability after admit, discharge, or allocation changes. */
export async function invalidateIpCatalogQueries(
  queryClient: QueryClient,
): Promise<void> {
  await queryClient.invalidateQueries({ queryKey: ipCatalogKeys.all });
  await queryClient.invalidateQueries({ queryKey: ["ip-admission", "picker"] });
}