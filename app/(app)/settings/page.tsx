import { getMyProfile } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { AlertsToggle } from "@/components/alerts-toggle";
import { SettingsForm } from "@/components/settings-form";
import { AccountActions } from "@/components/account-actions";
import { Panel } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const profile = await getMyProfile();
  // Price emails stay hidden until ALERTS_ENABLED=1, i.e. once the alert tables exist in this
  // database and an email provider is set up (see .env.local.example).
  const alertsOn = process.env.ALERTS_ENABLED === "1";
  let alertsEnabled = false;
  let email: string | null = null;
  if (alertsOn) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    email = user?.email ?? null;
    const { data } = await supabase.from("alert_settings").select("enabled").maybeSingle();
    alertsEnabled = !!data?.enabled;
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="font-display text-lg uppercase tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-muted">Your public profile and sharing preferences.</p>
      <Panel className="mt-6 p-6">
        {profile ? <SettingsForm profile={profile} /> : <p className="text-sm text-muted">No profile found.</p>}
      </Panel>
      {profile && alertsOn && (
        <Panel className="mt-4 p-6">
          <AlertsToggle initial={alertsEnabled} email={email} />
        </Panel>
      )}
      {profile && (
        <Panel className="mt-4 p-6">
          <AccountActions username={profile.username} />
        </Panel>
      )}
    </div>
  );
}
