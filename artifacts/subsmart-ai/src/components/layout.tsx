import { Link, useLocation } from "wouter"
import { SidebarProvider, Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarHeader } from "@/components/ui/sidebar"
import { LayoutDashboard, CreditCard, PieChart, Sparkles, Settings, LogOut, Bell, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useGetMe } from "@workspace/api-client-react"
import { motion } from "framer-motion"
import { AIChatWidget } from "./ai-chat-widget"

const navItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Subscriptions", url: "/subscriptions", icon: CreditCard },
  { title: "Payments", url: "/payments", icon: Wallet },
  { title: "Analytics", url: "/analytics", icon: PieChart },
  { title: "AI Savings", url: "/savings", icon: Sparkles },
  { title: "Settings", url: "/settings", icon: Settings },
]

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation()
  const { data: user } = useGetMe({ query: { retry: false } })

  const handleLogout = () => {
    window.location.href = "/api/auth/logout"
  }

  return (
    <SidebarProvider style={{ "--sidebar-width": "18rem", "--sidebar-width-icon": "4rem" } as React.CSSProperties}>
      <div className="flex min-h-screen w-full bg-background/50 relative overflow-hidden">
        {/* Background glow images */}
        <div className="absolute inset-0 z-0 pointer-events-none opacity-40">
           <img src={`${import.meta.env.BASE_URL}images/bg-glow.png`} alt="" className="w-full h-full object-cover" />
        </div>

        <Sidebar className="z-20 border-r border-white/5 bg-sidebar/80 backdrop-blur-xl">
          <SidebarHeader className="p-6">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/25">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-bold text-xl text-white tracking-tight">SubSmart <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">AI</span></span>
            </Link>
          </SidebarHeader>
          
          <SidebarContent className="px-4 py-2">
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="gap-2">
                  {navItems.map((item) => {
                    const isActive = location === item.url
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild tooltip={item.title}>
                          <Link href={item.url} className={`
                            flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300
                            ${isActive 
                              ? 'bg-primary/10 text-primary font-medium' 
                              : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}
                          `}>
                            <item.icon className={`w-5 h-5 ${isActive ? 'text-primary drop-shadow-[0_0_8px_rgba(120,0,255,0.5)]' : ''}`} />
                            <span>{item.title}</span>
                            {isActive && (
                              <motion.div 
                                layoutId="activeNav" 
                                className="absolute left-0 w-1 h-8 bg-primary rounded-r-full shadow-[0_0_10px_rgba(120,0,255,0.8)]" 
                              />
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <div className="mt-auto p-6">
            <div className="glass-panel p-4 rounded-2xl flex items-center gap-3">
              <Avatar className="w-10 h-10 border border-white/10">
                <AvatarImage src={user?.avatarUrl || undefined} />
                <AvatarFallback className="bg-primary/20 text-primary">{user?.name?.charAt(0) || 'U'}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name || 'User'}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email || 'Premium Plan'}</p>
              </div>
              <Button size="icon" variant="ghost" className="shrink-0 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Sidebar>

        <div className="flex-1 flex flex-col min-w-0 z-10 relative">
          <header className="h-20 flex items-center justify-between px-8 backdrop-blur-md bg-background/30 border-b border-white/5 sticky top-0 z-30">
            <div className="flex items-center gap-4">
              <h2 className="text-lg font-display font-semibold text-white/90">
                {navItems.find(i => i.url === location)?.title || "Dashboard"}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" className="glass-panel border-white/10 rounded-full h-10 px-4 text-sm font-medium hover:bg-white/10">
                Savings Score: <span className="text-accent ml-2 font-bold">{user?.savingsScore || 0}</span>
              </Button>
              <Button size="icon" variant="ghost" className="rounded-full relative glass-panel hover:bg-white/10">
                <Bell className="w-5 h-5 text-muted-foreground" />
                <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full animate-pulse shadow-[0_0_8px_rgba(120,0,255,1)]"></span>
              </Button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-8">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="max-w-6xl mx-auto"
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
      <AIChatWidget />
    </SidebarProvider>
  )
}
