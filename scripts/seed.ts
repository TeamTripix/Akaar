
import dotenv from "dotenv"
import bcrypt from "bcryptjs"
import mongoose from "mongoose"
import User from "../models/User"
import connectToDatabase from "../lib/db"

dotenv.config({ path: ".env.local" })

async function seed() {
    try {
        await connectToDatabase()

        const email = "hthakur190@gmail.com"
        const password = "password"

        const existingUser = await User.findOne({ email })

        if (existingUser) {
            console.log("User already exists")
            return
        }

        const hashedPassword = await bcrypt.hash(password, 10)

        await User.create({
            email,
            password: hashedPassword,
            role: "admin",
        })

        console.log("Admin user created successfully")
    } catch (error) {
        console.error("Error seeding database:", error)
    } finally {
        await mongoose.disconnect()
    }
}

seed()
