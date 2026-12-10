import { BusinessSettingsForm } from "@/features/business-settings";
import { getBusinessSettings } from "@/features/business-settings/server/queries";
import { MENU, ROLE } from "@/lib/constants";
import { requireMenu } from "@/lib/server/auth";

export default async function BusinessSettingsPage() {
  const me = await requireMenu(MENU.BUSINESS_SETTINGS);
  const settings = await getBusinessSettings();

  return <BusinessSettingsForm settings={settings} canEdit={me.user.role === ROLE.ADMIN} />;
}
