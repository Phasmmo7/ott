import { useGetSpendingAnalytics, useGetAiInsights, useLogSubscriptionUsage } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils"
import { CreditCard, TrendingDown, Sparkles, AlertTriangle, PlayCircle, CheckCircle2, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts"
import { format } from "date-fns"
import { Link } from "wouter"
import { useToast } from "@/hooks/use-toast"

export default function Dashboard() {
  const { data: analytics, isLoading: analyticsLoading } = useGetSpendingAnalytics()
  const { data: insights, isLoading: insightsLoading } = useGetAiInsights()
  const logUsageMutation = useLogSubscriptionUsage()
  const { toast } = useToast()

  const handleLogUsage = (id: number, name: string) => {
    logUsageMutation.mutate({ id }, {
      onSuccess: () => {
        toast({
          title: "Usage logged",
          description: `Logged activity for ${name}.`,
          className: "bg-background border-primary/20 text-white",
        })
      }
    })
  }

  if (analyticsLoading || insightsLoading) {
    return <div className="flex items-center justify-center h-[60vh]"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="glass-panel overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <CreditCard className="w-24 h-24" />
          </div>
          <CardContent className="p-6 relative z-10">
            <p className="text-sm font-medium text-muted-foreground mb-1">Monthly Spend</p>
            <h2 className="text-4xl font-display font-bold text-white mb-2">{formatCurrency(analytics?.totalMonthly || 0)}</h2>
            <div className="flex items-center text-sm text-accent">
              <TrendingDown className="w-4 h-4 mr-1" />
              <span>On track to save $42 this month</span>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel overflow-hidden relative">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Active Subscriptions</p>
                <h2 className="text-4xl font-display font-bold text-white">{analytics?.activeCount || 0}</h2>
              </div>
              <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-white/50" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-4">{analytics?.inactiveCount || 0} inactive subscriptions</p>
          </CardContent>
        </Card>

        <Card className="glass-panel bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
          <CardContent className="p-6 flex flex-col justify-center h-full">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <p className="font-medium text-primary">Optimization Potential</p>
            </div>
            <h2 className="text-3xl font-display font-bold text-white mb-4">
              {formatCurrency(insights?.totalPotentialSavings || 0)} <span className="text-lg text-muted-foreground font-normal">/yr</span>
            </h2>
            <Link href="/savings">
              <Button className="w-full bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
                Review Recommendations
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart Area */}
        <div className="lg:col-span-2 space-y-8">
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="text-lg text-white">Spending Trend</CardTitle>
              <CardDescription>Your subscription costs over the last 6 months</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.monthlyHistory || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Area type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-accent/20 bg-accent/5">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-accent" />
                <CardTitle className="text-lg text-white">AI Insights</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {insights?.insights.slice(0, 3).map((insight) => (
                  <div key={insight.id} className="flex gap-4 p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
                    <div className="mt-1">
                      {insight.type === 'warning' ? <AlertTriangle className="w-5 h-5 text-destructive" /> :
                       insight.type === 'recommendation' ? <Sparkles className="w-5 h-5 text-primary" /> :
                       <CheckCircle2 className="w-5 h-5 text-accent" />}
                    </div>
                    <div>
                      <h4 className="font-medium text-white text-sm mb-1">{insight.title}</h4>
                      <p className="text-sm text-muted-foreground">{insight.message}</p>
                      {insight.savingsAmount && (
                        <p className="text-xs font-bold text-accent mt-2">Potential savings: {formatCurrency(insight.savingsAmount)}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Widgets */}
        <div className="space-y-8">
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="text-lg text-white">Upcoming Renewals</CardTitle>
              <CardDescription>Next 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analytics?.upcomingRenewals?.slice(0,5).map(sub => {
                  const daysUntil = Math.ceil((new Date(sub.nextRenewalDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
                  return (
                  <div key={sub.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-colors group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white shadow-inner" style={{ backgroundColor: sub.logoColor }}>
                        {sub.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-sm text-white">{sub.name}</p>
                        <p className={`text-xs ${daysUntil <= 3 ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                          {daysUntil === 0 ? 'Today' : `In ${daysUntil} days`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-sm text-white">{formatCurrency(sub.price)}</p>
                      <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleLogUsage(sub.id, sub.name)} title="Log usage today">
                        <PlayCircle className="w-4 h-4 text-muted-foreground hover:text-primary" />
                      </Button>
                    </div>
                  </div>
                )})}
              </div>
              <Button variant="ghost" className="w-full mt-4 text-sm text-muted-foreground hover:text-white" asChild>
                <Link href="/subscriptions">View All <ArrowRight className="w-4 h-4 ml-2" /></Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="text-lg text-white">Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analytics?.categoryBreakdown?.map(cat => (
                  <div key={cat.category}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground capitalize">{cat.category}</span>
                      <span className="text-white font-medium">{formatCurrency(cat.amount)}</span>
                    </div>
                    <Progress value={cat.percentage} className="h-2 bg-white/5" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
