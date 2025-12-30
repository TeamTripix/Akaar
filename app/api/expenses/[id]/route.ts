import { NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/db"
import Payment from "@/models/Payment"
import PurchaseItem from "@/models/PurchaseItem"
import Business from "@/models/Business"

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectToDatabase()
        const { id } = await params
        const { searchParams } = new URL(request.url)
        const model = searchParams.get("model")

        if (model === "Payment") {
            const payment = await Payment.findById(id)
            if (!payment) {
                return NextResponse.json({ success: false, message: "Payment not found" }, { status: 404 })
            }

            if (payment.source === "business" && payment.businessId) {
                // Reverse the payment in business stats
                await Business.findByIdAndUpdate(payment.businessId, {
                    $inc: {
                        paidPayment: -payment.amount,
                        pendingPayment: payment.amount
                    }
                })
            }

            await Payment.findByIdAndDelete(id)
        } else if (model === "PurchaseItem") {
            const purchaseItem = await PurchaseItem.findById(id)
            if (!purchaseItem) {
                return NextResponse.json({ success: false, message: "Purchase item not found" }, { status: 404 })
            }

            if (purchaseItem.paidAmount > 0 && purchaseItem.businessId) {
                // Reverse the paid amount in business stats
                await Business.findByIdAndUpdate(purchaseItem.businessId, {
                    $inc: {
                        paidPayment: -purchaseItem.paidAmount,
                        pendingPayment: purchaseItem.paidAmount
                    }
                })
            }

            // Reset paidAmount instead of deleting the item (keeping the purchase record)
            await PurchaseItem.findByIdAndUpdate(id, {
                paidAmount: 0,
                status: "Pending"
            })
        } else {
            return NextResponse.json({ success: false, message: "Invalid model specified" }, { status: 400 })
        }

        return NextResponse.json({ success: true, message: "Deleted successfully" })
    } catch (error) {
        console.error("Failed to delete expense:", error)
        return NextResponse.json(
            { success: false, message: "Failed to delete expense", error: String(error) },
            { status: 500 }
        )
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectToDatabase()
        const { id } = await params
        const body = await request.json()
        const { amount, date, description, model, paidAmount } = body

        if (model === "Payment") {
            const oldPayment = await Payment.findById(id)
            if (!oldPayment) {
                return NextResponse.json({ success: false, message: "Payment not found" }, { status: 404 })
            }

            const amountDelta = Number(amount) - oldPayment.amount

            if (oldPayment.source === "business" && oldPayment.businessId) {
                // Update business stats with the delta
                await Business.findByIdAndUpdate(oldPayment.businessId, {
                    $inc: {
                        paidPayment: amountDelta,
                        pendingPayment: -amountDelta
                    }
                })
            }

            const updated = await Payment.findByIdAndUpdate(id, {
                amount: Number(amount),
                date: date || oldPayment.date,
                description: description || oldPayment.description
            }, { new: true })

            return NextResponse.json({ success: true, data: updated })
        } else if (model === "PurchaseItem") {
            const oldPurchase = await PurchaseItem.findById(id)
            if (!oldPurchase) {
                return NextResponse.json({ success: false, message: "Purchase item not found" }, { status: 404 })
            }

            const paidDelta = Number(paidAmount) - oldPurchase.paidAmount

            if (oldPurchase.businessId) {
                // Update business stats with the delta
                await Business.findByIdAndUpdate(oldPurchase.businessId, {
                    $inc: {
                        paidPayment: paidDelta,
                        pendingPayment: -paidDelta
                    }
                })
            }

            const status = Number(paidAmount) >= oldPurchase.totalAmount
                ? "Paid"
                : Number(paidAmount) > 0
                    ? "Partial"
                    : "Pending"

            const updated = await PurchaseItem.findByIdAndUpdate(id, {
                paidAmount: Number(paidAmount),
                status
            }, { new: true })

            return NextResponse.json({ success: true, data: updated })
        } else {
            return NextResponse.json({ success: false, message: "Invalid model specified" }, { status: 400 })
        }
    } catch (error) {
        console.error("Failed to update expense:", error)
        return NextResponse.json(
            { success: false, message: "Failed to update expense", error: String(error) },
            { status: 500 }
        )
    }
}
