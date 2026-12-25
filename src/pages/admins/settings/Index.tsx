import type { ReactNode } from "react";
import {
  ShieldCheck,
  Users,
  Settings2,
  CreditCard,
  Camera,
  Gift,
  Clock,
  Bell,
  type LucideIcon,
} from "lucide-react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import AssignUsers from "./AssignUsers";
import GeneralSettings from "./General";
import NotificationSettings from "./NotificationSettings";
import PaymentSettings from "./PaymentSettings";
import PhotographySettings from "./PhotographySettings";
import ReferralSettings from "./ReferralSettings";
import StudioAvailabilitySettings from "./StudioAvailablitySettings";

type SettingsTab =
  | "assign-users"
  | "role-permissions"
  | "general-settings"
  | "payment-settings"
  | "photography-settings"
  | "referral-settings"
  // | "studio-availability"
  | "notifications";

interface SettingsTabConfig {
  id: SettingsTab;
  label: string;
  description: string;
  icon: LucideIcon;
}

interface SettingsGroup {
  label: string;
  tabs: SettingsTabConfig[];
}

const settingsGroups: SettingsGroup[] = [
  {
    label: "Access & Permissions",
    tabs: [
      {
        id: "assign-users",
        label: "Assign Users",
        description: "Manage team members and assign their access roles.",
        icon: Users,
      },
      {
        id: "role-permissions",
        label: "Role Permissions",
        description: "Control what each role can access and manage.",
        icon: ShieldCheck,
      },
    ],
  },
  {
    label: "Business Configuration",
    tabs: [
      {
        id: "general-settings",
        label: "General Settings",
        description: "Manage business contact details and website information.",
        icon: Settings2,
      },
      {
        id: "payment-settings",
        label: "Payment Settings",
        description: "Manage bank-transfer details and payment instructions.",
        icon: CreditCard,
      },
      {
        id: "photography-settings",
        label: "Photography Settings",
        description: "Configure photography deposits and additional-photo rates.",
        icon: Camera,
      },
      {
        id: "referral-settings",
        label: "Referral & Rewards",
        description: "Configure referral attribution and customer rewards.",
        icon: Gift,
      },
      // {
      //   id: "studio-availability",
      //   label: "Studio Availability",
      //   description: "Manage Studio operating hours and hourly capacity.",
      //   icon: Clock,
      // },
      {
        id: "notifications",
        label: "Notifications",
        description: "Manage customer and admin notification preferences.",
        icon: Bell,
      },
    ],
  },
];

const allTabs = settingsGroups.flatMap((group) => group.tabs);

const PanelHeader = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <div className="mb-7 border-b border-[#ded4c6] pb-5">
    <p className="text-[9px] font-medium uppercase tracking-[0.18em] text-[#9c7c59]">
      Studio settings
    </p>

    <h2 className="mt-2 font-serif text-2xl text-[#29251f]">
      {title}
    </h2>

    <p className="mt-1 text-xs leading-5 text-[#918477]">
      {description}
    </p>
  </div>
);

const ComingSoon = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-[240px] items-center justify-center border border-dashed border-[#d9cebf] bg-[#eee4d7]/40 px-6 text-center text-xs text-[#918477]">
    {children}
  </div>
);

const SettingsPage = () => {
  return (
    <div className="space-y-7">
      <div>
        <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-[#9c7c59]">
          Workspace
        </p>

        <h1 className="mt-1 font-serif text-3xl text-[#29251f]">
          Settings
        </h1>

        <p className="mt-2 text-xs text-[#918477]">
          Manage your studio preferences, access and business configuration.
        </p>
      </div>

      <Tabs defaultValue="assign-users" className="w-full">
        <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
          <aside className="h-fit p-2">
            <TabsList className="flex h-auto w-full flex-col items-stretch justify-start gap-5 bg-transparent p-0">
              {settingsGroups.map((group) => (
                <div key={group.label} className="w-full">
                  <p className="px-3 pb-2 pt-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#9c7c59]">
                    {group.label}
                  </p>

                  <div className="space-y-1">
                    {group.tabs.map(({ id, label, icon: Icon }) => (
                      <TabsTrigger
                        key={id}
                        value={id}
                        className="group flex h-auto w-full items-center justify-between rounded-none border-0 bg-transparent px-3 py-3 text-left text-[11px] font-medium text-[#655b51] shadow-none transition-all hover:bg-[#eee4d7] hover:text-[#29251f] data-[state=active]:bg-[#2c2825] data-[state=active]:font-semibold data-[state=active]:text-white data-[state=active]:shadow-none"
                      >
                        <span className="flex items-center gap-3">
                          <Icon
                            size={15}
                            strokeWidth={1.7}
                            className="shrink-0 text-[#9c7c59] transition group-data-[state=active]:text-[#d8ad91]"
                          />
                          {label}
                        </span>

                        <span className="text-[15px] font-light opacity-40">
                          ›
                        </span>
                      </TabsTrigger>
                    ))}
                  </div>
                </div>
              ))}
            </TabsList>
          </aside>

          <main className="min-h-[500px] border border-[#d9cebf] bg-white/40 p-5 md:p-8">
            <TabsContent value="assign-users" className="mt-0">
              <PanelHeader
                title="Assign Users"
                description="Manage team members and assign their access roles."
              />
              <AssignUsers />
            </TabsContent>

            <TabsContent value="role-permissions" className="mt-0">
              <PanelHeader
                title="Role Permissions"
                description="Control what each role can access and manage."
              />
              <ComingSoon>
                Role permissions will be available here soon.
              </ComingSoon>
            </TabsContent>

            <TabsContent value="general-settings" className="mt-0">
              <PanelHeader
                title="General Settings"
                description="Manage business contact details and website information."
              />
              <GeneralSettings />
            </TabsContent>

            <TabsContent value="payment-settings" className="mt-0">
              <PanelHeader
                title="Payment Settings"
                description="Manage bank-transfer details and payment instructions."
              />
              <PaymentSettings />
            </TabsContent>

            <TabsContent value="photography-settings" className="mt-0">
              <PanelHeader
                title="Photography Settings"
                description="Configure photography deposits and additional-photo rates."
              />
              <PhotographySettings />
            </TabsContent>

            <TabsContent value="referral-settings" className="mt-0">
              <PanelHeader
                title="Referral & Rewards"
                description="Configure referral attribution and customer rewards."
              />
              <ReferralSettings />
            </TabsContent>
{/* 
            <TabsContent value="studio-availability" className="mt-0">
              <PanelHeader
                title="Studio Availability"
                description="Manage Studio operating hours and hourly capacity."
              />
              <StudioAvailabilitySettings />
            </TabsContent> */}

            <TabsContent value="notifications" className="mt-0">
              <PanelHeader
                title="Notifications"
                description="Manage customer and admin notification preferences."
              />
              <NotificationSettings />
            </TabsContent>
          </main>
        </div>
      </Tabs>
    </div>
  );
};

export default SettingsPage;