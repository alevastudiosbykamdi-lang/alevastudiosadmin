
import { useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  History,
  Users,
} from "lucide-react";

import {
  useBookkeepingActivity,
  type DateRange,
} from "@/api/requests/book-keeping";

import { Button } from "@/components/ui/button";
import DateRangeFilter from "@/components/shared/book-keeping/DateRangeFilter";
import {
  LedgerTable,
  PageTitle,
} from "@/components/shared/book-keeping/Ledger";

import { getDefaultDateRange } from "@/utils/book-keeping/dates";
import { formatLabel } from "@/utils/book-keeping/formatters";

const PAGE_SIZE = 25;

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  });

const getInitials = (name?: string | null) =>
  name
    ?.split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "U";

const getActionStyle = (action: string) => {
  const normalized = action.toLowerCase();

  if (
    normalized.includes("create") ||
    normalized.includes("add")
  ) {
    return "bg-emerald-50 text-emerald-700";
  }

  if (
    normalized.includes("update") ||
    normalized.includes("edit")
  ) {
    return "bg-blue-50 text-blue-700";
  }

  if (
    normalized.includes("delete") ||
    normalized.includes("remove")
  ) {
    return "bg-red-50 text-red-700";
  }

  if (
    normalized.includes("approve") ||
    normalized.includes("complete")
  ) {
    return "bg-violet-50 text-violet-700";
  }

  return "bg-[#f3eee8] text-[#74685c]";
};

