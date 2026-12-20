
import type { ReactNode } from "react";
import {
  Percent,
  Receipt,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import AssignUsers from "./AssignUsers";

type SettingsTab =
  | "assign-users"
  | "role-permissions"
  | "payment-percentages"
  | "pricing-charges";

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
        id: "payment-percentages",
        label: "Payment Percentages",
        description: "Configure booking deposits and payment percentages.",
        icon: Percent,
      },
      {
        id: "pricing-charges",
        label: "Pricing & Charges",
        description: "Manage pricing rules and additional charges.",
        icon: Receipt,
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
      {/* Page heading */}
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
          {/* Sidebar navigation */}
          <aside className="h-fit   p-2">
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

          {/* Main content panel */}
          <main className="min-h-[500px] border border-[#d9cebf] bg-white/40 p-5 md:p-8">
            <TabsContent value="assign-users" className="mt-0">
              <PanelHeader
                title={allTabs[0].label}
                description={allTabs[0].description}
              />
              <AssignUsers />
            </TabsContent>

            <TabsContent value="role-permissions" className="mt-0">
              <PanelHeader
                title={allTabs[1].label}
                description={allTabs[1].description}
              />
              <ComingSoon>
                Role permissions will be available here soon.
              </ComingSoon>
            </TabsContent>

            <TabsContent value="payment-percentages" className="mt-0">
              <PanelHeader
                title={allTabs[2].label}
                description={allTabs[2].description}
              />
              <ComingSoon>
                Payment percentages will be available here soon.
              </ComingSoon>
            </TabsContent>

            <TabsContent value="pricing-charges" className="mt-0">
              <PanelHeader
                title={allTabs[3].label}
                description={allTabs[3].description}
              />
              <ComingSoon>
                Pricing and charges will be available here soon.
              </ComingSoon>
            </TabsContent>
          </main>
        </div>
      </Tabs>
    </div>
  );
};

export default SettingsPage;
