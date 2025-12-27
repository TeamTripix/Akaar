"use client"

import { useEffect, useState, useRef } from "react"
import { Loader2, Pencil, Trash2, Plus, Upload, ArrowUpDown } from "lucide-react"
import Papa from "papaparse"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"

interface Payment {
    _id: string
    amount: number
    date: string
    source: string
}

export default function MeeshoPaymentsPage() {
    const [payments, setPayments] = useState<Payment[]>([])
    const [loading, setLoading] = useState(true)
    const [open, setOpen] = useState(false)
    const [currentPayment, setCurrentPayment] = useState<Payment | null>(null)

    // Form State
    const [amount, setAmount] = useState("")
    const [date, setDate] = useState("")
    const [submitting, setSubmitting] = useState(false)

    const fetchPayments = async () => {
        try {
            const res = await fetch("/api/payments/meesho")
            const data = await res.json()
            setPayments(data)
        } catch (error) {
            console.error("Failed to fetch payments", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchPayments()
    }, [])

    const handleOpenChange = (newOpen: boolean) => {
        setOpen(newOpen)
        if (!newOpen) {
            setCurrentPayment(null)
            setAmount("")
            setDate("")
        }
    }

    const handleEdit = (payment: Payment) => {
        setCurrentPayment(payment)
        setAmount(payment.amount.toString())
        // Format date for input type="date"
        const d = new Date(payment.date)
        const formattedDate = d.toISOString().split("T")[0]
        setDate(formattedDate)
        setOpen(true)
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this payment?")) return
        try {
            await fetch(`/api/payments/meesho/${id}`, {
                method: "DELETE",
            })
            fetchPayments()
        } catch (error) {
            console.error("Failed to delete payment", error)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSubmitting(true)

        try {
            const payload = {
                amount: Number(amount),
                date: date ? new Date(date) : new Date(),
            }

            const url = currentPayment
                ? `/api/payments/meesho/${currentPayment._id}`
                : "/api/payments/meesho"

            const method = currentPayment ? "PUT" : "POST"

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            if (res.ok) {
                setOpen(false)
                fetchPayments()
            }
        } catch (error) {
            console.error("Failed to save payment", error)
        } finally {
            setSubmitting(false)
        }
    }

    // Calculate profit (30% of amount)
    // Calculate profit (30% of amount)
    const profit = amount ? (Number(amount) * 0.30).toFixed(2) : "0.00"

    const [sortConfig, setSortConfig] = useState<{
        key: keyof Payment
        direction: "asc" | "desc"
    } | null>(null)

    const sortedPayments = [...payments].sort((a, b) => {
        if (!sortConfig) return 0
        const { key, direction } = sortConfig
        if (a[key] < b[key]) {
            return direction === "asc" ? -1 : 1
        }
        if (a[key] > b[key]) {
            return direction === "asc" ? 1 : -1
        }
        return 0
    })

    const handleSort = (key: keyof Payment) => {
        let direction: "asc" | "desc" = "asc"
        if (
            sortConfig &&
            sortConfig.key === key &&
            sortConfig.direction === "asc"
        ) {
            direction = "desc"
        }
        setSortConfig({ key, direction })
    }

    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const data = results.data as any[]
                const formattedData = data.map((item) => ({
                    amount: parseFloat(item.amount),
                    date: item.date ? new Date(item.date) : new Date(),
                })).filter(item => !isNaN(item.amount))

                if (formattedData.length === 0) {
                    alert("No valid data found in CSV")
                    return
                }

                try {
                    const res = await fetch("/api/payments/meesho", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(formattedData),
                    })

                    if (res.ok) {
                        alert("Bulk upload successful")
                        fetchPayments()
                    } else {
                        alert("Failed to upload data")
                    }
                } catch (error) {
                    console.error("Bulk upload error", error)
                    alert("Error uploading data")
                }

                // Reset input
                if (fileInputRef.current) {
                    fileInputRef.current.value = ""
                }
            },
        })
    }

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Meesho Payments</h2>
                <div className="flex gap-2">
                    <input
                        type="file"
                        accept=".csv"
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                    />
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                                    <Upload className="mr-2 h-4 w-4" /> Import CSV
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Upload a CSV file with columns: <strong>amount</strong> and <strong>date</strong>.</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <Dialog open={open} onOpenChange={handleOpenChange}>
                        <DialogTrigger asChild>
                            <Button>
                                <Plus className="mr-2 h-4 w-4" /> Add Payment
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>{currentPayment ? "Edit Payment" : "Add Payment"}</DialogTitle>
                                <DialogDescription>
                                    Enter the payment details below. Profit is calculated automatically at 30%.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleSubmit}>
                                <div className="grid gap-4 py-4">
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="date" className="text-right">
                                            Date
                                        </Label>
                                        <Input
                                            id="date"
                                            type="date"
                                            value={date}
                                            onChange={(e) => setDate(e.target.value)}
                                            className="col-span-3"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label htmlFor="amount" className="text-right">
                                            Price
                                        </Label>
                                        <Input
                                            id="amount"
                                            type="number"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            className="col-span-3"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-4 items-center gap-4">
                                        <Label className="text-right">Profit (30%)</Label>
                                        <div className="col-span-3 flex h-10 w-full items-center rounded-md border border-input bg-muted px-3 py-2 text-sm text-muted-foreground">
                                            {profit}
                                        </div>
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button type="submit" disabled={submitting}>
                                        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Save changes
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>
                                <Button variant="ghost" onClick={() => handleSort("date")}>
                                    Payment Date
                                    <ArrowUpDown className="ml-2 h-4 w-4" />
                                </Button>
                            </TableHead>
                            <TableHead>
                                <Button variant="ghost" onClick={() => handleSort("amount")}>
                                    Payment
                                    <ArrowUpDown className="ml-2 h-4 w-4" />
                                </Button>
                            </TableHead>
                            <TableHead>Profit (30%)</TableHead>
                            <TableHead className="w-[100px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                    <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                                </TableCell>
                            </TableRow>
                        ) : payments.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                    No payments found.
                                </TableCell>
                            </TableRow>
                        ) : (
                            sortedPayments.map((payment) => (
                                <TableRow key={payment._id}>
                                    <TableCell>
                                        {(() => {
                                            const d = new Date(payment.date)
                                            const day = d.getDate()
                                            const suffix = ["th", "st", "nd", "rd"][
                                                day % 10 > 3 ? 0 : (day % 100 - day % 10 !== 10 ? 1 : 0) * (day % 10)
                                            ]
                                            return `${d.toLocaleDateString('en-US', { weekday: 'short' })}, ${day}${suffix} ${d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`
                                        })()}
                                    </TableCell>
                                    <TableCell>{payment.amount.toFixed(2)}</TableCell>
                                    <TableCell>{(payment.amount * 0.30).toFixed(2)}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => handleEdit(payment)}>
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDelete(payment._id)}>
                                                <Trash2 className="h-4 w-4 text-red-500" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
