import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import connectToDatabase from "@/lib/db"
import User from "@/models/User"

export async function GET() {
    try {
        await connectToDatabase()

        const email = "hthakur190@gmail.com"
        const password = "password"

        const existingUser = await User.findOne({ email })

        if (existingUser) {
            return NextResponse.json(
                { message: "User already exists" },
                { status: 200 }
            )
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        await User.create({
            email,
            password: hashedPassword,
            role: "admin",
        })

        return NextResponse.json(
            { message: "Admin user created successfully" },
            { status: 201 }
        )
    } catch (error) {
        console.error("Init Error:", error)
        return NextResponse.json(
            { message: "Internal server error", error: String(error) },
            { status: 500 }
        )
    }
}
