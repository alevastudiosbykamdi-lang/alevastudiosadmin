
import { useState } from "react";
import { useAdminStudioBookings } from "@/api/requests/bookings";
import { DataTable } from "@/components/shared/table/DataTable";
import { StudioBookingColumns } from "@/data/table-colums/booking-column";

const PAGE_SIZE = 8;

const StudioBookingsPage = () => {
  const { data: bookings = [], isLoading, isError } = useAdminStudioBookings();

  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState("");

  const filteredBookings = [...bookings]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .filter((booking) =>
      booking.bookingReference
        ?.toLowerCase()
        .includes(search.trim().toLowerCase())
    );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBookings.length / PAGE_SIZE)
  );

  const currentPageNumber = Math.min(currentPage, totalPages);

  const rows = filteredBookings.slice(
    (currentPageNumber - 1) * PAGE_SIZE,
    currentPageNumber * PAGE_SIZE
  );

  const stats = [
    {
      label: "Total bookings",
      value: bookings.length,
    },
    {
      label: "Pending review",
      value: bookings.filter((booking) => booking.status === "pending_review")
        .length,
    },
    {
      label: "In progress",
      value: bookings.filter((booking) => booking.status === "in_progress")
        .length,
    },
    {
      label: "Completed",
      value: bookings.filter((booking) => booking.status === "completed")
        .length,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#2c2825]">
          Studio Bookings
        </h1>
        <p className="mt-1 text-xs text-[#887a6d]">
          View and manage customer studio bookings.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[#dcd1c2] bg-white/30 p-4"
          >
            <p className="text-xs text-[#887a6d]">{stat.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#2c2825]">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#dcd1c2] bg-white/30 p-4">
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-[#2c2825]">
            All bookings
          </h2>
          <p className="mt-1 text-xs text-[#887a6d]">
            {filteredBookings.length} booking
            {filteredBookings.length === 1 ? "" : "s"} found
          </p>
        </div>

        <div className="mb-5">
          <input
            type="text"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by booking reference..."
            className="w-full max-w-sm rounded-lg border border-[#dcd1c2] px-4 py-2.5 text-sm text-[#2c2825] outline-none placeholder:text-[#a3988c] focus:border-[#9b654b]"
          />
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-[#887a6d]">
            Loading bookings...
          </div>
        ) : isError ? (
          <div className="py-12 text-center text-sm text-red-600">
            Unable to load bookings. Please try again.
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-[#2c2825]">
              No bookings found
            </p>
            <p className="mt-1 text-xs text-[#887a6d]">
              Try another booking reference.
            </p>
          </div>
        ) : (
          <DataTable
            columns={StudioBookingColumns}
            data={rows}
            page={currentPageNumber}
            pageCount={totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </div>
    </div>
  );
};

export default StudioBookingsPage;
