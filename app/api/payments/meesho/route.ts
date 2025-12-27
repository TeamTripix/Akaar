import { NextRequest, NextResponse } from "next/server"
import connectToDatabase from "@/lib/db"
import Payment from "@/models/Payment"

export async function GET(request: NextRequest) {
    try {
        await connectToDatabase()
        const payments = await Payment.find({ source: "meesho" }).sort({ date: -1 })
        return NextResponse.json(payments)
    } catch (error) {
        return NextResponse.json(
            { message: "Failed to fetch payments", error: String(error) },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        await connectToDatabase()

        if (Array.isArray(body)) {
            const payments = body.map((item: any) => ({
                amount: item.amount,
                date: item.date ? new Date(item.date) : new Date(),
                source: "meesho",
            }))

            const createdPayments = await Payment.insertMany(payments)
            return NextResponse.json(createdPayments, { status: 201 })
        }

        const { amount, date } = body

        if (!amount) {
            return NextResponse.json(
                { message: "Amount is required" },
                { status: 400 }
            )
        }

        const payment = await Payment.create({
            amount,
            date: date || new Date(),
            source: "meesho",
        })

        return NextResponse.json(payment, { status: 201 })
    } catch (error) {
        return NextResponse.json(
            { message: "Failed to create payment", error: String(error) },
            { status: 500 }
        )
    }
}
