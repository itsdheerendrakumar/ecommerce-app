import { Schema, model, models, Model, Types } from "mongoose";

export type CustomerAddressType = "home" | "work" | "other";

export interface ICustomerAddress {
    _id?: Types.ObjectId | string;
    recipient_name?: string;
    phone?: string;
    address_line_1: string;
    address_line_2?: string;
    city: string;
    state: string;
    pin_code: string;
    address_type?: CustomerAddressType;
    is_default: boolean;
}

export interface ICustomer {
    user_id: Types.ObjectId | string;
    addresses: ICustomerAddress[];
    createdAt?: Date;
    updatedAt?: Date;
}

const customerAddressSchema = new Schema<ICustomerAddress>({
    recipient_name: { type: String, trim: true },
    phone: { type: String, trim: true },
    address_line_1: { type: String, required: true, trim: true },
    address_line_2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pin_code: { type: String, required: true, trim: true },
    address_type: {
        type: String,
        enum: ["home", "work", "other"],
        default: "home"
    },
    is_default: { type: Boolean, default: false }
});

const customerSchema = new Schema<ICustomer>(
    {
        user_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },
        addresses: [customerAddressSchema],
    },
    { timestamps: true }
);

const Customer: Model<ICustomer> =
    (models.Customer as Model<ICustomer>) ||
    model<ICustomer>("Customer", customerSchema);

export default Customer;
