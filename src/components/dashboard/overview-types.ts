export type UserRole = "admin" | "volunteer" | "donor";

export type DonationStatus = "pending" | "inprogress" | "done" | "canceled";

export type OverviewStats = {
  totalUsers: number;
  totalRequests: number;
};

export type DonationItem = {
  _id: string;
  recipientName: string;
  recipientDistrict?: string;
  recipientUpazila?: string;
  hospitalName?: string;
  bloodGroup?: string;
  donationDate?: string;
  donationTime?: string;
  status: DonationStatus;
  requesterEmail?: string;
  createdByEmail?: string;
  userEmail?: string;
  requesterId?: string;
  createdById?: string;
  userId?: string;
  donorInfo?: {
    name?: string;
    email?: string;
  } | null;
};
