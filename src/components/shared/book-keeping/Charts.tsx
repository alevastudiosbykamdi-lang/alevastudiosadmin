import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import type { ComponentProps } from "react";

import EmptyChartState from "./EmptyChartState";
import {
  formatMoney,
  formatNumber,
} from "@/utils/book-keeping/formatters";

export interface FinancialChartSeries {
  dataKey: string;
  label: string;
  color: string;
}

interface FinancialChartProps {
  type: "bar" | "line" | "pie";
  data: Record<string, string | number>[];
  series: FinancialChartSeries[];
  xKey?: string;
  height?: number;
  valueType?: "money" | "number";
  showLegend?: boolean;
  showGrid?: boolean;
  showYAxis?: boolean;
}

const CHART_COLORS = [
  "#29251f",
  "#9b654b",
  "#d8ad91",
  "#a58b72",
  "#6f6256",
  "#c7b6a4",
  "#8b735f",
  "#e2c9b3",
];

const FinancialChart = ({
  type,
  data,
  series,
  xKey = "label",
  height = 300,
  valueType = "money",
  showLegend = true,
  showGrid = true,
  showYAxis = true,
}: FinancialChartProps) => {
  if (!data.length) {
    return <EmptyChartState height={height} />;
  }

  const formatValue = (
    value: string | number | null | undefined,
  ): string =>
    valueType === "money"
      ? formatMoney(value)
      : formatNumber(value);

  // Take the type from <Tooltip> itself so it matches the installed Recharts.
  const tooltipFormatter: ComponentProps<typeof Tooltip>["formatter"] = (
    value,
    name,
  ) => {
    const formattedValue = Array.isArray(value)
      ? value.map((item) => formatValue(item)).join(", ")
      : formatValue(value as string | number | undefined);

    return [formattedValue, String(name ?? "")];
  };

  const tooltipContent = (
    <Tooltip
      formatter={tooltipFormatter}
      contentStyle={{
        borderRadius: 8,
        border: "1px solid #e5dacd",
        fontSize: 12,
      }}
    />
  );

  if (type === "pie") {
    const pieDataKey = series[0]?.dataKey;

    if (!pieDataKey) return null;

    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey={pieDataKey}
              nameKey={xKey}
              cx="50%"
              cy="50%"
              outerRadius="75%"
              innerRadius="45%"
              paddingAngle={2}
            >
              {data.map((_, index) => (
                <Cell
                  key={`slice-${index}`}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Pie>

            {tooltipContent}

            {showLegend && (
              <Legend
                verticalAlign="bottom"
                formatter={(value) => (
                  <span className="text-xs text-[#5e554c]">
                    {value}
                  </span>
                )}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (type === "bar") {
    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
          >
            {showGrid && (
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e5dacd"
              />
            )}

            <XAxis
              dataKey={xKey}
              tick={{ fontSize: 11, fill: "#887a6d" }}
              axisLine={false}
              tickLine={false}
            />

            {showYAxis && (
              <YAxis
                tickFormatter={(value) =>
                  valueType === "money"
                    ? `₦${formatNumber(value)}`
                    : formatNumber(value)
                }
                tick={{ fontSize: 10, fill: "#887a6d" }}
                axisLine={false}
                tickLine={false}
              />
            )}

            {tooltipContent}

            {showLegend && <Legend />}

            {series.map((item) => (
              <Bar
                key={item.dataKey}
                dataKey={item.dataKey}
                name={item.label}
                fill={item.color}
                radius={[4, 4, 0, 0]}
                maxBarSize={48}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
        >
          {showGrid && (
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e5dacd"
            />
          )}

          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 11, fill: "#887a6d" }}
            axisLine={false}
            tickLine={false}
          />

          {showYAxis && (
            <YAxis
              tickFormatter={(value) =>
                valueType === "money"
                  ? `₦${formatNumber(value)}`
                  : formatNumber(value)
              }
              tick={{ fontSize: 10, fill: "#887a6d" }}
              axisLine={false}
              tickLine={false}
            />
          )}

          {tooltipContent}

          {showLegend && <Legend />}

          {series.map((item) => (
            <Line
              key={item.dataKey}
              type="monotone"
              dataKey={item.dataKey}
              name={item.label}
              stroke={item.color}
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default FinancialChart;
