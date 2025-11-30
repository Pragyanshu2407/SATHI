import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, ExternalLink, Bell, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Contest = { source: string; id: string; title: string; startTimeSeconds: number; durationSeconds: number; url: string }

const platformColors: Record<string, string> = {
  Codeforces: "bg-red-500/10 text-red-500 border-red-500/20",
  LeetCode: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  AtCoder: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  CodeChef: "bg-orange-500/10 text-orange-500 border-orange-500/20",
  HackerRank: "bg-green-500/10 text-green-500 border-green-500/20",
  HackerEarth: "bg-blue-500/10 text-blue-500 border-blue-500/20",
};

const Contests = () => {
  const [contests, setContests] = useState<Contest[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("All Platforms")
  
  const filteredContests = filter === "All Platforms" 
    ? contests 
    : contests.filter(c => c.source === filter)
  useEffect(() => {
    api.safeGet('/contests/upcoming').then((data) => {
      setContests(data?.contests || [])
      setLoading(false)
    })
  }, [])

  const formatTimeUntil = (startTimeSeconds: number) => {
    const diff = (startTimeSeconds * 1000) - Date.now();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days} day${days > 1 ? 's' : ''}`;
    }
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Calendar className="h-4 w-4" />
              Contest Calendar
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">
              Upcoming <span className="text-gradient">Contests</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Never miss a contest! View all upcoming competitions from Codeforces, LeetCode, CodeChef, AtCoder, and more.
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2 mb-8">
            <Button 
              variant={filter === "All Platforms" ? "secondary" : "outline"} 
              size="sm"
              onClick={() => setFilter("All Platforms")}
            >
              All Platforms
            </Button>
            {Object.keys(platformColors).map((platform) => (
              <Button 
                key={platform} 
                variant={filter === platform ? "secondary" : "outline"} 
                size="sm"
                onClick={() => setFilter(platform)}
              >
                {platform}
              </Button>
            ))}
          </div>

          {/* Upcoming Contests */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <Clock className="h-6 w-6 text-primary" />
              Upcoming Contests
            </h2>
            <div className="grid gap-4">
              {loading && <div className="text-muted-foreground">Loading contests...</div>}
              {!loading && filteredContests.length === 0 && <div className="text-muted-foreground">No upcoming contests found</div>}
              {filteredContests.map((contest) => (
                <div 
                  key={contest.id}
                  className="group p-6 rounded-2xl bg-card border border-border/50 hover:border-primary/30 transition-all"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <Badge className={cn("border", platformColors[contest.source] || "bg-secondary text-foreground border-border/20") }>
                          {contest.source}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          Starts in {formatTimeUntil(contest.startTimeSeconds)}
                        </span>
                      </div>
                      <h3 className="text-xl font-semibold group-hover:text-primary transition-colors">
                        {contest.title}
                      </h3>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(contest.startTimeSeconds * 1000).toLocaleDateString('en-US', { 
                            weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                          })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {Math.floor(contest.durationSeconds / 3600)} hours
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 w-full md:w-auto">
                      <Button variant="outline" size="sm" className="flex-1 md:flex-none">
                        <Bell className="h-4 w-4 mr-2" />
                        Remind Me
                      </Button>
                      <Button variant="glow" size="sm" className="flex-1 md:flex-none" asChild>
                        <a href={contest.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Register
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Contests;
