import { useState } from "react"
import { useListSubscriptions, useDeleteSubscription, useUpdateSubscription, useCreateSubscription } from "@workspace/api-client-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Search, MoreVertical, Trash2, Edit2, PlayCircle, AlertCircle, RefreshCw } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { formatCurrency } from "@/lib/utils"
import { format } from "date-fns"
import { useToast } from "@/hooks/use-toast"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  price: z.coerce.number().positive("Price must be positive"),
  billingCycle: z.enum(["monthly", "yearly", "weekly"]),
  startDate: z.string().min(1, "Start date is required"),
  autoRenew: z.boolean(),
  category: z.enum(["streaming", "music", "productivity", "gaming", "fitness", "news", "other"]),
  logoColor: z.string().min(4, "Color is required"),
})

export default function Subscriptions() {
  const { data: subscriptions, isLoading } = useListSubscriptions()
  const deleteMutation = useDeleteSubscription()
  const updateMutation = useUpdateSubscription()
  const createMutation = useCreateSubscription()
  const { toast } = useToast()
  
  const [search, setSearch] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "", price: 10, billingCycle: "monthly", startDate: new Date().toISOString().split('T')[0],
      autoRenew: true, category: "streaming", logoColor: "#7800FF"
    }
  })

  const filteredSubs = subscriptions?.filter(s => s.name.toLowerCase().includes(search.toLowerCase())) || []

  const handleDelete = (id: number) => {
    if(confirm("Are you sure you want to delete this subscription?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Deleted", description: "Subscription removed successfully" })
        }
      })
    }
  }

  const handleToggleActive = (sub: any) => {
    updateMutation.mutate({ id: sub.id, data: { isActive: !sub.isActive } }, {
      onSuccess: () => toast({ title: "Updated", description: `Subscription ${!sub.isActive ? 'activated' : 'paused'}` })
    })
  }

  const openEdit = (sub: any) => {
    setEditingId(sub.id)
    form.reset({
      name: sub.name, price: sub.price, billingCycle: sub.billingCycle, 
      startDate: sub.startDate, autoRenew: sub.autoRenew, category: sub.category, logoColor: sub.logoColor
    })
    setIsDialogOpen(true)
  }

  const openCreate = () => {
    setEditingId(null)
    form.reset({ name: "", price: 0, billingCycle: "monthly", startDate: new Date().toISOString().split('T')[0], autoRenew: true, category: "streaming", logoColor: "#7800FF" })
    setIsDialogOpen(true)
  }

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: values }, {
        onSuccess: () => {
          setIsDialogOpen(false)
          toast({ title: "Updated", description: "Subscription saved." })
        }
      })
    } else {
      createMutation.mutate({ data: values }, {
        onSuccess: () => {
          setIsDialogOpen(false)
          toast({ title: "Created", description: "New subscription added." })
        }
      })
    }
  }

  if (isLoading) return <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search subscriptions..." 
            value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 bg-white/5 border-white/10 text-white rounded-xl focus-visible:ring-primary/50"
          />
        </div>
        <Button onClick={openCreate} className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20 rounded-xl px-6">
          <Plus className="w-4 h-4 mr-2" /> Add Subscription
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredSubs.map(sub => (
          <Card key={sub.id} className={`glass-panel overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-${sub.logoColor}/10 border-t-4`} style={{ borderTopColor: sub.logoColor }}>
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white shadow-lg text-lg" style={{ backgroundColor: sub.logoColor }}>
                    {sub.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-white">{sub.name}</h3>
                    <p className="text-sm text-muted-foreground capitalize">{sub.category}</p>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-white rounded-full">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 bg-card border-white/10 text-white">
                    <DropdownMenuItem onClick={() => openEdit(sub)}><Edit2 className="w-4 h-4 mr-2"/> Edit</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleToggleActive(sub)}>
                      {sub.isActive ? <><AlertCircle className="w-4 h-4 mr-2"/> Pause</> : <><PlayCircle className="w-4 h-4 mr-2"/> Activate</>}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-white/10" />
                    <DropdownMenuItem onClick={() => handleDelete(sub.id)} className="text-destructive focus:text-destructive focus:bg-destructive/10"><Trash2 className="w-4 h-4 mr-2"/> Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="mt-6 flex justify-between items-end">
                <div>
                  <p className="text-2xl font-bold text-white">{formatCurrency(sub.price)}<span className="text-sm font-normal text-muted-foreground">/{sub.billingCycle === 'monthly' ? 'mo' : sub.billingCycle === 'yearly' ? 'yr' : 'wk'}</span></p>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" /> Renews {format(new Date(sub.nextRenewalDate), 'MMM d, yyyy')}
                  </p>
                </div>
                <div className="flex flex-col gap-2 items-end">
                  {!sub.isActive && <Badge variant="outline" className="border-muted-foreground text-muted-foreground">Paused</Badge>}
                  {sub.isWasted && <Badge variant="destructive" className="bg-destructive/20 text-destructive border-none shadow-none">Unused &gt; 7d</Badge>}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {filteredSubs.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground glass-panel rounded-2xl border-dashed">
            <CreditCard className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No subscriptions found.</p>
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px] glass-panel border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Subscription' : 'Add Subscription'}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Service Name</FormLabel>
                    <FormControl><Input {...field} className="bg-white/5 border-white/10 focus-visible:ring-primary" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="price" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price</FormLabel>
                    <FormControl><Input type="number" step="0.01" {...field} className="bg-white/5 border-white/10 focus-visible:ring-primary" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="billingCycle" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Billing Cycle</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-white/5 border-white/10 focus-visible:ring-primary"><SelectValue placeholder="Select cycle" /></SelectTrigger>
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
                <FormField control={form.control} name="startDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl><Input type="date" {...field} className="bg-white/5 border-white/10 focus-visible:ring-primary [color-scheme:dark]" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="category" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-white/5 border-white/10 focus-visible:ring-primary"><SelectValue placeholder="Select category" /></SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-white/10 text-white">
                        <SelectItem value="streaming">Streaming</SelectItem>
                        <SelectItem value="music">Music</SelectItem>
                        <SelectItem value="productivity">Productivity</SelectItem>
                        <SelectItem value="gaming">Gaming</SelectItem>
                        <SelectItem value="fitness">Fitness</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="logoColor" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Brand Color</FormLabel>
                    <FormControl>
                      <div className="flex gap-2">
                        <Input type="color" {...field} className="w-12 h-10 p-1 bg-white/5 border-white/10 rounded cursor-pointer" />
                        <Input type="text" {...field} className="flex-1 bg-white/5 border-white/10 focus-visible:ring-primary uppercase font-mono" />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="ghost" onClick={() => setIsDialogOpen(false)} className="hover:bg-white/5 text-white">Cancel</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} className="bg-primary hover:bg-primary/90 text-white">
                  {editingId ? 'Save Changes' : 'Create Subscription'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
