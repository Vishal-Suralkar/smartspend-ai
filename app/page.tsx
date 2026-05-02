"use client"

import Auth from "@/components/Auth"
import PayPalUpgradeButton from "@/components/PayPalUpgradeButton"
import { supabase } from "@/lib/supabase"
import { cn } from "@/lib/utils"
import { AnimatePresence, motion } from "framer-motion"
import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  Download,
  Edit3,
  Home,
  LayoutList,
  Lightbulb,
  Lock,
  LogOut,
  Mail,
  Minus,
  PiggyBank,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  User,
  Wallet,
  X,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import type { FormEvent } from "react"

interface Subscription {
  id: number
  name: string
  cost: number
  category: string
  renewalDate: string | null
  status: "active" | "cancelled"
  lastUsed?: string | null
  user_id?: string
}

interface FormData {
  name: string
  cost: string
  category: string
  renewalDate: string
}

interface Profile {
  id: string
  email: string | null
  plan: "free" | "pro"
}

const categories = ["OTT", "Food", "Software", "Fitness", "Other"]

const categoryConfig: Record<string, { bg: string }> = {
  OTT: { bg: "bg-orange-500" },
  Food: { bg: "bg-emerald-500" },
  Software: { bg: "bg-blue-500" },
  Fitness: { bg: "bg-amber-500" },
  Other: { bg: "bg-slate-500" },
}

const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
}

