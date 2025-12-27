import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { encrypt } from "@/lib/auth"
import connectToDatabase from "@/lib/db"
import User from "@/models/User"

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { email, password } = body

        await connectToDatabase()

        const user = await User.findOne({ email })

        if (!user) {
            return NextResponse.json(
                { message: "Invalid credentials" },
                { status: 401 }
            )
        }

        const isPasswordValid = await bcrypt.compare(password, user.password)

        if (!isPasswordValid) {
            return NextResponse.json(
                { message: "Invalid credentials" },
                { status: 401 }
            )
        }

        // Create session
        const session = await encrypt({ id: user._id, email: user.email, role: user.role })

        // Set cookie
        const response = NextResponse.json(
            { message: "Login successful" },
            { status: 200 }
        )

        response.cookies.set("session", session, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            // expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day
        })

        return response
    } catch (error) {
        console.error("Login Error:", error)
        return NextResponse.json(
            { message: "Internal server error" },
            { status: 500 }
        )
    }
}
