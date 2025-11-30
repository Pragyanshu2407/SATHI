import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, Circle, ArrowLeft, Lock, Globe, Share2, Youtube, Star, ChevronDown, Plus, FileText, HelpCircle, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useAuth } from "@/hooks/useAuth";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";

type Problem = {
  id: string;
  title: string;
  url: string;
  difficulty: string;
  platform: string;
  isSolved: boolean;
  category?: string;
  topics: string[];
};

type Section = {
  id: string;
  title: string;
  order: number;
  problems: Problem[];
};

type Sheet = {
  id: string;
  title: string;
  description: string;
  isPublic: boolean;
  type: string;
  authorId: string;
  author: {
    displayName: string;
  };
  sections: Section[];
  ungroupedProblems: Problem[];
  completedCount: number;
  totalCount: number;
  progress: number;
};

const SheetDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit State
  const [isAddTopicOpen, setIsAddTopicOpen] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [isAddProblemOpen, setIsAddProblemOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Problem[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchSheet();
  }, [id, navigate, toast]);

  const fetchSheet = () => {
    api.safeGet(`/study/sheets/${id}`)
      .then((data) => {
        setSheet(data);
        setLoading(false);
      })
      .catch(() => {
        toast({ title: "Error", description: "Failed to load sheet", variant: "destructive" });
        navigate('/study');
      });
  };

  const toggleProblem = async (problemId: string) => {
    if (!sheet) return;
    try {
      const res = await api.post(`/study/sheets/${sheet.id}/toggle/${problemId}`, {});
      const isCompleted = res.completed;
      
      const updateList = (list: Problem[]) => list.map(p => p.id === problemId ? { ...p, isSolved: isCompleted } : p);

      setSheet(prev => {
        if (!prev) return null;
        const newSections = prev.sections.map(s => ({ ...s, problems: updateList(s.problems) }));
        const newUngrouped = updateList(prev.ungroupedProblems);
        let solved = newUngrouped.filter(p => p.isSolved).length;
        newSections.forEach(s => solved += s.problems.filter(p => p.isSolved).length);

        return {
          ...prev,
          sections: newSections,
          ungroupedProblems: newUngrouped,
          completedCount: solved,
          progress: Math.round((solved / prev.totalCount) * 100)
        };
      });
    } catch (e) {
      toast({ title: "Error", description: "Failed to update progress", variant: "destructive" });
    }
  };

  const handleAddTopic = async () => {
    if (!sheet || !newTopicTitle.trim()) return;
    try {
      await api.post(`/study/sheets/${sheet.id}/sections`, { title: newTopicTitle });
      setNewTopicTitle("");
      setIsAddTopicOpen(false);
      fetchSheet(); // Refresh to get new section
      toast({ title: "Success", description: "Topic added" });
    } catch (e) {
      toast({ title: "Error", description: "Failed to add topic", variant: "destructive" });
    }
  };

  const handleSearchProblems = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 3) return;
    try {
      const res = await api.safeGet(`/problems?search=${encodeURIComponent(query)}&limit=5`);
      setSearchResults(res.problems || []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddProblem = async (problemId: string) => {
    if (!sheet) return;
    try {
      await api.post(`/study/sheets/${sheet.id}/problems`, {
        problemIds: [problemId],
        sectionId: selectedSectionId
      });
      setIsAddProblemOpen(false);
      setSearchQuery("");
      fetchSheet();
      toast({ title: "Success", description: "Problem added" });
    } catch (e) {
      toast({ title: "Error", description: "Failed to add problem", variant: "destructive" });
    }
  };

  const isAuthor = user?.userId === sheet?.authorId;

  const ProblemRow = ({ problem }: { problem: Problem }) => (
    <div className={cn(
      "flex items-center gap-4 p-3 rounded-lg border mb-2 transition-all hover:border-primary/30",
      problem.isSolved ? "bg-primary/5 border-primary/20" : "bg-card border-border/50"
    )}>
      <button onClick={() => toggleProblem(problem.id)} className="shrink-0">
        {problem.isSolved ? (
          <CheckCircle className="h-5 w-5 text-primary" />
        ) : (
          <Circle className="h-5 w-5 text-muted-foreground hover:text-primary transition-colors" />
        )}
      </button>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <a href={problem.url} target="_blank" rel="noopener noreferrer" className="font-medium hover:text-primary truncate block text-sm">
            {problem.title}
          </a>
          <Badge variant="outline" className="text-[10px] px-1 h-4">{problem.platform}</Badge>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className={cn(
          "text-xs font-medium",
          problem.difficulty === 'HARD' ? "text-red-500" :
          problem.difficulty === 'MEDIUM' ? "text-yellow-500" :
          "text-green-500"
        )}>
          {problem.difficulty}
        </span>
        <Youtube className="h-4 w-4 text-muted-foreground hover:text-red-500 cursor-pointer" />
        <Star className="h-4 w-4 text-muted-foreground hover:text-yellow-500 cursor-pointer" />
      </div>
    </div>
  );

  const GroupedProblems = ({ problems }: { problems: Problem[] }) => {
    const groups: Record<string, Problem[]> = {};
    const noCategory: Problem[] = [];
    problems.forEach(p => {
      if (p.category) {
        if (!groups[p.category]) groups[p.category] = [];
        groups[p.category].push(p);
      } else {
        noCategory.push(p);
      }
    });

    return (
      <div className="space-y-4">
        {Object.entries(groups).map(([category, probs]) => (
          <div key={category}>
            <h4 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wider">{category}</h4>
            <div className="space-y-1">{probs.map(p => <ProblemRow key={p.id} problem={p} />)}</div>
          </div>
        ))}
        {noCategory.length > 0 && (
          <div className="space-y-1">{noCategory.map(p => <ProblemRow key={p.id} problem={p} />)}</div>
        )}
      </div>
    );
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!sheet) return null;

  const isEmpty = sheet.sections.length === 0 && sheet.ungroupedProblems.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          <Button variant="ghost" className="mb-6 gap-2" onClick={() => navigate('/study')}>
            <ArrowLeft className="h-4 w-4" /> Back to Sheets
          </Button>

          {/* Sheet Header */}
          <div className="mb-8 flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold">{sheet.title}</h1>
                {sheet.isPublic ? <Globe className="h-4 w-4 text-muted-foreground" /> : <Lock className="h-4 w-4 text-muted-foreground" />}
              </div>
              <p className="text-muted-foreground max-w-3xl mb-4">{sheet.description}</p>
            </div>
            {/* Progress Circle (Mocking the image) */}
            <div className="relative h-24 w-24 flex items-center justify-center">
               <svg className="h-full w-full transform -rotate-90">
                 <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-muted/20" />
                 <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-primary" 
                   strokeDasharray={251.2} strokeDashoffset={251.2 - (251.2 * sheet.progress / 100)} />
               </svg>
               <div className="absolute inset-0 flex flex-col items-center justify-center">
                 <span className="text-xl font-bold">{sheet.completedCount}</span>
                 <span className="text-xs text-muted-foreground">/ {sheet.totalCount}</span>
               </div>
            </div>
          </div>

          {/* Content Area */}
          <div className="max-w-4xl min-h-[400px] border border-dashed rounded-2xl p-8 relative">
            {isEmpty ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
                <p className="text-muted-foreground mb-6">No topics or questions yet. Create your first topic or add questions directly!</p>
                {isAuthor && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button className="gap-2 bg-orange-500 hover:bg-orange-600 text-white">
                        <Plus className="h-4 w-4" /> Add <ChevronDown className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="center">
                      <DropdownMenuItem onClick={() => setIsAddTopicOpen(true)}>
                        <FileText className="h-4 w-4 mr-2" /> Add Topic
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => { setSelectedSectionId(null); setIsAddProblemOpen(true); }}>
                        <HelpCircle className="h-4 w-4 mr-2" /> Add Question
                      </DropdownMenuItem>
                      <DropdownMenuItem disabled>
                        <Upload className="h-4 w-4 mr-2" /> Import Questions
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                <Accordion type="single" collapsible className="w-full space-y-4">
                  {sheet.sections.map((section) => {
                    const solvedInSection = section.problems.filter(p => p.isSolved).length;
                    return (
                      <AccordionItem key={section.id} value={section.id} className="border rounded-xl px-4 bg-card">
                        <AccordionTrigger className="hover:no-underline py-4">
                          <div className="flex items-center gap-4 w-full pr-4">
                            <span className="font-semibold text-lg">{section.title}</span>
                            <div className="ml-auto flex items-center gap-4 text-sm text-muted-foreground font-normal">
                              <span>{solvedInSection} / {section.problems.length}</span>
                            </div>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="pt-2 pb-4">
                          <GroupedProblems problems={section.problems} />
                          {isAuthor && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="w-full mt-2 text-muted-foreground hover:text-primary"
                              onClick={() => { setSelectedSectionId(section.id); setIsAddProblemOpen(true); }}
                            >
                              <Plus className="h-4 w-4 mr-2" /> Add Question to {section.title}
                            </Button>
                          )}
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>

                {sheet.ungroupedProblems.length > 0 && (
                  <div>
                    <h3 className="text-xl font-bold mb-4">Ungrouped Problems</h3>
                    <GroupedProblems problems={sheet.ungroupedProblems} />
                  </div>
                )}
                
                {isAuthor && (
                  <div className="flex justify-center mt-8">
                     <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button className="gap-2 bg-orange-500 hover:bg-orange-600 text-white">
                          <Plus className="h-4 w-4" /> Add <ChevronDown className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="center">
                        <DropdownMenuItem onClick={() => setIsAddTopicOpen(true)}>
                          <FileText className="h-4 w-4 mr-2" /> Add Topic
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setSelectedSectionId(null); setIsAddProblemOpen(true); }}>
                          <HelpCircle className="h-4 w-4 mr-2" /> Add Question
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Add Topic Dialog */}
        <Dialog open={isAddTopicOpen} onOpenChange={setIsAddTopicOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Topic</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <Label>Topic Name</Label>
              <Input 
                value={newTopicTitle} 
                onChange={e => setNewTopicTitle(e.target.value)} 
                placeholder="e.g., Arrays & Hashing"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddTopicOpen(false)}>Cancel</Button>
              <Button onClick={handleAddTopic}>Add Topic</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Problem Dialog */}
        <Dialog open={isAddProblemOpen} onOpenChange={setIsAddProblemOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Question</DialogTitle>
            </DialogHeader>
            <div className="py-4 space-y-4">
              <div className="space-y-2">
                <Label>Search Problem</Label>
                <Input 
                  value={searchQuery} 
                  onChange={e => handleSearchProblems(e.target.value)} 
                  placeholder="Search by title..."
                />
              </div>
              <div className="border rounded-md max-h-[300px] overflow-y-auto">
                {searchResults.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">
                    {searchQuery.length < 3 ? "Type at least 3 characters to search" : "No problems found"}
                  </div>
                ) : (
                  searchResults.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-3 hover:bg-muted/50 border-b last:border-0">
                      <div>
                        <div className="font-medium">{p.title}</div>
                        <div className="text-xs text-muted-foreground">{p.platform} • {p.difficulty}</div>
                      </div>
                      <Button size="sm" onClick={() => handleAddProblem(p.id)}>Add</Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>

      </main>
      <Footer />
    </div>
  );
};

export default SheetDetail;
