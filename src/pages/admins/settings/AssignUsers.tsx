
import { useEffect, useState } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";


import {   getAdminUsers,
  updateUserRole,
  type ManagedUser,
  type UserRole,
  type AssignableUserRole, } from "@/api/requests/settings";
const PAGE_SIZE = 25;

const roleFilters: { label: string; value: UserRole | "all" }[] = [
  { label: "All Users", value: "all" },
  { label: "Customers", value: "customer" },
  { label: "Staff", value: "staff" },
  { label: "Admins", value: "admin" },
  { label: "Super Admins", value: "super_admin" },
];

const assignableRoles: {
  label: string;
  value: AssignableUserRole;
}[] = [
  { label: "Customer", value: "customer" },
  { label: "Staff", value: "staff" },
  { label: "Admin", value: "admin" },
];

const formatRole = (role: UserRole) =>
  role.replace("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());



const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const AssignUsers = () => {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [search, setSearch] = useState("");
  const [activeRole, setActiveRole] = useState<UserRole | "all">("all");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchUsers = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getAdminUsers({
          q: search,
          role: activeRole === "all" ? undefined : activeRole,
          page,
          pageSize: PAGE_SIZE,
        });

        if (cancelled) return;

        setUsers(response.users);
        setTotal(response.pagination.total);
        setTotalPages(response.pagination.totalPages);
      } catch (err) {
        if (cancelled) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to retrieve users."
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchUsers();

    return () => {
      cancelled = true;
    };
  }, [search, activeRole, page]);

  const handleRoleFilter = (role: UserRole | "all") => {
    setActiveRole(role);
    setPage(1);
    setSuccess("");
    setError("");
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
    setSuccess("");
  };

  const handleRoleChange = async (
    user: ManagedUser,
    newRole: AssignableUserRole
  ) => {
    if (
      user.role === "super_admin" ||
      user.role === newRole ||
      updatingUserId
    ) {
      return;
    }

    setUpdatingUserId(user.id);
    setError("");
    setSuccess("");

    try {
      const updatedUser = await updateUserRole({
        id: user.id,
        payload: { role: newRole },
      });

      setUsers((currentUsers) =>
        currentUsers.map((item) =>
          item.id === updatedUser.id ? updatedUser : item
        )
      );

      setSuccess(
        `${updatedUser.name}'s role has been updated to ${formatRole(updatedUser.role)}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update user role."
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <div className="w-full space-y-6">


      {/* Search */}
      <div className="relative">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#29251f]/40"
        />
        <input
          type="text"
          value={search}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder="Search by name or email..."
          className="h-11 w-full rounded-lg border border-[#29251f]/15 bg-white pl-10 pr-4 text-sm text-[#29251f] outline-none transition focus:border-[#9b654b] focus:ring-2 focus:ring-[#9b654b]/10"
        />
      </div>

      {/* Role Filters */}
      <div className="flex flex-wrap gap-2">
        {roleFilters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => handleRoleFilter(filter.value)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeRole === filter.value
                ? "bg-[#29251f] text-white"
                : "border border-[#29251f]/10 bg-white text-[#29251f]/70 hover:border-[#9b654b] hover:text-[#9b654b]"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Feedback */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Users Table */}
      <div className="overflow-hidden rounded-xl border border-[#29251f]/10 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left">
            <thead className="bg-[#f7f0e8]">
              <tr>
                <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-[#29251f]/60">
                  User
                </th>
                <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-[#29251f]/60">
                  Current Role
                </th>
                <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-[#29251f]/60">
                  Account Status
                </th>
          
                <th className="px-5 py-4 text-xs font-bold uppercase tracking-wider text-[#29251f]/60">
                  Assign Role
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#29251f]/10">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-sm text-[#29251f]/50"
                  >
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-sm text-[#29251f]/50"
                  >
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr
                    key={user.id}
                    className="transition hover:bg-[#f7f0e8]/40"
                  >
                    {/* User */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.name}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d8ad91]/30 text-xs font-bold text-[#29251f]">
                            {getInitials(user.name)}
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#29251f]">
                            {user.name}
                          </p>
                          <p className="truncate text-xs text-[#29251f]/55">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Current Role */}
                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full bg-[#f7f0e8] px-3 py-1 text-xs font-semibold text-[#29251f]">
                        {formatRole(user.role)}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-2 text-xs font-semibold ${
                          user.isActive
                            ? "text-green-700"
                            : "text-red-600"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            user.isActive
                              ? "bg-green-600"
                              : "bg-red-500"
                          }`}
                        />
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>


                    {/* Assign Role */}
                    <td className="px-5 py-4">
                      {user.role === "super_admin" ? (
                        <span className="text-xs font-semibold text-[#29251f]/45">
                          Protected
                        </span>
                      ) : (
                        <select
                          value={user.role}
                          disabled={updatingUserId === user.id}
                          onChange={(event) =>
                            handleRoleChange(
                              user,
                              event.target.value as AssignableUserRole
                            )
                          }
                          className="h-9 min-w-[125px] rounded-lg border border-[#29251f]/15 bg-white px-3 text-sm font-medium text-[#29251f] outline-none transition focus:border-[#9b654b] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {assignableRoles.map((role) => (
                            <option
                              key={role.value}
                              value={role.value}
                            >
                              {role.label}
                            </option>
                          ))}
                        </select>
                      )}

                      {updatingUserId === user.id && (
                        <p className="mt-1 text-xs text-[#9b654b]">
                          Updating...
                        </p>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-[#29251f]/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[#29251f]/55">
            Showing {users.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0}
            {" - "}
            {Math.min(page * PAGE_SIZE, total)} of {total} users
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="flex h-9 items-center gap-1 rounded-lg border border-[#29251f]/15 px-3 text-sm font-semibold text-[#29251f] transition hover:bg-[#f7f0e8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <span className="px-2 text-sm font-semibold text-[#29251f]">
              {page} / {Math.max(totalPages, 1)}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="flex h-9 items-center gap-1 rounded-lg border border-[#29251f]/15 px-3 text-sm font-semibold text-[#29251f] transition hover:bg-[#f7f0e8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssignUsers;
