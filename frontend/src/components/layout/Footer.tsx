import { Link } from "react-router-dom";
import { Code, Github, Twitter, Linkedin } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border/50 bg-card/30">
      <div className="container mx-auto px-4 py-8 flex justify-center">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-primary flex items-center justify-center">
            <Code className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-3xl font-bold" style={{ fontFamily: "'Great Vibes', cursive" }}>
            Sathi
          </span>
        </Link>
      </div>
    </footer>
  );
}
