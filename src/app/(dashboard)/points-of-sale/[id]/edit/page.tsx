
import { notFound } from "next/navigation";
import { PointOfSaleForm } from "../../components/pos-form";
import { mockPointsOfSale, mockOfficers, mockSupervisors } from "@/lib/mock-data";

// TODO: Replace mock data with real BFF calls → getPointOfSaleById(id), getActiveOfficers(), getActiveSupervisors()

export default async function EditPointOfSalePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const pos = mockPointsOfSale.find((p) => p.id === Number(id));

  if (!pos) {
    notFound();
  }

  const officerOptions = mockOfficers
    .filter((o) => o.status === "ACTIVE")
    .map((o) => ({
      label: `${o.lastName}, ${o.firstName}`,
      value: String(o.id),
    }));

  const supervisorOptions = mockSupervisors
    .filter((s) => s.status === "ACTIVE")
    .map((s) => ({
      label: `${s.lastName}, ${s.firstName}`,
      value: String(s.id),
    }));

  return (
    <PointOfSaleForm
      defaultValues={{
        channel: pos.channel,
        prescriptorCode: pos.prescriptorCode,
        cuit: pos.cuit,
        group: pos.group,
        businessName: pos.businessName,
        province: pos.province,
        city: pos.city,
        zipCode: pos.zipCode,
        vehicleType: pos.vehicleType,
        brand: pos.brand,
        brandDetail: pos.brandDetail,
        officerId: pos.officer ? String(pos.officer.id) : "",
        supervisorId: pos.supervisor ? String(pos.supervisor.id) : "",
        expirationDate: pos.expirationDate ?? "",
        status: pos.status,
      }}
      officerOptions={officerOptions}
      supervisorOptions={supervisorOptions}
      mode="edit"
    />
  );
}




