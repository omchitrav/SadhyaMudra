export type StaffCustomer = {
  id: number;
  username: string | null;
  phoneNumber: string | null;
  fullName: string;
  email: string;
  createdAt: string;
};

export type CreateCustomerPayload = {
  fullName: string;
  username: string;
  phoneNumber: string;
  email: string;
  password: string;
};
