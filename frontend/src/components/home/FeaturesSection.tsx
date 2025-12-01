import { 
  BarChart3, 
  Users, 
  Calendar, 
  BookOpen, 
  Code, 
  MessageSquare,
  Trophy,
  Target,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: BarChart3,
    title: "Unified Dashboard",
    description: "Track your progress across all platforms with a beautiful bento-style dashboard and contribution heatmap.",
    className: "md:col-span-2",
  },
  {
    icon: Trophy,
    title: "Global Rankings",
    description: "See how you rank against other users based on combined performance across platforms.",
  },
  {
    icon: Calendar,
    title: "Contest Calendar",
    description: "Never miss a contest with our unified calendar showing upcoming competitions from all platforms.",
  },
  {
    icon: Target,
    title: "Skill Analysis",
    description: "AI-powered skill assessment based on the problems you've solved across different topics.",
    className: "md:col-span-2",
  },
  {
    icon: BookOpen,
    title: "Study Guide",
    description: "Personalized recommendations on what topics to study based on your current skillset.",
  },
  {
    icon: Code,
    title: "Problem Finder",
    description: "Filter and find problems across all platforms by topic, difficulty, and status.",
  },
  {
    icon: Users,
    title: "Social Network",
    description: "Follow other coders, share your achievements, and build your competitive programming network.",
    className: "md:col-span-2",
  },
  {
    icon: MessageSquare,
    title: "Messaging",
    description: "Connect with fellow programmers through real-time or thread-based messaging.",
  },
];

export function FeaturesSection() {
  return (
    <section className="py-24 relative">
      <div className="absolute inset-0 bg-gradient-dark opacity-50" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            Powerful Features
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Everything You Need to
            <br />
            <span className="text-gradient">Level Up</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Sathi brings together all the tools you need to track, analyze, and improve your competitive programming skills.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className={cn(
                  "group p-6 rounded-2xl bg-card/50 border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5",
                  feature.className
                )}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