const ActivityHistory = () => {
  const [range, setRange] = useState<DateRange>(getDefaultDateRange);
  const [page, setPage] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading, isError } = useBookkeepingActivity(
    range,
    PAGE_SIZE,
    page * PAGE_SIZE,
  );

  const activities = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const summary = useMemo(() => {
    const actors = new Set(
      activities
        .map((entry) => entry.actorEmail || entry.actorName)
        .filter(Boolean),
    );

    const actions = new Set(
      activities.map((entry) => entry.action),
    );

    const records = new Set(
      activities.map((entry) => entry.entityType),
    );

    return {
      actors: actors.size,
      actions: actions.size,
      records: records.size,
    };
  }, [activities]);

  const actionBreakdown = useMemo(() => {
    const counts = activities.reduce<Record<string, number>>(
      (acc, entry) => {
        const action = entry.action.split(".")[0] || "other";
        acc[action] = (acc[action] ?? 0) + 1;
        return acc;
      },
      {},
    );

    return Object.entries(counts).sort(
      (a, b) => b[1] - a[1],
    );
  }, [activities]);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Activity History"
        subtitle="A complete audit trail of changes and actions across your bookkeeping records."
      />

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#eadfd3] bg-[#faf7f2] p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#9b654b]">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#29251f]">
              Activity period
            </p>
            <p className="text-xs text-[#887a6d]">
              Review changes within your selected dates.
            </p>
          </div>
        </div>

        <DateRangeFilter
          value={range}
          onChange={(next: DateRange) => {
            setRange(next);
            setPage(0);
            setExpandedId(null);
          }}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#eadfd3] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#766b60]">
              Total activities
            </span>
            <div className="rounded-xl bg-[#f7f0e8] p-2 text-[#9b654b]">
              <Activity className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-semibold tracking-tight text-[#29251f]">
            {total.toLocaleString("en-NG")}
          </p>
          <p className="mt-1 text-xs text-[#887a6d]">
            Records in selected period
          </p>
        </div>

        <div className="rounded-2xl border border-[#eadfd3] bg-[#f7f0e8] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#766b60]">
              People involved
            </span>
            <div className="rounded-xl bg-white p-2 text-[#9b654b]">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-semibold tracking-tight text-[#29251f]">
            {summary.actors}
          </p>
          <p className="mt-1 text-xs text-[#887a6d]">
            Unique actors on this page
          </p>
        </div>

        <div className="rounded-2xl border border-[#eadfd3] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#766b60]">
              Action types
            </span>
            <div className="rounded-xl bg-[#f7f0e8] p-2 text-[#9b654b]">
              <History className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-semibold tracking-tight text-[#29251f]">
            {summary.actions}
          </p>
          <p className="mt-1 text-xs text-[#887a6d]">
            Different actions on this page
          </p>
        </div>

        <div className="rounded-2xl border border-[#eadfd3] bg-[#29251f] p-5 text-white">
          <div className="flex items-center justify-between">
            <span className="text-sm text-white/65">
              Record types
            </span>
            <div className="rounded-xl bg-white/10 p-2 text-[#e0b89c]">
              <FileText className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-semibold tracking-tight">
            {summary.records}
          </p>
          <p className="mt-1 text-xs text-white/55">
            Different record types on this page
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
        <section className="rounded-2xl border border-[#eadfd3] bg-white p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-[#29251f]">
                Activity breakdown
              </h3>
              <p className="mt-1 text-xs text-[#887a6d]">
                Actions recorded on this page
              </p>
            </div>
            <Activity className="h-5 w-5 text-[#9b654b]" />
          </div>

          {actionBreakdown.length ? (
            <div className="space-y-4">
              {actionBreakdown.map(([action, count]) => {
                const percentage =
                  activities.length > 0
                    ? (count / activities.length) * 100
                    : 0;

                return (
                  <div key={action}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-[#51483f]">
                        {formatLabel(action)}
                      </span>
                      <span className="text-xs font-semibold text-[#29251f]">
                        {count}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#f1ece6]">
                      <div
                        className="h-full rounded-full bg-[#9b654b]"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-[#887a6d]">
              No activity breakdown available.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-[#eadfd3] bg-[#faf7f2] p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-[#29251f]">
                Recent activity
              </h3>
              <p className="mt-1 text-xs text-[#887a6d]">
                Latest actions recorded in this period
              </p>
            </div>
            <Clock3 className="h-5 w-5 text-[#9b654b]" />
          </div>

          {activities.length ? (
            <div className="space-y-4">
              {activities.slice(0, 4).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start gap-3"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-[#9b654b]">
                    {getInitials(entry.actorName)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#29251f]">
                      {entry.actorName || "Unknown user"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#766b60]">
                      {formatLabel(entry.action.replace(/\./g, "_"))}
                      {" · "}
                      {formatLabel(entry.entityType)}
                    </p>
                    <p className="mt-1 text-[11px] text-[#9b8d80]">
                      {formatDateTime(entry.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${getActionStyle(entry.action)}`}
                  >
                    {formatLabel(
                      entry.action.split(".")[0] || entry.action,
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-[#887a6d]">
              No recent activity.
            </p>
          )}
        </section>
      </div>

      <section className="space-y-4 rounded-2xl border border-[#eadfd3] bg-white p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-[#29251f]">
              Full activity log
            </h3>
            <p className="mt-1 text-xs text-[#887a6d]">
              Detailed history of bookkeeping changes and user actions.
            </p>
          </div>

          <span className="rounded-full bg-[#f7f0e8] px-3 py-1.5 text-xs font-medium text-[#766b60]">
            {total.toLocaleString("en-NG")} records
          </span>
        </div>

        <LedgerTable
          rows={activities}
          rowKey={(entry) => entry.id}
          loading={isLoading}
          failed={isError}
          empty="No activity in this period."
          columns={[
            {
              header: "When",
              cell: (entry) => (
                <div className="min-w-[145px]">
                  <p className="text-sm font-medium text-[#29251f]">
                    {formatDateTime(entry.createdAt)}
                  </p>
                </div>
              ),
            },
            {
              header: "Who",
              cell: (entry) => (
                <div className="flex min-w-[170px] items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f7f0e8] text-[10px] font-semibold text-[#9b654b]">
                    {getInitials(entry.actorName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#29251f]">
                      {entry.actorName || "Unknown user"}
                    </p>
                    <p className="truncate text-xs text-[#887a6d]">
                      {entry.actorEmail || "No email available"}
                    </p>
                  </div>
                </div>
              ),
            },
            {
              header: "Action",
              cell: (entry) => (
                <span
                  className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${getActionStyle(entry.action)}`}
                >
                  {formatLabel(entry.action.replace(/\./g, "_"))}
                </span>
              ),
            },
            {
              header: "Record",
              cell: (entry) => (
                <span className="text-sm font-medium text-[#51483f]">
                  {formatLabel(entry.entityType)}
                </span>
              ),
            },
            {
              header: "Details",
              cell: (entry) => {
                const details = entry.details ?? {};
                const isExpanded = expandedId === entry.id;

                return Object.keys(details).length ? (
                  <div className="min-w-[100px]">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : entry.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#9b654b] hover:bg-[#f7f0e8]"
                    >
                      {isExpanded ? "Hide details" : "View details"}
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <pre className="mt-2 max-h-64 max-w-xs overflow-auto rounded-xl border border-[#eadfd3] bg-[#faf7f2] p-3 text-xs leading-5 text-[#51483f]">
                        {JSON.stringify(details, null, 2)}
                      </pre>
                    )}
                  </div>
                ) : (
                  <span className="text-sm text-[#b3a79a]">—</span>
                );
              },
            },
          ]}
        />

        <div className="flex flex-col gap-3 border-t border-[#eee5dc] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#887a6d]">
            Showing {activities.length ? page * PAGE_SIZE + 1 : 0}–
            {Math.min((page + 1) * PAGE_SIZE, total)} of{" "}
            {total.toLocaleString("en-NG")} activities
          </p>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0 || isLoading}
              onClick={() => {
                setPage((current) => Math.max(0, current - 1));
                setExpandedId(null);
              }}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <span className="min-w-[90px] text-center text-xs font-medium text-[#766b60]">
              Page {page + 1} of {pageCount}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= pageCount || isLoading}
              onClick={() => {
                setPage((current) => current + 1);
                setExpandedId(null);
              }}
              className="gap-1"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ActivityHistory;
