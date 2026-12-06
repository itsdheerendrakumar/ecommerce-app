import { Schema, model, models } from "mongoose";
import "@/models/delivery-partner.model";

const userSchema = new Schema(
    {
        name: {
            type: String,
        },
        email: {
            type: String,
            unique: true,
        },
        dob: {
            type: Date,
        },
        profile_picture: {
            type: String
        },
        gender: {
            type: String,
            enum: ["male", "female", "other"],
            default: "male"
        },
        role: {
            type: String,
            enum: ["admin", "customer", "delivery-partner"],
            default: "customer",
        },
        phone: {
            type: String,
        },
        password: {
            type: String,
        },
        is_active: {
            type: Boolean,
            default: true,
        },
        googleId: {
            type: String,
            unique: true,
            sparse: true,
        },
        resetPasswordTokenHash: {
            type: String,
            select: false,
            index: true,
            sparse: true,
        },
        resetPasswordExpiresAt: {
            type: Date,
            select: false,
        },
        mfaEnabled: {
            type: Boolean,
            default: false,
        },
        mfaChallengeIdHash: {
            type: String,
            select: false,
        },
        mfaOtpHash: {
            type: String,
            select: false,
        },
        mfaOtpExpiresAt: {
            type: Date,
            select: false,
        },
        mfaOtpLastSentAt: {
            type: Date,
            select: false,
        },
        mfaOtpAttempts: {
            type: Number,
            default: 0,
            select: false,
        },
        mfaChallengePurpose: {
            type: String,
            enum: ["login", "setup"],
            select: false,
        },
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

userSchema.set("toJSON", { virtuals: true });
userSchema.set("toObject", { virtuals: true });

userSchema.virtual("deliveryPartner", {
    ref: "DeliveryPartner",
    localField: "_id",
    foreignField: "user_id",
    justOne: true,
});

const User = models.User || model("User", userSchema);

export default User;
