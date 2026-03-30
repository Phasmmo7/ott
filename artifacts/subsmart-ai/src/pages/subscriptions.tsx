import { useState } from "react"
import { useListSubscriptions, useDeleteSubscription, useUpdateSubscription, useCreateSubscription, useRenewSubscription, useLogSubscriptionUsage } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Plus, Search, Trash2, Edit2, PlayCircle, AlertCircle, RefreshCw,
  CreditCard, Calendar, Clock, Zap, TrendingUp, AlertTriangle,
  CheckCircle2, XCircle, Sparkles, ChevronRight, BarChart2,
  DollarSign, Info, ArrowRight, Settings2, Shield, Activity
} from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { format, differenceInDays, addDays } from "date-fns"
import { useToast } from "@/hooks/use-toast"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { motion, AnimatePresence } from "framer-motion"
import { useQueryClient } from "@tanstack/react-query"

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  price: z.coerce.number().positive("Price must be positive"),
  billingCycle: z.enum(["monthly", "yearly", "weekly"]),
  startDate: z.string().min(1, "Start date is required"),
  autoRenew: z.boolean(),
  category: z.enum(["streaming", "music", "productivity", "gaming", "fitness", "news", "other"]),
  logoColor: z.string().min(4, "Color is required"),
})

const CATEGORY_COLORS: Record<string, string> = {
  streaming: "#E50914", music: "#1DB954", productivity: "#0066FF",
  gaming: "#9146FF", fitness: "#FF6B35", news: "#FF9500", other: "#7c3aed"
}

const PRESET_SERVICES = [
  { name: "Netflix", category: "streaming", logoColor: "#E50914", price: 649 },
  { name: "Spotify", category: "music", logoColor: "#1DB954", price: 119 },
  { name: "Amazon Prime", category: "streaming", logoColor: "#FF9900", price: 299 },
  { name: "YouTube Premium", category: "streaming", logoColor: "#FF0000", price: 189 },
  { name: "Apple Music", category: "music", logoColor: "#FC3C44", price: 99 },
  { name: "Disney+ Hotstar", category: "streaming", logoColor: "#113CCF", price: 299 },
  { name: "Notion", category: "productivity", logoColor: "#000000", price: 320 },
  { name: "Gym Membership", category: "fitness", logoColor: "#FF6B35", price: 999 },
]

