import { requireUser } from "@/server/auth/session";
import { ensurePreferences } from "@/server/notifications/preference.service";
import { PreferencesForm } from "@/app/settings/notifications/preferences-form";

export const dynamic = "force-dynamic";

export default async function NotificationSettingsPage() {
  const user = await requireUser();
  const prefs = await ensurePreferences(user.id);

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Notification preferences</h1>
        <p className="text-sm text-gray-500">
          Choose how you want to be notified for each category.
        </p>
      </div>
      <PreferencesForm
        prefs={{
          internshipDeadlineInApp: prefs.internshipDeadlineInApp,
          internshipDeadlineEmail: prefs.internshipDeadlineEmail,
          hackathonDeadlineInApp: prefs.hackathonDeadlineInApp,
          hackathonDeadlineEmail: prefs.hackathonDeadlineEmail,
          newNotesInApp: prefs.newNotesInApp,
          newNotesEmail: prefs.newNotesEmail,
          newPyqsInApp: prefs.newPyqsInApp,
          newPyqsEmail: prefs.newPyqsEmail,
          newExperiencesInApp: prefs.newExperiencesInApp,
          newExperiencesEmail: prefs.newExperiencesEmail,
          adminAnnouncementInApp: prefs.adminAnnouncementInApp,
          adminAnnouncementEmail: prefs.adminAnnouncementEmail,
        }}
      />
    </main>
  );
}
