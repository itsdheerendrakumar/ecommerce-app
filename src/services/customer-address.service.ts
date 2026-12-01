import "server-only";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import ApiError from "@/lib/api-error";
import Customer, {
  type CustomerAddressType,
  type ICustomerAddress,
} from "@/models/customer.model";
import type {
  CustomerAddressInput,
  UpdateCustomerAddressInput,
} from "@/lib/validations/address";

export interface SerializedCustomerAddress {
  _id: string;
  recipient_name: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  pin_code: string;
  address_type: CustomerAddressType;
  is_default: boolean;
}

function serializeAddresses(
  addresses: ICustomerAddress[]
): SerializedCustomerAddress[] {
  return addresses
    .map((addr) => ({
      _id: String(addr._id ?? ""),
      recipient_name: addr.recipient_name || "",
      phone: addr.phone || "",
      address_line_1: addr.address_line_1,
      address_line_2: addr.address_line_2 || undefined,
      city: addr.city,
      state: addr.state,
      pin_code: addr.pin_code,
      address_type: addr.address_type || "home",
      is_default: Boolean(addr.is_default),
    }))
    .sort((a, b) => Number(b.is_default) - Number(a.is_default));
}

async function getOrCreateCustomer(userId: string) {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user ID format");
  }
  await connectDb();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const customer = await Customer.findOne({ user_id: userObjectId });

  if (!customer) {
    return Customer.create({ user_id: userObjectId, addresses: [] });
  }

  let mutated = false;
  for (const addr of customer.addresses) {
    if (!addr._id) {
      addr._id = new mongoose.Types.ObjectId();
      mutated = true;
    }
  }
  if (
    customer.addresses.length > 0 &&
    !customer.addresses.some((addr) => addr.is_default)
  ) {
    customer.addresses[0].is_default = true;
    mutated = true;
  }
  if (mutated) {
    customer.markModified("addresses");
    await customer.save();
  }

  return customer;
}

export async function getCustomerAddressesService(userId: string) {
  const customer = await getOrCreateCustomer(userId);
  return serializeAddresses(customer.addresses);
}

export async function createCustomerAddressService(
  userId: string,
  payload: CustomerAddressInput
) {
  const customer = await getOrCreateCustomer(userId);
  const shouldBeDefault =
    customer.addresses.length === 0 || Boolean(payload.is_default);

  if (shouldBeDefault) {
    for (const addr of customer.addresses) addr.is_default = false;
  }

  const newId = new mongoose.Types.ObjectId();
  customer.addresses.push({
    _id: newId,
    recipient_name: payload.recipient_name.trim(),
    phone: payload.phone.trim(),
    address_line_1: payload.address_line_1.trim(),
    address_line_2: payload.address_line_2?.trim() || undefined,
    city: payload.city.trim(),
    state: payload.state.trim(),
    pin_code: payload.pin_code.trim(),
    address_type: payload.address_type || "home",
    is_default: shouldBeDefault,
  });

  await customer.save();
  const addresses = serializeAddresses(customer.addresses);
  const address =
    addresses.find((a) => a._id === newId.toString()) ?? addresses[0];

  return { address, addresses };
}

export async function updateCustomerAddressService(
  userId: string,
  addressId: string,
  payload: UpdateCustomerAddressInput
) {
  if (!mongoose.Types.ObjectId.isValid(addressId)) {
    throw new ApiError(400, "Invalid address ID format");
  }

  const customer = await getOrCreateCustomer(userId);
  const target = customer.addresses.find(
    (addr) => String(addr._id) === addressId
  );

  if (!target) {
    throw new ApiError(404, "Saved address not found");
  }

  if (payload.recipient_name !== undefined)
    target.recipient_name = payload.recipient_name.trim();
  if (payload.phone !== undefined) target.phone = payload.phone.trim();
  if (payload.address_line_1 !== undefined)
    target.address_line_1 = payload.address_line_1.trim();
  if (payload.address_line_2 !== undefined)
    target.address_line_2 = payload.address_line_2.trim() || undefined;
  if (payload.city !== undefined) target.city = payload.city.trim();
  if (payload.state !== undefined) target.state = payload.state.trim();
  if (payload.pin_code !== undefined) target.pin_code = payload.pin_code.trim();
  if (payload.address_type !== undefined)
    target.address_type = payload.address_type;

  if (payload.is_default === true) {
    for (const addr of customer.addresses) {
      addr.is_default = String(addr._id) === addressId;
    }
  } else if (payload.is_default === false && target.is_default) {
    const other = customer.addresses.find(
      (addr) => String(addr._id) !== addressId
    );
    if (other) {
      target.is_default = false;
      other.is_default = true;
    }
  }

  customer.markModified("addresses");
  await customer.save();

  const addresses = serializeAddresses(customer.addresses);
  const address = addresses.find((a) => a._id === addressId);
  return { address, addresses };
}

export async function deleteCustomerAddressService(
  userId: string,
  addressId: string
) {
  if (!mongoose.Types.ObjectId.isValid(addressId)) {
    throw new ApiError(400, "Invalid address ID format");
  }

  const customer = await getOrCreateCustomer(userId);
  const idx = customer.addresses.findIndex(
    (addr) => String(addr._id) === addressId
  );

  if (idx === -1) {
    throw new ApiError(404, "Saved address not found");
  }

  const wasDefault = Boolean(customer.addresses[idx].is_default);
  customer.addresses.splice(idx, 1);

  if (wasDefault && customer.addresses.length > 0) {
    customer.addresses[0].is_default = true;
  }

  customer.markModified("addresses");
  await customer.save();

  return { addresses: serializeAddresses(customer.addresses) };
}
