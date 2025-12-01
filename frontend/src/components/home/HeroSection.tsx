import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight, Zap, Users, TrendingUp } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-grid opacity-30" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] animate-pulse-slow" style={{ animationDelay: '2s' }} />
      
      <div className="container mx-auto px-4 pt-20 pb-16 relative z-10">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium animate-fade-in">
            <Zap className="h-4 w-4" />
            Track 8+ Competitive Programming Platforms
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight animate-fade-in" style={{ animationDelay: '0.1s' }}>
            Your Complete
            <br />
            <span className="text-gradient">Coding Journey</span>
            <br />
            in One Place
          </h1>

          {/* Subtitle */}
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: '0.2s' }}>
            Unite your competitive programming profiles from Codeforces, LeetCode, CodeChef, 
            and more. Track progress, compare rankings, and connect with fellow coders.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <Button variant="hero" size="xl" asChild>
              <Link to="/auth?mode=signup">
                Get Started Free
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Button variant="outline" size="xl" asChild>
              <Link to="/leaderboard">
                View Leaderboard
              </Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 pt-12 animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <div className="space-y-2">
              <div className="text-3xl sm:text-4xl font-bold text-gradient">8+</div>
              <div className="text-sm text-muted-foreground">Platforms Supported</div>
            </div>
            <div className="space-y-2">
              <div className="text-3xl sm:text-4xl font-bold text-gradient">Growing</div>
              <div className="text-sm text-muted-foreground">Community</div>
            </div>
            <div className="space-y-2">
              <div className="text-3xl sm:text-4xl font-bold text-gradient">13K+</div>
              <div className="text-sm text-muted-foreground">Problems Tracked</div>
            </div>
          </div>
        </div>

        {/* Platform Logos */}
        <div className="mt-20 animate-fade-in" style={{ animationDelay: '0.5s' }}>
          <p className="text-center text-sm text-muted-foreground mb-8">
            Integrates with all major competitive programming platforms
          </p>
          <div className="flex flex-wrap justify-center gap-8 items-center opacity-60">
            {['Codeforces', 'LeetCode', 'CodeChef', 'AtCoder', 'Coderbyte', 'HackerEarth', 'GFG', 'Code360'].map((platform) => (
              <div 
                key={platform} 
                className="px-4 py-2 rounded-lg bg-secondary/50 text-sm font-medium hover:bg-secondary transition-colors"
              >
                {platform}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
