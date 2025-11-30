import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, ExternalLink, Filter, ChevronLeft, ChevronRight, RefreshCw, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { normalizeTopics } from "@/lib/topicNormalizer";

type Problem = {
  id: string;
  platform: string;
  title: string;
  url: string;
  difficulty: string;
  rating?: number;
  topics: string[];
}

const platformColors: Record<string, string> = {
  CODEFORCES: "bg-red-500/10 text-red-500 border-red-500/20",
  LEETCODE: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  ATCODER: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  CODECHEF: "bg-orange-500/10 text-orange-500 border-orange-500/20",
  GFG: "bg-green-500/10 text-green-500 border-green-500/20",
  HACKEREARTH: "bg-blue-500/10 text-blue-500 border-blue-500/20",
};

const difficultyColors: Record<string, string> = {
  EASY: "text-green-500",
  MEDIUM: "text-yellow-500",
  HARD: "text-red-500",
};

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command";

const MultiSelectFilter = ({ 
  title, 
  options, 
  selected, 
  onChange 
}: { 
  title: string, 
  options: string[], 
  selected: string[], 
  onChange: (val: string[]) => void 
}) => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="justify-between w-full md:w-[200px] border-dashed">
          <div className="flex items-center">
            <Filter className="mr-2 h-4 w-4 opacity-50" />
            <span className="truncate">
              {title}
            </span>
            {selected.length > 0 && (
              <>
                <div className="mx-2 h-4 w-[1px] bg-border" />
                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                  {selected.length}
                </Badge>
                <div className="hidden space-x-1 lg:flex">
                  {selected.length > 2 ? (
                    <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                      {selected.length} selected
                    </Badge>
                  ) : (
                    options
                      .filter((option) => selected.includes(option))
                      .map((option) => (
                        <Badge
                          variant="secondary"
                          key={option}
                          className="rounded-sm px-1 font-normal"
                        >
                          {option}
                        </Badge>
                      ))
                  )}
                </div>
              </>
            )}
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0" align="start">
        <Command>
          <CommandInput placeholder={title} />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selected.includes(option)
                return (
                  <CommandItem
                    key={option}
                    onSelect={() => {
                      if (isSelected) {
                        onChange(selected.filter((x) => x !== option))
                      } else {
                        onChange([...selected, option])
                      }
                    }}
                  >
                    <div
                      className={cn(
                        "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "opacity-50 [&_svg]:invisible"
                      )}
                    >
                      <Check className={cn("h-4 w-4")} />
                    </div>
                    <span>{option}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
            {selected.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={() => onChange([])}
                    className="justify-center text-center"
                  >
                    Clear filters
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

const Problems = () => {
  const [problems, setProblems] = useState<Problem[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 })
  const [availableTopics, setAvailableTopics] = useState<string[]>([])
  
  const [filters, setFilters] = useState({
    search: "",
    platform: [] as string[],
    difficulty: "ALL",
    topic: [] as string[]
  })

  // Fetch topics on mount
  useEffect(() => {
    api.safeGet('/problems/topics').then(data => {
      if (data && data.topics) {
        setAvailableTopics(normalizeTopics(data.topics))
      }
    })
  }, [])

  const fetchProblems = async () => {
    setLoading(true)
    try {
      const query = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      })
      
      if (filters.search) query.append('search', filters.search)
      if (filters.platform.length > 0) query.append('platform', filters.platform.join(','))
      if (filters.difficulty !== 'ALL') query.append('difficulty', filters.difficulty)
      if (filters.topic.length > 0) query.append('topic', filters.topic.join(','))

      const data = await api.safeGet(`/problems?${query.toString()}`)
      if (data) {
        setProblems(data.problems)
        setPagination(prev => ({ ...prev, ...data.pagination }))
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProblems()
  }, [pagination.page, filters])

  const handleSync = async () => {
    setSyncing(true)
    try {
      await api.post('/problems/sync')
      setTimeout(() => {
        fetchProblems()
        setSyncing(false)
      }, 2000)
    } catch (e) {
      setSyncing(false)
    }
  }

  const platforms = ["CODEFORCES", "LEETCODE", "CODECHEF", "ATCODER", "GFG", "HACKEREARTH"]

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                Problem <span className="text-gradient">Archive</span>
              </h1>
              <p className="text-muted-foreground">
                Browse {pagination.total} problems from various platforms.
              </p>
            </div>
            <Button variant="outline" onClick={handleSync} disabled={syncing}>
              <RefreshCw className={cn("h-4 w-4 mr-2", syncing && "animate-spin")} />
              {syncing ? 'Syncing...' : 'Sync Problems'}
            </Button>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 p-4 rounded-xl bg-card border border-border/50">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search title or ID..." 
                className="pl-10"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))}
              />
            </div>
            
            <MultiSelectFilter 
              title="Platforms"
              options={platforms}
              selected={filters.platform}
              onChange={(val) => {
                setFilters(prev => ({ ...prev, platform: val }))
                setPagination(prev => ({ ...prev, page: 1 }))
              }}
            />

            <Select 
              value={filters.difficulty} 
              onValueChange={(v) => {
                setFilters(prev => ({ ...prev, difficulty: v }))
                setPagination(prev => ({ ...prev, page: 1 }))
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Difficulty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Difficulties</SelectItem>
                <SelectItem value="EASY">Easy</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HARD">Hard</SelectItem>
              </SelectContent>
            </Select>

            <MultiSelectFilter 
              title="Topics"
              options={availableTopics}
              selected={filters.topic}
              onChange={(val) => {
                setFilters(prev => ({ ...prev, topic: val }))
                setPagination(prev => ({ ...prev, page: 1 }))
              }}
            />
          </div>

          {/* Table */}
          <div className="rounded-xl border border-border/50 overflow-hidden bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                  <TableHead>Problem</TableHead>
                  <TableHead>Platform</TableHead>
                  <TableHead>Difficulty</TableHead>
                  <TableHead>Topics</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">Loading problems...</TableCell>
                  </TableRow>
                ) : problems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">No problems found matching your criteria.</TableCell>
                  </TableRow>
                ) : (
                  problems.map((problem) => (
                    <TableRow key={problem.id} className="group">
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span className="group-hover:text-primary transition-colors">{problem.title}</span>
                          <span className="text-xs text-muted-foreground">{problem.id}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={cn("border", platformColors[problem.platform] || "bg-secondary")}>
                          {problem.platform}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className={cn("font-medium", difficultyColors[problem.difficulty])}>
                          {problem.difficulty}
                        </span>
                        {problem.rating && (
                          <span className="ml-2 text-xs text-muted-foreground">({problem.rating})</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(() => {
                            const normalized = normalizeTopics(problem.topics)
                            if (normalized.length === 0) return <span className="text-xs text-muted-foreground italic">No topics</span>
                            
                            return (
                              <>
                                {normalized.slice(0, 3).map(t => (
                                  <Badge key={t} variant="outline" className="text-[10px] px-1 py-0 h-5">
                                    {t}
                                  </Badge>
                                ))}
                                {normalized.length > 3 && (
                                  <span className="text-xs text-muted-foreground">+{normalized.length - 3}</span>
                                )}
                              </>
                            )
                          })()}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <a href={problem.url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-muted-foreground">
              Page {pagination.page} of {pagination.pages}
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                disabled={pagination.page === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPagination(prev => ({ ...prev, page: Math.min(pagination.pages, prev.page + 1) }))}
                disabled={pagination.page === pagination.pages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Problems;
