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
import { ArrowLeft, Send, User as UserIcon, Image as ImageIcon, X, FileText } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ProblemSelector } from "@/components/ProblemSelector";
import { api } from "@/lib/api";

export default function ThreadDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [thread, setThread] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [replyContent, setReplyContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedProblem, setSelectedProblem] = useState<any>(null);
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
      const problemId = selectedProblem?.id;
      const res = await messagingApi.replyThread(id!, replyContent, imageUrl, problemId);
      if (res && res.message) {
        setReplyContent("");
        setImageUrl("");
        setSelectedProblem(null);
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
                      {msg.imageUrl && (
                        <div className="mt-2">
                          <img src={msg.imageUrl} alt="Attachment" className="max-w-[200px] rounded-md border" />
                        </div>
                      )}
                      {msg.problem && (
                        <div className="mt-2 p-3 border rounded-md bg-card flex items-center gap-3 max-w-[300px]">
                          <div className="bg-primary/10 p-2 rounded-full">
                            <FileText className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium text-sm">{msg.problem.title}</div>
                            <div className="text-xs text-muted-foreground">{msg.problem.platform} • {msg.problem.difficulty}</div>
                          </div>
                        </div>
                      )}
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
            
            <div className="mt-4 space-y-2">
              <div className="flex flex-col gap-2">
                 {imageUrl && (
                    <div className="relative w-fit">
                      <img src={imageUrl} alt="Attached" className="h-20 w-20 object-cover rounded-md border" />
                      <button onClick={() => setImageUrl("")} className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5">
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2">
                    {!imageUrl && (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => document.getElementById('reply-image-upload')?.click()}>
                          <ImageIcon className="h-4 w-4 mr-2" />
                          Attach Image
                        </Button>
                        <input 
                          id="reply-image-upload" 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const formData = new FormData();
                            formData.append('file', file);
                            try {
                              const token = localStorage.getItem('token');
                              const uploadRes = await fetch('http://localhost:4000/api/storage/upload', {
                                method: 'POST',
                                headers: { 'Authorization': `Bearer ${token}` },
                                body: formData
                              });
                              const data = await uploadRes.json();
                              if (data.url) setImageUrl(data.url);
                            } catch (e) {
                              console.error(e);
                            }
                          }} 
                        />
                      </>
                    )}
                  </div>
                  
                  <div className="max-w-md">
                    <ProblemSelector 
                      selectedProblem={selectedProblem} 
                      onSelect={setSelectedProblem} 
                    />
                  </div>
              </div>
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
}
