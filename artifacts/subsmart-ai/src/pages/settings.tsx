import { useGetMe } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export default function Settings() {
  const { data: user } = useGetMe()

  return (
    <div className="max-w-3xl space-y-6">
      <Card className="glass-panel">
        <CardHeader>
          <CardTitle className="text-white">Profile</CardTitle>
          <CardDescription>Manage your personal information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-6">
            <Avatar className="w-24 h-24 border-2 border-primary/20">
              <AvatarImage src={user?.avatarUrl || undefined} />
              <AvatarFallback className="text-2xl bg-primary/20 text-primary">{user?.name?.charAt(0)}</AvatarFallback>
            </Avatar>
            <Button variant="outline" className="glass-panel border-white/10 hover:bg-white/10">Change Avatar</Button>
          </div>
          
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label className="text-muted-foreground">Full Name</Label>
              <Input defaultValue={user?.name} className="bg-white/5 border-white/10 text-white max-w-md" />
            </div>
            <div className="grid gap-2">
              <Label className="text-muted-foreground">Email</Label>
              <Input defaultValue={user?.email} disabled className="bg-white/5 border-white/10 text-muted-foreground max-w-md opacity-50 cursor-not-allowed" />
            </div>
          </div>
          <Button className="bg-primary hover:bg-primary/90 text-white">Save Changes</Button>
        </CardContent>
      </Card>

      <Card className="glass-panel border-destructive/20">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>Irreversible actions related to your account</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" className="bg-destructive/20 hover:bg-destructive text-destructive hover:text-white border border-destructive/50 transition-colors">
            Delete Account Data
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
