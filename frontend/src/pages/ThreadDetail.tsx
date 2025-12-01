import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { messagingApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { ArrowLeft, Send, User as UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function ThreadDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [thread, setThread] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [replyContent, setReplyContent] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id) loadThread();
  }, [id]);

  useEffect(() => {
    scrollToBottom();
  }, [thread?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadThread = async () => {
    try {
      const data = await messagingApi.getThread(id!);
      if (data && data.thread) {
        setThread(data.thread);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async () => {
    if (!replyContent.trim()) return;
    setSending(true);
    try {
      const res = await messagingApi.replyThread(id!, replyContent);
      if (res && res.message) {
        setReplyContent("");
        // Optimistically add message or reload
        // Reloading to get full structure is safer for now
        loadThread();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-8 pt-24">
          <div className="h-8 w-32 bg-secondary rounded animate-pulse mb-8" />
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-card animate-pulse rounded-xl border" />
            ))}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <main className="flex-1 container mx-auto px-4 py-8 pt-24 text-center">
          <h2 className="text-xl font-semibold">Thread not found</h2>
          <Link to="/threads">
            <Button variant="link" className="mt-4">Back to Inbox</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const otherParticipant = thread.participants.find((p: any) => p.user.id !== user?.id)?.user;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8 pt-24 flex flex-col max-h-screen">
        <div className="mb-6 flex items-center gap-4">
          <Link to="/threads">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{thread.subject}</h1>
            <p className="text-muted-foreground">
              Conversation with {otherParticipant?.displayName || otherParticipant?.username || 'Unknown'}
            </p>
          </div>
        </div>

        <Card className="flex-1 flex flex-col overflow-hidden mb-6">
          <CardContent className="flex-1 overflow-y-auto p-6 space-y-6">
            {thread.messages.map((msg: any) => {
              const isMe = msg.sender.id === user?.id;
              return (
                <div key={msg.id} className={`flex gap-4 ${isMe ? 'flex-row-reverse' : ''}`}>
                  <Avatar className="h-10 w-10 border">
                    <AvatarImage src={msg.sender.avatarUrl} />
                    <AvatarFallback><UserIcon className="h-4 w-4" /></AvatarFallback>
                  </Avatar>
                  <div className={`flex flex-col max-w-[80%] ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">{msg.sender.displayName || msg.sender.username}</span>
                      <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}</span>
                    </div>
                    <div className={`rounded-lg p-4 text-sm whitespace-pre-wrap ${isMe ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                      {msg.content}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </CardContent>
          <div className="p-4 border-t bg-card">
            <div className="flex gap-4">
              <Textarea 
                placeholder="Write a reply..." 
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                className="min-h-[80px]"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleReply();
                  }
                }}
              />
              <Button className="h-auto px-6" onClick={handleReply} disabled={sending || !replyContent.trim()}>
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
}
