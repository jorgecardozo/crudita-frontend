import { notFound } from "next/navigation";
import { FormPageLayout } from "@/components/shared/form-page-layout";
import { ROUTES } from "@/lib/routes";
import { getOfficersForCombobox } from "../../../officers/actions";
import { getPointOfSaleByIdAction } from "../../actions";
import { AssignOfficerForm } from "../../components/assign-officer-form";

export default async function AssignOfficerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const posId = Number(id);

  const [posResult, officerResult] = await Promise.all([
    getPointOfSaleByIdAction(posId),
    getOfficersForCombobox(),
  ]);

  // Only a genuine "not found" from the backend should render the 404 page
  // — any other failure (server error, auth, permissions) would otherwise
  // be silently disguised as "this page doesn't exist", hiding the real
  // problem. Everything else bubbles up to points-of-sale/error.tsx via the
  // thrown Error, which shows the actual message and a retry button.
  if (!posResult.success) {
    if (posResult.errorType === "not-found") {
      notFound();
    }
    throw new Error(posResult.error);
  }
  if (!posResult.data) {
    notFound();
  }

  const pos = posResult.data;
  const officerOptions = officerResult.success ? officerResult.data : [];

  return (
    <FormPageLayout
      title="Asignar Oficial"
      description={`Punto de Venta: ${pos.business_name} (Código ${pos.code})`}
      backHref={ROUTES.POINTS_OF_SALE}
    >
      <AssignOfficerForm
        pointOfSaleId={pos.id}
        pointOfSaleName={pos.business_name}
        pointOfSaleCode={pos.code}
        officerOptions={officerOptions}
      />
    </FormPageLayout>
  );
}
