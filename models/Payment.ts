import mongoose from "mongoose"

const PaymentSchema = new mongoose.Schema(
    {
        amount: {
            type: Number,
            required: true,
        },
        date: {
            type: Date,
            required: true,
            default: Date.now,
        },
        source: {
            type: String,
            required: true,
            enum: ["meesho", "profit", "expense", "business"],
            default: "meesho"
        },
        businessId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
        },
        description: {
            type: String,
            default: ""
        },


        // Profit is calculated as 30% of amount, but we might want to store it if rules change.
        // For now, I'll calculate it on the fly or just store the amount.
        // User asked "we want price and selected 30 as a profit percentage".
        // I won't store profit explicitly unless needed, but wait, if the percentage changes later?
        // It's safer to store the result if it's a financial record. 
        // Actually, "selected 30 as a profit percentage" implies it could be selectable? 
        // "in this popup we want price and selected 30 as a profit percentage" 
        // sounds like a fixed value or a default value that IS the profit.
        // I will strictly likely just store amount and calculate profit on frontend/backend API for now to keep it simple, 
        // OR create a virtual. Let's create a virtual property for profit if I can, or just send it in API.
        // Actually, creating a schema with 'percentage' might be better for future proofing.
        // But request was simple. Let's just store amount and source.
    },
    { timestamps: true }
)

// In Next.js dev mode, the model can sometimes be cached with an old schema.
if (mongoose.models.Payment) {
    delete mongoose.models.Payment;
}
export default mongoose.model("Payment", PaymentSchema)

