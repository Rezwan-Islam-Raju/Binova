import { PageHeader } from "@/components/layout/PageHeader";
import { ChangePasswordForm, ProfileForm } from "@/features/users";
import { getMyProfile } from "@/features/users/server/queries";

export default async function ProfilePage() {
  const user = await getMyProfile();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="My profile"
        subtitle="Manage your display name and sign-in password."
      />
      <ProfileForm user={user} />
      <ChangePasswordForm />
    </div>
  );
}