export default function SmartSpendAI() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState("dashboard")
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showNotifications, setShowNotifications] = useState(false)
  const [dismissedNotifications, setDismissedNotifications] = useState<number[]>([])
  const [formData, setFormData] = useState<FormData>({
    name: "",
    cost: "",
    category: "Other",
    renewalDate: "",
  })

  useEffect(() => {
    async function getSession() {
      const { data, error } = await supabase.auth.getSession()
      if (error) console.error("SESSION ERROR:", error)

      setUser(data.session?.user ?? null)
      setAuthLoading(false)
    }

    getSession()

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setAuthLoading(false)
    })

    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    async function loadProfile() {
      if (!user) {
        setProfile(null)
        return
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, email, plan")
        .eq("id", user.id)
        .single()

      if (error) {
        console.error("PROFILE LOAD ERROR:", error)
        return
      }

      setProfile(data)
    }

    loadProfile()
  }, [user])

  useEffect(() => {
    async function loadData() {
      if (!user) {
        setSubscriptions([])
        return
      }

      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .order("id", { ascending: false })

      if (error) {
        console.error("LOAD ERROR:", error)
        return
      }

      setSubscriptions(data ?? [])
    }

    loadData()
  }, [user])

  const isPro = profile?.plan === "pro"
  const accountEmail = profile?.email || user?.email || "No email found"

  const activeSubscriptions = useMemo(
    () => subscriptions.filter((s) => s.status === "active"),
    [subscriptions]
  )

  const cancelledSubscriptions = useMemo(
    () => subscriptions.filter((s) => s.status === "cancelled"),
    [subscriptions]
  )

  const totalMonthlySpend = useMemo(
    () => activeSubscriptions.reduce((sum, s) => sum + Number(s.cost || 0), 0),
    [activeSubscriptions]
  )

  const estimatedAnnualSpend = totalMonthlySpend * 12

  const topExpensive = useMemo(
    () => [...activeSubscriptions].sort((a, b) => b.cost - a.cost).slice(0, 3),
    [activeSubscriptions]
  )

  const totalCancelled = useMemo(
    () => cancelledSubscriptions.reduce((sum, s) => sum + Number(s.cost || 0), 0),
    [cancelledSubscriptions]
  )

  const potentialSavingsTop3 = useMemo(
    () => topExpensive.reduce((sum, s) => sum + Number(s.cost || 0), 0),
    [topExpensive]
  )

  const avgCost = activeSubscriptions.length > 0 ? totalMonthlySpend / activeSubscriptions.length : 0

  const moneyLeakScore = useMemo(() => {
    const subscriptionPenalty = Math.min(activeSubscriptions.length * 5, 30)
    const costPenalty = Math.min((totalMonthlySpend / 100) * 10, 40)
    return Math.max(0, Math.round(100 - subscriptionPenalty - costPenalty))
  }, [activeSubscriptions.length, totalMonthlySpend])

  const unusuallyExpensive = useMemo(
    () => activeSubscriptions.filter((s) => avgCost > 0 && s.cost > avgCost * 2),
    [activeSubscriptions, avgCost]
  )

  const categorySorted = useMemo(() => {
    const breakdown: Record<string, { total: number; count: number }> = {}

    activeSubscriptions.forEach((sub) => {
      if (!breakdown[sub.category]) {
        breakdown[sub.category] = { total: 0, count: 0 }
      }

      breakdown[sub.category].total += Number(sub.cost || 0)
      breakdown[sub.category].count += 1
    })

    return Object.entries(breakdown)
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.total - a.total)
  }, [activeSubscriptions])

  const suggestions = useMemo(
    () =>
      [...activeSubscriptions]
        .sort((a, b) => a.cost - b.cost)
        .slice(0, Math.ceil(activeSubscriptions.length / 3)),
    [activeSubscriptions]
  )

  const suggestedSavings = suggestions.reduce((sum, s) => sum + Number(s.cost || 0), 0)

  const spendingTrend =
    activeSubscriptions.length > 0 &&
    (topExpensive[0]?.cost > (totalMonthlySpend / activeSubscriptions.length) * 2 || totalMonthlySpend > 5000)
      ? "increasing"
      : "stable"

  const pendingNotifications = useMemo(() => {
    const tenDaysAgo = new Date()
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 10)

    return activeSubscriptions.filter((sub) => {
      if (dismissedNotifications.includes(sub.id)) return false
      if (!sub.lastUsed) return true
      return new Date(sub.lastUsed) < tenDaysAgo
    })
  }, [activeSubscriptions, dismissedNotifications])

  const monthlyAiSummary = useMemo(() => {
    if (activeSubscriptions.length === 0) {
      return {
        title: "No spending pattern yet",
        overview: "Add subscriptions to generate your monthly AI summary.",
        highlights: [],
        actions: [],
      }
    }

    const highestCategory = categorySorted[0]
    const highestSub = topExpensive[0]
    const unusedCount = pendingNotifications.length

    return {
      title: moneyLeakScore > 70 ? "Your subscription spending looks controlled" : "Your subscription spending needs review",
      overview: `You are spending ₹${totalMonthlySpend.toLocaleString("en-IN", {
        maximumFractionDigits: 0,
      })}/month across ${activeSubscriptions.length} active subscription${
        activeSubscriptions.length === 1 ? "" : "s"
      }. Your estimated yearly spend is ₹${estimatedAnnualSpend.toLocaleString("en-IN", {
        maximumFractionDigits: 0,
      })}.`,
      highlights: [
        highestSub
          ? `${highestSub.name} is your biggest subscription at ₹${highestSub.cost.toLocaleString("en-IN")}/month.`
          : "No top subscription found.",
        highestCategory
          ? `${highestCategory.category} is your highest spending category at ₹${highestCategory.total.toLocaleString(
              "en-IN"
            )}/month.`
          : "No category spending yet.",
        unusedCount > 0
          ? `${unusedCount} subscription${unusedCount === 1 ? "" : "s"} may be unused and should be reviewed.`
          : "No unused subscription alerts right now.",
      ],
      actions: [
        topExpensive.length > 0
          ? `Review ${topExpensive[0].name} first because it has the highest monthly cost.`
          : "Add subscriptions to get review suggestions.",
        potentialSavingsTop3 > 0
          ? `Reviewing your top 3 subscriptions could expose up to ₹${potentialSavingsTop3.toLocaleString(
              "en-IN"
            )}/month in possible savings.`
          : "No savings candidates yet.",
        moneyLeakScore <= 60
          ? "Try cancelling or pausing one subscription this month to improve your Money Leak Score."
          : "Keep tracking usage weekly to maintain your healthy score.",
      ],
    }
  }, [
    activeSubscriptions.length,
    categorySorted,
    estimatedAnnualSpend,
    moneyLeakScore,
    pendingNotifications.length,
    potentialSavingsTop3,
    topExpensive,
    totalMonthlySpend,
  ])

  const resetForm = () => {
    setFormData({
      name: "",
      cost: "",
      category: "Other",
      renewalDate: "",
    })
    setEditingId(null)
  }

  const getDaysSinceUsed = (lastUsed?: string | null) => {
    if (!lastUsed) return -1
    const diff = Date.now() - new Date(lastUsed).getTime()
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)))
  }

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error("LOGOUT ERROR:", error)
      alert("Error logging out")
      return
    }

    setUser(null)
    setProfile(null)
    setSubscriptions([])
    setDismissedNotifications([])
    setCurrentPage("dashboard")
    resetForm()
  }

  const handleAddSubscription = async (e: FormEvent) => {
    e.preventDefault()

    if (!user) return
    if (!formData.name.trim() || !formData.cost) return

    if (!isPro && activeSubscriptions.length >= 5 && !editingId) {
      alert("Free plan allows up to 5 active subscriptions. Upgrade to Pro for unlimited tracking.")
      return
    }

    const payload = {
      name: formData.name.trim(),
      cost: Number(formData.cost),
      category: formData.category,
      renewalDate: formData.renewalDate || null,
      status: "active" as const,
      user_id: user.id,
    }

    if (editingId) {
      const { data, error } = await supabase
        .from("subscriptions")
        .update(payload)
        .eq("id", editingId)
        .eq("user_id", user.id)
        .select()
        .single()

      if (error) {
        console.error("UPDATE ERROR:", error)
        alert("Error updating subscription")
        return
      }

      setSubscriptions((prev) => prev.map((s) => (s.id === editingId ? data : s)))
    } else {
      const { data, error } = await supabase
        .from("subscriptions")
        .insert([{ ...payload, lastUsed: new Date().toISOString() }])
        .select()
        .single()

      if (error) {
        console.error("INSERT ERROR:", error)
        alert("Error saving subscription")
        return
      }

      setSubscriptions((prev) => [data, ...prev])
    }

    resetForm()
    setCurrentPage("subscriptions")
  }

  const handleDeleteSubscription = async (id: number) => {
    if (!user) return

    const previous = subscriptions
    setSubscriptions((prev) => prev.filter((s) => s.id !== id))

    const { error } = await supabase.from("subscriptions").delete().eq("id", id).eq("user_id", user.id)

    if (error) {
      console.error("DELETE ERROR:", error)
      setSubscriptions(previous)
      alert("Error deleting subscription")
    }
  }

  const handleToggleStatus = async (id: number) => {
    if (!user) return

    const target = subscriptions.find((s) => s.id === id)
    if (!target) return

    const previous = subscriptions
    const newStatus = target.status === "active" ? "cancelled" : "active"

    setSubscriptions((prev) => prev.map((s) => (s.id === id ? { ...s, status: newStatus } : s)))

    const { error } = await supabase
      .from("subscriptions")
      .update({ status: newStatus })
      .eq("id", id)
      .eq("user_id", user.id)

    if (error) {
      console.error("STATUS ERROR:", error)
      setSubscriptions(previous)
      alert("Error updating subscription")
    }
  }

  const handleEditSubscription = (subscription: Subscription) => {
    setFormData({
      name: subscription.name,
      cost: String(subscription.cost),
      category: subscription.category,
      renewalDate: subscription.renewalDate || "",
    })
    setEditingId(subscription.id)
    setCurrentPage("add")
  }

  const handleMarkAsUsed = async (id: number) => {
    if (!user) return

    const previous = subscriptions
    const now = new Date().toISOString()

    setSubscriptions((prev) => prev.map((s) => (s.id === id ? { ...s, lastUsed: now } : s)))

    const { error } = await supabase
      .from("subscriptions")
      .update({ lastUsed: now })
      .eq("id", id)
      .eq("user_id", user.id)

    if (error) {
      console.error("LAST USED ERROR:", error)
      setSubscriptions(previous)
      alert("Error updating usage")
    }
  }

  const handleExportReport = () => {
    if (!isPro) {
      alert("Export report is a Pro feature.")
      return
    }

    const csvEscape = (value: string | number | null | undefined) => {
      const text = String(value ?? "")
      return `"${text.replace(/"/g, '""')}"`
    }

    const today = new Date().toLocaleDateString("en-IN")

    const categoryRows = categorySorted.map((item) => [
      item.category,
      item.count,
      item.total,
      totalMonthlySpend > 0 ? `${Math.round((item.total / totalMonthlySpend) * 100)}%` : "0%",
    ])

    const topExpenseRows = topExpensive.map((sub, index) => [
      index + 1,
      sub.name,
      sub.category,
      sub.cost,
    ])

    const recommendationRows = [
      [
        "Top Spending Category",
        categorySorted[0]
          ? `${categorySorted[0].category} at ₹${categorySorted[0].total.toLocaleString("en-IN")}/month`
          : "No category data",
      ],
      [
        "Top Review Candidates",
        topExpensive.length > 0 ? topExpensive.map((s) => s.name).join(", ") : "No subscriptions added",
      ],
      ["Estimated Monthly Savings If Top 3 Cancelled", potentialSavingsTop3],
      ["Money Leak Status", moneyLeakScore > 60 ? "Healthy" : moneyLeakScore > 40 ? "Needs review" : "High leak risk"],
      [
        "Suggested Action",
        topExpensive.length > 0
          ? `Review ${topExpensive[0].name} first because it is your highest monthly cost.`
          : "Add subscriptions to generate recommendations.",
      ],
    ]

    const subscriptionRows = subscriptions.map((sub) => [
      sub.name,
      sub.category,
      sub.cost,
      sub.status,
      sub.renewalDate || "",
      sub.lastUsed ? new Date(sub.lastUsed).toLocaleDateString("en-IN") : "Never tracked",
    ])

    const csvSections = [
      ["SmartSpend Monthly Report"],
      ["Generated On", today],
      ["Account Email", accountEmail],
      ["Plan", profile?.plan ?? "free"],
      [],
      ["Summary"],
      ["Active Subscriptions", activeSubscriptions.length],
      ["Cancelled Subscriptions", cancelledSubscriptions.length],
      ["Monthly Spend", totalMonthlySpend],
      ["Annual Spend", estimatedAnnualSpend],
      ["Money Leak Score", `${moneyLeakScore}/100`],
      ["Potential Savings From Top 3", potentialSavingsTop3],
      [],
      ["Category Breakdown"],
      ["Category", "Subscriptions", "Monthly Spend", "Share of Total"],
      ...categoryRows,
      [],
      ["Top Expenses"],
      ["Rank", "Name", "Category", "Monthly Cost"],
      ...topExpenseRows,
      [],
      ["Smart Recommendations"],
      ["Recommendation", "Details"],
      ...recommendationRows,
      [],
      ["All Subscriptions"],
      ["Name", "Category", "Cost", "Status", "Renewal Date", "Last Used"],
      ...subscriptionRows,
    ]

    const csvContent = csvSections.map((row) => row.map(csvEscape).join(",")).join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)

    const link = document.createElement("a")
    link.href = url
    link.download = `smartspend-premium-report-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()

    URL.revokeObjectURL(url)
  }

  const AppHeader = () => (
    <div className="mb-6 sm:mb-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="size-9 rounded-2xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
            <Wallet className="size-4 text-primary-foreground" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground truncate">SmartSpend</h1>

              {isPro && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 shrink-0">
                  <Crown className="size-3" />
                  Pro
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground truncate">Your AI financial assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowNotifications(true)}
            className="relative size-10 rounded-full bg-card border border-border flex items-center justify-center shadow-sm"
            title="Notifications"
            type="button"
          >
            <Bell className="size-5 text-foreground" />
            {pendingNotifications.length > 0 && (
              <span className="absolute -top-1 -right-1 size-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {pendingNotifications.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setCurrentPage("account")}
            className="size-10 rounded-full bg-card border border-border flex items-center justify-center shadow-sm"
            title="Account"
            type="button"
          >
            <User className="size-5 text-foreground" />
          </button>
        </div>
      </div>
    </div>
  )

  const navItems = [
    { id: "dashboard", label: "Home", icon: Home },
    { id: "subscriptions", label: "Subs", icon: LayoutList },
    { id: "insights", label: "Insights", icon: Lightbulb },
    { id: "savings", label: "Savings", icon: Target },
    { id: "account", label: "Account", icon: User },
  ]

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="size-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
      </div>
    )
  }

  if (!user) {
    return <Auth />
  }

  return (
    <div className="min-h-screen bg-background">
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

                <button
                  onClick={() => setShowNotifications(false)}
                  className="size-8 rounded-full bg-secondary flex items-center justify-center"
                  type="button"
                >
                  <X className="size-4 text-foreground" />
                </button>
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
                  {pendingNotifications.map((sub) => {
                    const days = getDaysSinceUsed(sub.lastUsed)

                    return (
                      <div key={sub.id} className="bg-amber-50 rounded-2xl p-4 border border-amber-200">
                        <div className="flex items-start justify-between mb-3 gap-3">
                          <div>
                            <p className="font-semibold text-foreground">{sub.name}</p>
                            <p className="text-xs text-amber-700 mt-1">
                              {days === -1 ? "Never marked as used" : `Not used for ${days} days`}
                            </p>
                          </div>

                          <p className="text-sm font-bold text-orange-600 shrink-0">
                            ₹{sub.cost.toLocaleString("en-IN")}/mo
                          </p>
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              handleMarkAsUsed(sub.id)
                              setDismissedNotifications((prev) =>
                                prev.includes(sub.id) ? prev : [...prev, sub.id]
                              )
                            }}
                            className="flex-1 py-2 bg-emerald-100 text-emerald-700 text-sm font-medium rounded-lg border border-emerald-200"
                            type="button"
                          >
                            Still Using
                          </button>

                          <button
                            onClick={() => {
                              handleToggleStatus(sub.id)
                              setDismissedNotifications((prev) =>
                                prev.includes(sub.id) ? prev : [...prev, sub.id]
                              )
                            }}
                            className="flex-1 py-2 bg-red-100 text-red-700 text-sm font-medium rounded-lg border border-red-200"
                            type="button"
                          >
                            Cancel Sub
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {currentPage === "dashboard" && (
          <motion.div
            key="dashboard"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="mx-auto max-w-5xl px-4 sm:px-6 pt-4 pb-28"
          >
            <AppHeader />

            {isPro ? (
              <div className="mb-6 bg-emerald-50 rounded-2xl p-5 border border-emerald-200">
                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <Crown className="size-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-bold text-emerald-800">SmartSpend Pro Active</p>
                    <p className="text-sm text-emerald-700 mt-1">You have unlimited subscriptions and Pro reports.</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mb-6 bg-amber-50 rounded-2xl p-4 border border-amber-200">
                <p className="font-semibold text-amber-900">Free Plan</p>
                <p className="text-sm text-amber-800 mt-1">
                  You can track {Math.max(0, 5 - activeSubscriptions.length)} more active subscription
                  {Math.max(0, 5 - activeSubscriptions.length) === 1 ? "" : "s"} before upgrading.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-card rounded-2xl p-4 shadow-sm border border-border/50">
                <p className="text-xs text-muted-foreground mb-1 font-medium">Monthly Spend</p>
                <p className="text-2xl font-bold text-foreground">
                  ₹{totalMonthlySpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
              </div>

              <div className="bg-card rounded-2xl p-4 shadow-sm border border-border/50">
                <p className="text-xs text-muted-foreground mb-1 font-medium">Annual Spend</p>
                <p className="text-2xl font-bold text-foreground">
                  ₹{estimatedAnnualSpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
              </div>
            </div>

            <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50 mb-6">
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
                <span className={cn("text-4xl font-bold", moneyLeakScore > 60 ? "text-emerald-600" : "text-orange-600")}>
                  {moneyLeakScore}
                </span>
                <span className="text-lg text-muted-foreground font-medium">/100</span>
              </div>

              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${moneyLeakScore}%` }}
                  transition={{ duration: 0.8 }}
                  className={cn(
                    "h-full rounded-full",
                    moneyLeakScore > 60 ? "bg-emerald-500" : moneyLeakScore > 40 ? "bg-amber-500" : "bg-orange-500"
                  )}
                />
              </div>
            </div>

            <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-5 border border-primary/20 mb-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="size-7 rounded-lg bg-primary/20 flex items-center justify-center">
                  <Sparkles className="size-4 text-primary" />
                </div>
                <p className="text-sm font-semibold text-primary">AI Insight</p>
              </div>

              {topExpensive.length > 0 ? (
                <div className="space-y-3 text-sm text-foreground">
                  <p>
                    <span className="font-semibold">Top expense:</span> {topExpensive[0].name} (
                    ₹{topExpensive[0].cost.toLocaleString("en-IN")} / month)
                  </p>

                  <p>
                    <span className="font-semibold">Potential savings:</span> Cancel {suggestions.length} low-cost{" "}
                    {suggestions.length === 1 ? "subscription" : "subscriptions"} to save ₹
                    {suggestedSavings.toLocaleString("en-IN", { maximumFractionDigits: 0 })} / month
                  </p>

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
                      {spendingTrend === "increasing" ? <TrendingUp className="size-3" /> : <Minus className="size-3" />}
                      {spendingTrend === "increasing" ? "Increasing" : "Stable"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Add subscriptions to get personalized AI insights</p>
              )}
            </div>

            {!isPro && (
              <div className="mb-6 space-y-4">
                <div className="bg-card rounded-2xl p-5 border border-border shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Crown className="size-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground">Upgrade to SmartSpend Pro</h3>
                      <p className="text-sm text-muted-foreground mt-1">Lifetime early access for $4.99.</p>
                      <p className="text-sm text-muted-foreground mt-3">
                        After payment, send your SmartSpend account email. Pro access will be activated manually.
                      </p>
                    </div>
                  </div>
                </div>

                <PayPalUpgradeButton />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => setCurrentPage("add")}
                className="flex items-center justify-center gap-2 py-3.5 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25"
                type="button"
              >
                <Plus className="size-5" />
                Add Subscription
              </button>

              <button
                onClick={() => setCurrentPage("insights")}
                className="flex items-center justify-center gap-2 py-3.5 bg-card border border-border text-foreground font-semibold rounded-xl"
                type="button"
              >
                <Lightbulb className="size-5" />
                View Insights
              </button>
            </div>
          </motion.div>
        )}

        {currentPage === "subscriptions" && (
          <motion.div
            key="subscriptions"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="mx-auto max-w-5xl px-4 sm:px-6 pt-4 pb-28"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-foreground">My Subscriptions</h2>
              <button
                onClick={() => setCurrentPage("add")}
                className="size-10 rounded-full bg-primary flex items-center justify-center shadow-lg shadow-primary/25"
                type="button"
              >
                <Plus className="size-5 text-primary-foreground" />
              </button>
            </div>

            {!isPro && (
              <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-900">Free plan limit: {activeSubscriptions.length}/5</p>
                <p className="text-xs text-amber-800 mt-1">Upgrade to Pro for unlimited subscriptions.</p>
              </div>
            )}

            {activeSubscriptions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <LayoutList className="size-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No active subscriptions yet</p>
                <button
                  onClick={() => setCurrentPage("add")}
                  className="px-5 py-2.5 bg-primary text-primary-foreground font-semibold rounded-xl"
                  type="button"
                >
                  Add your first subscription
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {activeSubscriptions.map((sub) => {
                  const days = getDaysSinceUsed(sub.lastUsed)

                  return (
                    <div key={sub.id} className="bg-card rounded-2xl p-4 shadow-sm border border-border/50">
                      <div className="flex items-start justify-between mb-3 gap-3">
                        <div>
                          <p className="font-semibold text-foreground mb-1">{sub.name}</p>
                          <div className="flex items-center gap-2">
                            <span className={cn("size-2 rounded-full", categoryConfig[sub.category]?.bg || "bg-slate-500")} />
                            <span className="text-xs text-muted-foreground">{sub.category}</span>
                          </div>
                        </div>

                        <p className="text-lg font-bold text-orange-600 shrink-0">₹{sub.cost.toLocaleString("en-IN")}</p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-3 pb-3 border-b border-border/50 gap-3">
                        {sub.renewalDate && (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="size-3.5" />
                            <span>Renews: {sub.renewalDate}</span>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5">
                          <Clock className="size-3.5" />
                          <span>{days === -1 ? "Never tracked" : days === 0 ? "Used today" : `Used ${days}d ago`}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleMarkAsUsed(sub.id)}
                        className={cn(
                          "w-full flex items-center justify-center gap-1.5 py-2 mb-3 text-sm font-medium rounded-lg",
                          days >= 10 || days === -1
                            ? "bg-amber-100 text-amber-700 border border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        )}
                        type="button"
                      >
                        <Check className="size-3.5" />
                        {days === 0 ? "Marked as Used Today" : "Mark as Used"}
                      </button>

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEditSubscription(sub)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-secondary text-secondary-foreground text-sm font-medium rounded-lg"
                          type="button"
                        >
                          <Edit3 className="size-3.5" />
                          Edit
                        </button>

                        <button
                          onClick={() => handleToggleStatus(sub.id)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-amber-50 text-amber-700 text-sm font-medium rounded-lg border border-amber-200"
                          type="button"
                        >
                          <X className="size-3.5" />
                          Cancel
                        </button>

                        <button
                          onClick={() => handleDeleteSubscription(sub.id)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-50 text-red-700 text-sm font-medium rounded-lg border border-red-200"
                          type="button"
                        >
                          <Trash2 className="size-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {cancelledSubscriptions.length > 0 && (
              <>
                <h3 className="text-sm font-semibold text-muted-foreground mt-8 mb-3">Cancelled</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {cancelledSubscriptions.map((sub) => (
                    <div key={sub.id} className="bg-secondary/50 rounded-2xl p-4 border border-border/30 opacity-70">
                      <div className="flex items-center justify-between mb-3">
                        <p className="font-medium text-muted-foreground">{sub.name}</p>
                        <p className="text-sm font-medium text-muted-foreground line-through">
                          ₹{sub.cost.toLocaleString("en-IN")}
                        </p>
                      </div>

                      <button
                        onClick={() => handleToggleStatus(sub.id)}
                        className="w-full flex items-center justify-center gap-1.5 py-2 bg-primary/10 text-primary text-sm font-medium rounded-lg"
                        type="button"
                      >
                        <RotateCcw className="size-3.5" />
                        Reactivate
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        )}

        {currentPage === "add" && (
          <motion.div
            key="add"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="mx-auto max-w-xl px-4 sm:px-6 pt-4 pb-28"
          >
            <div className="flex items-center gap-3 mb-6">
              <button
                onClick={() => {
                  resetForm()
                  setCurrentPage("subscriptions")
                }}
                className="size-10 rounded-full bg-secondary flex items-center justify-center"
                type="button"
              >
                <ChevronRight className="size-5 text-foreground rotate-180" />
              </button>

              <h2 className="text-xl font-bold text-foreground">{editingId ? "Edit" : "Add"} Subscription</h2>
            </div>

            {!isPro && !editingId && (
              <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-900">Free plan: {activeSubscriptions.length}/5 used</p>
                <p className="text-xs text-amber-800 mt-1">Upgrade to Pro for unlimited subscription tracking.</p>
              </div>
            )}

            <form onSubmit={handleAddSubscription} className="space-y-5">
              <input
                type="text"
                placeholder="Subscription name"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full px-4 py-3 bg-card border border-border rounded-xl text-foreground"
                required
              />

              <input
                type="number"
                placeholder="Monthly cost"
                value={formData.cost}
                onChange={(e) => setFormData((prev) => ({ ...prev, cost: e.target.value }))}
                className="w-full px-4 py-3 bg-card border border-border rounded-xl text-foreground"
                required
                step="0.01"
                min="0"
              />

              <div className="grid grid-cols-5 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, category: cat }))}
                    className={cn(
                      "py-2.5 px-1 rounded-xl text-xs font-medium border",
                      formData.category === cat
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-secondary text-secondary-foreground border-transparent"
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <input
                type="date"
                value={formData.renewalDate}
                onChange={(e) => setFormData((prev) => ({ ...prev, renewalDate: e.target.value }))}
                className="w-full px-4 py-3 bg-card border border-border rounded-xl text-foreground"
              />

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-3.5 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25"
                >
                  {editingId ? "Update" : "Add"} Subscription
                </button>

                <button
                  type="button"
                  onClick={() => {
                    resetForm()
                    setCurrentPage("subscriptions")
                  }}
                  className="flex-1 py-3.5 bg-secondary text-secondary-foreground font-semibold rounded-xl"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {currentPage === "insights" && (
          <motion.div
            key="insights"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="mx-auto max-w-5xl px-4 sm:px-6 pt-4 pb-28"
          >
            <div className="flex items-center gap-2 mb-6">
              <Lightbulb className="size-5 text-primary" />
              <h2 className="text-xl font-bold text-foreground">AI Insights</h2>
            </div>

            {activeSubscriptions.length === 0 ? (
              <p className="text-muted-foreground text-center py-16">Add subscriptions to see AI-powered insights</p>
            ) : (
              <div className="space-y-4">
                {isPro ? (
                  <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 to-primary/5 p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="size-8 rounded-xl bg-primary/15 flex items-center justify-center">
                        <Sparkles className="size-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold text-primary">Monthly AI Summary</p>
                        <p className="text-xs text-muted-foreground">Pro insight report</p>
                      </div>
                    </div>

                    <h3 className="font-bold text-foreground mb-2">{monthlyAiSummary.title}</h3>

                    <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                      {monthlyAiSummary.overview}
                    </p>

                    <div className="space-y-3">
                      <div>
                        <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Key Findings</p>
                        <div className="space-y-2">
                          {monthlyAiSummary.highlights.map((item) => (
                            <div key={item} className="flex items-start gap-2 text-sm text-foreground">
                              <CheckCircle2 className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                              <p>{item}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-primary/10">
                        <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Recommended Actions</p>
                        <div className="space-y-2">
                          {monthlyAiSummary.actions.map((item) => (
                            <div key={item} className="flex items-start gap-2 text-sm text-foreground">
                              <Lightbulb className="size-4 text-primary mt-0.5 shrink-0" />
                              <p>{item}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                    <div className="flex items-start gap-3">
                      <div className="size-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                        <Lock className="size-5 text-amber-700" />
                      </div>

                      <div>
                        <p className="font-semibold text-amber-900">Monthly AI Summary Locked</p>
                        <p className="text-sm text-amber-800 mt-1">
                          Upgrade to Pro to unlock a personalized monthly spending summary with findings and recommended actions.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50">
                  <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                    <PiggyBank className="size-4 text-primary" />
                    Your Spending Summary
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    You have <span className="font-semibold text-foreground">{activeSubscriptions.length}</span> active
                    subscriptions costing{" "}
                    <span className="font-semibold text-foreground">
                      ₹{totalMonthlySpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                    </span>{" "}
                    per month.
                  </p>
                </div>

                <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50">
                  <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                    <TrendingUp className="size-4 text-orange-500" />
                    Top Expenses
                  </h3>

                  <div className="space-y-3">
                    {topExpensive.map((sub, idx) => (
                      <div key={sub.id} className="bg-secondary/50 rounded-xl p-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-foreground text-sm">
                            {idx + 1}. {sub.name}
                          </p>
                          <p className="text-xs text-muted-foreground">{sub.category}</p>
                        </div>
                        <p className="font-bold text-orange-600 text-sm shrink-0">₹{sub.cost.toLocaleString("en-IN")}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-5 border border-primary/20">
                  <h3 className="font-semibold text-primary mb-4 flex items-center gap-2">
                    <Sparkles className="size-4" />
                    Smart Recommendations
                  </h3>

                  <div className="space-y-3 text-sm text-foreground">
                    {unusuallyExpensive.length > 0 && (
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="size-4 text-amber-500 mt-0.5 shrink-0" />
                        <p>
                          <span className="font-semibold">High-Cost Alert:</span>{" "}
                          {unusuallyExpensive.map((s) => s.name).join(", ")} are more expensive than average.
                        </p>
                      </div>
                    )}

                    {categorySorted[0] && (
                      <div className="flex items-start gap-2">
                        <Lightbulb className="size-4 text-primary mt-0.5 shrink-0" />
                        <p>
                          <span className="font-semibold">Category Review:</span> Highest spending is{" "}
                          {categorySorted[0].category} at ₹
                          {categorySorted[0].total.toLocaleString("en-IN", { maximumFractionDigits: 0 })}.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {currentPage === "savings" && (
          <motion.div
            key="savings"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="mx-auto max-w-5xl px-4 sm:px-6 pt-4 pb-28"
          >
            <div className="flex items-center gap-2 mb-6">
              <Target className="size-5 text-emerald-600" />
              <h2 className="text-xl font-bold text-foreground">Savings</h2>
            </div>

            {isPro ? (
              <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50 mb-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold text-foreground flex items-center gap-2">
                      <Download className="size-4 text-primary" />
                      Export Monthly Report
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Download your spending summary as a CSV report.
                    </p>
                  </div>

                  <button
                    onClick={handleExportReport}
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold"
                    type="button"
                  >
                    Export
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-amber-50 rounded-2xl p-5 border border-amber-200 mb-6">
                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                    <Lock className="size-5 text-amber-700" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-amber-900">Pro Report Export</h3>
                    <p className="text-sm text-amber-800 mt-1">
                      Upgrade to Pro to export monthly spending reports.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-4 text-white">
                <p className="text-xs opacity-80 mb-1 font-medium">Monthly Saved</p>
                <p className="text-2xl font-bold">₹{totalCancelled.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</p>
              </div>

              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-4 text-white">
                <p className="text-xs opacity-80 mb-1 font-medium">Annual Saved</p>
                <p className="text-2xl font-bold">
                  ₹{(totalCancelled * 12).toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
              </div>
            </div>

            <div className="bg-card rounded-2xl p-5 shadow-sm border border-border/50 mb-4">
              <h3 className="font-semibold text-foreground mb-4">Spending Overview</h3>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted-foreground">Current Monthly Spend</span>
                  <span className="text-sm font-semibold text-orange-600">
                    ₹{totalMonthlySpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </span>
                </div>

                <div className="h-px bg-border" />

                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-muted-foreground">Potential Savings</span>
                  <span className="text-sm font-semibold text-emerald-600">
                    -₹{potentialSavingsTop3.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 rounded-2xl p-5 border border-amber-200">
              <h3 className="font-semibold text-amber-800 mb-3 flex items-center gap-2">
                <TrendingDown className="size-4" />
                AI Recommendation
              </h3>

              {topExpensive.length > 0 ? (
                <p className="text-sm text-amber-900">
                  Review {topExpensive.map((s) => s.name).join(", ")}. Cancelling them could save ₹
                  {potentialSavingsTop3.toLocaleString("en-IN", { maximumFractionDigits: 0 })} every month.
                </p>
              ) : (
                <p className="text-sm text-amber-900">Add subscriptions to see savings recommendations.</p>
              )}
            </div>
          </motion.div>
        )}

        {currentPage === "account" && (
          <motion.div
            key="account"
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="mx-auto max-w-3xl px-4 sm:px-6 pt-4 pb-28"
          >
            <div className="flex items-center gap-2 mb-6">
              <User className="size-5 text-primary" />
              <h2 className="text-xl font-bold text-foreground">Account</h2>
            </div>

            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 p-5 text-white shadow-lg mb-5">
              <div className="relative z-10">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-white/80">Current Plan</p>
                    <div className="flex items-center gap-2 mt-1">
                      <h3 className="text-3xl font-bold">{isPro ? "Pro" : "Free"}</h3>
                      {isPro && <Crown className="size-6 text-yellow-200" />}
                    </div>
                  </div>

                  <div className="size-12 rounded-2xl bg-white/15 flex items-center justify-center">
                    {isPro ? <ShieldCheck className="size-6" /> : <Lock className="size-6" />}
                  </div>
                </div>

                <p className="text-sm text-white/85 mt-4">
                  {isPro
                    ? "Unlimited tracking, premium reports, and monthly AI summaries are active."
                    : "Track up to 5 active subscriptions. Upgrade to unlock unlimited tracking and premium reports."}
                </p>
              </div>
            </div>

            <div className="bg-card rounded-2xl p-5 border border-border shadow-sm mb-5">
              <h3 className="font-semibold text-foreground mb-4">Profile</h3>

              <div className="space-y-3">
                <div className="flex items-center gap-3 rounded-xl bg-secondary/60 p-3">
                  <div className="size-9 rounded-xl bg-background border border-border flex items-center justify-center shrink-0">
                    <Mail className="size-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="text-sm font-medium text-foreground truncate">{accountEmail}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-secondary/60 p-3">
                  <div className="size-9 rounded-xl bg-background border border-border flex items-center justify-center shrink-0">
                    <Crown className={cn("size-4", isPro ? "text-emerald-600" : "text-muted-foreground")} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Access</p>
                    <p className="text-sm font-medium text-foreground">{isPro ? "SmartSpend Pro" : "SmartSpend Free"}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-card rounded-2xl p-4 border border-border shadow-sm">
                <p className="text-xs text-muted-foreground mb-1">Active Subs</p>
                <p className="text-2xl font-bold text-foreground">{activeSubscriptions.length}</p>
              </div>

              <div className="bg-card rounded-2xl p-4 border border-border shadow-sm">
                <p className="text-xs text-muted-foreground mb-1">Monthly Spend</p>
                <p className="text-2xl font-bold text-foreground">
                  ₹{totalMonthlySpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </p>
              </div>
            </div>

            {!isPro ? (
              <div className="space-y-4 mb-5">
                <div className="bg-amber-50 rounded-2xl p-5 border border-amber-200">
                  <div className="flex items-start gap-3">
                    <div className="size-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                      <Crown className="size-5 text-amber-700" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-amber-900">Upgrade Recommended</h3>
                      <p className="text-sm text-amber-800 mt-1">
                        You have used {activeSubscriptions.length}/5 free active subscription slots.
                      </p>
                    </div>
                  </div>
                </div>

                <PayPalUpgradeButton />
              </div>
            ) : (
              <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-200 mb-5">
                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="size-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-emerald-900">Pro Benefits Active</h3>
                    <p className="text-sm text-emerald-800 mt-1">
                      Your account has unlimited subscriptions, CSV exports, and monthly AI summaries.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {isPro && (
                <button
                  onClick={handleExportReport}
                  className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25"
                  type="button"
                >
                  <Download className="size-5" />
                  Export Pro Report
                </button>
              )}

              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-card border border-border text-red-600 font-semibold rounded-xl"
                type="button"
              >
                <LogOut className="size-5" />
                Logout
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border/50 px-1 pb-5 pt-2 z-50">
        <div className="flex justify-around max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = currentPage === item.id

            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 px-2 sm:px-4 rounded-xl transition-colors min-w-0",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
                type="button"
              >
                <div className={cn("p-1.5 rounded-xl transition-colors", isActive && "bg-primary/10")}>
                  <Icon className={cn("size-5 transition-all", isActive && "stroke-[2.5px]")} />
                </div>
                <span className={cn("text-[10px] font-medium truncate", isActive && "font-semibold")}>{item.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}