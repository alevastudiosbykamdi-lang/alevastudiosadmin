
import type { LucideIcon } from "lucide-react";
import SummaryCard from "./Cards";


export interface SummaryCardItem {
  title: string;
  value: string;
  icon: LucideIcon;
  description?: string;
}

interface SummaryGridProps {
  items: SummaryCardItem[];
  columns?: 2 | 3 | 4;
}

const SummaryGrid = ({
  items,
  columns = 3,
}: SummaryGridProps) => {
  const columnClasses = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-2 xl:grid-cols-3",
    4: "sm:grid-cols-2 xl:grid-cols-4",
  };

  return (
    <div className={`grid gap-4 ${columnClasses[columns]}`}>
      {items.map((item) => (
        <SummaryCard key={item.title} {...item} />
      ))}
    </div>
  );
};

export default SummaryGrid;
