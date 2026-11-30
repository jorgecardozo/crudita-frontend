import { notFound } from "next/navigation";
import { getConfig } from "@/lib/config";
import {
  getAlliancesForCombobox,
  getGroupsForCombobox,
  getLocalitiesForCombobox,
  getPointOfSaleByIdAction,
  getProvincesForCombobox,
} from "../../actions";
import { PointOfSaleForm } from "../../components/pos-form";

export default async function EditPointOfSalePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [result, groupResult, allianceResult, { flags }] = await Promise.all([
    getPointOfSaleByIdAction(Number(id)),
    getGroupsForCombobox(),
    getAlliancesForCombobox(),
    getConfig(),
  ]);
  // AppConfig FrontFeatureFlags -> allowMultiplePosDocuments.
  const allowMultipleDocuments = flags.allowMultiplePosDocuments === true;

  // Only a genuine "not found" from the backend should render the 404 page
  // — any other failure (server error, auth, permissions) would otherwise
  // be silently disguised as "this page doesn't exist", hiding the real
  // problem. Everything else bubbles up to points-of-sale/error.tsx via the
  // thrown Error, which shows the actual message and a retry button.
  if (!result.success) {
    if (result.errorType === "not-found") {
      notFound();
    }
    throw new Error(result.error);
  }
  if (!result.data) {
    notFound();
  }

  const pos = result.data;
  const provinceResult = await getProvincesForCombobox();
  const provinceId = pos.contact_information?.province?.id;
  const localityResult = provinceId
    ? await getLocalitiesForCombobox(provinceId)
    : { success: true as const, data: [] };
  const provinceOptions = withCurrentOption(
    provinceResult.success ? provinceResult.data : [],
    provinceId,
    pos.contact_information?.province?.name,
  );
  const localityOptions = withCurrentOption(
    localityResult.success ? localityResult.data : [],
    pos.contact_information?.locality?.id,
    pos.contact_information?.locality?.name,
  );

  return (
    <PointOfSaleForm
      groupOptions={groupResult.success ? groupResult.data : []}
      allianceOptions={allianceResult.success ? allianceResult.data : []}
      provinceOptions={provinceOptions}
      localityOptions={localityOptions}
      defaultValues={{
        code: String(pos.code),
        type: pos.type as
          | "TERMINAL"
          | "SUCURSAL"
          | "CONCESIONARIO"
          | "COMERCIALIZADORA",
        cuit: pos.cuit,
        groupId: pos.group ? String(pos.group.id) : "",
        allianceId: pos.alliance ? String(pos.alliance.id) : undefined,
        businessName: pos.business_name,
        businessUnit: pos.business_unit,
        vehicleKind: pos.vehicle_kind as
          | "AUTOS"
          | "MOTOS"
          | "PESADOS"
          | "AGRO"
          | "LIVIANOS"
          | "PESADOS_AGRO"
          | "SUCURSAL"
          | "OTROS",
        isMkp: pos.is_mkp,
        isVivere: pos.is_vivere,
        isKaizen: pos.is_kaizen,
        contactInformation: {
          provinceId: provinceId ? String(provinceId) : "",
          localityId: pos.contact_information?.locality?.id
            ? String(pos.contact_information.locality.id)
            : "",
          address: pos.contact_information?.address ?? "",
          phone: pos.contact_information?.phone ?? "",
          contactName: pos.contact_information?.contact_name ?? "",
          contactEmail: pos.contact_information?.contact_email ?? "",
          zipCode: pos.contact_information?.zip_code ?? "",
          areaCode: pos.contact_information?.area_code ?? "",
        },
      }}
      posId={pos.id}
      mode="edit"
      documents={pos.documents}
      allowMultipleDocuments={allowMultipleDocuments}
    />
  );
}

function withCurrentOption(
  options: { label: string; value: string }[],
  currentId: number | undefined,
  currentLabel: string | undefined,
) {
  if (
    !currentId ||
    !currentLabel ||
    options.some((option) => option.value === String(currentId))
  ) {
    return options;
  }
  return [{ label: currentLabel, value: String(currentId) }, ...options];
}
