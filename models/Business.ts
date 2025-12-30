import mongoose from "mongoose"

const BusinessSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Please provide a name for this business."],
        },
        slug: {
            type: String,
            required: true,
            unique: true,
        },
        productTypes: {
            type: [String],
            required: [true, "Please provide at least one product type."],
            default: [],
        },
        totalExpense: {
            type: Number,
            default: 0,
        },
        pendingPayment: {
            type: Number,
            default: 0,
        },
        paidPayment: {
            type: Number,
            default: 0,
        },
    },
    { timestamps: true }
)

// In Next.js dev mode, the model can sometimes be cached with an old schema.
// This forces a re-registration with the current schema.
if (mongoose.models.Business) {
    delete mongoose.models.Business;
}
export default mongoose.model("Business", BusinessSchema)

