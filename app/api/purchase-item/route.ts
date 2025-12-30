import { NextResponse } from "next/server"
import dbConnect from "@/lib/db"
import PurchaseItem from "@/models/PurchaseItem"
import Business from "@/models/Business"

export async function GET(request: Request) {
    await dbConnect()
    const url = new URL(request.url)
    const businessId = url.searchParams.get("businessId")

    try {
        const query = businessId ? { businessId } : {}
        const items = await PurchaseItem.find(query).sort({ date: -1 })
        return NextResponse.json({ success: true, data: items })
    } catch (error) {
        return NextResponse.json({ success: false, error: error }, { status: 400 })
    }
}

export async function POST(request: Request) {
    await dbConnect()

    try {
        const body = await request.json()
        const isArray = Array.isArray(body)
        const items = isArray ? body : [body]
        const createdItems = []

        // To optimize, if many items are for the same business, we can aggregate updates
        const businessUpdates: Record<string, { totalExpense: number, pendingPayment: number, paidPayment: number }> = {}

        for (const item of items) {
            // Calculate total amount and status
            const totalAmount = item.quantity * item.rate
            const pendingAmount = totalAmount - (item.paidAmount || 0)
            let status = "Pending"
            if (pendingAmount <= 0) status = "Paid"
            else if (item.paidAmount > 0) status = "Partial"

            const itemData = {
                ...item,
                totalAmount,
                status
            }

            const createdItem = await PurchaseItem.create(itemData)
            createdItems.push(createdItem)

            // Aggregate updates for Business
            const bId = item.businessId.toString()
            if (!businessUpdates[bId]) {
                businessUpdates[bId] = { totalExpense: 0, pendingPayment: 0, paidPayment: 0 }
            }
            businessUpdates[bId].totalExpense += totalAmount
            businessUpdates[bId].pendingPayment += pendingAmount
            businessUpdates[bId].paidPayment += (item.paidAmount || 0)
        }

        // Apply aggregated updates to Businesses
        for (const [bId, updates] of Object.entries(businessUpdates)) {
            await Business.findByIdAndUpdate(bId, {
                $inc: {
                    totalExpense: updates.totalExpense,
                    pendingPayment: updates.pendingPayment,
                    paidPayment: updates.paidPayment
                }
            })
        }

        return NextResponse.json({
            success: true,
            data: isArray ? createdItems : createdItems[0]
        }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ success: false, error: error }, { status: 400 })
    }
}
