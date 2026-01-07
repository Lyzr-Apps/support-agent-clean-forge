import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip'
import {
  MessageCircle,
  X,
  Send,
  Minimize2,
  AlertCircle,
  Loader2,
  User,
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import { cn } from '@/lib/utils'

const AGENT_ID = '695e0a1f32e7bb62a51c8175'

interface Message {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
}

interface ChatResponse {
  status: string
  result?: {
    message: string
    timestamp?: string
  }
  message?: string
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex items-end gap-1 py-2">
      <div className="flex gap-1">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  )
}

// Quick reply suggestions
function QuickReplies({ onSelect, hidden }: { onSelect: (text: string) => void; hidden: boolean }) {
  if (hidden) return null

  const suggestions = ['Pricing', 'How it works', 'Contact support', 'FAQ']

  return (
    <div className="flex flex-wrap gap-2 px-4 py-3">
      {suggestions.map((suggestion, idx) => (
        <button
          key={idx}
          onClick={() => onSelect(suggestion)}
          className="px-3 py-1.5 text-sm bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-full transition-colors duration-200 border border-blue-200"
        >
          {suggestion}
        </button>
      ))}
    </div>
  )
}

// Chat message component
function ChatMessage({ message }: { message: Message }) {
  const isUser = message.type === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 animate-fadeIn`}>
      <div className={`flex gap-2 max-w-xs ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {!isUser && (
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
            <MessageCircle className="w-4 h-4 text-white" />
          </div>
        )}
        {isUser && (
          <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4 text-gray-700" />
          </div>
        )}
        <div className="flex flex-col gap-1">
          <div
            className={cn(
              'px-3 py-2 rounded-lg break-words',
              isUser
                ? 'bg-blue-600 text-white rounded-br-none'
                : 'bg-gray-100 text-gray-900 rounded-bl-none'
            )}
          >
            <p className="text-sm">{message.content}</p>
          </div>
          <span className="text-xs text-gray-500 px-1">
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    </div>
  )
}

// Main chat widget
function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'agent',
      content: 'Hello! Welcome to our support team. How can we help you today?',
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unread, setUnread] = useState(0)
  const [hasUserMessaged, setHasUserMessaged] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
      }, 0)
    }
  }, [messages])

  // Reset unread when opened
  useEffect(() => {
    if (isOpen) {
      setUnread(0)
    }
  }, [isOpen])

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return

    setError(null)
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: text,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setHasUserMessaged(true)
    setLoading(true)

    try {
      const result = await callAIAgent(text, AGENT_ID)

      if (result.success && result.response) {
        const chatResponse = result.response as ChatResponse
        const agentMessage = chatResponse.result?.message || chatResponse.message || 'I received your message but could not generate a response.'

        const newMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'agent',
          content: agentMessage,
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, newMessage])
      } else {
        setError(result.error || 'Failed to get response from support team')
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'agent',
          content: 'Sorry, I encountered an error processing your request. Please try again.',
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, errorMessage])
      }
    } catch (err) {
      setError('Network error. Please try again.')
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'agent',
        content: 'Sorry, I encountered a network error. Please try again.',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleQuickReply = (text: string) => {
    handleSendMessage(text)
  }

  return (
    <>
      {/* Floating button */}
      <TooltipProvider>
        <div className="fixed bottom-6 right-6 z-50">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                  'w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 relative',
                  isOpen
                    ? 'bg-red-500 hover:bg-red-600'
                    : 'bg-blue-600 hover:bg-blue-700 animate-pulse'
                )}
              >
                {isOpen ? (
                  <X className="w-6 h-6 text-white" />
                ) : (
                  <>
                    <MessageCircle className="w-6 h-6 text-white" />
                    {unread > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                        {unread > 9 ? '9+' : unread}
                      </span>
                    )}
                  </>
                )}
              </button>
            </TooltipTrigger>
            {!isOpen && <TooltipContent>Chat with us</TooltipContent>}
          </Tooltip>
        </div>
      </TooltipProvider>

      {/* Chat window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 max-w-[calc(100vw-24px)] h-[600px] max-h-[calc(100vh-120px)] bg-white rounded-lg shadow-2xl flex flex-col animate-slideUp z-50">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-t-lg flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Support Team</h3>
                <p className="text-xs text-blue-100 flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  Online
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-blue-500 rounded-full transition-colors"
            >
              <Minimize2 className="w-5 h-5" />
            </button>
          </div>

          {/* Messages area */}
          <ScrollArea className="flex-1 overflow-hidden">
            <div className="p-4 flex flex-col">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              {loading && (
                <div className="flex justify-start mb-4">
                  <div className="flex gap-2">
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                      <MessageCircle className="w-4 h-4 text-white" />
                    </div>
                    <TypingIndicator />
                  </div>
                </div>
              )}
              <div ref={scrollRef} />
            </div>
          </ScrollArea>

          {/* Error message */}
          {error && (
            <div className="mx-4 mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div>
                <p>{error}</p>
                <button
                  onClick={() => setError(null)}
                  className="text-red-600 underline text-xs mt-1 hover:text-red-700"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Quick replies */}
          <QuickReplies onSelect={handleQuickReply} hidden={hasUserMessaged} />

          {/* Input area */}
          <div className="border-t p-3 gap-2 flex">
            <div className="flex-1 relative">
              <Input
                value={input}
                onChange={(e) => {
                  const text = e.target.value
                  if (text.length <= 500) {
                    setInput(text)
                  }
                }}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSendMessage(input)
                  }
                }}
                placeholder="Type your message..."
                disabled={loading}
                className="text-sm pr-10"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                {input.length}/500
              </span>
            </div>
            <Button
              onClick={() => handleSendMessage(input)}
              disabled={!input.trim() || loading}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>

          {/* Footer */}
          <div className="border-t px-4 py-2 text-xs text-gray-500 text-center bg-gray-50">
            Powered by Lyzr AI
          </div>
        </div>
      )}

      {/* Global styles for animations */}
      <style>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }

        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </>
  )
}

// Main home page
export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Hero section */}
      <div className="h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-2xl">
          <div className="mb-6 inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100">
            <MessageCircle className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Customer Support Chat
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Get instant answers to your questions with our AI-powered support agent.
          </p>
          <p className="text-lg text-gray-500 mb-12">
            Click the chat button in the bottom-right corner to get started.
          </p>

          {/* Feature cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            <Card className="p-6 border-blue-200 hover:shadow-lg transition-shadow">
              <div className="text-3xl mb-3">⚡</div>
              <h3 className="font-semibold text-gray-900 mb-2">Instant Responses</h3>
              <p className="text-sm text-gray-600">
                Get answers to your questions immediately with our AI agent.
              </p>
            </Card>
            <Card className="p-6 border-blue-200 hover:shadow-lg transition-shadow">
              <div className="text-3xl mb-3">📚</div>
              <h3 className="font-semibold text-gray-900 mb-2">Knowledge Base</h3>
              <p className="text-sm text-gray-600">
                Our agent has access to comprehensive support documentation.
              </p>
            </Card>
            <Card className="p-6 border-blue-200 hover:shadow-lg transition-shadow">
              <div className="text-3xl mb-3">🔒</div>
              <h3 className="font-semibold text-gray-900 mb-2">Secure & Private</h3>
              <p className="text-sm text-gray-600">
                Your conversations are processed securely with privacy in mind.
              </p>
            </Card>
          </div>
        </div>
      </div>

      {/* Chat widget */}
      <ChatWidget />
    </div>
  )
}
