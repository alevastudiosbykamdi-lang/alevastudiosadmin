
import { BarChart3 } from "lucide-react";

interface EmptyChartStateProps {
  message?: string;
  height?: number;
}

const EmptyChartState = ({
  message = "No data available for this period.",
  height = 240,
}: EmptyChartStateProps) => (
  <div
    className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/20 px-4 text-center"
    style={{ minHeight: height }}
  >
    <div className="rounded-full bg-[#f7f0e8] p-3">
      <BarChart3 className="h-5 w-5 text-[#9b654b]" />
    </div>

    <p className="text-sm text-muted-foreground">{message}</p>
  </div>
);

export default EmptyChartState;
