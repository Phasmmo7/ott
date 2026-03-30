import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sparkles, ArrowRight, Brain, Shield, BarChart3 } from "lucide-react"
import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

export default function Login() {
  const [name, setName] = useState("")
  const [loading, setLoading] = useState(false)
  const queryClient = useQueryClient()

  const handleDemoLogin = async () => {
    const username = name.trim() || "User"
    setLoading(true)
    try {
      const res = await fetch("/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
        credentials: "include",
      })
      if (res.ok) {
        await queryClient.invalidateQueries()
        window.location.href = "/"
      }
    } catch {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex bg-background relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] mix-blend-screen pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-secondary/20 rounded-full blur-[150px] mix-blend-screen pointer-events-none" />
      
      <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 lg:px-24 z-10">
        <div className="max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center shadow-[0_0_20px_rgba(120,0,255,0.5)]">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">SubSmart <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">AI</span></h1>
          </div>
          
          <h2 className="text-4xl font-bold text-white mb-4 leading-tight">
            Take control of your <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-secondary to-accent">recurring spending.</span>
          </h2>
          
          <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
            AI-powered insights to optimize your subscriptions, track usage, and save money every month. 
          </p>

          <div className="space-y-3 mb-6">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Brain className="w-3 h-3 text-primary" />
              </div>
              AI detects wasted subscriptions automatically
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <div className="w-5 h-5 rounded-full bg-secondary/20 flex items-center justify-center flex-shrink-0">
                <BarChart3 className="w-3 h-3 text-secondary" />
              </div>
              Real-time spending analytics and forecasts
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <div className="w-5 h-5 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                <Shield className="w-3 h-3 text-accent" />
              </div>
              Smart savings score to track optimization
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="Enter your name (optional)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleDemoLogin()}
                className="h-12 bg-card/60 border-border/50 text-white placeholder:text-muted-foreground rounded-xl focus:ring-primary"
              />
              <Button 
                onClick={handleDemoLogin}
                disabled={loading}
                className="h-12 px-6 font-semibold rounded-xl bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-all duration-200 group whitespace-nowrap"
              >
                {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (
                  <>Get Started <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" /></>
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center">No account needed — start tracking immediately</p>
          </div>
        </div>
      </div>
      
      <div className="hidden lg:flex flex-1 items-center justify-center p-12 z-10 relative">
        <div className="w-full max-w-lg aspect-square rounded-[2rem] bg-card/30 backdrop-blur-xl border border-white/10 p-8 shadow-2xl shadow-primary/10 relative overflow-hidden flex flex-col justify-between">
           <div className="absolute -right-20 -top-20 w-64 h-64 bg-primary/30 rounded-full blur-[80px]" />
           <div className="absolute -left-10 -bottom-10 w-48 h-48 bg-secondary/20 rounded-full blur-[60px]" />
           
           <div className="space-y-3 relative z-10">
             <div className="h-20 bg-white/5 rounded-xl border border-white/5 p-4 flex items-center gap-4">
               <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center text-lg font-bold text-red-400">N</div>
               <div className="flex-1">
                 <div className="text-white font-medium">Netflix</div>
                 <div className="text-muted-foreground text-xs">Monthly · Streaming</div>
               </div>
               <div className="text-right">
                 <div className="text-white font-bold">₹649</div>
                 <div className="text-xs text-destructive bg-destructive/10 px-2 py-0.5 rounded-full">Unused 12d</div>
               </div>
             </div>
             <div className="h-20 bg-white/5 rounded-xl border border-white/5 p-4 flex items-center gap-4">
               <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center text-lg font-bold text-green-400">S</div>
               <div className="flex-1">
                 <div className="text-white font-medium">Spotify</div>
                 <div className="text-muted-foreground text-xs">Monthly · Music</div>
               </div>
               <div className="text-right">
                 <div className="text-white font-bold">₹119</div>
                 <div className="text-xs text-accent bg-accent/10 px-2 py-0.5 rounded-full">Active</div>
               </div>
             </div>
             <div className="h-20 bg-white/5 rounded-xl border border-white/5 p-4 flex items-center gap-4">
               <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center text-lg font-bold text-blue-400">P</div>
               <div className="flex-1">
                 <div className="text-white font-medium">Prime Video</div>
                 <div className="text-muted-foreground text-xs">Yearly · Streaming</div>
               </div>
               <div className="text-right">
                 <div className="text-white font-bold">₹299</div>
                 <div className="text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">Renews Jan</div>
               </div>
             </div>
           </div>
           
           <div className="mt-4 p-5 bg-gradient-to-r from-primary/20 to-secondary/10 rounded-xl border border-primary/20 relative z-10">
             <div className="flex items-center gap-2 text-primary font-medium mb-2">
               <Sparkles className="w-4 h-4" />
               AI Insight
             </div>
             <p className="text-white/80 text-sm">You haven't used Netflix in 12 days. Canceling could save you ₹649/month.</p>
             <div className="mt-3 flex items-center justify-between">
               <span className="text-xs text-muted-foreground">Savings Score</span>
               <div className="flex items-center gap-2">
                 <div className="h-2 w-24 bg-white/10 rounded-full overflow-hidden">
                   <div className="h-full w-[72%] bg-gradient-to-r from-primary to-secondary rounded-full" />
                 </div>
                 <span className="text-white text-xs font-bold">72</span>
               </div>
             </div>
           </div>
        </div>
      </div>
    </div>
  )
}
