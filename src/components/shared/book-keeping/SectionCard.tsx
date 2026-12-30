import type { ReactNode } from "react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface SectionCardProps {
  title: string;
  notes?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  contentClassName?: string;
  className?: string;
}

const SectionCard = ({
  title,
  notes,
  description,
  action,
  children,
  contentClassName,
  className,
}: SectionCardProps) => {
  const supportingText = description || notes;

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-base">{title}</CardTitle>

          {supportingText && (
            <p className="text-sm text-muted-foreground">
              {supportingText}
            </p>
          )}
        </div>

        {action && <div className="shrink-0">{action}</div>}
      </CardHeader>

      <CardContent className={contentClassName}>
        {children}
      </CardContent>
    </Card>
  );
};

export default SectionCard;