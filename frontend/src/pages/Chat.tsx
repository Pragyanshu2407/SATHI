import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { messagingApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Send, User as UserIcon, MessageSquare } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export default function Chat() {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chats, setChats] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);

  // Load chat list
  useEffect(() => {
    loadChats();
    const interval = setInterval(loadChats, 10000); // Poll list every 10s
    return () => clearInterval(interval);
  }, []);

  // Load active chat if userId is present
  useEffect(() => {
    if (userId) {
      loadActiveChat(userId);
      const interval = setInterval(() => loadActiveChat(userId), 3000); // Poll active chat every 3s
      return () => clearInterval(interval);
    } else {
      setActiveChat(null);
    }
  }, [userId]);

  useEffect(() => {
    scrollToBottom();
  }, [activeChat?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadChats = async () => {
    try {
      const data = await messagingApi.getChats();
      if (data && data.chats) {
        setChats(data.chats);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadActiveChat = async (targetId: string) => {
    try {
      const data = await messagingApi.getChatWithUser(targetId);
      if (data && data.chat) {
        setActiveChat(data.chat);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSend = async () => {
    if (!message.trim() || !activeChat) return;
    setSending(true);
    try {
      const res = await messagingApi.sendMessage(activeChat.id, message);
      if (res && res.message) {
        setMessage("");
        // Optimistically update or just wait for poll
        // Let's append manually for instant feedback
        setActiveChat((prev: any) => ({
          ...prev,
          messages: [...prev.messages, { ...res.message, sender: user }]
        }));
        loadChats(); // Refresh list to update preview
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      <Navbar />
      <div className="flex-1 flex pt-16 overflow-hidden">
        {/* Sidebar */}
        <div className="w-80 border-r bg-card flex flex-col hidden md:flex">
          <div className="p-4 border-b font-semibold text-lg flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Messages
          </div>
          <div className="flex-1 overflow-y-auto">
            {chats.length === 0 && !loading && (
              <div className="p-4 text-center text-muted-foreground text-sm">
                No conversations yet.
              </div>
            )}
            {chats.map(chat => {
              const other = chat.participants.find((p: any) => p.user.id !== user?.id)?.user;
              const isActive = other?.id === userId;
              const lastMsg = chat.messages[0];
              
              return (
                <div 
                  key={chat.id}
                  onClick={() => navigate(`/chats/${other?.id}`)}
                  className={cn(
                    "p-4 border-b cursor-pointer hover:bg-accent/50 transition-colors flex gap-3 items-start",
                    isActive && "bg-accent"
                  )}
                >
                  <Avatar>
                    <AvatarImage src={other?.avatarUrl} />
                    <AvatarFallback><UserIcon className="h-4 w-4" /></AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline">
                      <span className="font-medium truncate">{other?.displayName || other?.username}</span>
                      {lastMsg && (
                        <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                          {formatDistanceToNow(new Date(lastMsg.createdAt), { addSuffix: false })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {lastMsg?.content || 'No messages'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-background">
          {userId ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b flex items-center gap-3 bg-card/50 backdrop-blur">
                {activeChat && (
                  <>
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={activeChat.participants.find((p: any) => p.user.id !== user?.id)?.user.avatarUrl} />
                      <AvatarFallback><UserIcon className="h-4 w-4" /></AvatarFallback>
                    </Avatar>
                    <span className="font-semibold">
                      {activeChat.participants.find((p: any) => p.user.id !== user?.id)?.user.displayName || 'Loading...'}
                    </span>
                  </>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {activeChat?.messages.map((msg: any) => {
                  const isMe = msg.senderId === user?.id; // Note: API returns sender object, but create returns senderId in root sometimes, check structure
                  // Actually getChatWithUser returns messages with sender object.
                  // But optimistic update might differ.
                  // Let's use sender.id if available, else senderId
                  const senderId = msg.sender?.id || msg.senderId;
                  const isMyMsg = senderId === user?.id;

                  return (
                    <div key={msg.id} className={`flex gap-2 ${isMyMsg ? 'justify-end' : 'justify-start'}`}>
                      {!isMyMsg && (
                        <Avatar className="h-8 w-8 mt-1">
                          <AvatarImage src={msg.sender?.avatarUrl} />
                          <AvatarFallback><UserIcon className="h-3 w-3" /></AvatarFallback>
                        </Avatar>
                      )}
                      <div className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm ${
                        isMyMsg 
                          ? 'bg-primary text-primary-foreground rounded-tr-none' 
                          : 'bg-muted rounded-tl-none'
                      }`}>
                        {msg.content}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t bg-card">
                <form 
                  onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                  className="flex gap-2"
                >
                  <Input 
                    placeholder="Type a message..." 
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="flex-1"
                  />
                  <Button type="submit" size="icon" disabled={sending || !message.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground flex-col gap-4">
              <MessageSquare className="h-16 w-16 opacity-20" />
              <p>Select a conversation to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
