import { NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/db"
import Payment from "@/models/Payment"
import PurchaseItem from "@/models/PurchaseItem"
import Business from "@/models/Business"

export async function GET(request: NextRequest) {
    try {
        await connectToDatabase()

        // Fetch generic and business payments
        const payments = await Payment.find({
            source: { $in: ["expense", "business"] }
        }).populate({
            path: "businessId",
            model: Business,
            select: "name"
        }).sort({ date: -1 })

        // Fetch business purchase items with non-zero paid amounts
        const purchaseItems = await PurchaseItem.find({
            paidAmount: { $gt: 0 }
        }).populate({
            path: "businessId",
            model: Business,
            select: "name"
        }).sort({ date: -1 })

        // Unified format (Cash Basis)
        const unified = [
            ...payments.map((e: any) => ({
                id: e._id,
                date: e.date,
                amount: e.amount,
                description: e.source === "business"
                    ? `Payment to ${e.businessId?.name || "Unknown Business"}`
                    : (e.description || "General Expense"),
                type: e.source === "business" ? "Business" : "General",
                status: "Paid",
                model: "Payment",
                source: e.source,
                raw: e
            })),
            ...purchaseItems.map((p: any) => ({
                id: p._id,
                date: p.date,
                amount: p.paidAmount, // Show ONLY the paid amount for cash-basis
                description: `Purchase Payment: ${p.name} (${p.businessId?.name || "Unknown"})`,
                type: "Business",
                status: p.status,
                model: "PurchaseItem",
                source: "purchase", // Internal tag for purchase items
                raw: p
            }))
        ]

        // Sort by date newest first
        unified.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

        return NextResponse.json({ success: true, data: unified })
    } catch (error) {
        console.error("Failed to fetch expenses:", error)
        return NextResponse.json(
            { success: false, message: "Failed to fetch expenses", error: String(error) },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        await connectToDatabase()

        const { amount, date, description, source, businessId } = body

        if (!amount) {
            return NextResponse.json(
                { success: false, message: "Amount is required" },
                { status: 400 }
            )
        }

        const expenseData: any = {
            amount: Number(amount),
            date: date || new Date(),
            source: source || "expense",
            description: description || ""
        }

        if (source === "business") {
            if (!businessId) {
                return NextResponse.json(
                    { success: false, message: "Business is required for business payments" },
                    { status: 400 }
                )
            }
            expenseData.businessId = businessId
        }

        const expense = await Payment.create(expenseData)

        // If it's a business payment, update the business stats
        if (source === "business") {
            await Business.findByIdAndUpdate(businessId, {
                $inc: {
                    paidPayment: Number(amount),
                    pendingPayment: -Number(amount)
                }
            })
        }

        return NextResponse.json({ success: true, data: expense }, { status: 201 })
    } catch (error) {
        console.error("Failed to create expense:", error)
        return NextResponse.json(
            { success: false, message: "Failed to create expense", error: String(error) },
            { status: 500 }
        )
    }
}

