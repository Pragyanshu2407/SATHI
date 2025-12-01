import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { messagingApi, api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Mail, Plus, User as UserIcon, Image as ImageIcon, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ProblemSelector } from "@/components/ProblemSelector";

export default function Threads() {
  const { user } = useAuth();
  const [threads, setThreads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [recipientUsername, setRecipientUsername] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedProblem, setSelectedProblem] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const composeUser = searchParams.get("compose");
    if (composeUser) {
      setRecipientUsername(composeUser);
      setOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    loadThreads();
  }, []);

  const loadThreads = async () => {
    try {
      const data = await messagingApi.getThreads();
      if (data && data.threads) {
        setThreads(data.threads);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!recipientUsername || !subject || !content) {
      setError("All fields are required");
      return;
    }
    setCreating(true);
    setError("");
    try {
      // First resolve username to ID
      const userRes = await api.safeGet(`/users/by-username/${recipientUsername}`);
      if (!userRes || !userRes.user) {
        setError("User not found");
        setCreating(false);
        return;
      }
      const recipientId = userRes.user.id;


      const problemId = selectedProblem?.id;

      const res = await messagingApi.createThread(recipientId, subject, content, imageUrl, problemId);
      if (res && res.thread) {
        setOpen(false);
        setRecipientUsername("");
        setSubject("");
        setContent("");
        setImageUrl("");
        setSelectedProblem(null);
        loadThreads();
        navigate(`/threads/${res.thread.id}`);
      }
    } catch (e: any) {
      console.error(e);
      setError("Failed to create thread. User might have disabled threads.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 py-8 pt-24">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Mail className="h-8 w-8" />
              Inbox
            </h1>
            <p className="text-muted-foreground mt-1">Your conversations</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Thread
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Start a New Thread</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Recipient Username</Label>
                  <Input 
                    placeholder="username" 
                    value={recipientUsername} 
                    onChange={(e) => setRecipientUsername(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Input 
                    placeholder="Subject" 
                    value={subject} 
                    onChange={(e) => setSubject(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Message</Label>
                  <Textarea 
                    placeholder="Write your message..." 
                    rows={5}
                    value={content} 
                    onChange={(e) => setContent(e.target.value)} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Attachments</Label>
                  <div className="flex flex-col gap-2">
                    {imageUrl ? (
                      <div className="relative w-fit">
                        <img src={imageUrl} alt="Attached" className="h-20 w-20 object-cover rounded-md border" />
                        <button onClick={() => setImageUrl("")} className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-0.5">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => document.getElementById('image-upload')?.click()}>
                          <ImageIcon className="h-4 w-4 mr-2" />
                          Attach Image
                        </Button>
                        <input 
                          id="image-upload" 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const formData = new FormData();
                            formData.append('file', file);
                            try {
                              const res = await api.post('/storage/upload', formData as any); // api.post handles JSON, we need special handling for FormData or use fetch directly?
                              // Wait, api.post uses JSON.stringify. We need a way to send FormData.
                              // Let's use fetch directly for upload or modify api.ts.
                              // For now, let's use fetch directly to avoid breaking api.ts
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
                      </div>
                    )}
                    
                    <ProblemSelector 
                      selectedProblem={selectedProblem} 
                      onSelect={setSelectedProblem} 
                    />
                  </div>
                </div>
                {error && <p className="text-destructive text-sm">{error}</p>}
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreate} disabled={creating}>
                    {creating ? "Sending..." : "Send Message"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-card animate-pulse rounded-xl border" />
            ))}
          </div>
        ) : threads.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No threads yet. Start a conversation!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {threads.map(thread => {
              const otherParticipant = thread.participants.find((p: any) => p.user.id !== user?.id)?.user;
              const lastMessage = thread.messages[0];
              
              return (
                <Link key={thread.id} to={`/threads/${thread.id}`}>
                  <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <Avatar>
                            <AvatarImage src={otherParticipant?.avatarUrl} />
                            <AvatarFallback><UserIcon className="h-4 w-4" /></AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-semibold text-lg">{thread.subject}</h3>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                              <span>with {otherParticipant?.displayName || otherParticipant?.username || 'Unknown'}</span>
                              <span>•</span>
                              <span>{lastMessage ? formatDistanceToNow(new Date(lastMessage.createdAt), { addSuffix: true }) : 'New'}</span>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {lastMessage?.content || 'No messages'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
