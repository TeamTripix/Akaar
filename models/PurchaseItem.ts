import mongoose from "mongoose"

const PurchaseItemSchema = new mongoose.Schema(
    {
        businessId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            required: true,
        },
        name: {
            type: String,
            required: [true, "Please provide a name for the item."],
        },
        quantity: {
            type: Number,
            required: [true, "Please provide quantity."],
            min: 1,
        },
        rate: {
            type: Number,
            required: [true, "Please provide rate."],
            min: 0,
        },
        totalAmount: {
            type: Number,
            required: true,
        },
        paidAmount: {
            type: Number,
            default: 0,
        },
        status: {
            type: String,
            enum: ["Paid", "Pending", "Partial"],
            default: "Pending",
        },
        date: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
)

export default mongoose.models.PurchaseItem || mongoose.model("PurchaseItem", PurchaseItemSchema)
