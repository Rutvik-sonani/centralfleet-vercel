"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  MessageCircle, 
  X, 
  Send, 
  Bot, 
  User,
  Minimize2,
  Maximize2
} from "lucide-react"

interface Message {
  id: string
  content: string
  sender: 'user' | 'bot'
  timestamp: Date
}

interface ChatbotProps {
  quoteId?: string
  isOpen: boolean
  onToggle: () => void
}

export default function Chatbot({ quoteId, isOpen, onToggle }: ChatbotProps) {
  // Detect current page context
  const getCurrentPageContext = () => {
    if (typeof window === 'undefined') return 'dashboard'
    const path = window.location.pathname
    
    if (path.includes('/quotes/')) return 'quote-details'
    if (path.includes('/quotes')) return 'quotes'
    if (path.includes('/orders')) return 'orders'
    if (path.includes('/invoices')) return 'invoices'
    if (path.includes('/dashboard')) return 'dashboard'
    return 'general'
  }

  const getWelcomeMessage = () => {
    const context = getCurrentPageContext()
    const messages = {
      'quote-details': "Hi! I'm here to help you with your quote. Feel free to ask me any questions about shipping, pricing, or timeline!",
      'quotes': "Hello! I can help you with questions about quotes, pricing, and getting estimates for vehicle transport.",
      'orders': "Hi there! I can assist you with order tracking, delivery updates, and logistics questions.",
      'invoices': "Hello! I can help you with billing questions, payment methods, and invoice details.",
      'dashboard': "Hi! I'm your Central Fleet assistant. I can help with quotes, orders, invoices, or any transport questions you have.",
      'general': "Hello! I'm here to help with any questions about Central Fleet's vehicle transport services."
    }
    return messages[context] || messages.general
  }

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      content: getWelcomeMessage(),
      sender: "bot",
      timestamp: new Date()
    }
  ])
  const [inputValue, setInputValue] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const getQuickSuggestions = () => {
    const context = getCurrentPageContext()
    const suggestions = {
      'quote-details': [
        "What's included in the pricing?",
        "How long will delivery take?",
        "Is my vehicle insured during transport?",
        "Can I track my shipment?"
      ],
      'quotes': [
        "How do I get a quote?",
        "What factors affect pricing?",
        "How quickly can I get a quote?",
        "What information do you need?"
      ],
      'orders': [
        "How can I track my order?",
        "What's the delivery status?",
        "Can I modify my order?",
        "When will pickup happen?"
      ],
      'invoices': [
        "What payment methods do you accept?",
        "When is payment due?",
        "Can I get a payment plan?",
        "How do I download my invoice?"
      ],
      'dashboard': [
        "How do I create a quote?",
        "What services do you offer?",
        "How does vehicle transport work?",
        "What are your delivery areas?"
      ],
      'general': [
        "What services do you offer?",
        "How does pricing work?",
        "What areas do you serve?",
        "How do I get started?"
      ]
    }
    return suggestions[context] || suggestions.general
  }

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Fake auto-reply system - replace with AI integration later
  const generateAutoReply = (userMessage: string): string => {
    const message = userMessage.toLowerCase()
    const context = getCurrentPageContext()
    
    // Quote-specific responses
    if (message.includes("price") || message.includes("cost") || message.includes("pricing")) {
      return "The pricing for your quote includes vehicle transport, insurance coverage, and door-to-door delivery. Final pricing depends on vehicle type, distance, and timeline. Would you like me to explain any specific pricing components?"
    }
    
    if (message.includes("timeline") || message.includes("time") || message.includes("delivery") || message.includes("when")) {
      return "Typical delivery timeframes are 1-7 days for local routes and 7-14 days for cross-country transport. Weather and route conditions may affect timing. Your quote includes estimated delivery dates. Do you need more specific timing information?"
    }
    
    if (message.includes("insurance") || message.includes("coverage") || message.includes("damage")) {
      return "All vehicles are fully insured during transport with comprehensive coverage up to $100,000. We also conduct thorough inspections before and after transport. Your vehicle's safety is our top priority!"
    }
    
    if (message.includes("pickup") || message.includes("location")) {
      return "We offer convenient pickup and delivery options. Our drivers will coordinate with you to schedule the most convenient time. We provide door-to-door service whenever possible. Need help with pickup logistics?"
    }
    
    if (message.includes("cancel") || message.includes("change") || message.includes("modify")) {
      return "You can modify or cancel your quote up to 24 hours before scheduled pickup. Changes to pickup/delivery locations or dates may affect pricing. Would you like assistance with making changes?"
    }
    
    if (message.includes("payment") || message.includes("deposit") || message.includes("pay")) {
      return "We accept various payment methods including credit cards, bank transfers, and certified checks. A deposit is typically required to secure your booking, with the balance due upon delivery. Need payment assistance?"
    }
    
    if (message.includes("track") || message.includes("status") || message.includes("update")) {
      return "Once your vehicle is in transit, you'll receive regular updates via SMS and email. You can also track your shipment through our customer portal. Would you like me to explain our tracking system?"
    }
    
    if (message.includes("hello") || message.includes("hi") || message.includes("hey")) {
      return "Hello! I'm happy to help you with any questions about your vehicle transport quote. What would you like to know?"
    }
    
    if (message.includes("thank") || message.includes("thanks")) {
      return "You're very welcome! I'm here whenever you need assistance with your quote or transport questions. Is there anything else I can help you with?"
    }

    if (message.includes("contact") || message.includes("phone") || message.includes("call")) {
      return "You can reach our customer service team at (555) 123-4567 or email us at support@centralfleet.com. We're available 24/7 to assist you. Would you prefer to speak with a human agent?"
    }

    if (message.includes("human") || message.includes("agent") || message.includes("representative")) {
      return "I'd be happy to connect you with a human agent! Please click the 'Contact Support' button above or call (555) 123-4567. Our team can provide personalized assistance with your quote."
    }

    if (message.includes("enclosed") || message.includes("open") || message.includes("transport type")) {
      return "We offer both open and enclosed transport options. Open transport is more economical and suitable for most vehicles. Enclosed transport provides additional protection for luxury, classic, or high-value vehicles. Which option interests you?"
    }

    // Context-specific responses
    if (context === 'orders' && (message.includes("where") || message.includes("status") || message.includes("location"))) {
      return "I can help you track your order! You should have received tracking information via email and SMS. You can also check your order status in the Orders section of your dashboard. Would you like me to explain how to use the tracking system?"
    }

    if (context === 'invoices' && (message.includes("pay") || message.includes("due") || message.includes("balance"))) {
      return "For invoice payments, we accept credit cards, bank transfers, and certified checks. Payment terms are typically net 30 days from invoice date. You can view payment details and make payments through your dashboard. Need help with a specific payment?"
    }

    if (context === 'quotes' && (message.includes("new") || message.includes("create") || message.includes("request"))) {
      return "Creating a new quote is easy! Click the 'Request Quote' button and provide your pickup/delivery locations, vehicle details, and preferred dates. We'll get back to you with a competitive quote within 24 hours. Ready to get started?"
    }

    // Default responses for unrecognized queries
    const defaultResponses = [
      "That's a great question! For detailed information about that topic, I'd recommend speaking with one of our transport specialists. Would you like me to connect you with an agent?",
      "I understand your concern. Our team is experienced in handling all types of vehicle transport needs. Can you provide more details so I can give you a more specific answer?",
      "Thanks for asking! While I can help with general questions, our customer service team can provide more detailed assistance. Would you like their contact information?",
      "That's an important consideration for vehicle transport. Let me help you understand your options. Could you clarify what specific aspect you're most concerned about?"
    ]
    
    return defaultResponses[Math.floor(Math.random() * defaultResponses.length)]
  }

  const handleSendMessage = async (messageContent?: string) => {
    const content = messageContent || inputValue.trim()
    if (!content) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: content,
      sender: "user",
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue("")
    setIsTyping(true)
    setShowSuggestions(false)

    // Simulate typing delay for more realistic experience
    setTimeout(() => {
      const botReply: Message = {
        id: (Date.now() + 1).toString(),
        content: generateAutoReply(content),
        sender: "bot",
        timestamp: new Date()
      }
      
      setMessages(prev => [...prev, botReply])
      setIsTyping(false)
    }, 1000 + Math.random() * 2000) // Random delay between 1-3 seconds
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    })
  }

  if (!isOpen) {
    return (
      <Button
        onClick={onToggle}
        className="fixed bottom-6 right-6 rounded-full w-14 h-14 bg-blue-600 hover:bg-blue-700 shadow-lg z-50"
        title="Open Chat Support"
      >
        <MessageCircle className="h-6 w-6 text-white" />
      </Button>
    )
  }

  return (
    <div 
      className={`fixed bottom-6 right-6 bg-white rounded-lg shadow-2xl border z-50 transition-all duration-300 ${
        isMinimized ? 'w-80 h-16' : 'w-80 h-96'
      }`}
    >
      {/* Chat Header */}
      <div className="bg-blue-600 text-white p-4 rounded-t-lg flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Bot className="h-5 w-5" />
          <div>
            <h3 className="font-medium text-sm">Central Fleet Support</h3>
            <p className="text-xs opacity-90">
              {quoteId ? `Quote ${quoteId}` : 
               getCurrentPageContext() === 'quote-details' ? 'Quote Support • Online now' :
               getCurrentPageContext() === 'general' ? 'Online now' :
               `${getCurrentPageContext().charAt(0).toUpperCase() + getCurrentPageContext().slice(1)} Support • Online now`}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsMinimized(!isMinimized)}
            className="text-white hover:bg-blue-700 p-1 h-8 w-8"
          >
            {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className="text-white hover:bg-blue-700 p-1 h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Messages Area */}
          <div className="h-64 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${
                    message.sender === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border shadow-sm'
                  }`}
                >
                  <div className="flex items-start space-x-2">
                    {message.sender === 'bot' && (
                      <Bot className="h-4 w-4 mt-0.5 text-blue-600 flex-shrink-0" />
                    )}
                    {message.sender === 'user' && (
                      <User className="h-4 w-4 mt-0.5 text-white flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <p className="text-sm leading-relaxed">{message.content}</p>
                      <p 
                        className={`text-xs mt-1 ${
                          message.sender === 'user' ? 'text-blue-100' : 'text-gray-500'
                        }`}
                      >
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white border shadow-sm rounded-lg p-3 max-w-[80%]">
                  <div className="flex items-center space-x-2">
                    <Bot className="h-4 w-4 text-blue-600" />
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          {showSuggestions && (
            <div className="px-4 py-2 border-t bg-gray-50">
              <p className="text-xs text-gray-600 mb-2">Quick questions:</p>
              <div className="flex flex-wrap gap-1">
                {getQuickSuggestions().map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSendMessage(suggestion)}
                    className="text-xs bg-white border border-gray-200 rounded-full px-3 py-1 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="p-4 border-t bg-white rounded-b-lg">
            <div className="flex space-x-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                className="flex-1 text-sm"
                disabled={isTyping}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isTyping}
                className="bg-blue-600 hover:bg-blue-700 px-3"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Press Enter to send • Powered by Central Fleet AI
            </p>
          </div>
        </>
      )}
    </div>
  )
}