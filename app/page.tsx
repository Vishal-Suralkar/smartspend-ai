"use client"

import { useState, useEffect, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Home,
  LayoutList,
  Lightbulb,
  Target,
  Plus,
  TrendingUp,
  TrendingDown,
  Minus,
  Wallet,
  Calendar,
  Edit3,
  Trash2,
  RotateCcw,
  ChevronRight,
  Sparkles,
  PiggyBank,
  AlertTriangle,
  CheckCircle2,
  X,
  Bell,
  Clock,
  Check,
} from "lucide-react"
import { cn } from "@/lib/utils"

// Types
interface Subscription {
  id: number
  name: string
  cost: number
  category: string
  renewalDate: string
  status: "active" | "cancelled"
  lastUsed?: string // ISO date string
}

interface FormData {
  name: string
  cost: string
  category: string
  renewalDate: string
}

// Category configuration
const categoryConfig: Record<string, { color: string; bg: string }> = {
  OTT: { color: "text-orange-600", bg: "bg-orange-500" },
  Food: { color: "text-emerald-600", bg: "bg-emerald-500" },
  Software: { color: "text-blue-600", bg: "bg-blue-500" },
  Fitness: { color: "text-amber-600", bg: "bg-amber-500" },
  Other: { color: "text-slate-600", bg: "bg-slate-500" },
}

const categories = ["OTT", "Food", "Software", "Fitness", "Other"]

// Page transition variants
const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
}

