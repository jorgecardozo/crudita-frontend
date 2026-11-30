import {
  getAlliancesForCombobox,
  getGroupsForCombobox,
  getProvincesForCombobox,
} from "../actions";
import { PointOfSaleForm } from "../components/pos-form";

export default async function NewPointOfSalePage() {
  const [groupResult, allianceResult, provinceResult] = await Promise.all([
    getGroupsForCombobox(),
    getAlliancesForCombobox(),
    getProvincesForCombobox(),
  ]);

  return (
    <PointOfSaleForm
      mode="create"
      groupOptions={groupResult.success ? groupResult.data : []}
      allianceOptions={allianceResult.success ? allianceResult.data : []}
      provinceOptions={provinceResult.success ? provinceResult.data : []}
    />
  );
}
