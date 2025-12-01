import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { api } from "@/lib/api";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, GripVertical, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

type Problem = {
  id: string;
  title: string;
  platform: string;
  difficulty: string;
};

type Section = {
  id: string; // Temp ID for UI
  title: string;
  problems: Problem[];
};

const CreateSheet = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  // Sheet Details
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);

  // Content
  const [sections, setSections] = useState<Section[]>([]);
  const [ungroupedProblems, setUngroupedProblems] = useState<Problem[]>([]);

  // Search State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Problem[]>([]);
  const [targetSectionId, setTargetSectionId] = useState<string | null>(null); // null = ungrouped

  const handleAddSection = () => {
    setSections([...sections, { id: crypto.randomUUID(), title: "New Section", problems: [] }]);
  };

  const handleRemoveSection = (id: string) => {
    setSections(sections.filter(s => s.id !== id));
  };

  const handleUpdateSectionTitle = (id: string, newTitle: string) => {
    setSections(sections.map(s => s.id === id ? { ...s, title: newTitle } : s));
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 3) return;
    try {
      const res = await api.safeGet(`/problems?search=${encodeURIComponent(query)}&limit=10`);
      setSearchResults(res?.problems || []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddProblem = (problem: Problem) => {
    if (targetSectionId) {
      setSections(sections.map(s => 
        s.id === targetSectionId 
          ? { ...s, problems: [...s.problems, problem] }
          : s
      ));
    } else {
      setUngroupedProblems([...ungroupedProblems, problem]);
    }
    setIsSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
    toast({ title: "Added", description: `Added ${problem.title}` });
  };

  const handleRemoveProblem = (sectionId: string | null, problemIndex: number) => {
    if (sectionId) {
      setSections(sections.map(s => 
        s.id === sectionId 
          ? { ...s, problems: s.problems.filter((_, idx) => idx !== problemIndex) }
          : s
      ));
    } else {
      setUngroupedProblems(ungroupedProblems.filter((_, idx) => idx !== problemIndex));
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast({ title: "Error", description: "Title is required", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title,
        description,
        isPublic,
        sections: sections.map(s => ({
          title: s.title,
          problems: s.problems.map(p => p.id)
        })),
        ungroupedProblems: ungroupedProblems.map(p => p.id)
      };

      const res = await api.post('/study/sheets', payload);
      toast({ title: "Success", description: "Sheet created!" });
      navigate(`/study/sheet/${res.id}`);
    } catch (e) {
      toast({ title: "Error", description: "Failed to create sheet", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 container mx-auto px-4 pt-24 pb-12 max-w-4xl">
        <Button variant="ghost" className="mb-6 gap-2" onClick={() => navigate('/study')}>
          <ArrowLeft className="h-4 w-4" /> Back to Sheets
        </Button>

        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Create New Sheet</h1>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Creating..." : "Create Sheet"}
          </Button>
        </div>

        <div className="grid gap-8">
          {/* Basic Info */}
          <div className="space-y-4 p-6 border rounded-xl bg-card">
            <h2 className="font-semibold text-lg">Basic Details</h2>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label>Sheet Title</Label>
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Dynamic Programming Masterclass" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What will students learn?" />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Public Sheet</Label>
                  <p className="text-sm text-muted-foreground">Allow others to see and follow this sheet</p>
                </div>
                <Switch checked={isPublic} onCheckedChange={setIsPublic} />
              </div>
            </div>
          </div>

          {/* Content Editor */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">Sheet Content</h2>
              <Button variant="outline" size="sm" onClick={handleAddSection} className="gap-2">
                <Plus className="h-4 w-4" /> Add Section
              </Button>
            </div>

            {/* Sections */}
            <div className="space-y-4">
              {sections.map((section) => (
                <div key={section.id} className="border rounded-xl bg-card overflow-hidden">
                  <div className="p-4 bg-muted/30 border-b flex items-center gap-3">
                    <GripVertical className="h-5 w-5 text-muted-foreground cursor-move" />
                    <Input 
                      value={section.title} 
                      onChange={e => handleUpdateSectionTitle(section.id, e.target.value)}
                      className="font-medium bg-transparent border-transparent hover:border-input focus:bg-background h-8"
                    />
                    <div className="ml-auto flex items-center gap-2">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive" onClick={() => handleRemoveSection(section.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    {section.problems.length === 0 ? (
                      <div className="text-center py-4 text-sm text-muted-foreground border-2 border-dashed rounded-lg">
                        No problems in this section
                      </div>
                    ) : (
                      section.problems.map((p, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded-md bg-background border">
                          <span className="text-sm font-medium truncate flex-1 mr-4">{p.title}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-[10px]">{p.difficulty}</Badge>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleRemoveProblem(section.id, idx)}>
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full mt-2 border-dashed"
                      onClick={() => { setTargetSectionId(section.id); setIsSearchOpen(true); }}
                    >
                      <Plus className="h-3 w-3 mr-2" /> Add Problem
                    </Button>
                  </div>
                </div>
              ))}

              {/* Ungrouped Problems */}
              <div className="border rounded-xl bg-card p-4">
                <h3 className="font-medium mb-4 flex items-center justify-between">
                  <span>Ungrouped Problems</span>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => { setTargetSectionId(null); setIsSearchOpen(true); }}
                  >
                    <Plus className="h-3 w-3 mr-2" /> Add
                  </Button>
                </h3>
                <div className="space-y-2">
                  {ungroupedProblems.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No ungrouped problems.</p>
                  ) : (
                    ungroupedProblems.map((p, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 rounded-md bg-background border">
                        <span className="text-sm font-medium truncate flex-1 mr-4">{p.title}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px]">{p.difficulty}</Badge>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleRemoveProblem(null, idx)}>
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search Modal */}
        <Dialog open={isSearchOpen} onOpenChange={setIsSearchOpen}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Add Problem to {targetSectionId ? sections.find(s => s.id === targetSectionId)?.title : "Sheet"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search problems..." 
                  className="pl-9"
                  value={searchQuery}
                  onChange={e => handleSearch(e.target.value)}
                />
              </div>
              <div className="max-h-[300px] overflow-y-auto border rounded-md">
                {searchResults.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    {searchQuery.length < 3 ? "Type to search..." : "No results found."}
                  </div>
                ) : (
                  <div className="divide-y">
                    {searchResults.map(p => (
                      <div key={p.id} className="p-3 flex items-center justify-between hover:bg-muted/50">
                        <div>
                          <div className="font-medium text-sm">{p.title}</div>
                          <div className="text-xs text-muted-foreground">{p.platform} • {p.difficulty}</div>
                        </div>
                        <Button size="sm" onClick={() => handleAddProblem(p)}>Add</Button>
                      </div>
                    ))}
                  </div>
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

export default CreateSheet;
