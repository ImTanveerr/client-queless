import { type UserRole } from "@/lib/authUtils";

export type AccountStatus = "ACTIVE" | "BLOCKED" | "DELETED";

export interface IAdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified?: boolean;
  image?: string | null;
  isDeleted?: boolean;
  createdAt?: string | Date;
}

export interface IAdmin {
  id: string;
  name: string;
  email: string;
  profilePhoto?: string | null;
  contactNumber?: string | null;
  isDeleted: boolean;
  deletedAt?: string | Date | null;
  createdAt: string | Date;
  updatedAt?: string | Date;
  userId: string;
  user: IAdminUser;
}

export interface ICreateAdminPayload {
  password: string;
  role: "ADMIN" | "SUPER_ADMIN";
  admin: {
    name: string;
    email: string;
    contactNumber?: string;
  };
}

export interface IUpdateAdminPayload {
  admin: {
    name?: string;
    contactNumber?: string;
  };
}

export interface IChangeUserStatusPayload {
  userId: string;
  userStatus: "ACTIVE" | "BLOCKED";
}
