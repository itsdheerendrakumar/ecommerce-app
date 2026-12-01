import instance from "./axios";
import type { AddressType } from "@/lib/validations/address";

export interface CustomerAddress {
  _id: string;
  recipient_name: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  pin_code: string;
  address_type: AddressType;
  is_default: boolean;
}

export type CustomerAddressPayload = Omit<CustomerAddress, "_id">;

export interface GetCustomerAddressesResponse {
  message: string;
  data?: {
    data: CustomerAddress[];
  };
}

export interface MutateCustomerAddressResponse {
  message: string;
  data?: {
    data: {
      address?: CustomerAddress;
      addresses: CustomerAddress[];
    };
  };
}

export async function getCustomerAddressesApi(): Promise<GetCustomerAddressesResponse> {
  const response = await instance.get<GetCustomerAddressesResponse>(
    "/customer/addresses"
  );
  return response.data;
}

export async function createCustomerAddressApi(
  payload: CustomerAddressPayload
): Promise<MutateCustomerAddressResponse> {
  const response = await instance.post<MutateCustomerAddressResponse>(
    "/customer/addresses",
    payload
  );
  return response.data;
}

export async function updateCustomerAddressApi(
  addressId: string,
  payload: Partial<CustomerAddressPayload>
): Promise<MutateCustomerAddressResponse> {
  const response = await instance.patch<MutateCustomerAddressResponse>(
    `/customer/addresses/${addressId}`,
    payload
  );
  return response.data;
}

export async function deleteCustomerAddressApi(
  addressId: string
): Promise<MutateCustomerAddressResponse> {
  const response = await instance.delete<MutateCustomerAddressResponse>(
    `/customer/addresses/${addressId}`
  );
  return response.data;
}
