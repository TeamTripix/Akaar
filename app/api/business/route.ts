import { NextResponse } from "next/server"
import dbConnect from "@/lib/db"
import Business from "@/models/Business"

export async function GET() {
    await dbConnect()

    try {
        const businesses = await Business.find({}).sort({ createdAt: -1 })
        return NextResponse.json({ success: true, data: businesses })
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

        for (const item of items) {
            if (!item.name) {
                if (!isArray) return NextResponse.json({ success: false, error: "Name is required" }, { status: 400 })
                continue
            }

            // Generate slug from name
            let slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")

            if (!slug) {
                if (!isArray) return NextResponse.json({ success: false, error: "Invalid name for slug generation" }, { status: 400 })
                continue
            }

            // Ensure slug is unique
            let slugExists = await Business.findOne({ slug })
            let counter = 1
            while (slugExists) {
                slug = `${slug}-${counter}`
                slugExists = await Business.findOne({ slug })
                counter++
            }

            const businessData = {
                ...item,
                slug,
            }

            const business = await Business.create(businessData)
            createdItems.push(business)
        }

        return NextResponse.json({
            success: true,
            data: isArray ? createdItems : createdItems[0]
        }, { status: 201 })
    } catch (error) {
        return NextResponse.json({ success: false, error: error }, { status: 400 })
    }
}
