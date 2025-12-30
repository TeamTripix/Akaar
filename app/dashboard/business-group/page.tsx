"use client"

import { useState, useEffect, useRef } from "react"
import { Plus, Trash2, Loader2, Building2, Eye, Upload } from "lucide-react"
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
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { useRouter } from "next/navigation"

interface Business {
    _id: string
    name: string
    slug: string
    productTypes: string[]
    totalExpense: number
    pendingPayment: number
    paidPayment: number
}

export default function BusinessGroupPage() {
    const [businesses, setBusinesses] = useState<Business[]>([])
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(true)
    const [businessToDelete, setBusinessToDelete] = useState<Business | null>(null)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [newBusiness, setNewBusiness] = useState<{ name: string; productTypes: string }>({
        name: "",
        productTypes: "",
    })
    const router = useRouter()
    const fileInputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        fetchBusinesses()
    }, [])
    const handleBulkUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const data = results.data as any[]
                const formattedData = data.map((item) => ({
                    name: item.name,
                    productTypes: item.productTypes ? item.productTypes.split(",").map((s: string) => s.trim()) : []
                })).filter(item => item.name)

                if (formattedData.length === 0) {
                    alert("No valid data found in CSV. Required column: 'name'")
                    return
                }

                try {
                    const res = await fetch("/api/business", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(formattedData),
                    })

                    const result = await res.json()
                    if (result.success) {
                        alert("Bulk upload successful")
                        fetchBusinesses()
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

    const fetchBusinesses = async () => {
        try {
            const res = await fetch("/api/business")
            const data = await res.json()
            if (data.success) {
                setBusinesses(data.data)
            }
        } catch (error) {
            console.error("Failed to fetch businesses:", error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setNewBusiness((prev) => ({
            ...prev,
            [name]: value,
        }))
    }

    const handleAddBusiness = async () => {
        if (newBusiness.name && newBusiness.productTypes) {
            try {
                // Split product types by comma and trim
                const typesArray = newBusiness.productTypes.split(",").map(t => t.trim()).filter(Boolean)

                const res = await fetch("/api/business", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: newBusiness.name,
                        productTypes: typesArray
                    }),
                })
                const data = await res.json()
                if (data.success) {
                    setBusinesses((prev) => [data.data, ...prev])
                    setNewBusiness({
                        name: "",
                        productTypes: "",
                    })
                    setIsDialogOpen(false)
                }
            } catch (error) {
                console.error("Failed to add business:", error)
            }
        }
    }

    const handleDeleteBusiness = async () => {
        if (!businessToDelete) return

        const id = businessToDelete._id
        setDeletingId(id)
        setBusinessToDelete(null)

        try {
            const res = await fetch(`/api/business/${id}`, {
                method: "DELETE"
            })
            const data = await res.json()
            if (data.success) {
                setBusinesses((prev) => prev.filter(b => b._id !== id))
            } else {
                setDeletingId(null)
            }
        } catch (error) {
            console.error("Failed to delete business:", error)
            setDeletingId(null)
        }
    }

    const handleCardClick = (slug: string) => {
        router.push(`/dashboard/business-group/${slug}`)
    }

    return (
        <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Business Groups</h2>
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
                                <p>Upload a CSV file with columns: <strong>name</strong> and <strong>productTypes</strong> (optional, comma-separated).</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button>
                                <Plus className="mr-2 h-4 w-4" /> Add Business
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px]">
                            <DialogHeader>
                                <DialogTitle>Add New Business</DialogTitle>
                                <DialogDescription>
                                    Enter the business name and product types (comma separated).
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="name" className="text-right">
                                        Name
                                    </Label>
                                    <Input
                                        id="name"
                                        name="name"
                                        value={newBusiness.name}
                                        onChange={handleInputChange}
                                        className="col-span-3"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="productTypes" className="text-right">
                                        Product Types
                                    </Label>
                                    <Input
                                        id="productTypes"
                                        name="productTypes"
                                        value={newBusiness.productTypes}
                                        onChange={handleInputChange}
                                        placeholder="Trousers, Jackets"
                                        className="col-span-3"
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="submit" onClick={handleAddBusiness}>Save changes</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>
            <Separator />
            <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                {isLoading ? (
                    <div>Loading...</div>
                ) : businesses.length === 0 ? (
                    <div className="col-span-full flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-xl bg-muted/20">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted mb-4">
                            <Building2 className="h-10 w-10 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">No businesses found</h3>
                        <p className="text-muted-foreground max-w-sm mb-6">
                            You haven't added any businesses yet. Click the "Add Business" button to get started.
                        </p>
                        <Button onClick={() => setIsDialogOpen(true)} variant="outline">
                            <Plus className="mr-2 h-4 w-4" /> Add Your First Business
                        </Button>
                    </div>
                ) : (
                    businesses.map((business) => (
                        <Card
                            key={business._id}
                            className="relative cursor-pointer hover:bg-muted/50 transition-colors group"
                            onClick={() => handleCardClick(business.slug)}
                        >
                            <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        handleCardClick(business.slug)
                                    }}
                                >
                                    <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className={`h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 ${deletingId === business._id ? 'opacity-100' : ''}`}
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        if (deletingId !== business._id) {
                                            setBusinessToDelete(business)
                                        }
                                    }}
                                    disabled={deletingId === business._id}
                                >
                                    {deletingId === business._id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Trash2 className="h-4 w-4" />
                                    )}
                                </Button>
                            </div>
                            <CardHeader>
                                <CardTitle
                                    className="hover:text-primary transition-colors cursor-pointer inline-block"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        handleCardClick(business.slug)
                                    }}
                                >
                                    {business.name}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid gap-2">
                                    <div className="flex justify-between">
                                        <span className="font-semibold">Type:</span>
                                        <span>{business.productTypes?.join(", ") || "N/A"}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold">Total Expense:</span>
                                        <span>₹{business.totalExpense}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-red-500">Pending:</span>
                                        <span className="text-red-500">₹{business.pendingPayment}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="font-semibold text-green-500">Paid:</span>
                                        <span className="text-green-500">₹{business.paidPayment}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>

            <AlertDialog open={!!businessToDelete} onOpenChange={(open) => !open && setBusinessToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the business
                            <span className="font-bold"> {businessToDelete?.name} </span>
                            and all its associated purchase items.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteBusiness}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
