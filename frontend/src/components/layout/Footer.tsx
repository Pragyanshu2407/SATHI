import { Link } from "react-router-dom";
import { Code, Github, Twitter, Linkedin } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border/50 bg-card/30">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-primary flex items-center justify-center">
                <Code className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold">
                One<span className="text-gradient">Profile</span>
              </span>
            </Link>
            <p className="text-sm text-muted-foreground">
              Track your competitive programming journey across all platforms in one place.
            </p>
            <div className="flex gap-4">
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Github className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Platform */}
          <div>
            <h4 className="font-semibold mb-4">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/leaderboard" className="hover:text-primary transition-colors">Leaderboard</Link></li>
              <li><Link to="/contests" className="hover:text-primary transition-colors">Contests</Link></li>
              <li><Link to="/problems" className="hover:text-primary transition-colors">Problems</Link></li>
              <li><Link to="/study" className="hover:text-primary transition-colors">Study Guide</Link></li>
            </ul>
          </div>

          {/* Platforms */}
          <div>
            <h4 className="font-semibold mb-4">Supported Platforms</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Codeforces</li>
              <li>LeetCode</li>
              <li>CodeChef</li>
              <li>AtCoder</li>
              <li>GeeksforGeeks</li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-semibold mb-4">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-primary transition-colors">Terms of Service</Link></li>
              <li><Link to="/contact" className="hover:text-primary transition-colors">Contact Us</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border/50 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} OneProfile. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
