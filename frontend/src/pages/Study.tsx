import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { BookOpen, Users, Plus, Lock, Globe, Bookmark, Sparkles, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

type Overview = { solvedCount: number, topTags: { tag: string, count: number }[] }
type Sheet = {
  id: string;
  title: string;
  description: string;
  isPublic: boolean;
  type: string;
  progress: number;
  completedCount: number;
  totalCount: number;
  followersCount: number;
  isFollowing: boolean;
  author: { displayName: string }
}
type Suggestion = {
  id: string;
  title: string;
  url: string;
  difficulty: string;
  platform: string;
}

const Study = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  
  const [overview, setOverview] = useState<Overview>({ solvedCount: 0, topTags: [] })
  const [sheets, setSheets] = useState<Sheet[]>([])
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)
  
  // Create Sheet State
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [newSheet, setNewSheet] = useState({ title: '', description: '', isPublic: false })

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch Codeforces stats
        const handle = user?.profile?.codeforces
        if (handle) {
          api.safeGet(`/integrations/codeforces/${encodeURIComponent(handle)}`).then((data) => {
            const solved = data?.solvedProblems || []
            const tagCounts: Record<string, number> = {}
            for (const p of solved) {
              for (const t of p.tags || []) tagCounts[t] = (tagCounts[t] || 0) + 1
            }
            const topTags = Object.entries(tagCounts).sort((a,b) => b[1]-a[1]).slice(0,8).map(([tag,count]) => ({ tag, count }))
            setOverview({ solvedCount: data?.solvedCount || solved.length, topTags })
          })
        }

        const [sheetsData, aiData] = await Promise.all([
          api.safeGet('/study/sheets'),
          api.safeGet('/study/ai/suggest')
        ])
        setSheets(sheetsData || [])
        setSuggestions(aiData || [])
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [user])

  const handleCreateSheet = async () => {
    try {
      const res = await api.post('/study/sheets', newSheet)
      setSheets([res, ...sheets])
      setIsCreateOpen(false)
      setNewSheet({ title: '', description: '', isPublic: false })
      toast({ title: "Success", description: "Sheet created successfully" })
      navigate(`/study/sheet/${res.id}`)
    } catch (e) {
      toast({ title: "Error", description: "Failed to create sheet", variant: "destructive" })
    }
  }

  const handleFollow = async (e: React.MouseEvent, sheetId: string) => {
    e.stopPropagation()
    try {
      const res = await api.post(`/study/sheets/${sheetId}/follow`, {})
      setSheets(sheets.map(s => s.id === sheetId ? { 
        ...s, 
        isFollowing: res.following,
        followersCount: s.followersCount + (res.following ? 1 : -1)
      } : s))
    } catch (e) {
      toast({ title: "Error", description: "Failed to follow sheet", variant: "destructive" })
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">Study Sheets</h1>
              <p className="text-muted-foreground">Curated paths to master Data Structures & Algorithms</p>
            </div>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" /> Create Custom Sheet
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Sheet</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input 
                      value={newSheet.title} 
                      onChange={e => setNewSheet({...newSheet, title: e.target.value})}
                      placeholder="e.g., DP Practice"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea 
                      value={newSheet.description} 
                      onChange={e => setNewSheet({...newSheet, description: e.target.value})}
                      placeholder="What is this sheet about?"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label>Public Sheet</Label>
                    <Switch 
                      checked={newSheet.isPublic}
                      onCheckedChange={c => setNewSheet({...newSheet, isPublic: c})}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreateSheet}>Create</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-8">
              {/* AI Recommendations */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-primary/5 to-transparent border border-primary/20">
                <h3 className="font-semibold mb-4 flex items-center gap-2 text-primary">
                  <Sparkles className="h-4 w-4" /> Recommended
                </h3>
                <div className="space-y-3">
                  {suggestions.length === 0 ? (
                    <div className="text-sm text-muted-foreground">No suggestions yet.</div>
                  ) : (
                    suggestions.map(p => (
                      <a 
                        key={p.id} 
                        href={p.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="block p-3 rounded-lg bg-background/50 border hover:border-primary/30 transition-all"
                      >
                        <div className="font-medium text-sm truncate">{p.title}</div>
                        <div className="flex gap-2 mt-1">
                          <Badge variant="secondary" className="text-[10px] h-5">{p.difficulty}</Badge>
                          <span className="text-[10px] text-muted-foreground uppercase">{p.platform}</span>
                        </div>
                      </a>
                    ))
                  )}
                </div>
              </div>

              {/* Topic Mastery */}
              <div className="p-5 rounded-2xl bg-card border border-border/50">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Target className="h-4 w-4 text-muted-foreground" /> Topic Mastery
                </h3>
                <div className="space-y-4">
                  {overview.topTags.length === 0 ? (
                    <div className="text-sm text-muted-foreground text-center py-4">
                      Connect Codeforces to see topic stats.
                    </div>
                  ) : (
                    overview.topTags.map((topic) => (
                      <div key={topic.tag} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>{topic.tag}</span>
                          <span className="text-muted-foreground">{topic.count}</span>
                        </div>
                        <Progress value={Math.min((topic.count / 50) * 100, 100)} className="h-1" />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              <Tabs defaultValue="all" className="space-y-8">
                <TabsList className="flex flex-wrap h-auto gap-2 bg-transparent p-0 justify-start">
                  <TabsTrigger value="company" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full border px-4 py-2">Company Wise</TabsTrigger>
                  <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full border px-4 py-2">All</TabsTrigger>
                  <TabsTrigger value="popular" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full border px-4 py-2">Popular</TabsTrigger>
                  <TabsTrigger value="revision" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full border px-4 py-2">Quick Revision</TabsTrigger>
                  <TabsTrigger value="topic" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full border px-4 py-2">Topic Specific</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {sheets.map(sheet => (
                      <div 
                        key={sheet.id}
                        onClick={() => navigate(`/study/sheet/${sheet.id}`)}
                        className="group flex flex-col p-5 rounded-xl bg-card border border-border/50 hover:border-primary/50 transition-all cursor-pointer h-full"
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="w-full">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                                {sheet.progress}% Done
                              </span>
                              {sheet.isPublic ? <Globe className="h-3 w-3 text-muted-foreground" /> : <Lock className="h-3 w-3 text-muted-foreground" />}
                            </div>
                            <Progress value={sheet.progress} className="h-1 w-full" />
                          </div>
                        </div>

                        <h3 className="font-bold text-lg mb-1 line-clamp-1 group-hover:text-primary transition-colors">{sheet.title}</h3>
                        
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                          <Users className="h-3 w-3" />
                          <span>{sheet.followersCount} Followers</span>
                        </div>

                        <p className="text-sm text-muted-foreground mb-6 line-clamp-3 flex-1">
                          {sheet.description || "No description available."}
                        </p>

                        <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/50">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <BookOpen className="h-3 w-3" />
                            <span>{sheet.totalCount} questions</span>
                          </div>
                          <Button 
                            size="sm" 
                            variant={sheet.isFollowing ? "secondary" : "default"}
                            className={cn("h-8 px-3", sheet.isFollowing && "bg-primary/10 text-primary hover:bg-primary/20")}
                            onClick={(e) => handleFollow(e, sheet.id)}
                          >
                            {sheet.isFollowing ? (
                              <>
                                <Bookmark className="h-3 w-3 mr-1 fill-current" /> Following
                              </>
                            ) : (
                              <>Follow</>
                            )}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="popular" className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sheets.filter(s => s.type === 'SYSTEM' || s.followersCount > 5).map(sheet => (
                  <div 
                    key={sheet.id}
                    onClick={() => navigate(`/study/sheet/${sheet.id}`)}
                    className="group flex flex-col p-5 rounded-xl bg-card border border-border/50 hover:border-primary/50 transition-all cursor-pointer h-full"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-full">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                            {sheet.progress}% Done
                          </span>
                          {sheet.isPublic ? <Globe className="h-3 w-3 text-muted-foreground" /> : <Lock className="h-3 w-3 text-muted-foreground" />}
                        </div>
                        <Progress value={sheet.progress} className="h-1 w-full" />
                      </div>
                    </div>

                    <h3 className="font-bold text-lg mb-1 line-clamp-1 group-hover:text-primary transition-colors">{sheet.title}</h3>
                    
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                      <Users className="h-3 w-3" />
                      <span>{sheet.followersCount} Followers</span>
                    </div>

                    <p className="text-sm text-muted-foreground mb-6 line-clamp-3 flex-1">
                      {sheet.description || "No description available."}
                    </p>

                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/50">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <BookOpen className="h-3 w-3" />
                        <span>{sheet.totalCount} questions</span>
                      </div>
                      <Button 
                        size="sm" 
                        variant={sheet.isFollowing ? "secondary" : "default"}
                        className={cn("h-8 px-3", sheet.isFollowing && "bg-primary/10 text-primary hover:bg-primary/20")}
                        onClick={(e) => handleFollow(e, sheet.id)}
                      >
                        {sheet.isFollowing ? (
                          <>
                            <Bookmark className="h-3 w-3 mr-1 fill-current" /> Following
                          </>
                        ) : (
                          <>Follow</>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
                {sheets.filter(s => s.type === 'SYSTEM' || s.followersCount > 5).length === 0 && (
                   <div className="col-span-full text-center py-12 text-muted-foreground">No popular sheets found.</div>
                )}
              </div>
            </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Study;