export default function Subscriptions() {
  const queryClient = useQueryClient()
  const { data: subscriptions, isLoading } = useListSubscriptions()
  const deleteMutation = useDeleteSubscription()
  const updateMutation = useUpdateSubscription()
  const createMutation = useCreateSubscription()
  const renewMutation = useRenewSubscription()
  const logUsageMutation = useLogSubscriptionUsage()
  const { toast } = useToast()

  const [search, setSearch] = useState("")
  const [filterCategory, setFilterCategory] = useState("all")
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [selectedSub, setSelectedSub] = useState<any>(null)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const [isRenewing, setIsRenewing] = useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "", price: 10, billingCycle: "monthly",
      startDate: new Date().toISOString().split("T")[0],
      autoRenew: true, category: "streaming", logoColor: "#7800FF"
    }
  })

  const categories = ["all", ...Array.from(new Set(subscriptions?.map(s => s.category) || []))]
  const filteredSubs = subscriptions?.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) &&
    (filterCategory === "all" || s.category === filterCategory)
  ) || []

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Deleted", description: "Subscription removed successfully" })
        setConfirmDelete(null)
        if (selectedSub?.id === id) setSelectedSub(null)
      }
    })
  }

  const handleToggleActive = (sub: any) => {
    updateMutation.mutate({ id: sub.id, data: { isActive: !sub.isActive } }, {
      onSuccess: (updated) => {
        toast({ title: "Updated", description: `${sub.name} ${!sub.isActive ? 'activated' : 'paused'}` })
        if (selectedSub?.id === sub.id) setSelectedSub(updated)
        queryClient.invalidateQueries()
      }
    })
  }

  const handleToggleAutoRenew = (sub: any) => {
    updateMutation.mutate({ id: sub.id, data: { autoRenew: !sub.autoRenew } }, {
      onSuccess: (updated) => {
        toast({ title: "Updated", description: `Auto-renew ${!sub.autoRenew ? 'enabled' : 'disabled'} for ${sub.name}` })
        if (selectedSub?.id === sub.id) setSelectedSub(updated)
        queryClient.invalidateQueries()
      }
    })
  }

  const handleRenew = async (sub: any) => {
    setIsRenewing(true)
    renewMutation.mutate({ id: sub.id }, {
      onSuccess: (updated) => {
        toast({ title: "Renewed!", description: `${sub.name} renewed. Next renewal: ${format(new Date(updated.nextRenewalDate), 'MMM d, yyyy')}` })
        if (selectedSub?.id === sub.id) setSelectedSub(updated)
        queryClient.invalidateQueries()
        setIsRenewing(false)
      },
      onError: () => setIsRenewing(false)
    })
  }

  const handleLogUsage = (sub: any) => {
    logUsageMutation.mutate({ id: sub.id }, {
      onSuccess: (updated) => {
        toast({ title: "Activity Logged", description: `Usage recorded for ${sub.name} today` })
        if (selectedSub?.id === sub.id) setSelectedSub(updated)
        queryClient.invalidateQueries()
      }
    })
  }

  const openEdit = (sub: any) => {
    setEditingId(sub.id)
    form.reset({
      name: sub.name, price: parseFloat(sub.price), billingCycle: sub.billingCycle,
      startDate: sub.startDate, autoRenew: sub.autoRenew, category: sub.category, logoColor: sub.logoColor
    })
    setIsFormOpen(true)
  }

  const openCreate = () => {
    setEditingId(null)
    form.reset({ name: "", price: 0, billingCycle: "monthly", startDate: new Date().toISOString().split("T")[0], autoRenew: true, category: "streaming", logoColor: "#7800FF" })
    setIsFormOpen(true)
  }

  const applyPreset = (preset: typeof PRESET_SERVICES[0]) => {
    form.setValue("name", preset.name)
    form.setValue("category", preset.category as any)
    form.setValue("logoColor", preset.logoColor)
    form.setValue("price", preset.price)
  }

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: values }, {
        onSuccess: () => {
          setIsFormOpen(false)
          toast({ title: "Updated", description: "Subscription saved." })
          queryClient.invalidateQueries()
        }
      })
    } else {
      createMutation.mutate({ data: values }, {
        onSuccess: () => {
          setIsFormOpen(false)
          toast({ title: "Created", description: "New subscription added!" })
          queryClient.invalidateQueries()
        }
      })
    }
  }

  // Compute stats for the selected subscription
  const getSubStats = (sub: any) => {
    const daysSinceUsed = sub.lastUsedDate ? differenceInDays(new Date(), new Date(sub.lastUsedDate)) : null
    const daysUntilRenewal = differenceInDays(new Date(sub.nextRenewalDate), new Date())
    const monthlyEquivalent = sub.billingCycle === "yearly" ? parseFloat(sub.price) / 12 :
      sub.billingCycle === "weekly" ? parseFloat(sub.price) * 4.33 : parseFloat(sub.price)
    const yearlyEquivalent = monthlyEquivalent * 12
    const daysSinceStart = differenceInDays(new Date(), new Date(sub.startDate))
    const usageHealth = daysSinceUsed === null ? 50 : Math.max(0, 100 - (daysSinceUsed * 10))
    return { daysSinceUsed, daysUntilRenewal, monthlyEquivalent, yearlyEquivalent, daysSinceStart, usageHealth }
  }

  if (isLoading) return (
    <div className="flex justify-center items-center h-64">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const totalMonthly = subscriptions?.filter(s => s.isActive).reduce((sum, s) => {
    const p = parseFloat(s.price as any)
    return sum + (s.billingCycle === "yearly" ? p / 12 : s.billingCycle === "weekly" ? p * 4.33 : p)
  }, 0) || 0

  return (
    <div className="space-y-6 pb-10">
      {/* Header Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Active", value: subscriptions?.filter(s => s.isActive).length || 0, suffix: " plans", color: "text-primary" },
          { label: "Monthly Cost", value: formatCurrency(totalMonthly), suffix: "/mo", color: "text-white" },
          { label: "Wasted", value: subscriptions?.filter(s => s.isWasted && s.isActive).length || 0, suffix: " unused", color: "text-destructive" },
          { label: "Auto-Renewing", value: subscriptions?.filter(s => s.autoRenew && s.isActive).length || 0, suffix: " plans", color: "text-accent" },
        ].map((stat, i) => (
          <Card key={i} className="glass-panel">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}<span className="text-xs font-normal text-muted-foreground">{stat.suffix}</span></p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search subscriptions..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-9 w-64 bg-white/5 border-white/10 text-white rounded-xl focus-visible:ring-primary/50"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {categories.slice(0, 5).map(cat => (
              <Button key={cat} size="sm" variant={filterCategory === cat ? "default" : "outline"}
                onClick={() => setFilterCategory(cat)}
                className={filterCategory === cat ? "bg-primary/20 text-primary border-primary/30 rounded-xl" : "bg-white/5 border-white/10 text-muted-foreground rounded-xl hover:text-white hover:bg-white/10"}>
                {cat === "all" ? "All" : cat.charAt(0).toUpperCase() + cat.slice(1)}
              </Button>
            ))}
          </div>
        </div>
        <Button onClick={openCreate} className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-white shadow-lg shadow-primary/20 rounded-xl px-6">
          <Plus className="w-4 h-4 mr-2" /> Add Subscription
        </Button>
      </div>

      {/* Subscription Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <AnimatePresence>
          {filteredSubs.map(sub => {
            const stats = getSubStats(sub)
            return (
              <motion.div
                key={sub.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
              >
                <Card
                  className="glass-panel overflow-hidden cursor-pointer group transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-t-[3px]"
                  style={{ borderTopColor: sub.logoColor }}
                  onClick={() => setSelectedSub(sub)}
                >
                  <CardContent className="p-5">
                    {/* Top Row */}
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-white text-lg shadow-lg"
                          style={{ backgroundColor: sub.logoColor }}>
                          {sub.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="font-bold text-white">{sub.name}</h3>
                          <span className="text-xs text-muted-foreground capitalize px-2 py-0.5 rounded-full bg-white/5">
                            {sub.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {!sub.isActive && <Badge className="bg-muted/30 text-muted-foreground border-none text-xs">Paused</Badge>}
                        {sub.isWasted && sub.isActive && <Badge className="bg-destructive/20 text-destructive border-none text-xs">⚠ Unused</Badge>}
                        {sub.autoRenew && sub.isActive && <Badge className="bg-accent/10 text-accent border-none text-xs">Auto</Badge>}
                      </div>
                    </div>

                    {/* Price */}
                    <div className="flex justify-between items-end mb-4">
                      <div>
                        <p className="text-3xl font-bold text-white">{formatCurrency(sub.price)}</p>
                        <p className="text-xs text-muted-foreground">/{sub.billingCycle}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Next renewal</p>
                        <p className={`text-sm font-medium ${stats.daysUntilRenewal <= 3 ? "text-destructive" : stats.daysUntilRenewal <= 7 ? "text-yellow-400" : "text-muted-foreground"}`}>
                          {stats.daysUntilRenewal === 0 ? "Today!" : stats.daysUntilRenewal < 0 ? "Overdue" : `${stats.daysUntilRenewal}d`}
                        </p>
                      </div>
                    </div>

                    {/* Usage health bar */}
                    <div className="mb-4">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">Usage health</span>
                        <span className={sub.isWasted ? "text-destructive" : "text-accent"}>
                          {sub.lastUsedDate ? `Last used ${stats.daysSinceUsed}d ago` : "Never tracked"}
                        </span>
                      </div>
                      <Progress value={stats.usageHealth} className="h-1.5 bg-white/5"
                        style={{ "--progress-fill": sub.isWasted ? "hsl(var(--destructive))" : "hsl(var(--accent))" } as any} />
                    </div>

                    {/* Action row */}
                    <div className="flex gap-2 pt-3 border-t border-white/5">
                      <Button
                        size="sm"
                        className="flex-1 bg-white/5 hover:bg-primary/20 text-muted-foreground hover:text-white border border-white/10 rounded-xl text-xs transition-all"
                        onClick={e => { e.stopPropagation(); setSelectedSub(sub) }}
                      >
                        <Settings2 className="w-3 h-3 mr-1.5" /> Manage
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 bg-primary/10 hover:bg-primary/30 text-primary border border-primary/20 rounded-xl text-xs transition-all"
                        onClick={e => { e.stopPropagation(); handleRenew(sub) }}
                        disabled={renewMutation.isPending}
                      >
                        <RefreshCw className="w-3 h-3 mr-1.5" /> Renew
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 bg-accent/10 hover:bg-accent/30 text-accent border border-accent/20 rounded-xl text-xs transition-all"
                        onClick={e => { e.stopPropagation(); handleLogUsage(sub) }}
                      >
                        <Activity className="w-3 h-3 mr-1.5" /> Used
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </AnimatePresence>

        {filteredSubs.length === 0 && (
          <div className="col-span-full py-16 text-center glass-panel rounded-2xl border-dashed border-white/10">
            <CreditCard className="w-12 h-12 mx-auto mb-4 opacity-20 text-white" />
            <p className="text-muted-foreground">No subscriptions found.</p>
            <Button onClick={openCreate} className="mt-4 bg-primary/20 text-primary border border-primary/30 rounded-xl hover:bg-primary/30">
              <Plus className="w-4 h-4 mr-2" /> Add your first subscription
            </Button>
          </div>
        )}
      </div>

      {/* ─────────────────────────── DETAIL SHEET ─────────────────────────── */}
      <Sheet open={!!selectedSub} onOpenChange={open => !open && setSelectedSub(null)}>
        <SheetContent className="w-full sm:max-w-2xl bg-card/95 backdrop-blur-2xl border-l border-white/10 text-white overflow-y-auto p-0">
          {selectedSub && (() => {
            const stats = getSubStats(selectedSub)
            return (
              <>
                {/* Hero header */}
                <div className="relative p-8 pb-6 overflow-hidden"
                  style={{ background: `linear-gradient(135deg, ${selectedSub.logoColor}20 0%, transparent 60%)` }}>
                  <div className="absolute inset-0 opacity-5"
                    style={{ background: `radial-gradient(circle at top right, ${selectedSub.logoColor}, transparent 70%)` }} />
                  <SheetHeader className="relative z-10">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white shadow-2xl"
                          style={{ backgroundColor: selectedSub.logoColor }}>
                          {selectedSub.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <SheetTitle className="text-2xl font-bold text-white">{selectedSub.name}</SheetTitle>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-sm text-muted-foreground capitalize bg-white/5 px-2 py-0.5 rounded-full">{selectedSub.category}</span>
                            {selectedSub.isActive
                              ? <Badge className="bg-accent/20 text-accent border-accent/30 text-xs">Active</Badge>
                              : <Badge className="bg-muted/30 text-muted-foreground text-xs">Paused</Badge>}
                            {selectedSub.isWasted && <Badge className="bg-destructive/20 text-destructive border-destructive/30 text-xs">⚠ Wasted</Badge>}
                          </div>
                        </div>
                      </div>
                    </div>
                  </SheetHeader>

                  {/* Price Hero */}
                  <div className="mt-6 flex items-end gap-4">
                    <div>
                      <p className="text-5xl font-black text-white">{formatCurrency(selectedSub.price)}</p>
                      <p className="text-muted-foreground text-sm mt-0.5">per {selectedSub.billingCycle} · {formatCurrency(stats.yearlyEquivalent)}/year</p>
                    </div>
                    <div className="flex-1" />
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Next renewal</p>
                      <p className={`text-lg font-bold ${stats.daysUntilRenewal <= 3 ? "text-destructive" : "text-white"}`}>
                        {format(new Date(selectedSub.nextRenewalDate), "MMM d, yyyy")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {stats.daysUntilRenewal === 0 ? "Due today" : stats.daysUntilRenewal < 0 ? "Overdue!" : `in ${stats.daysUntilRenewal} days`}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-8 pb-8 space-y-6">
                  {/* Quick Actions */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Quick Actions</p>
                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        className="h-12 bg-primary/10 hover:bg-primary/25 text-primary border border-primary/20 rounded-xl justify-start gap-3"
                        onClick={() => handleRenew(selectedSub)}
                        disabled={renewMutation.isPending}
                      >
                        <RefreshCw className={`w-4 h-4 ${renewMutation.isPending ? "animate-spin" : ""}`} />
                        {renewMutation.isPending ? "Renewing..." : "Renew Now"}
                      </Button>
                      <Button
                        className="h-12 bg-accent/10 hover:bg-accent/25 text-accent border border-accent/20 rounded-xl justify-start gap-3"
                        onClick={() => handleLogUsage(selectedSub)}
                      >
                        <Activity className="w-4 h-4" />
                        Log Usage Today
                      </Button>
                      <Button
                        className="h-12 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl justify-start gap-3"
                        onClick={() => { openEdit(selectedSub); setSelectedSub(null) }}
                      >
                        <Edit2 className="w-4 h-4" />
                        Edit Details
                      </Button>
                      <Button
                        className={`h-12 border rounded-xl justify-start gap-3 ${selectedSub.isActive
                          ? "bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border-yellow-500/20"
                          : "bg-accent/10 hover:bg-accent/25 text-accent border-accent/20"}`}
                        onClick={() => handleToggleActive(selectedSub)}
                      >
                        {selectedSub.isActive ? <><AlertCircle className="w-4 h-4" />Pause Plan</> : <><PlayCircle className="w-4 h-4" />Activate Plan</>}
                      </Button>
                    </div>
                  </div>

                  <Separator className="bg-white/5" />

                  {/* Tabs */}
                  <Tabs defaultValue="details">
                    <TabsList className="bg-white/5 border border-white/10 rounded-xl p-1 w-full">
                      <TabsTrigger value="details" className="flex-1 rounded-lg data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Details</TabsTrigger>
                      <TabsTrigger value="usage" className="flex-1 rounded-lg data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Usage</TabsTrigger>
                      <TabsTrigger value="settings" className="flex-1 rounded-lg data-[state=active]:bg-primary/20 data-[state=active]:text-primary">Settings</TabsTrigger>
                    </TabsList>

                    <TabsContent value="details" className="mt-4 space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { icon: Calendar, label: "Start Date", value: format(new Date(selectedSub.startDate), "MMM d, yyyy") },
                          { icon: RefreshCw, label: "Billing Cycle", value: selectedSub.billingCycle.charAt(0).toUpperCase() + selectedSub.billingCycle.slice(1) },
                          { icon: DollarSign, label: "Monthly Cost", value: formatCurrency(stats.monthlyEquivalent) },
                          { icon: TrendingUp, label: "Annual Cost", value: formatCurrency(stats.yearlyEquivalent) },
                          { icon: Clock, label: "Active Since", value: `${stats.daysSinceStart} days` },
                          { icon: Shield, label: "Auto-Renew", value: selectedSub.autoRenew ? "Enabled" : "Disabled" },
                        ].map(({ icon: Icon, label, value }) => (
                          <div key={label} className="p-3 rounded-xl bg-white/5 border border-white/5">
                            <div className="flex items-center gap-2 mb-1">
                              <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                              <p className="text-xs text-muted-foreground">{label}</p>
                            </div>
                            <p className="font-semibold text-white text-sm">{value}</p>
                          </div>
                        ))}
                      </div>

                      {/* AI Insight for this sub */}
                      {selectedSub.isWasted && (
                        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20">
                          <div className="flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="font-semibold text-white text-sm">Wasted Subscription Alert</p>
                              <p className="text-sm text-muted-foreground mt-1">
                                You haven't used {selectedSub.name} in {stats.daysSinceUsed} days. 
                                Cancelling would save you {formatCurrency(stats.monthlyEquivalent)}/month ({formatCurrency(stats.yearlyEquivalent)}/year).
                              </p>
                              <Button size="sm" className="mt-3 bg-destructive/20 text-destructive border border-destructive/30 hover:bg-destructive/30 rounded-lg text-xs" onClick={() => setConfirmDelete(selectedSub.id)}>
                                Cancel This Subscription
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {!selectedSub.isWasted && selectedSub.billingCycle === "monthly" && (
                        <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
                          <div className="flex items-start gap-3">
                            <Sparkles className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="font-semibold text-white text-sm">💡 Save More Tip</p>
                              <p className="text-sm text-muted-foreground mt-1">
                                Switching to annual billing could save you ~20% — approximately {formatCurrency(stats.monthlyEquivalent * 12 * 0.2)}/year!
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="usage" className="mt-4 space-y-4">
                      <div className="p-5 rounded-xl bg-white/5 border border-white/5">
                        <div className="flex justify-between items-center mb-3">
                          <p className="font-semibold text-white">Usage Health Score</p>
                          <span className={`text-2xl font-black ${stats.usageHealth < 30 ? "text-destructive" : stats.usageHealth < 60 ? "text-yellow-400" : "text-accent"}`}>
                            {Math.round(stats.usageHealth)}/100
                          </span>
                        </div>
                        <Progress value={stats.usageHealth} className="h-3 bg-white/5 rounded-full" />
                        <p className="text-xs text-muted-foreground mt-2">
                          {stats.daysSinceUsed === null
                            ? "No usage data tracked yet. Tap 'Log Usage Today' after each session."
                            : stats.daysSinceUsed === 0
                            ? "✅ Used today! Great activity."
                            : `Last used ${stats.daysSinceUsed} day${stats.daysSinceUsed > 1 ? "s" : ""} ago.`}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: "Days Active", value: stats.daysSinceStart, icon: "📅" },
                          { label: "Last Used", value: stats.daysSinceUsed !== null ? `${stats.daysSinceUsed}d ago` : "N/A", icon: "⏱" },
                          { label: "Status", value: selectedSub.isWasted ? "Wasted" : selectedSub.isActive ? "Active" : "Paused", icon: selectedSub.isWasted ? "⚠️" : selectedSub.isActive ? "✅" : "⏸" },
                        ].map(item => (
                          <div key={item.label} className="p-3 rounded-xl bg-white/5 border border-white/5 text-center">
                            <p className="text-2xl mb-1">{item.icon}</p>
                            <p className="text-sm font-bold text-white">{item.value}</p>
                            <p className="text-xs text-muted-foreground">{item.label}</p>
                          </div>
                        ))}
                      </div>

                      <Button
                        className="w-full h-12 bg-accent/10 hover:bg-accent/20 text-accent border border-accent/20 rounded-xl"
                        onClick={() => handleLogUsage(selectedSub)}
                      >
                        <Activity className="w-4 h-4 mr-2" />
                        Mark as Used Today
                      </Button>
                    </TabsContent>

                    <TabsContent value="settings" className="mt-4 space-y-4">
                      <div className="space-y-3">
                        {/* Auto-Renew Toggle */}
                        <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5">
                          <div className="flex items-start gap-3">
                            <RefreshCw className="w-4 h-4 text-muted-foreground mt-0.5" />
                            <div>
                              <p className="font-medium text-white text-sm">Auto-Renew</p>
                              <p className="text-xs text-muted-foreground">Automatically renew on billing date</p>
                            </div>
                          </div>
                          <Switch
                            checked={selectedSub.autoRenew}
                            onCheckedChange={() => handleToggleAutoRenew(selectedSub)}
                            className="data-[state=checked]:bg-primary"
                          />
                        </div>

                        {/* Active/Paused Toggle */}
                        <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5">
                          <div className="flex items-start gap-3">
                            {selectedSub.isActive ? <CheckCircle2 className="w-4 h-4 text-accent mt-0.5" /> : <XCircle className="w-4 h-4 text-muted-foreground mt-0.5" />}
                            <div>
                              <p className="font-medium text-white text-sm">Subscription Active</p>
                              <p className="text-xs text-muted-foreground">Toggle to pause without deleting</p>
                            </div>
                          </div>
                          <Switch
                            checked={selectedSub.isActive}
                            onCheckedChange={() => handleToggleActive(selectedSub)}
                            className="data-[state=checked]:bg-accent"
                          />
                        </div>

                        <Button
                          className="w-full h-12 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl"
                          onClick={() => { openEdit(selectedSub); setSelectedSub(null) }}
                        >
                          <Edit2 className="w-4 h-4 mr-2" />
                          Edit Subscription Details
                        </Button>

                        <Separator className="bg-white/5" />

                        <Button
                          className="w-full h-12 bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/20 rounded-xl"
                          onClick={() => setConfirmDelete(selectedSub.id)}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Cancel & Delete Subscription
                        </Button>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </>
            )
          })()}
        </SheetContent>
      </Sheet>

      {/* ─────────────────────────── ADD/EDIT DIALOG ─────────────────────────── */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[560px] bg-card/95 backdrop-blur-2xl border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl">{editingId ? "Edit Subscription" : "Add New Subscription"}</DialogTitle>
          </DialogHeader>

          {!editingId && (
            <div className="mb-2">
              <p className="text-xs text-muted-foreground mb-2">Quick add popular services:</p>
              <div className="flex flex-wrap gap-2">
                {PRESET_SERVICES.map(p => (
                  <button key={p.name} onClick={() => applyPreset(p)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-xs text-white transition-colors">
                    <span className="w-4 h-4 rounded text-xs font-bold flex items-center justify-center text-white"
                      style={{ backgroundColor: p.logoColor }}>{p.name[0]}</span>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel className="text-muted-foreground text-xs">Service Name</FormLabel>
                    <FormControl><Input {...field} placeholder="e.g. Netflix" className="bg-white/5 border-white/10 focus-visible:ring-primary" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="price" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-muted-foreground text-xs">Price (₹)</FormLabel>
                    <FormControl><Input type="number" step="0.01" {...field} className="bg-white/5 border-white/10 focus-visible:ring-primary" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="billingCycle" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-muted-foreground text-xs">Billing Cycle</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-white/5 border-white/10"><SelectValue /></SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-white/10 text-white">
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="category" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-muted-foreground text-xs">Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-white/5 border-white/10"><SelectValue /></SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-white/10 text-white">
                        {["streaming", "music", "productivity", "gaming", "fitness", "news", "other"].map(c => (
                          <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="startDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-muted-foreground text-xs">Start Date</FormLabel>
                    <FormControl><Input type="date" {...field} className="bg-white/5 border-white/10 focus-visible:ring-primary [color-scheme:dark]" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="logoColor" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel className="text-muted-foreground text-xs">Brand Color</FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        <Input type="color" {...field} className="w-12 h-10 p-1 bg-white/5 border-white/10 rounded cursor-pointer" />
                        <Input type="text" {...field} className="flex-1 bg-white/5 border-white/10 font-mono uppercase" />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="autoRenew" render={({ field }) => (
                  <FormItem className="col-span-2 flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5">
                    <FormLabel className="text-white text-sm cursor-pointer">Auto-Renew</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} className="data-[state=checked]:bg-primary" />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <DialogFooter className="pt-2">
                <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)} className="hover:bg-white/5 text-muted-foreground">Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}
                  className="bg-gradient-to-r from-primary to-secondary text-white">
                  {createMutation.isPending || updateMutation.isPending ? "Saving..." : editingId ? "Save Changes" : "Add Subscription"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────── DELETE CONFIRM ─────────────────────────── */}
      <Dialog open={!!confirmDelete} onOpenChange={open => !open && setConfirmDelete(null)}>
        <DialogContent className="sm:max-w-[400px] bg-card/95 backdrop-blur-2xl border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Cancel Subscription?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">This will permanently delete this subscription and all its data. This action cannot be undone.</p>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(null)} className="hover:bg-white/5 text-white">Keep It</Button>
            <Button className="bg-destructive hover:bg-destructive/90 text-white" onClick={() => confirmDelete && handleDelete(confirmDelete)}
              disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Deleting..." : "Yes, Cancel Plan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
