import { redirect } from "next/navigation";
import { OnboardingForm } from "@/app/onboarding/onboarding-form";
import { requireUser } from "@/server/auth/session";
import { profileRepository } from "@/server/repositories/profile.repository";

// Server component: guards access and short-circuits if already onboarded.
export default async function OnboardingPage() {
  const user = await requireUser();

  const existing = await profileRepository.findByUserId(user.id);
  if (existing) {
    redirect("/opportunities");
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6 rounded-xl border p-8 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Complete your profile</h1>
          <p className="text-sm text-gray-500">
            Tell us a little about yourself to personalize your experience.
          </p>
        </div>
        <OnboardingForm defaultName={user.name ?? ""} />
      </div>
    </main>
  );
}
