export const apiBasePaths = {
  admin: "/api/v1/admin",
  auth: "/api/auth",
} as const;

type ApiBasePath = (typeof apiBasePaths)[keyof typeof apiBasePaths];

export type ApiPath = ApiBasePath | `${ApiBasePath}/${string}`;
