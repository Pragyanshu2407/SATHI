import { useEffect, useMemo, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Code, Search, ExternalLink, CheckCircle, Circle, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

type CFProblem = { contestId: number; index: string; name: string; rating?: number; tags: string[] }

const platforms = ["All Platforms", "LeetCode", "Codeforces", "CodeChef", "AtCoder", "GeeksforGeeks"];
const difficulties = ["All Difficulties", "Easy", "Medium", "Hard"];
const topics = ["All Topics", "Arrays", "Strings", "Dynamic Programming", "Graphs", "Trees", "Math", "Binary Search", "Sliding Window", "Stacks", "Linked List"];

const difficultyColors: Record<string, string> = {
  Easy: "bg-green-500/10 text-green-500 border-green-500/20",
  Medium: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  Hard: "bg-red-500/10 text-red-500 border-red-500/20",
};

const Problems = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("Codeforces");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All Difficulties");
  const [selectedTopic, setSelectedTopic] = useState("All Topics");
  const [cfProblems, setCfProblems] = useState<CFProblem[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    const handle = user?.profile?.codeforces
    if (!handle) { setLoading(false); return }
    api.safeGet(`/integrations/codeforces/${encodeURIComponent(handle)}`).then((data) => {
      setCfProblems(data?.solvedProblems || [])
      setLoading(false)
    })
  }, [user])

  const filteredProblems = useMemo(() => {
    const toDifficulty = (rating?: number) => rating ? (rating < 1400 ? 'Easy' : rating < 1800 ? 'Medium' : 'Hard') : 'Medium'
    return cfProblems.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesDifficulty = selectedDifficulty === 'All Difficulties' || toDifficulty(p.rating) === selectedDifficulty
      const matchesTopic = selectedTopic === 'All Topics' || p.tags.includes(selectedTopic)
      return matchesSearch && matchesDifficulty && matchesTopic
    })
  }, [cfProblems, searchQuery, selectedDifficulty, selectedTopic])

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Code className="h-4 w-4" />
              Problem Database
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">
              Find <span className="text-gradient">Problems</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Shows solved problems for your Codeforces handle from backend integrations.
            </p>
          </div>

          {/* Filters */}
          <div className="p-6 rounded-2xl bg-card border border-border/50 mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="h-5 w-5 text-primary" />
              <h2 className="font-semibold">Filters</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search problems..." 
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <Select value={selectedPlatform} disabled>
                <SelectTrigger>
                  <SelectValue placeholder="Platform" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Codeforces">Codeforces</SelectItem>
                </SelectContent>
              </Select>
              <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                <SelectTrigger>
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  {difficulties.map((difficulty) => (
                    <SelectItem key={difficulty} value={difficulty}>{difficulty}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                <SelectTrigger>
                  <SelectValue placeholder="Topic" />
                </SelectTrigger>
                <SelectContent>
                  {topics.map((topic) => (
                    <SelectItem key={topic} value={topic}>{topic}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Results count */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {loading ? 'Loading...' : `Showing ${filteredProblems.length} problems`}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">Solved</Button>
              <Button variant="outline" size="sm">Unsolved</Button>
            </div>
          </div>

          {/* Problems Table */}
          <div className="rounded-2xl border border-border/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-secondary/50 border-b border-border/50">
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground w-12">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Problem</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Platform</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Difficulty</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Topic</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground w-24">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {!loading && filteredProblems.map((problem) => (
                    <tr 
                      key={`${problem.contestId}-${problem.index}`} 
                      className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <CheckCircle className="h-5 w-5 text-primary" />
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-medium hover:text-primary transition-colors cursor-pointer">
                          {problem.name}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="secondary">Codeforces</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge className={cn("border", difficultyColors[(problem.rating && problem.rating < 1400) ? 'Easy' : (problem.rating && problem.rating < 1800) ? 'Medium' : 'Hard'])}>
                          {(problem.rating && problem.rating < 1400) ? 'Easy' : (problem.rating && problem.rating < 1800) ? 'Medium' : 'Hard'}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="outline">{problem.tags[0] || 'General'}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Button variant="ghost" size="sm" asChild>
                          <a href={`https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="flex justify-center mt-8">
            <div className="flex gap-2">
              <Button variant="outline" size="sm">Previous</Button>
              <Button variant="secondary" size="sm">1</Button>
              <Button variant="outline" size="sm">2</Button>
              <Button variant="outline" size="sm">3</Button>
              <Button variant="outline" size="sm">Next</Button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Problems;
