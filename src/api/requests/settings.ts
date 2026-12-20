
import {
  apiGet,
  apiPatch,
  apiPut,
} from "../clients";

/* -------------------------------- */
/* Shared User Roles                 */
/* -------------------------------- */

export type UserRole =
  | "super_admin"
  | "admin"
  | "staff"
  | "customer";

export type AssignableUserRole = Exclude<
  UserRole,
  "super_admin"
>;

/* -------------------------------- */
/* Assign Users                      */
/* -------------------------------- */

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface UserListData {
  users: ManagedUser[];
  pagination: UserPagination;
}

export interface RoleAssignmentPayload {
  role: AssignableUserRole;
}

export interface GetAdminUsersParams {
  q?: string;
  role?: UserRole;
  page?: number;
  pageSize?: number;
}

export const getAdminUsers = (params?: GetAdminUsersParams) => {
  const query = new URLSearchParams();

  if (params?.q?.trim()) {
    query.set("q", params.q.trim());
  }

  if (params?.role) {
    query.set("role", params.role);
  }

  if (params?.page !== undefined) {
    query.set("page", String(params.page));
  }

  if (params?.pageSize !== undefined) {
    query.set("pageSize", String(params.pageSize));
  }

  const queryString = query.toString();

  return apiGet<UserListData>(
    `/api/admin/settings/users${queryString ? `?${queryString}` : ""}`
  );
};

export const updateUserRole = ({
  id,
  payload,
}: {
  id: string;
  payload: RoleAssignmentPayload;
}) =>
  apiPatch<ManagedUser>(
    `/api/admin/settings/users/${encodeURIComponent(id)}/role`,
    payload
  );

/* -------------------------------- */
/* Permissions                      */
/* -------------------------------- */

export interface Permission {
  key: string;
  name: string;
  description: string;
  module: string;
}

export interface RolePermissions {
  role: UserRole;
  permissions: string[];
}

export interface UpdateRolePermissionsPayload {
  permissions: string[];
}

export interface AuthorizationInfo {
  role: UserRole;
  permissions: string[];
}

export interface PermissionCheckResponse {
  isAuthorized: boolean;
}

/* -------------------------------- */
/* Permission Registry              */
/* -------------------------------- */

export const getPermissions = () =>
  apiGet<Permission[]>("/api/admin/permissions");

/* -------------------------------- */
/* Roles                             */
/* -------------------------------- */

export const getRoles = () =>
  apiGet<UserRole[]>("/api/admin/roles");

export const getRolePermissions = (role: UserRole) =>
  apiGet<RolePermissions>(
    `/api/admin/roles/${role}/permissions`
  );

export const updateRolePermissions = ({
  role,
  payload,
}: {
  role: UserRole;
  payload: UpdateRolePermissionsPayload;
}) =>
  apiPut<RolePermissions>(
    `/api/admin/roles/${role}/permissions`,
    payload
  );
