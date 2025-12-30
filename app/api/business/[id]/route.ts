import { NextResponse } from "next/server"
import dbConnect from "@/lib/db"
import Business from "@/models/Business"
import PurchaseItem from "@/models/PurchaseItem"

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    await dbConnect()
    const { id } = await params

    try {
        let business
        if (id.match(/^[0-9a-fA-F]{24}$/)) {
            business = await Business.findById(id)
        }

        if (!business) {
            business = await Business.findOne({ slug: id })
        }

        if (!business) {
            return NextResponse.json({ success: false, error: "Business not found" }, { status: 404 })
        }

        return NextResponse.json({ success: true, data: business })
    } catch (error) {
        return NextResponse.json({ success: false, error: error }, { status: 400 })
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    await dbConnect()
    const { id } = await params

    try {
        let business
        if (id.match(/^[0-9a-fA-F]{24}$/)) {
            business = await Business.findById(id)
        } else {
            business = await Business.findOne({ slug: id })
        }

        if (!business) {
            return NextResponse.json({ success: false, error: "Business not found" }, { status: 404 })
        }

        const businessId = business._id;

        // Delete all related purchase items
        await PurchaseItem.deleteMany({ businessId })

        // Delete the business itself
        await Business.findByIdAndDelete(businessId)

        return NextResponse.json({ success: true, message: "Business and related items deleted successfully" })
    } catch (error) {
        return NextResponse.json({ success: false, error: error }, { status: 400 })
    }
}
