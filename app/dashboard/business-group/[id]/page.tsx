"use client"

import { useState, useEffect, use, useRef } from "react"
import { Plus, Upload } from "lucide-react"
import Papa from "papaparse"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"

interface Business {
    _id: string
    name: string
    slug: string
    productTypes: string[]
    totalExpense: number
    pendingPayment: number
    paidPayment: number
}

interface PurchaseItem {
    _id: string
    name: string
    quantity: number
    rate: number
    totalAmount: number
    paidAmount: number
    status: "Paid" | "Pending" | "Partial"
    date: string
}

export default function BusinessDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: slug } = use(params)
    const [business, setBusiness] = useState<Business | null>(null)
    const [items, setItems] = useState<PurchaseItem[]>([])
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [newItem, setNewItem] = useState<{
        name: string
        quantity: number
        rate: number
        paidAmount: number
        date: string
    }>({
        name: "",
        quantity: 0,
        rate: 0,
        paidAmount: 0,
        date: new Date().toISOString().split('T')[0],
    })

    useEffect(() => {
        fetchBusinessAndItems()
    }, [slug])

    const fetchBusinessAndItems = async () => {
        try {
            // Fetch business details
            const businessRes = await fetch(`/api/business/${slug}`)
            const businessData = await businessRes.json()

            if (businessData.success) {
                setBusiness(businessData.data)

                // Fetch items
                const itemsRes = await fetch(`/api/purchase-item?businessId=${businessData.data._id}`)
                const itemsData = await itemsRes.json()
                if (itemsData.success) {
                    setItems(itemsData.data)
                }
            }
        } catch (error) {
            console.error("Failed to fetch data:", error)
        }
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setNewItem((prev) => ({
            ...prev,
            [name]: (name === "name" || name === "date") ? value : Number(value),
        }))
    }

    const handleAddItem = async () => {
        if (!business) return

        if (newItem.name && newItem.quantity > 0 && newItem.rate > 0) {
            try {
                const res = await fetch("/api/purchase-item", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        ...newItem,
                        businessId: business._id
                    }),
                })
                const data = await res.json()
                if (data.success) {
                    setItems((prev) => [data.data, ...prev])

                    // Update business stats locally
                    setBusiness((prev) => prev ? ({
                        ...prev,
                        totalExpense: prev.totalExpense + data.data.totalAmount,
                        pendingPayment: prev.pendingPayment + (data.data.totalAmount - data.data.paidAmount),
                        paidPayment: prev.paidPayment + data.data.paidAmount
                    }) : null)

                    setNewItem({
                        name: "",
                        quantity: 0,
                        rate: 0,
                        paidAmount: 0,
                        date: new Date().toISOString().split('T')[0],
                    })
                    setIsDialogOpen(false)
                }
            } catch (error) {
                console.error("Failed to add item:", error)
            }
        }
    }

    const handleBulkUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file || !business) return

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const data = results.data as any[]
                const formattedData = data.map((item) => ({
                    name: item.name,
                    quantity: Number(item.quantity),
                    rate: Number(item.rate),
                    paidAmount: Number(item.paidAmount || 0),
                    businessId: business._id,
                    date: item.date ? new Date(item.date) : new Date()
                })).filter(item => item.name && item.quantity > 0 && item.rate > 0)

                if (formattedData.length === 0) {
                    alert("No valid data found in CSV. Required columns: 'name', 'quantity', 'rate'")
                    return
                }

                try {
                    const res = await fetch("/api/purchase-item", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(formattedData),
                    })

                    const result = await res.json()
                    if (result.success) {
                        alert("Bulk upload successful")
                        // Refresh all data to get updated business totals correctly
                        fetchBusinessAndItems()
                    } else {
                        alert("Failed to upload data")
                    }
                } catch (error) {
                    console.error("Bulk upload error", error)
                    alert("Error uploading data")
                }

                if (fileInputRef.current) {
                    fileInputRef.current.value = ""
                }
            },
        })
    }

    if (!business) return <div className="p-4">Loading...</div>

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{business.name}</h2>
                    <p className="text-muted-foreground">
                        {business.productTypes?.join(", ") || "N/A"}
                    </p>
                </div>
                <div className="flex gap-4">
                    <Card className="p-4 flex flex-col items-center justify-center">
                        <span className="text-sm font-medium">Total Expense</span>
                        <span className="text-lg font-bold">₹{business.totalExpense}</span>
                    </Card>
                    <Card className="p-4 flex flex-col items-center justify-center border-red-200 bg-red-50">
                        <span className="text-sm font-medium text-red-600">Pending</span>
                        <span className="text-lg font-bold text-red-600">₹{business.pendingPayment}</span>
                    </Card>
                    <Card className="p-4 flex flex-col items-center justify-center border-green-200 bg-green-50">
                        <span className="text-sm font-medium text-green-600">Paid</span>
                        <span className="text-lg font-bold text-green-600">₹{business.paidPayment}</span>
                    </Card>
                </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between mt-4">
                <h3 className="text-xl font-semibold">Purchased Items</h3>
                <div className="flex gap-2">
                    <input
                        type="file"
                        accept=".csv"
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handleBulkUpload}
                    />
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                                    <Upload className="mr-2 h-4 w-4" /> Import CSV
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Upload a CSV file with columns: <strong>name</strong>, <strong>quantity</strong>, <strong>rate</strong>, <strong>paidAmount</strong> (optional), and <strong>date</strong> (optional).</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button>
                                <Plus className="mr-2 h-4 w-4" /> Add Item
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>Add Purchase Item</DialogTitle>
                                <DialogDescription>
                                    Add a new item for this business.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="name" className="text-right">
                                        Item Name
                                    </Label>
                                    <Input
                                        id="name"
                                        name="name"
                                        value={newItem.name}
                                        onChange={handleInputChange}
                                        className="col-span-3"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="quantity" className="text-right">
                                        Quantity
                                    </Label>
                                    <Input
                                        id="quantity"
                                        name="quantity"
                                        type="number"
                                        value={newItem.quantity}
                                        onChange={handleInputChange}
                                        className="col-span-3"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="rate" className="text-right">
                                        Rate
                                    </Label>
                                    <Input
                                        id="rate"
                                        name="rate"
                                        type="number"
                                        value={newItem.rate}
                                        onChange={handleInputChange}
                                        className="col-span-3"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="paidAmount" className="text-right">
                                        Paid Amount
                                    </Label>
                                    <Input
                                        id="paidAmount"
                                        name="paidAmount"
                                        type="number"
                                        value={newItem.paidAmount}
                                        onChange={handleInputChange}
                                        className="col-span-3"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="date" className="text-right">
                                        Date
                                    </Label>
                                    <Input
                                        id="date"
                                        name="date"
                                        type="date"
                                        value={newItem.date}
                                        onChange={handleInputChange}
                                        className="col-span-3"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label className="text-right">Total</Label>
                                    <span className="font-bold">₹{newItem.quantity * newItem.rate}</span>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="submit" onClick={handleAddItem}>Save Item</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Item Name</TableHead>
                            <TableHead>Quantity</TableHead>
                            <TableHead>Rate</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead>Paid</TableHead>
                            <TableHead>Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center">No items found</TableCell>
                            </TableRow>
                        ) : (
                            items.map((item) => (
                                <TableRow key={item._id}>
                                    <TableCell>{new Date(item.date).toLocaleDateString()}</TableCell>
                                    <TableCell>{item.name}</TableCell>
                                    <TableCell>{item.quantity}</TableCell>
                                    <TableCell>₹{item.rate}</TableCell>
                                    <TableCell>₹{item.totalAmount}</TableCell>
                                    <TableCell>₹{item.paidAmount}</TableCell>
                                    <TableCell>
                                        <span className={`px-2 py-1 rounded text-xs font-semibold
                                            ${item.status === 'Paid' ? 'bg-green-100 text-green-800' :
                                                item.status === 'Pending' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}
                                        `}>
                                            {item.status}
                                        </span>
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
