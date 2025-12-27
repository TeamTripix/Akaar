import { NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/db"
import Payment from "@/models/Payment"

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const id = (await params).id
        const body = await request.json()
        const { amount, date } = body

        await connectToDatabase()
        const payment = await Payment.findByIdAndUpdate(
            id,
            { amount, date },
            { new: true }
        )

        if (!payment) {
            return NextResponse.json({ message: "Payment not found" }, { status: 404 })
        }

        return NextResponse.json(payment)
    } catch (error) {
        return NextResponse.json(
            { message: "Failed to update payment", error: String(error) },
            { status: 500 }
        )
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const id = (await params).id
        await connectToDatabase()
        const payment = await Payment.findByIdAndDelete(id)

        if (!payment) {
            return NextResponse.json({ message: "Payment not found" }, { status: 404 })
        }

        return NextResponse.json({ message: "Payment deleted successfully" })
    } catch (error) {
        return NextResponse.json(
            { message: "Failed to delete payment", error: String(error) },
            { status: 500 }
        )
    }
}
