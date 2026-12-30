
import type { LucideIcon } from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

interface SummaryCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  description?: string;
  className?: string;
}

const SummaryCard = ({
  title,
  value,
  icon: Icon,
  description,
  className,
}: SummaryCardProps) => (
  <Card className={className}>
    <CardContent className="flex items-center justify-between gap-4 p-5">
      <div className="min-w-0 space-y-1">
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-xl font-semibold tracking-tight">{value}</p>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>

      <div className="shrink-0 rounded-lg bg-[#f7f0e8] p-3">
        <Icon className="h-5 w-5 text-[#9b654b]" />
      </div>
    </CardContent>
  </Card>
);

export default SummaryCard;
