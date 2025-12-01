import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { 
  Home, 
  User, 
  Trophy, 
  Calendar, 
  BookOpen, 
  Code, 
  MessageSquare,
  Mail,
  Menu,
  X,
  Bell,
  Globe
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { api, messagingApi } from "@/lib/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navLinks = [
  { href: "/", label: "Home", icon: Home },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/contests", label: "Contests", icon: Calendar },
  { href: "/problems", label: "Problems", icon: Code },
  { href: "/study", label: "Study", icon: BookOpen },

  { href: "/feed", label: "Feed", icon: Globe },
];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [unreadMessages, setUnreadMessages] = useState(0)

  useEffect(() => {
    if (!user) return
    api.safeGet('/social/notifications').then(data => {
      if (data && data.notifications) {
        setNotifications(data.notifications)
        setUnreadCount(data.notifications.filter((n: any) => !n.read).length)
      }
    })
    messagingApi.getUnreadCount().then(data => {
      if (data && typeof data.unreadCount === 'number') {
        setUnreadMessages(data.unreadCount)
      }
    }).catch(() => {})
  }, [user, location.pathname]) // Refresh on nav change too

  const markRead = async () => {
    if (unreadCount === 0) return
    await api.post('/social/notifications/read', {})
    setUnreadCount(0)
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="h-8 w-8 rounded-lg bg-gradient-primary flex items-center justify-center shadow-lg shadow-primary/20 group-hover:shadow-primary/40 transition-shadow">
              <Code className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-3xl font-bold" style={{ fontFamily: "'Great Vibes', cursive" }}>
              Sathi
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.href;
              const to = (link.href === '/profile' && user) ? `/profile?u=${encodeURIComponent(user.username)}` : link.href
              return (
                <Link
                  key={link.href}
                  to={to}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                    isActive 
                      ? "bg-primary/10 text-primary" 
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Auth/User */}
          <div className="hidden lg:flex items-center gap-3">
            {!user ? (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/auth">Sign In</Link>
                </Button>
                <Button variant="glow" asChild>
                  <Link to="/auth?mode=signup">Get Started</Link>
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="icon" className="relative" asChild>
                  <Link to="/threads">
                    <Mail className="h-5 w-5" />
                  </Link>
                </Button>
                <Button variant="ghost" size="icon" className="relative" asChild>
                  <Link to="/chats">
                    <MessageSquare className="h-5 w-5" />
                    {unreadMessages > 0 && (
                      <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-background" />
                    )}
                  </Link>
                </Button>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative" onClick={markRead}>
                      <Bell className="h-5 w-5" />
                      {unreadCount > 0 && (
                        <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-background" />
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80 p-0" align="end">
                    <div className="p-4 border-b font-semibold">Notifications</div>
                    <div className="max-h-[300px] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-sm text-muted-foreground">
                          No notifications
                        </div>
                      ) : (
                        notifications.map(n => (
                          <Link 
                            key={n.id} 
                            to={n.actor?.username ? `/profile?u=${n.actor.username}` : '#'}
                            className={cn("p-4 border-b last:border-0 flex gap-3 text-sm hover:bg-muted/50 transition-colors block", !n.read && "bg-muted/50")}
                          >
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={n.actor?.avatarUrl} />
                              <AvatarFallback>{n.actor?.displayName?.[0] || n.actor?.username?.[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p>{n.message}</p>
                              <p className="text-xs text-muted-foreground mt-1">{new Date(n.createdAt).toLocaleDateString()}</p>
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                  </PopoverContent>
                </Popover>

                <span className="text-sm text-muted-foreground">{user.displayName}</span>
                <Button variant="outline" asChild>
                  <a href={`/profile?u=${encodeURIComponent(user.username)}`}>Profile</a>
                </Button>
                <Button variant="outline" onClick={logout}>Logout</Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-secondary transition-colors"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="lg:hidden py-4 border-t border-border/50 animate-fade-in">
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname === link.href;
                const to = (link.href === '/profile' && user) ? `/profile?u=${encodeURIComponent(user.username)}` : link.href
                return (
                  <Link
                    key={link.href}
                    to={to}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                      isActive 
                        ? "bg-primary/10 text-primary" 
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {link.label}
                  </Link>
                );
              })}
              <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-border/50">
                {!user ? (
                  <>
                    <Button variant="outline" asChild className="w-full">
                      <Link to="/auth">Sign In</Link>
                    </Button>
                    <Button variant="glow" asChild className="w-full">
                      <Link to="/auth?mode=signup">Get Started</Link>
                    </Button>
                  </>
                ) : (
                  <Button variant="outline" className="w-full" onClick={() => { logout(); setIsOpen(false) }}>Logout</Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
