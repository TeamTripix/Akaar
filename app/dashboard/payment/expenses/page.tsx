"use client"

import { useState, useEffect } from "react"
import { Plus, Building2, ShoppingBag, ArrowRight, Pencil, Trash2 } from "lucide-react"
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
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

interface Expense {
    id: string
    date: string
    amount: number
    description: string
    type: "General" | "Business"
    status: string
    model: "Payment" | "PurchaseItem"
    source: string
    raw?: any // To hold additional raw data like businessId for editing
}

interface Business {
    _id: string
    name: string
    slug: string
}

export default function ExpensesPage() {
    const [expenses, setExpenses] = useState<Expense[]>([])
    const [businesses, setBusinesses] = useState<Business[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null)
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null)

    const [newExpense, setNewExpense] = useState({
        amount: "",
        date: new Date().toISOString().split('T')[0],
        description: "",
        category: "General", // "General" or "Business"
        businessId: ""
    })

    const fetchExpenses = async () => {
        try {
            setIsLoading(true)
            const res = await fetch("/api/expenses")
            const response = await res.json()
            if (response.success) {
                setExpenses(response.data)
            }
        } catch (error) {
            console.error("Failed to fetch expenses:", error)
        } finally {
            setIsLoading(false)
        }
    }

    const fetchBusinesses = async () => {
        try {
            const res = await fetch("/api/business")
            const response = await res.json()
            if (response.success) {
                setBusinesses(response.data)
            }
        } catch (error) {
            console.error("Failed to fetch businesses:", error)
        }
    }

    useEffect(() => {
        fetchExpenses()
        fetchBusinesses()
    }, [])

    const handleSaveExpense = async () => {
        if (!newExpense.amount) return
        if (newExpense.category === "Business" && !newExpense.businessId) {
            alert("Please select a business")
            return
        }

        try {
            const url = editingExpense
                ? `/api/expenses/${editingExpense.id}`
                : "/api/expenses"

            const method = editingExpense ? "PUT" : "POST"

            const payload: any = {
                amount: Number(newExpense.amount),
                date: newExpense.date,
                description: newExpense.description,
                source: newExpense.category === "Business" ? "business" : "expense",
                businessId: newExpense.businessId,
                model: editingExpense ? editingExpense.model : "Payment"
            }

            if (editingExpense?.model === "PurchaseItem") {
                payload.paidAmount = Number(newExpense.amount)
            }

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })
            const response = await res.json()
            if (response.success) {
                fetchExpenses()
                resetForm()
                setIsDialogOpen(false)
            }
        } catch (error) {
            console.error("Failed to save expense:", error)
        }
    }

    const handleDeleteExpense = async () => {
        if (!expenseToDelete) return

        try {
            const res = await fetch(`/api/expenses/${expenseToDelete.id}?model=${expenseToDelete.model}`, {
                method: "DELETE",
            })
            const response = await res.json()
            if (response.success) {
                fetchExpenses()
                setIsDeleteDialogOpen(false)
                setExpenseToDelete(null)
            }
        } catch (error) {
            console.error("Failed to delete expense:", error)
        }
    }

    const openEditDialog = (expense: Expense) => {
        setEditingExpense(expense)
        setNewExpense({
            amount: expense.amount.toString(),
            date: new Date(expense.date).toISOString().split('T')[0],
            description: expense.description.includes("Purchase Payment:") ? "" : expense.description,
            category: expense.type,
            businessId: expense.type === "Business" ? (expense.raw?.businessId?._id || expense.raw?.businessId || "") : ""
        })
        setIsDialogOpen(true)
    }

    const resetForm = () => {
        setNewExpense({
            amount: "",
            date: new Date().toISOString().split('T')[0],
            description: "",
            category: "General",
            businessId: ""
        })
        setEditingExpense(null)
    }

    const totalExpense = expenses.reduce((acc, curr) => acc + curr.amount, 0)
    const businessExpense = expenses.filter(e => e.type === "Business").reduce((acc, curr) => acc + curr.amount, 0)
    const generalExpense = expenses.filter(e => e.type === "General").reduce((acc, curr) => acc + curr.amount, 0)

    return (
        <div className="flex flex-1 flex-col gap-6 p-6 pt-0">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Expenses (Cash Basis)</h2>
                    <p className="text-muted-foreground">Showing actual money paid out.</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={(open) => {
                    setIsDialogOpen(open)
                    if (!open) resetForm()
                }}>
                    <DialogTrigger asChild>
                        <Button className="w-full md:w-auto">
                            <Plus className="mr-2 h-4 w-4" /> Add Expense
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>{editingExpense ? "Edit Expense" : "Add New Expense"}</DialogTitle>
                            <DialogDescription>
                                {editingExpense ? "Update the details of your expense." : "Record a general expense or a direct payment to a business."}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="category" className="text-right">Category</Label>
                                <select
                                    id="category"
                                    value={newExpense.category}
                                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value, businessId: "" })}
                                    className="col-span-3 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                    disabled={!!editingExpense}
                                >
                                    <option value="General">General Expense</option>
                                    <option value="Business">Business Payment</option>
                                </select>
                            </div>

                            {(newExpense.category === "Business" || (editingExpense?.type === "Business")) && (
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="business" className="text-right">Business</Label>
                                    <select
                                        id="business"
                                        value={newExpense.businessId}
                                        onChange={(e) => setNewExpense({ ...newExpense, businessId: e.target.value })}
                                        className="col-span-3 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        disabled={!!editingExpense}
                                    >
                                        <option value="">Select a business</option>
                                        {businesses.map((b) => (
                                            <option key={b._id} value={b._id}>{b.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="amount" className="text-right">Amount</Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    value={newExpense.amount}
                                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                                    className="col-span-3"
                                    placeholder="Enter amount"
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="date" className="text-right">Date</Label>
                                <Input
                                    id="date"
                                    type="date"
                                    value={newExpense.date}
                                    onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                                    className="col-span-3"
                                    disabled={editingExpense?.model === "PurchaseItem"}
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="description" className="text-right">Description</Label>
                                <Input
                                    id="description"
                                    value={newExpense.description}
                                    onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                                    className="col-span-3"
                                    placeholder={newExpense.category === "Business" ? "e.g. Bulk stock payment" : "e.g. Office supplies"}
                                    disabled={editingExpense?.model === "PurchaseItem"}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="submit" onClick={handleSaveExpense}>
                                {editingExpense ? "Update Expense" : "Save Expense"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card className="bg-gradient-to-br from-blue-50 to-white dark:from-blue-900/10 dark:to-background border-blue-100 dark:border-blue-900/20 shadow-sm transition-all hover:shadow-md">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Paid</CardTitle>
                        <ShoppingBag className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">₹{totalExpense.toLocaleString()}</div>
                        <p className="text-xs text-blue-600/70 mt-1">Total cash outflow</p>
                    </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-900/10 dark:to-background border-indigo-100 dark:border-indigo-900/20 shadow-sm transition-all hover:shadow-md">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Business Related</CardTitle>
                        <Building2 className="h-4 w-4 text-indigo-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-indigo-900 dark:text-indigo-100">₹{businessExpense.toLocaleString()}</div>
                        <p className="text-xs text-indigo-600/70 mt-1">Paid to vendors/businesses</p>
                    </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-purple-50 to-white dark:from-purple-900/10 dark:to-background border-purple-100 dark:border-purple-900/20 shadow-sm transition-all hover:shadow-md">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-purple-600 dark:text-purple-400">General Expenses</CardTitle>
                        <Plus className="h-4 w-4 text-purple-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">₹{generalExpense.toLocaleString()}</div>
                        <p className="text-xs text-purple-600/70 mt-1">Rent, supplies, etc.</p>
                    </CardContent>
                </Card>
            </div>

            <Card className="shadow-sm">
                <CardHeader>
                    <CardTitle>Payment History</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border overflow-hidden">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead className="w-[120px]">Date</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Amount Paid</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">Loading payments...</TableCell>
                                    </TableRow>
                                ) : expenses.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">No payments found.</TableCell>
                                    </TableRow>
                                ) : (
                                    expenses.map((expense) => (
                                        <TableRow key={expense.id} className="group hover:bg-muted/30 transition-colors">
                                            <TableCell className="font-medium">
                                                {new Date(expense.date).toLocaleDateString(undefined, {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    year: 'numeric'
                                                })}
                                            </TableCell>
                                            <TableCell className="flex items-center gap-2">
                                                {expense.description}
                                            </TableCell>
                                            <TableCell>
                                                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${expense.type === "Business"
                                                        ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400"
                                                        : "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
                                                    }`}>
                                                    {expense.type}
                                                </span>
                                            </TableCell>
                                            <TableCell className="font-semibold text-foreground">
                                                ₹{expense.amount.toLocaleString()}
                                            </TableCell>
                                            <TableCell>
                                                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400`}>
                                                    Paid
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-indigo-600"
                                                        onClick={() => openEditDialog(expense)}
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-red-600"
                                                        onClick={() => {
                                                            setExpenseToDelete(expense)
                                                            setIsDeleteDialogOpen(true)
                                                        }}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the payment record and adjust business statistics if applicable.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteExpense} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
