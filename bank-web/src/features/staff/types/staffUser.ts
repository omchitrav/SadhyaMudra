export type StaffRole = "STAFF" | "ADMIN";

export type StaffUser = {
  id: number;
  username: string;
  fullName: string;
  role: StaffRole;
  enabled: boolean;
  createdAt: string;
};

export type CreateStaffUserRequest = {
  fullName: string;
  username: string;
  password: string;
  role: StaffRole;
};
