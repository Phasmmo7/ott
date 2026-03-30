import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { MessageSquare, X, Send, Sparkles, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAiChat } from "@workspace/api-client-react"

export function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string}[]>([
    { role: 'ai', content: "Hi! I'm SubSmart AI. I can help you analyze your subscriptions and find ways to save money. Ask me anything!" }
  ])
  const [input, setInput] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  const chatMutation = useAiChat()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = () => {
    if (!input.trim() || chatMutation.isPending) return
    
    const userMsg = input.trim()
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setInput("")

    chatMutation.mutate(
      { data: { message: userMsg } },
      {
        onSuccess: (data) => {
          setMessages(prev => [...prev, { role: 'ai', content: data.response }])
        },
        onError: () => {
          setMessages(prev => [...prev, { role: 'ai', content: "Sorry, I'm having trouble connecting right now." }])
        }
      }
    )
  }

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-8 w-96 max-w-[calc(100vw-2rem)] h-[500px] z-50 glass-panel rounded-2xl flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="h-16 border-b border-white/10 bg-white/5 flex items-center justify-between px-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/20">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-white">SubSmart AI</h3>
                  <p className="text-xs text-primary font-medium">Online</p>
                </div>
              </div>
              <Button size="icon" variant="ghost" className="rounded-full text-muted-foreground hover:text-white" onClick={() => setIsOpen(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`
                    max-w-[85%] rounded-2xl px-4 py-3 text-sm
                    ${msg.role === 'user' 
                      ? 'bg-primary text-white rounded-br-sm' 
                      : 'glass-panel bg-white/5 text-white/90 rounded-bl-sm'}
                  `}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {chatMutation.isPending && (
                <div className="flex justify-start">
                  <div className="glass-panel bg-white/5 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2 text-muted-foreground text-sm">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    Thinking...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t border-white/10 bg-black/20">
              <form 
                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                className="flex items-center gap-2 relative"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about your spending..."
                  className="bg-white/5 border-white/10 h-12 rounded-xl pr-12 focus-visible:ring-primary/50 text-white placeholder:text-muted-foreground"
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  disabled={!input.trim() || chatMutation.isPending}
                  className="absolute right-1 top-1 h-10 w-10 rounded-lg bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-8 right-8 w-14 h-14 bg-gradient-to-tr from-primary to-secondary rounded-full shadow-[0_0_20px_rgba(120,0,255,0.4)] flex items-center justify-center z-50 hover:shadow-[0_0_30px_rgba(120,0,255,0.6)] transition-shadow cursor-pointer"
      >
        {isOpen ? <X className="w-6 h-6 text-white" /> : <MessageSquare className="w-6 h-6 text-white" />}
      </motion.button>
    </>
  )
}