export default function SmartSpendAI() {
  const [currentPage, setCurrentPage] = useState("dashboard")
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [formData, setFormData] = useState<FormData>({
    name: "",
    cost: "",
    category: "Other",
    renewalDate: "",
  })
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showNotifications, setShowNotifications] = useState(false)
  const [dismissedNotifications, setDismissedNotifications] = useState<number[]>([])

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("smartspend_subscriptions")
    if (saved) {
      setSubscriptions(JSON.parse(saved))
    }
  }, [])

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem("smartspend_subscriptions", JSON.stringify(subscriptions))
  }, [subscriptions])

  // Calculations
  const activeSubscriptions = useMemo(
    () => subscriptions.filter((s) => s.status === "active"),
    [subscriptions]
  )
  const totalMonthlySpend = useMemo(
    () => activeSubscriptions.reduce((sum, s) => sum + (s.cost || 0), 0),
    [activeSubscriptions]
  )
  const estimatedAnnualSpend = totalMonthlySpend * 12

  // Money Leak Score (0-100)
  const moneyLeakScore = useMemo(() => {
    const baseScore = 100
    const subscriptionPenalty = Math.min(activeSubscriptions.length * 5, 30)
    const costPenalty = Math.min((totalMonthlySpend / 100) * 10, 40)
    return Math.max(0, Math.round(baseScore - subscriptionPenalty - costPenalty))
  }, [activeSubscriptions.length, totalMonthlySpend])

  // Top 3 expensive subscriptions
  const topExpensive = useMemo(
    () => [...activeSubscriptions].sort((a, b) => b.cost - a.cost).slice(0, 3),
    [activeSubscriptions]
  )

  // Unused subscriptions (not used for 10+ days)
  const unusedSubscriptions = useMemo(() => {
    const tenDaysAgo = new Date()
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 10)
    return activeSubscriptions.filter((sub) => {
      if (!sub.lastUsed) return true // Never marked as used
      const lastUsedDate = new Date(sub.lastUsed)
      return lastUsedDate < tenDaysAgo
    })
  }, [activeSubscriptions])

  // Filter out dismissed notifications
  const pendingNotifications = useMemo(
    () => unusedSubscriptions.filter((sub) => !dismissedNotifications.includes(sub.id)),
    [unusedSubscriptions, dismissedNotifications]
  )

  // Savings suggestions
  const { suggestions, suggestedSavings } = useMemo(() => {
    const cheapest = [...activeSubscriptions]
      .sort((a, b) => a.cost - b.cost)
      .slice(0, Math.ceil(activeSubscriptions.length / 3))
    const savingsAmount = cheapest.reduce((sum, s) => sum + (s.cost || 0), 0)
    return { suggestions: cheapest, suggestedSavings: savingsAmount }
  }, [activeSubscriptions])

  // Spending trend
  const spendingTrend = useMemo(() => {
    if (activeSubscriptions.length === 0) return "stable"
    const mostExpensive = topExpensive[0]?.cost || 0
    const avgCost = totalMonthlySpend / activeSubscriptions.length
    if (mostExpensive > avgCost * 2) return "increasing"
    if (totalMonthlySpend > 5000) return "increasing"
    return "stable"
  }, [activeSubscriptions.length, topExpensive, totalMonthlySpend])

  // Form handlers
  const handleAddSubscription = (e: React.FormEvent) => {
    e.preventDefault()
    if (formData.name && formData.cost) {
      if (editingId) {
        setSubscriptions(
          subscriptions.map((s) =>
            s.id === editingId ? { ...s, ...formData, cost: parseFloat(formData.cost) } : s
          )
        )
        setEditingId(null)
      } else {
        setSubscriptions([
          ...subscriptions,
          {
            id: Date.now(),
            ...formData,
            cost: parseFloat(formData.cost),
            status: "active",
            lastUsed: new Date().toISOString(), // Mark as used when added
          },
        ])
      }
      setFormData({ name: "", cost: "", category: "Other", renewalDate: "" })
      setCurrentPage("subscriptions")
    }
  }

  const handleDeleteSubscription = (id: number) => {
    setSubscriptions(subscriptions.filter((s) => s.id !== id))
  }

  const handleToggleStatus = (id: number) => {
    setSubscriptions(
      subscriptions.map((s) =>
        s.id === id ? { ...s, status: s.status === "active" ? "cancelled" : "active" } : s
      )
    )
  }

  const handleEditSubscription = (subscription: Subscription) => {
    setFormData({
      name: subscription.name,
      cost: subscription.cost.toString(),
      category: subscription.category,
      renewalDate: subscription.renewalDate,
    })
    setEditingId(subscription.id)
    setCurrentPage("add")
  }

  const handleCancelForm = () => {
    setFormData({ name: "", cost: "", category: "Other", renewalDate: "" })
    setEditingId(null)
    setCurrentPage("subscriptions")
  }

  const handleMarkAsUsed = (id: number) => {
    setSubscriptions(
      subscriptions.map((s) =>
        s.id === id ? { ...s, lastUsed: new Date().toISOString() } : s
      )
    )
  }

  const handleDismissNotification = (id: number) => {
    setDismissedNotifications((prev) => [...prev, id])
  }

  // Get days since last used
  const getDaysSinceUsed = (lastUsed?: string): number => {
    if (!lastUsed) return -1 // Never used
    const last = new Date(lastUsed)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - last.getTime())
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }

  // Navigation items
  const navItems = [
    { id: "dashboard", label: "Home", icon: Home },
    { id: "subscriptions", label: "Subs", icon: LayoutList },
    { id: "insights", label: "Insights", icon: Lightbulb },
    { id: "savings", label: "Savings", icon: Target },
  ]

  // Insights calculations
  const categoryBreakdown = useMemo(() => {
    const breakdown: Record<string, { total: number; count: number; subscriptions: Subscription[] }> = {}
    activeSubscriptions.forEach((sub) => {
      if (!breakdown[sub.category]) {
        breakdown[sub.category] = { total: 0, count: 0, subscriptions: [] }
      }
      breakdown[sub.category].total += sub.cost || 0
      breakdown[sub.category].count += 1
      breakdown[sub.category].subscriptions.push(sub)
    })
    return breakdown
  }, [activeSubscriptions])

  const categorySorted = useMemo(
    () =>
      Object.entries(categoryBreakdown)
        .map(([category, data]) => ({ category, ...data }))
        .sort((a, b) => b.total - a.total),
    [categoryBreakdown]
  )

  const avgCost = activeSubscriptions.length > 0 ? totalMonthlySpend / activeSubscriptions.length : 0
  const unusuallyExpensive = useMemo(
    () => activeSubscriptions.filter((s) => s.cost > avgCost * 2),
    [activeSubscriptions, avgCost]
  )
  const highestCategory = categorySorted[0]

  // Savings calculations
  const totalCancelled = useMemo(
    () => subscriptions.filter((s) => s.status === "cancelled").reduce((sum, s) => sum + (s.cost || 0), 0),
    [subscriptions]
  )
  const potentialSavingsTop3 = useMemo(
    () => topExpensive.reduce((sum, s) => sum + (s.cost || 0), 0),
    [topExpensive]
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Notification Modal */}
      <AnimatePresence>
        {showNotifications && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center"
            onClick={() => setShowNotifications(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card w-full max-w-md rounded-t-3xl p-5 pb-8 max-h-[80vh] overflow-y-auto"
            >
              <div className="w-10 h-1 bg-muted rounded-full mx-auto mb-4" />
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Bell className="size-5 text-primary" />
                  Usage Alerts
                </h3>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowNotifications(false)}
                  className="size-8 rounded-full bg-secondary flex items-center justify-center"
                >
                  <X className="size-4 text-foreground" />
                </motion.button>
              </div>

              {pendingNotifications.length === 0 ? (
                <div className="text-center py-8">
                  <div className="size-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 className="size-7 text-emerald-600" />
                  </div>
                  <p className="text-muted-foreground">All subscriptions are being used regularly!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground mb-4">
                    These subscriptions haven&apos;t been used in over 10 days. Consider cancelling them to save money.
                  </p>
                  {pendingNotifications.map((sub) => {
                    const daysSinceUsed = getDaysSinceUsed(sub.lastUsed)
                    return (
                      <motion.div
                        key={sub.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-amber-50 rounded-2xl p-4 border border-amber-200"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-semibold text-foreground">{sub.name}</p>
                            <div className="flex items-center gap-2 text-xs text-amber-700 mt-1">
                              <Clock className="size-3" />
                              <span>
                                {daysSinceUsed === -1
                                  ? "Never marked as used"
                                  : `Not used for ${daysSinceUsed} days`}
                              </span>
                            </div>
                          </div>
                          <p className="text-sm font-bold text-orange-600">
                            {"\u20B9"}{sub.cost.toLocaleString("en-IN")}/mo
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              handleMarkAsUsed(sub.id)
                              handleDismissNotification(sub.id)
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-100 text-emerald-700 text-sm font-medium rounded-lg border border-emerald-200"
                          >
                            <Check className="size-3.5" />
                            Still Using
                          </motion.button>
                          <motion.button
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              handleToggleStatus(sub.id)
                              handleDismissNotification(sub.id)
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-100 text-red-700 text-sm font-medium rounded-lg border border-red-200"
                          >
                            <X className="size-3.5" />
                            Cancel Sub
                          </motion.button>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page Content */}
      <AnimatePresence mode="wait">
        {/* DASHBOARD PAGE */}
        {currentPage === "dashboard" && (
          <motion.div
            key="dashboard"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="px-5 pt-4 pb-28"
          >
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 mb-1">
                  <div className="size-8 rounded-xl bg-primary flex items-center justify-center">
                    <Wallet className="size-4 text-primary-foreground" />
                  </div>
                  <h1 className="text-2xl font-bold text-foreground">SmartSpend</h1>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowNotifications(true)}
                  className="relative size-10 rounded-full bg-card border border-border flex items-center justify-center"
                >
                  <Bell className="size-5 text-foreground" />
                  {pendingNotifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 size-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {pendingNotifications.length}
                    </span>
                  )}
                </motion.button>
              </div>
              <p className="text-sm text-muted-foreground ml-10">Your AI financial assistant</p>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <motion.div
                whileTap={{ scale: 0.98 }}
                className="bg-card rounded-2xl p-4 shadow-sm border border-border/50"
              >
                <p className="text-xs text-muted-foreground mb-1 font-medium">Monthly Spend</p>
                <p className="text-2xl font-bold text-foreground">
                  {"\u20B9"}{totalMonthlySpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
              </motion.div>

              <motion.div
                whileTap={{ scale: 0.98 }}
                className="bg-card rounded-2xl p-4 shadow-sm border border-border/50"
              >
                <p className="text-xs text-muted-foreground mb-1 font-medium">Annual Spend</p>
                <p className="text-2xl font-bold text-foreground">
                  {"\u20B9"}{estimatedAnnualSpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
              </motion.div>
            </div>

            {/* Money Leak Score */}
            <motion.div
              whileTap={{ scale: 0.98 }}
              className="bg-card rounded-2xl p-5 shadow-sm border border-border/50 mb-6"
            >
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-medium text-muted-foreground">Money Leak Score</p>
                <div
                  className={cn(
                    "px-2.5 py-1 rounded-full text-xs font-semibold",
                    moneyLeakScore > 60 ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-700"
                  )}
                >
                  {moneyLeakScore > 60 ? "Healthy" : "Needs Attention"}
                </div>
              </div>

              <div className="flex items-baseline gap-2 mb-4">
                <span
                  className={cn(
                    "text-4xl font-bold",
                    moneyLeakScore > 60 ? "text-emerald-600" : "text-orange-600"
                  )}
                >
                  {moneyLeakScore}
                </span>
                <span className="text-lg text-muted-foreground font-medium">/100</span>
              </div>

              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${moneyLeakScore}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className={cn(
                    "h-full rounded-full",
                    moneyLeakScore > 60 ? "bg-emerald-500" : moneyLeakScore > 40 ? "bg-amber-500" : "bg-orange-500"
                  )}
                />
              </div>
            </motion.div>

            {/* AI Insight Card */}
            <motion.div
              whileTap={{ scale: 0.98 }}
              className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-5 border border-primary/20 mb-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="size-7 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Sparkles className="size-4 text-primary" />
                </div>
                <p className="text-sm font-semibold text-primary">AI Insight</p>
              </div>

              {topExpensive.length > 0 ? (
                <div className="space-y-3 text-sm text-foreground">
                  <p className="leading-relaxed">
                    <span className="font-semibold">Top expense:</span> {topExpensive[0].name} ({"\u20B9"}
                    {topExpensive[0].cost.toLocaleString("en-IN")} / month)
                  </p>

                  {suggestions.length > 0 && (
                    <p className="leading-relaxed">
                      <span className="font-semibold">Potential savings:</span> Cancel {suggestions.length}{" "}
                      low-cost {suggestions.length === 1 ? "subscription" : "subscriptions"} to save {"\u20B9"}
                      {suggestedSavings.toLocaleString("en-IN", { maximumFractionDigits: 0 })} / month
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <span className="font-semibold">Trend:</span>
                    <span
                      className={cn(
                        "flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium",
                        spendingTrend === "increasing"
                          ? "bg-orange-100 text-orange-700"
                          : "bg-emerald-100 text-emerald-700"
                      )}
                    >
                      {spendingTrend === "increasing" ? (
                        <TrendingUp className="size-3" />
                      ) : (
                        <Minus className="size-3" />
                      )}
                      {spendingTrend === "increasing" ? "Increasing" : "Stable"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Add subscriptions to get personalized AI insights</p>
              )}
            </motion.div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setCurrentPage("add")}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25"
              >
                <Plus className="size-5" />
                Add Subscription
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setCurrentPage("insights")}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-card border border-border text-foreground font-semibold rounded-xl"
              >
                <Lightbulb className="size-5" />
                View Insights
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* SUBSCRIPTIONS PAGE */}
        {currentPage === "subscriptions" && (
          <motion.div
            key="subscriptions"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="px-5 pt-4 pb-28"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-foreground">My Subscriptions</h2>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setCurrentPage("add")}
                className="size-10 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/25"
              >
                <Plus className="size-5 text-primary-foreground" />
              </motion.button>
            </div>

            {activeSubscriptions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="size-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                  <LayoutList className="size-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground mb-4">No active subscriptions yet</p>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCurrentPage("add")}
                  className="px-5 py-2.5 bg-primary text-primary-foreground font-semibold rounded-xl"
                >
                  Add your first subscription
                </motion.button>
              </div>
            ) : (
              <div className="space-y-3">
                {activeSubscriptions.map((sub, index) => (
                  <motion.div
                    key={sub.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-card rounded-2xl p-4 shadow-sm border border-border/50"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <p className="font-semibold text-foreground mb-1">{sub.name}</p>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn("size-2 rounded-full", categoryConfig[sub.category]?.bg || "bg-slate-500")}
                          />
                          <span className="text-xs text-muted-foreground">{sub.category}</span>
                        </div>
                      </div>
                      <p className="text-lg font-bold text-orange-600">
                        {"\u20B9"}{sub.cost.toLocaleString("en-IN")}
                      </p>
                    </div>

                    {/* Renewal and Last Used Info */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-3 pb-3 border-b border-border/50">
                      {sub.renewalDate && (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="size-3.5" />
                          <span>Renews: {sub.renewalDate}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Clock className="size-3.5" />
                        <span>
                          {sub.lastUsed
                            ? getDaysSinceUsed(sub.lastUsed) === 0
                              ? "Used today"
                              : `Used ${getDaysSinceUsed(sub.lastUsed)}d ago`
                            : "Never tracked"}
                        </span>
                      </div>
                    </div>

                    {/* Mark as Used Button */}
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleMarkAsUsed(sub.id)}
                      className={cn(
                        "w-full flex items-center justify-center gap-1.5 py-2 mb-3 text-sm font-medium rounded-lg transition-colors",
                        getDaysSinceUsed(sub.lastUsed) >= 10 || getDaysSinceUsed(sub.lastUsed) === -1
                          ? "bg-amber-100 text-amber-700 border border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      )}
                    >
                      <Check className="size-3.5" />
                      {getDaysSinceUsed(sub.lastUsed) === 0 ? "Marked as Used Today" : "Mark as Used"}
                    </motion.button>

                    <div className="flex gap-2">
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleEditSubscription(sub)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-secondary text-secondary-foreground text-sm font-medium rounded-lg"
                      >
                        <Edit3 className="size-3.5" />
                        Edit
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleToggleStatus(sub.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-amber-50 text-amber-700 text-sm font-medium rounded-lg border border-amber-200"
                      >
                        <X className="size-3.5" />
                        Cancel
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleDeleteSubscription(sub.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-50 text-red-700 text-sm font-medium rounded-lg border border-red-200"
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {subscriptions.some((s) => s.status === "cancelled") && (
              <>
                <h3 className="text-sm font-semibold text-muted-foreground mt-8 mb-3">Cancelled</h3>
                <div className="space-y-3">
                  {subscriptions
                    .filter((s) => s.status === "cancelled")
                    .map((sub) => (
                      <motion.div
                        key={sub.id}
                        className="bg-secondary/50 rounded-2xl p-4 border border-border/30 opacity-70"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <p className="font-medium text-muted-foreground">{sub.name}</p>
                          <p className="text-sm font-medium text-muted-foreground line-through">
                            {"\u20B9"}{sub.cost.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleToggleStatus(sub.id)}
                          className="w-full flex items-center justify-center gap-1.5 py-2 bg-primary/10 text-primary text-sm font-medium rounded-lg"
                        >
                          <RotateCcw className="size-3.5" />
                          Reactivate
                        </motion.button>
                      </motion.div>
                    ))}
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* ADD/EDIT SUBSCRIPTION PAGE */}
        {currentPage === "add" && (
          <motion.div
            key="add"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="px-5 pt-4 pb-28"
          >
            <div className="flex items-center gap-3 mb-6">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleCancelForm}
                className="size-10 rounded-full bg-secondary flex items-center justify-center"
              >
                <ChevronRight className="size-5 text-foreground rotate-180" />
              </motion.button>
              <h2 className="text-xl font-bold text-foreground">
                {editingId ? "Edit" : "Add"} Subscription
              </h2>
            </div>

            <form onSubmit={handleAddSubscription} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Subscription Name <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., Netflix, Spotify"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-4 py-3 bg-card border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Monthly Cost ({"\u20B9"}) <span className="text-destructive">*</span>
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={formData.cost}
                  onChange={(e) => setFormData((prev) => ({ ...prev, cost: e.target.value }))}
                  className="w-full px-4 py-3 bg-card border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  required
                  step="0.01"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Category</label>
                <div className="grid grid-cols-5 gap-2">
                  {categories.map((cat) => (
                    <motion.button
                      key={cat}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setFormData((prev) => ({ ...prev, category: cat }))}
                      className={cn(
                        "py-2.5 px-1 rounded-xl text-xs font-medium transition-all border",
                        formData.category === cat
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-secondary text-secondary-foreground border-transparent"
                      )}
                    >
                      {cat}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Renewal Date</label>
                <input
                  type="date"
                  value={formData.renewalDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, renewalDate: e.target.value }))}
                  className="w-full px-4 py-3 bg-card border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.95 }}
                  className="flex-1 py-3.5 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25"
                >
                  {editingId ? "Update" : "Add"} Subscription
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={handleCancelForm}
                  className="flex-1 py-3.5 bg-secondary text-secondary-foreground font-semibold rounded-xl"
                >
                  Cancel
                </motion.button>
              </div>
            </form>
          </motion.div>
        )}

        {/* INSIGHTS PAGE */}
        {currentPage === "insights" && (
          <motion.div
            key="insights"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="px-5 pt-4 pb-28"
          >
            <div className="flex items-center gap-2 mb-6">
              <div className="size-8 rounded-xl bg-primary/10 flex items-center justify-center">
                <Lightbulb className="size-4 text-primary" />
              </div>
              <h2 className="text-xl font-bold text-foreground">AI Insights</h2>
            </div>

            {activeSubscriptions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="size-16 rounded-full bg-secondary flex items-center justify-center mb-4">
                  <Sparkles className="size-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">Add subscriptions to see AI-powered insights</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Summary Card */}
                <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50">
                  <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                    <PiggyBank className="size-4 text-primary" />
                    Your Spending Summary
                  </h3>
                  <div className="space-y-3 text-sm">
                    <p className="text-muted-foreground leading-relaxed">
                      You have{" "}
                      <span className="font-semibold text-foreground">
                        {activeSubscriptions.length} active subscriptions
                      </span>{" "}
                      costing{" "}
                      <span className="font-semibold text-foreground">
                        {"\u20B9"}{totalMonthlySpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                      </span>{" "}
                      per month.
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      Average subscription:{" "}
                      <span className="font-semibold text-foreground">{"\u20B9"}{Math.round(avgCost)}</span> / month
                    </p>
                  </div>
                </div>

                {/* Top 3 Expenses */}
                <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50">
                  <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                    <TrendingUp className="size-4 text-orange-500" />
                    Top 3 Expenses
                  </h3>
                  <div className="space-y-3">
                    {topExpensive.map((sub, idx) => {
                      const percentage = ((sub.cost / totalMonthlySpend) * 100).toFixed(1)
                      return (
                        <div key={sub.id} className="bg-secondary/50 rounded-xl p-3">
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-medium text-foreground text-sm">
                              {idx + 1}. {sub.name}
                            </p>
                            <p className="font-bold text-orange-600 text-sm">
                              {"\u20B9"}{sub.cost.toLocaleString("en-IN")}
                            </p>
                          </div>
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>{sub.category}</span>
                            <span>{percentage}% of total</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Category Breakdown */}
                {categorySorted.length > 0 && (
                  <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50">
                    <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                      <LayoutList className="size-4 text-primary" />
                      Spending by Category
                    </h3>
                    <div className="space-y-4">
                      {categorySorted.map((item) => {
                        const percentage = ((item.total / totalMonthlySpend) * 100).toFixed(0)
                        return (
                          <div key={item.category}>
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "size-3 rounded-full",
                                    categoryConfig[item.category]?.bg || "bg-slate-500"
                                  )}
                                />
                                <span className="text-sm font-medium text-foreground">{item.category}</span>
                                <span className="text-xs text-muted-foreground">
                                  ({item.count} sub{item.count > 1 ? "s" : ""})
                                </span>
                              </div>
                              <span className="text-sm font-semibold text-foreground">
                                {"\u20B9"}{item.total.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                              </span>
                            </div>
                            <div className="h-2 bg-secondary rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${percentage}%` }}
                                transition={{ duration: 0.6, ease: "easeOut" }}
                                className={cn(
                                  "h-full rounded-full",
                                  categoryConfig[item.category]?.bg || "bg-slate-500"
                                )}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Smart Recommendations */}
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-5 border border-primary/20">
                  <h3 className="font-semibold text-primary mb-4 flex items-center gap-2">
                    <Sparkles className="size-4" />
                    Smart Recommendations
                  </h3>
                  <div className="space-y-3 text-sm text-foreground">
                    {unusuallyExpensive.length > 0 && (
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="size-4 text-amber-500 mt-0.5 shrink-0" />
                        <p className="leading-relaxed">
                          <span className="font-semibold">High-Cost Alert:</span>{" "}
                          {unusuallyExpensive.map((s) => s.name).join(", ")} are significantly more expensive
                          than average.
                        </p>
                      </div>
                    )}

                    {highestCategory && (
                      <div className="flex items-start gap-2">
                        <Lightbulb className="size-4 text-primary mt-0.5 shrink-0" />
                        <p className="leading-relaxed">
                          <span className="font-semibold">Category Review:</span> You&apos;re spending {"\u20B9"}
                          {highestCategory.total.toLocaleString("en-IN", { maximumFractionDigits: 0 })} on{" "}
                          {highestCategory.category.toLowerCase()} subscriptions.
                        </p>
                      </div>
                    )}

                    {suggestedSavings > 0 && (
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                        <p className="leading-relaxed">
                          <span className="font-semibold">Quick Win:</span> Cancel {suggestions.length} low-cost
                          subscription{suggestions.length > 1 ? "s" : ""} to save {"\u20B9"}
                          {suggestedSavings.toLocaleString("en-IN", { maximumFractionDigits: 0 })}/month.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Money Leak Score */}
                <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50">
                  <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                    <Target className="size-4 text-primary" />
                    Money Leak Score: {moneyLeakScore}/100
                  </h3>
                  <div className="h-3 bg-secondary rounded-full overflow-hidden mb-3">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${moneyLeakScore}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className={cn(
                        "h-full rounded-full",
                        moneyLeakScore > 60
                          ? "bg-emerald-500"
                          : moneyLeakScore > 40
                            ? "bg-amber-500"
                            : "bg-orange-500"
                      )}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {moneyLeakScore > 80 && "Excellent! You have great subscription control."}
                    {moneyLeakScore > 60 && moneyLeakScore <= 80 && "Good spending habits. A few optimizations could help."}
                    {moneyLeakScore > 40 && moneyLeakScore <= 60 && "Consider reviewing your subscriptions more carefully."}
                    {moneyLeakScore <= 40 && "High spending detected. Start by cancelling unused subscriptions."}
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* SAVINGS PAGE */}
        {currentPage === "savings" && (
          <motion.div
            key="savings"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="px-5 pt-4 pb-28"
          >
            <div className="flex items-center gap-2 mb-6">
              <div className="size-8 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Target className="size-4 text-emerald-600" />
              </div>
              <h2 className="text-xl font-bold text-foreground">Savings</h2>
            </div>

            {/* Savings Summary */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <motion.div
                whileTap={{ scale: 0.98 }}
                className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-4 text-white"
              >
                <p className="text-xs opacity-80 mb-1 font-medium">Monthly Saved</p>
                <p className="text-2xl font-bold">
                  {"\u20B9"}{totalCancelled.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
              </motion.div>

              <motion.div
                whileTap={{ scale: 0.98 }}
                className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-4 text-white"
              >
                <p className="text-xs opacity-80 mb-1 font-medium">Annual Saved</p>
                <p className="text-2xl font-bold">
                  {"\u20B9"}{(totalCancelled * 12).toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
              </motion.div>
            </div>

            {/* Current vs Potential */}
            <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50 mb-4">
              <h3 className="font-semibold text-foreground mb-4">Spending Overview</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Current Monthly Spend</span>
                  <span className="text-sm font-semibold text-orange-600">
                    {"\u20B9"}{totalMonthlySpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="h-px bg-border" />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Potential Savings (Top 3)</span>
                  <span className="text-sm font-semibold text-emerald-600">
                    -{"\u20B9"}{potentialSavingsTop3.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="h-0.5 bg-orange-500 rounded-full" />
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">Optimized Spend</span>
                  <span className="font-bold text-emerald-600">
                    {"\u20B9"}{(totalMonthlySpend - potentialSavingsTop3).toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Category Breakdown */}
            {categorySorted.length > 0 && (
              <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50 mb-4">
                <h3 className="font-semibold text-foreground mb-4">Spending by Category</h3>
                <div className="space-y-4">
                  {categorySorted.map((item) => {
                    const percentage = (item.total / totalMonthlySpend) * 100
                    return (
                      <div key={item.category}>
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <p className="text-sm font-medium text-foreground">{item.category}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.count} subscription{item.count > 1 ? "s" : ""}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-foreground">
                              {"\u20B9"}{item.total.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                            </p>
                            <p className="text-xs text-muted-foreground">{Math.round(percentage)}%</p>
                          </div>
                        </div>
                        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 0.6, ease: "easeOut" }}
                            className={cn("h-full rounded-full", categoryConfig[item.category]?.bg || "bg-slate-500")}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Top Candidates for Review */}
            {topExpensive.length > 0 && (
              <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-5 border border-primary/20 mb-4">
                <h3 className="font-semibold text-primary mb-3 flex items-center gap-2">
                  <TrendingDown className="size-4" />
                  Top Candidates for Review
                </h3>
                <p className="text-xs text-muted-foreground mb-4">
                  These account for {totalMonthlySpend > 0 ? Math.round((potentialSavingsTop3 / totalMonthlySpend) * 100) : 0}% of your spending.
                </p>
                <div className="space-y-2">
                  {topExpensive.map((sub, idx) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between bg-card/50 rounded-xl p-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {idx + 1}. {sub.name}
                        </p>
                        <p className="text-xs text-muted-foreground">{sub.category}</p>
                      </div>
                      <p className="text-sm font-bold text-orange-600">{"\u20B9"}{sub.cost.toLocaleString("en-IN")}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cancelled Subscriptions */}
            {subscriptions.filter((s) => s.status === "cancelled").length > 0 && (
              <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50 mb-4">
                <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-500" />
                  Cancelled Subscriptions
                </h3>
                <div className="space-y-2">
                  {subscriptions
                    .filter((s) => s.status === "cancelled")
                    .map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between bg-secondary/50 rounded-xl p-3 border-l-4 border-emerald-500"
                      >
                        <div>
                          <p className="text-sm font-medium text-foreground">{sub.name}</p>
                          <p className="text-xs text-muted-foreground">{sub.category}</p>
                        </div>
                        <p className="text-sm font-semibold text-emerald-600">
                          -{"\u20B9"}{sub.cost.toLocaleString("en-IN")}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* AI Recommendation */}
            <div className="bg-amber-50 rounded-2xl p-5 border border-amber-200">
              <h3 className="font-semibold text-amber-800 mb-3 flex items-center gap-2">
                <Sparkles className="size-4" />
                AI Recommendation
              </h3>
              <div className="text-sm text-amber-900 space-y-2 leading-relaxed">
                {topExpensive.length > 0 && (
                  <p>
                    By cancelling your top 3 subscriptions ({topExpensive.map((s) => s.name).join(", ")}
                    ), you could save{" "}
                    <span className="font-bold">
                      {"\u20B9"}{potentialSavingsTop3.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                    </span>{" "}
                    every month.
                  </p>
                )}
                {categorySorted.length > 0 && (
                  <p>
                    Your highest spending is in <span className="font-semibold">{categorySorted[0].category}</span>{" "}
                    ({"\u20B9"}{categorySorted[0].total.toLocaleString("en-IN", { maximumFractionDigits: 0 })}).
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border/50 px-2 pb-6 pt-2 z-50">
        <div className="flex justify-around max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = currentPage === item.id
            return (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.9 }}
                onClick={() => setCurrentPage(item.id)}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 px-4 rounded-xl transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                <div className={cn("p-1.5 rounded-xl transition-colors", isActive && "bg-primary/10")}>
                  <Icon className={cn("size-5 transition-all", isActive && "stroke-[2.5px]")} />
                </div>
                <span className={cn("text-[10px] font-medium", isActive && "font-semibold")}>{item.label}</span>
              </motion.button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
