import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { BookOpen, ChevronRight, Target, TrendingUp, CheckCircle, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

type Overview = { solvedCount: number, topTags: { tag: string, count: number }[] }

const Study = () => {
  const { user } = useAuth()
  const [overview, setOverview] = useState<Overview>({ solvedCount: 0, topTags: [] })
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const handle = user?.profile?.codeforces
    if (!handle) { setLoading(false); return }
    api.safeGet(`/integrations/codeforces/${encodeURIComponent(handle)}`).then((data) => {
      const solved = data?.solvedProblems || []
      const tagCounts: Record<string, number> = {}
      for (const p of solved) {
        for (const t of p.tags || []) tagCounts[t] = (tagCounts[t] || 0) + 1
      }
      const topTags = Object.entries(tagCounts).sort((a,b) => b[1]-a[1]).slice(0,8).map(([tag,count]) => ({ tag, count }))
      setOverview({ solvedCount: data?.solvedCount || solved.length, topTags })
      setLoading(false)
    })
  }, [user])
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-12">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <BookOpen className="h-4 w-4" />
              Personalized Learning
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">
              Study <span className="text-gradient">Guide</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Track your progress across different topics and get personalized recommendations on what to study next.
            </p>
          </div>

          {/* Overview Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-12">
              <div className="p-6 rounded-2xl bg-card border border-border/50">
              <div className="text-3xl font-bold text-gradient">{loading ? '—' : overview.solvedCount}</div>
              <div className="text-sm text-muted-foreground">Problems Solved</div>
              </div>
              <div className="p-6 rounded-2xl bg-card border border-border/50">
              <div className="text-3xl font-bold">{loading ? '—' : overview.topTags.length}</div>
              <div className="text-sm text-muted-foreground">Top Tags</div>
              </div>
              <div className="p-6 rounded-2xl bg-card border border-border/50">
              <div className="text-3xl font-bold">{loading ? '—' : '—'}</div>
              <div className="text-sm text-muted-foreground">Overall Progress</div>
              </div>
              <div className="p-6 rounded-2xl bg-card border border-border/50">
              <div className="text-3xl font-bold text-primary">{loading ? '—' : '—'}</div>
              <div className="text-sm text-muted-foreground">Day Streak</div>
              </div>
            </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Topics Progress */}
            <div className="lg:col-span-2">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Target className="h-6 w-6 text-primary" />
                Topic Progress
              </h2>
              <div className="space-y-4">
                {overview.topTags.map((topic) => (
                  <div 
                    key={topic.tag}
                    className={cn(
                      "p-4 rounded-xl bg-card border transition-all hover:border-primary/30 cursor-pointer",
                      "border-border/50"
                    )}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">{topic.tag}</h3>
                        <Badge variant="outline" className="text-xs">Tag</Badge>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {topic.count}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <Progress value={100} className="flex-1" />
                      <span className="text-sm font-medium text-primary">{Math.round((topic.count / Math.max(overview.solvedCount,1)) * 100)}%</span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Study Plan */}
            <div>
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <TrendingUp className="h-6 w-6 text-primary" />
                Your Study Plan
              </h2>
              <div className="p-6 rounded-2xl bg-card border border-border/50">
                <div className="space-y-4">
                  {studyPlan.map((week) => (
                    <div 
                      key={week.week}
                      className={cn(
                        "flex items-start gap-3 p-3 rounded-lg transition-colors",
                        week.status === "current" && "bg-primary/10"
                      )}
                    >
                      <div className="mt-0.5">
                        {week.status === "completed" && (
                          <CheckCircle className="h-5 w-5 text-primary" />
                        )}
                        {week.status === "current" && (
                          <div className="h-5 w-5 rounded-full border-2 border-primary bg-primary/20" />
                        )}
                        {week.status === "upcoming" && (
                          <Circle className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Week {week.week}</span>
                          <span className="text-xs text-muted-foreground">
                            {week.problems} problems
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">{week.topic}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="glow" className="w-full mt-6">
                  Continue Learning
                </Button>
              </div>

              {/* Recommendations */}
              <div className="mt-6 p-6 rounded-2xl bg-gradient-to-br from-primary/10 to-transparent border border-primary/20">
                <h3 className="font-semibold mb-2">AI Recommendation</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Based on your solved problems, we surface your top tags. More personalized recommendations will appear once more platforms are connected.
                </p>
                <Button variant="outline" size="sm" className="w-full">
                  View Recommended Problems
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Study;
