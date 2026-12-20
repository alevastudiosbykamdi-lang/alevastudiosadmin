import {
  CheckCircle2,
  ClipboardList,
  ImagePlus,
  PenLine,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StudioBookingDetailsPage from "../StudioBookingDetailsPage";
import BookingDetailsPage from "./BookingDetail";
import PhotographyAssignmentsPage from "../Assignments";
import PhotographyApprovalPage from "./Approval";
import PhotographyMyAssignmentsPage from "../EditPhotos";

interface BookingTab {
  value: string;
  label: string;
  icon: LucideIcon;
  content: React.ReactNode;
}

const tabs: BookingTab[] = [
  {
    value: "details",
    label: "Booking Details",
    icon: ClipboardList,
    content: <BookingDetailsPage />,
  },
  {
    value: "edit",
    label: "Upload Photos",
    icon: ImagePlus,
    content: <StudioBookingDetailsPage />,
  },
  {
    value: "assignments",
    label: "Assignments",
    icon: Users,
    content: <PhotographyAssignmentsPage />,
  },
  {
    value: "uploads",
    label: "Edit Photos",
    icon: PenLine,
    content: <PhotographyMyAssignmentsPage />,
  },
  {
    value: "approval",
    label: "Approvals",
    icon: CheckCircle2,
    content: <PhotographyApprovalPage />,
  },
];

const StudioBookingDetailPage = () => {
  return (
    <div className="space-y-6 py-6">
      <Tabs defaultValue="details" className="w-full">
        {/* Tab bar: scrolls sideways on small screens */}
        <div className="mb-6 overflow-x-auto border-b border-[#e5dacd]">
          <TabsList className="flex h-auto w-max min-w-full justify-start gap-1 rounded-none bg-transparent p-0">
            {tabs.map(({ value, label, icon: Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="group -mb-px flex h-auto shrink-0 items-center gap-2 rounded-none border-b-2 border-transparent bg-transparent px-4 py-3 text-[13px] font-medium text-[#29251f]/55 shadow-none transition hover:text-[#29251f] data-[state=active]:border-[#9b654b] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#29251f] data-[state=active]:shadow-none"
              >
                <Icon
                  size={16}
                  className="shrink-0 text-[#29251f]/35 transition group-data-[state=active]:text-[#9b654b]"
                />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {tabs.map(({ value, content }) => (
          <TabsContent key={value} value={value} className="mt-0">
            {content}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default StudioBookingDetailPage;