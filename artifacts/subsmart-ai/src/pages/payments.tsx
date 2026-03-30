import { useState } from "react"
import { useListSubscriptions, useListPayments, useMakePayment } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CreditCard, CheckCircle2, Clock, AlertTriangle, Zap, Shield,
  Lock, Wallet, History, TrendingUp, RefreshCw, Calendar, DollarSign,
  ArrowRight, Sparkles, BadgeCheck
} from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { format, differenceInDays } from "date-fns"
import { useToast } from "@/hooks/use-toast"
import { motion, AnimatePresence } from "framer-motion"
import { useQueryClient } from "@tanstack/react-query"

const MOCK_CARDS = [
  { id: "1", last4: "4242", brand: "Visa", holder: "Demo User", expiry: "12/27", color: "from-violet-600 to-blue-600" },
  { id: "2", last4: "5555", brand: "Mastercard", holder: "Demo User", expiry: "09/26", color: "from-orange-500 to-pink-600" },
]

export default function Payments() {
  const queryClient = useQueryClient()
  const { data: subscriptions, isLoading: subsLoading } = useListSubscriptions()
  const { data: payments, isLoading: paymentsLoading } = useListPayments()
  const makePaymentMutation = useMakePayment()
  const { toast } = useToast()

  const [selectedSub, setSelectedSub] = useState<any>(null)
  const [selectedCard, setSelectedCard] = useState(MOCK_CARDS[0])
  const [paymentStep, setPaymentStep] = useState<"select" | "confirm" | "processing" | "success">("select")
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [addCardOpen, setAddCardOpen] = useState(false)
  const [newCard, setNewCard] = useState({ number: "", holder: "", expiry: "", cvv: "" })

  const activeSubs = subscriptions?.filter(s => s.isActive) || []
  const dueSubs = activeSubs.filter(s => {
    const days = differenceInDays(new Date(s.nextRenewalDate), new Date())
    return days <= 7
  }).sort((a, b) => new Date(a.nextRenewalDate).getTime() - new Date(b.nextRenewalDate).getTime())

  const totalMonthly = activeSubs.reduce((sum, s) => {
    const p = parseFloat(s.price as any)
    return sum + (s.billingCycle === "yearly" ? p / 12 : s.billingCycle === "weekly" ? p * 4.33 : p)
  }, 0)

  const totalPaymentsThisMonth = payments?.filter(p => {
    const paidDate = new Date(p.paidAt)
    const now = new Date()
    return paidDate.getMonth() === now.getMonth() && paidDate.getFullYear() === now.getFullYear()
  }).reduce((sum, p) => sum + p.amount, 0) || 0

  const openPayment = (sub: any) => {
    setSelectedSub(sub)
    setPaymentStep("select")
    setIsPaymentOpen(true)
  }

  const handlePay = () => {
    setPaymentStep("processing")
    setTimeout(() => {
      makePaymentMutation.mutate({ data: { subscriptionId: selectedSub.id } }, {
        onSuccess: (result) => {
          setPaymentStep("success")
          queryClient.invalidateQueries()
          setTimeout(() => {
            setIsPaymentOpen(false)
            toast({
              title: "Payment Successful! 🎉",
              description: result.message,
            })
          }, 2500)
        },
        onError: () => {
          setPaymentStep("select")
          toast({ title: "Payment Failed", description: "Something went wrong. Please try again.", variant: "destructive" })
        }
      })
    }, 1500)
  }

  const handleAddCard = () => {
    if (newCard.number.length < 4 || !newCard.holder) {
      toast({ title: "Invalid card details", variant: "destructive" })
      return
    }
    const card = {
      id: String(MOCK_CARDS.length + 1),
      last4: newCard.number.slice(-4),
      brand: newCard.number.startsWith("4") ? "Visa" : "Mastercard",
      holder: newCard.holder,
      expiry: newCard.expiry,
      color: "from-emerald-600 to-teal-600"
    }
    MOCK_CARDS.push(card)
    setSelectedCard(card)
    setAddCardOpen(false)
    setNewCard({ number: "", holder: "", expiry: "", cvv: "" })
    toast({ title: "Card Added", description: `Card ending in ${card.last4} added successfully` })
  }

  if (subsLoading || paymentsLoading) return (
    <div className="flex justify-center items-center h-64">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-6 pb-10">
      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Due This Week", value: dueSubs.length, unit: " renewals", color: "text-destructive", icon: "⚠️" },
          { label: "Monthly Budget", value: formatCurrency(totalMonthly), unit: "/mo", color: "text-white", icon: "💳" },
          { label: "Paid This Month", value: formatCurrency(totalPaymentsThisMonth), unit: "", color: "text-accent", icon: "✅" },
          { label: "Total Payments", value: payments?.length || 0, unit: " records", color: "text-primary", icon: "📋" },
        ].map((s, i) => (
          <Card key={i} className="glass-panel">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">{s.icon}</span>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
              <p className={`text-xl font-bold ${s.color}`}>{s.value}<span className="text-xs font-normal text-muted-foreground">{s.unit}</span></p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Payment methods + due subscriptions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Payment Methods */}
          <Card className="glass-panel">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-primary" /> Payment Methods
                  </CardTitle>
                  <CardDescription>Your saved cards for subscriptions</CardDescription>
                </div>
                <Button size="sm" onClick={() => setAddCardOpen(true)}
                  className="bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 rounded-xl text-xs">
                  + Add Card
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 overflow-x-auto pb-2">
                {MOCK_CARDS.map(card => (
                  <div
                    key={card.id}
                    onClick={() => setSelectedCard(card)}
                    className={`relative min-w-[220px] h-36 rounded-2xl p-5 cursor-pointer transition-all duration-300 bg-gradient-to-br ${card.color} ${selectedCard.id === card.id ? "ring-2 ring-white/50 scale-105" : "opacity-80 hover:opacity-100 hover:scale-102"}`}
                  >
                    <div className="absolute top-4 right-4 opacity-60">
                      <CreditCard className="w-8 h-8 text-white" />
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <p className="text-white/70 text-xs mb-0.5">{card.brand}</p>
                      <p className="text-white font-bold tracking-widest text-sm">•••• •••• •••• {card.last4}</p>
                      <div className="flex justify-between items-center mt-2">
                        <p className="text-white/70 text-xs">{card.holder}</p>
                        <p className="text-white/70 text-xs">EXP {card.expiry}</p>
                      </div>
                    </div>
                    {selectedCard.id === card.id && (
                      <div className="absolute top-3 left-3">
                        <BadgeCheck className="w-5 h-5 text-white" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Due Subscriptions */}
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-yellow-400" /> Due for Renewal
              </CardTitle>
              <CardDescription>Subscriptions renewing in the next 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              {dueSubs.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle2 className="w-12 h-12 text-accent/40 mx-auto mb-3" />
                  <p className="text-muted-foreground">All caught up! No renewals due in the next 7 days.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {dueSubs.map(sub => {
                    const daysUntil = differenceInDays(new Date(sub.nextRenewalDate), new Date())
                    return (
                      <motion.div
                        key={sub.id}
                        layout
                        className={`flex items-center justify-between p-4 rounded-xl border transition-all ${daysUntil === 0 ? "bg-destructive/10 border-destructive/20" : daysUntil <= 2 ? "bg-yellow-500/10 border-yellow-500/20" : "bg-white/5 border-white/5 hover:bg-white/10"}`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-sm shadow-lg"
                            style={{ backgroundColor: sub.logoColor }}>
                            {sub.name.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-white">{sub.name}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-muted-foreground capitalize">{sub.category}</span>
                              <span className="text-xs text-muted-foreground">•</span>
                              <span className={`text-xs font-medium ${daysUntil === 0 ? "text-destructive" : daysUntil <= 2 ? "text-yellow-400" : "text-muted-foreground"}`}>
                                {daysUntil === 0 ? "Due Today!" : `In ${daysUntil} day${daysUntil > 1 ? "s" : ""}`}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(sub.nextRenewalDate), "MMM d, yyyy")}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="font-bold text-white text-lg">{formatCurrency(sub.price)}</p>
                            <p className="text-xs text-muted-foreground">/{sub.billingCycle}</p>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => openPayment(sub)}
                            className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-white rounded-xl px-4 shadow-lg shadow-primary/20"
                          >
                            Pay Now
                          </Button>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* All Subscriptions Pay Panel */}
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary" /> All Subscriptions
              </CardTitle>
              <CardDescription>Pay any subscription manually</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {activeSubs.map(sub => {
                  const daysUntil = differenceInDays(new Date(sub.nextRenewalDate), new Date())
                  return (
                    <div key={sub.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-colors group">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white text-sm"
                          style={{ backgroundColor: sub.logoColor }}>
                          {sub.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-white text-sm">{sub.name}</p>
                          <p className="text-xs text-muted-foreground capitalize">{sub.billingCycle} · {sub.category}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-semibold text-white text-sm">{formatCurrency(sub.price)}</p>
                          <p className={`text-xs ${daysUntil <= 3 ? "text-destructive" : "text-muted-foreground"}`}>
                            {daysUntil === 0 ? "Due today" : daysUntil < 0 ? "Overdue" : `${daysUntil}d left`}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openPayment(sub)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 rounded-xl text-xs"
                        >
                          Pay
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Payment History */}
        <div className="space-y-6">
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <History className="w-5 h-5 text-secondary" /> Payment History
              </CardTitle>
              <CardDescription>Recent transactions</CardDescription>
            </CardHeader>
            <CardContent>
              {!payments || payments.length === 0 ? (
                <div className="text-center py-8">
                  <History className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">No payment history yet</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {payments.map(payment => (
                    <div key={payment.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                      <div className="w-9 h-9 rounded-lg flex-shrink-0 flex items-center justify-center font-bold text-white text-xs"
                        style={{ backgroundColor: payment.subscriptionLogoColor || "#7c3aed" }}>
                        {(payment.subscriptionName || "??").substring(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{payment.subscriptionName || "Unknown"}</p>
                        <p className="text-xs text-muted-foreground">{format(new Date(payment.paidAt), "MMM d, h:mm a")}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-white text-sm font-bold">{formatCurrency(payment.amount)}</p>
                        <Badge className={`text-xs mt-0.5 ${payment.status === "success" ? "bg-accent/20 text-accent border-none" : "bg-destructive/20 text-destructive border-none"}`}>
                          {payment.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Spending Summary */}
          <Card className="glass-panel bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-primary" />
                <p className="font-semibold text-white">Spending Summary</p>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Monthly</span>
                  <span className="text-white font-bold">{formatCurrency(totalMonthly)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Yearly Estimate</span>
                  <span className="text-white font-bold">{formatCurrency(totalMonthly * 12)}</span>
                </div>
                <Separator className="bg-white/10" />
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Paid This Month</span>
                  <span className="text-accent font-bold">{formatCurrency(totalPaymentsThisMonth)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Badge */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-start gap-3">
            <Shield className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-white text-sm font-medium">Secure Payments</p>
              <p className="text-muted-foreground text-xs mt-1">All transactions are encrypted and secured. We never store your full card details.</p>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────── PAYMENT DIALOG ─────────────────────────── */}
      <Dialog open={isPaymentOpen} onOpenChange={open => { if (!open && paymentStep !== "processing") { setIsPaymentOpen(false); setPaymentStep("select") } }}>
        <DialogContent className="sm:max-w-[460px] bg-card/95 backdrop-blur-2xl border-white/10 text-white">
          <AnimatePresence mode="wait">
            {paymentStep === "processing" && (
              <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-12 flex flex-col items-center gap-4">
                <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-white font-semibold text-lg">Processing Payment...</p>
                <p className="text-muted-foreground text-sm">Please wait, do not close this window</p>
              </motion.div>
            )}

            {paymentStep === "success" && (
              <motion.div key="success" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="py-12 flex flex-col items-center gap-4 text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: "spring", stiffness: 200 }}>
                  <div className="w-20 h-20 rounded-full bg-accent/20 flex items-center justify-center">
                    <CheckCircle2 className="w-10 h-10 text-accent" />
                  </div>
                </motion.div>
                <div>
                  <p className="text-2xl font-bold text-white">Payment Successful!</p>
                  <p className="text-muted-foreground mt-2">{formatCurrency(parseFloat(selectedSub?.price || "0"))} paid for {selectedSub?.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">via {selectedCard.brand} •••• {selectedCard.last4}</p>
                </div>
                <div className="w-full p-4 rounded-xl bg-accent/10 border border-accent/20">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Amount</span>
                    <span className="text-white font-bold">{formatCurrency(parseFloat(selectedSub?.price || "0"))}</span>
                  </div>
                  <div className="flex justify-between text-sm mt-2">
                    <span className="text-muted-foreground">Status</span>
                    <Badge className="bg-accent/20 text-accent border-none text-xs">Confirmed</Badge>
                  </div>
                </div>
              </motion.div>
            )}

            {(paymentStep === "select" || paymentStep === "confirm") && selectedSub && (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <DialogHeader className="pb-4">
                  <DialogTitle className="text-xl">Pay Subscription</DialogTitle>
                </DialogHeader>

                {/* Subscription summary */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/5 mb-5 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white text-base"
                    style={{ backgroundColor: selectedSub.logoColor }}>
                    {selectedSub.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-white">{selectedSub.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{selectedSub.category} · {selectedSub.billingCycle}</p>
                    <p className="text-xs text-muted-foreground">
                      Renewal: {format(new Date(selectedSub.nextRenewalDate), "MMM d, yyyy")}
                    </p>
                  </div>
                  <p className="text-2xl font-black text-white">{formatCurrency(parseFloat(selectedSub.price))}</p>
                </div>

                {/* Card selector */}
                <div className="mb-5">
                  <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-2">Pay with</p>
                  <div className="space-y-2">
                    {MOCK_CARDS.map(card => (
                      <button
                        key={card.id}
                        onClick={() => setSelectedCard(card)}
                        className={`w-full flex items-center gap-4 p-3 rounded-xl border transition-all text-left ${selectedCard.id === card.id ? "bg-primary/15 border-primary/40" : "bg-white/5 border-white/5 hover:bg-white/10"}`}
                      >
                        <div className={`w-10 h-7 rounded-lg bg-gradient-to-br ${card.color} flex items-center justify-center`}>
                          <CreditCard className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="text-white text-sm font-medium">{card.brand} •••• {card.last4}</p>
                          <p className="text-xs text-muted-foreground">{card.holder} · EXP {card.expiry}</p>
                        </div>
                        {selectedCard.id === card.id && <BadgeCheck className="w-5 h-5 text-primary" />}
                      </button>
                    ))}
                    <button
                      onClick={() => { setAddCardOpen(true); setIsPaymentOpen(false) }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border border-dashed border-white/10 text-muted-foreground hover:text-white hover:border-white/20 transition-colors text-sm"
                    >
                      <CreditCard className="w-4 h-4" />
                      Add a new card
                    </button>
                  </div>
                </div>

                {/* Security notice */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Secured with 256-bit SSL encryption. This is a payment simulation.</span>
                </div>

                <Separator className="bg-white/5 mb-5" />

                {/* Total */}
                <div className="flex justify-between items-center mb-5">
                  <span className="text-muted-foreground">Total Amount</span>
                  <span className="text-2xl font-black text-white">{formatCurrency(parseFloat(selectedSub.price))}</span>
                </div>

                <DialogFooter className="gap-2">
                  <Button variant="ghost" onClick={() => setIsPaymentOpen(false)} className="hover:bg-white/5 text-muted-foreground">Cancel</Button>
                  <Button
                    onClick={handlePay}
                    className="flex-1 h-12 bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-white font-bold rounded-xl shadow-lg shadow-primary/30"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    Pay {formatCurrency(parseFloat(selectedSub.price))}
                  </Button>
                </DialogFooter>
              </motion.div>
            )}
          </AnimatePresence>
        </DialogContent>
      </Dialog>

      {/* ─────────────────────────── ADD CARD DIALOG ─────────────────────────── */}
      <Dialog open={addCardOpen} onOpenChange={setAddCardOpen}>
        <DialogContent className="sm:max-w-[420px] bg-card/95 backdrop-blur-2xl border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Add New Card</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Card Number</label>
              <Input
                placeholder="1234 5678 9012 3456"
                value={newCard.number}
                onChange={e => setNewCard(p => ({ ...p, number: e.target.value.replace(/\D/g, "").slice(0, 16) }))}
                className="bg-white/5 border-white/10 font-mono tracking-widest"
                maxLength={19}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Cardholder Name</label>
              <Input
                placeholder="John Doe"
                value={newCard.holder}
                onChange={e => setNewCard(p => ({ ...p, holder: e.target.value }))}
                className="bg-white/5 border-white/10"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">Expiry Date</label>
                <Input
                  placeholder="MM/YY"
                  value={newCard.expiry}
                  onChange={e => setNewCard(p => ({ ...p, expiry: e.target.value }))}
                  className="bg-white/5 border-white/10 font-mono"
                  maxLength={5}
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">CVV</label>
                <Input
                  placeholder="123"
                  type="password"
                  value={newCard.cvv}
                  onChange={e => setNewCard(p => ({ ...p, cvv: e.target.value.slice(0, 4) }))}
                  className="bg-white/5 border-white/10 font-mono"
                  maxLength={4}
                />
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground p-3 bg-white/5 rounded-xl">
              <Shield className="w-4 h-4 text-accent" />
              <span>Your card details are encrypted and stored securely. This is a demo simulation.</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAddCardOpen(false)} className="text-muted-foreground hover:bg-white/5">Cancel</Button>
            <Button onClick={handleAddCard} className="bg-gradient-to-r from-primary to-secondary text-white">
              Add Card
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
