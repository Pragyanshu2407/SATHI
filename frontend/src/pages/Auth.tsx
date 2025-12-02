import { useState, useEffect } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Code, Github, Mail, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { api, setToken } from "@/lib/api";

const Auth = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(searchParams.get("mode") === "signup");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { login, register, user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate(`/profile?u=${encodeURIComponent(user.username)}`, { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (isSignUp) {
        const uname = username || email.split('@')[0];
        const displayName = name || uname;
        // Check username availability first
        const ok = await api.safeGet(`/auth/check-username?username=${encodeURIComponent(uname)}`)
        if (!ok?.available) throw new Error('username_taken');
        
        await register(email, password, uname, displayName);
        // Navigation handled by useEffect when user state updates
      } else {
        await login(email, password);
        // Navigation handled by useEffect when user state updates
      }
    } catch (err: any) {
      console.error(err)
      if (err.message === 'username_taken') {
        setError('Username is already taken.');
      } else {
        setError(isSignUp ? 'Sign up failed. Try again later.' : 'Sign in failed. Check your credentials.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Form */}
      <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 lg:px-24">
        <div className="max-w-md w-full mx-auto">
          {/* Back to home */}
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          {/* Logo */}
          <div className="flex items-center gap-2 mb-8">
            <div className="h-10 w-10 rounded-xl bg-gradient-primary flex items-center justify-center shadow-lg shadow-primary/20">
              <Code className="h-6 w-6 text-primary-foreground" />
            </div>
            <span className="text-3xl font-bold" style={{ fontFamily: "'Great Vibes', cursive" }}>
              Sathi
            </span>
          </div>
          {error && (
            <div className="mb-4 text-red-500 text-sm">{error}</div>
          )}

          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">
              {isSignUp ? "Create an account" : "Welcome back"}
            </h1>
            <p className="text-muted-foreground">
              {isSignUp 
                ? "Start tracking your competitive programming journey"
                : "Sign in to continue to your dashboard"
              }
            </p>
          </div>



          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required={isSignUp}
                />
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">{isSignUp ? 'Email' : 'Email or Username'}</Label>
              <Input
                id="email"
                type={isSignUp ? "email" : "text"}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {isSignUp && (
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  placeholder="yourhandle"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {!isSignUp && (
              <div className="flex justify-end">
                <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
            )}

            <Button variant="glow" className="w-full" size="lg">
              {isSignUp ? "Create Account" : "Sign In"}
            </Button>
          </form>

          {/* Toggle mode */}
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-primary hover:underline font-medium"
            >
              {isSignUp ? "Sign in" : "Sign up"}
            </button>
          </p>
        </div>
      </div>

      {/* Right Panel - Visual */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-background" />
        <div className="absolute inset-0 bg-grid opacity-20" />
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary/30 rounded-full blur-[150px]" />
        
        <div className="relative z-10 flex flex-col justify-center px-16">
          <div className="space-y-6 max-w-lg">
            <h2 className="text-4xl font-bold">
              Track Your
              <br />
              <span className="text-gradient">Coding Journey</span>
            </h2>
            <p className="text-muted-foreground text-lg">
              Connect all your competitive programming profiles in one place. 
              Track progress, compare rankings, and connect with fellow coders.
            </p>
            
            <div className="grid grid-cols-3 gap-4 pt-8">
              {['Codeforces', 'LeetCode', 'CodeChef', 'AtCoder', 'HackerEarth', 'GFG'].map((platform) => (
                <div 
                  key={platform}
                  className="px-3 py-2 rounded-lg bg-card/50 border border-border/50 text-center text-sm"
                >
                  {platform}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
