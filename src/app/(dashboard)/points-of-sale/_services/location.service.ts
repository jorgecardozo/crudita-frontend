// Libraries
import { apiClient } from "@/lib/api-client";

// Types
import type { LocalityDto, ProvinceDto } from "@/lib/types";

export async function fetchProvinces(): Promise<ProvinceDto[]> {
  return apiClient<ProvinceDto[]>("/location/provinces", {
    tags: ["location-provinces"],
    revalidate: 3600,
  });
}

export async function fetchLocalitiesByProvince(
  provinceId: number,
): Promise<LocalityDto[]> {
  return apiClient<LocalityDto[]>(`/location/${provinceId}/localities`, {
    tags: [`location-localities-${provinceId}`],
    revalidate: 3600,
  });
}
