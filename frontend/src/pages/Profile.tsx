import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BentoCard } from "@/components/profile/BentoCard";
import { ContributionHeatmap } from "@/components/profile/ContributionHeatmap";
import { PlatformStats } from "@/components/profile/PlatformStats";
import { SkillsRadar } from "@/components/profile/SkillsRadar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  User,
  MapPin,
  Calendar,
  Link as LinkIcon,
  Github,
  Twitter,
  Edit,
  Settings,
  Trophy,
  Target,
  TrendingUp,
  Code,
  Activity,
  Mail,
  MessageSquare,
  Linkedin,
  Clock,
  ExternalLink,
  Bell,
  Filter,
  X
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useSearchParams, Link } from "react-router-dom";
import { cn } from "@/lib/utils";
 
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

function PlatformInput({ icon: Icon, name, prefix, value, onChange }: { icon: any, name: string, prefix: string, value: string, onChange: (val: string) => void }) {
  return (
    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
      <div className="flex items-center gap-2 w-40 shrink-0 text-muted-foreground">
        <Icon className="h-5 w-5" />
        <span className="font-medium text-foreground">{name}</span>
      </div>
      <div className="flex-1 flex items-center border rounded-md px-3 py-2 bg-background focus-within:ring-1 focus-within:ring-ring transition-all">
        <span className="text-muted-foreground whitespace-nowrap select-none mr-0.5 text-sm">{prefix}</span>
        <input 
          className="flex-1 bg-transparent outline-none min-w-0 text-sm"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="username"
        />
        {value && (
          <button onClick={() => onChange('')} className="ml-2 text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}

type LeaderRow = { rank: number, posts: number, followers: number, problems: number }

const Profile = () => {
  const { user, refresh } = useAuth()
  const [searchParams] = useSearchParams()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [viewUser, setViewUser] = useState<Record<string, any> | null>(null)
  const [stats, setStats] = useState<LeaderRow | null>(null)
  const [problemsTotal, setProblemsTotal] = useState<number | null>(null)
  const [recent, setRecent] = useState<Array<{ id: string, content: string, createdAt: string }>>([])
  const [open, setOpen] = useState(false)
  const [displayName, setDisplayName] = useState("")
  const [bio, setBio] = useState("")
  const [website, setWebsite] = useState("")
  const [codeforces, setCodeforces] = useState("")
  const [codechef, setCodechef] = useState("")
  const [leetcode, setLeetcode] = useState("")
  const [atcoder, setAtcoder] = useState("")
  const [hackerearth, setHackerearth] = useState("")
  const [gfg, setGfg] = useState("")
  const [code360, setCode360] = useState("")
  const [coderbyte, setCoderbyte] = useState("")
  const [github, setGithub] = useState("")
  const [linkedin, setLinkedin] = useState("")
  const [twitter, setTwitter] = useState("")
  const [saving, setSaving] = useState(false)
  const [newUsername, setNewUsername] = useState("")
  const [avatarUrl, setAvatarUrl] = useState("")
  const [usernameMsg, setUsernameMsg] = useState<string | null>(null)

  const [isFollowing, setIsFollowing] = useState(false)
  const [followersCount, setFollowersCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const isLoading = !viewUser

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [realTimeChats, setRealTimeChats] = useState(true)
  const [threadMessages, setThreadMessages] = useState(true)

  useEffect(() => {
    const targetKey = searchParams.get('u')
    if (targetKey && (!viewUser || (viewUser.id !== targetKey && viewUser.username !== targetKey))) {
      setViewUser(null)
      window.scrollTo(0, 0)
      api.safeGet(`/users/${targetKey}`).then((data) => {
        if (data && data.user) {
          setViewUser(data.user)
        } else {
          return api.safeGet(`/users/by-username/${targetKey}`).then((d2) => {
            if (d2 && d2.user) setViewUser(d2.user)
          })
        }
      })
    } else if (!targetKey) {
      setViewUser(user || null)
    }
  }, [searchParams, user?.id])

  useEffect(() => {
    const id = viewUser?.id
    if (!id) return
    
    // Fetch social stats (isFollowing, counts)
    // Always fetch from API to ensure accuracy, as viewUser._count might be stale or have swapped relations
    api.safeGet(`/social/users/${id}/social-stats`).then((data) => {
      if (data) {
        setIsFollowing(data.isFollowing)
        setFollowersCount(data.followersCount)
        setFollowingCount(data.followingCount)
      }
    })

    api.safeGet('/users/leaderboard').then((data) => {
      const row = (data?.rows || []).find((r: { user: { id: string }, rank: number, posts: number, followers: number, problems: number }) => r.user.id === id)
      if (row) setStats({ rank: row.rank, posts: row.posts, followers: row.followers, problems: row.problems })
    })
    api.safeGet('/social/feed').then((data) => {
      const mine = (data?.posts || []).filter((p: { authorId: string, id: string, content: string, createdAt: string }) => p.authorId === id).slice(0,4)
      setRecent(mine.map((p: { authorId: string, id: string, content: string, createdAt: string }) => ({ id: p.id, content: p.content, createdAt: p.createdAt })))
    })
  }, [viewUser?.id, user?.id])

  useEffect(() => {
    const sum = async () => {
      // Use platformStats if available (new method)
      if (viewUser?.platformStats && Array.isArray(viewUser.platformStats)) {
        const total = viewUser.platformStats.reduce((acc: number, curr: { problemsSolved?: number }) => acc + (curr.problemsSolved || 0), 0)
        setProblemsTotal(total)
        return
      }

      // Fallback to old method (profile fields)
      const p = viewUser?.profile
      if (!p) return setProblemsTotal(null)
      const overrides = [
        p.codeforcesSolved, p.leetcodeSolved, p.codechefSolved, p.gfgSolved,
        p.code360Solved,
        p.hackerearthSolved, p.coderbyteSolved
      ].filter(v => typeof v === 'number' && isFinite(v)) as number[]
      let total = overrides.reduce((a, b) => a + (b || 0), 0)
      
      setProblemsTotal(total)
    }
    sum()
  }, [viewUser?.profile, viewUser?.platformStats])
  useEffect(() => {
    if (!user) return
    setDisplayName(user.displayName || "")
    setBio(user.profile?.bio || "")
    setWebsite(user.profile?.website || "")
    setCodeforces(user.profile?.codeforces || "")
    setCodechef(user.profile?.codechef || "")
    setLeetcode(user.profile?.leetcode || "")
    setAtcoder(user.profile?.atcoder || "")
    setHackerearth(user.profile?.hackerearth || "")
    setGfg(user.profile?.gfg || "")
    setCode360(user.profile?.code360 || "")
    setCoderbyte(user.profile?.coderbyte || "")
    setGithub(user.profile?.github || "")
    setLinkedin(user.profile?.linkedin || "")
    setTwitter(user.profile?.twitter || "")
    setAvatarUrl(user.avatarUrl || "")
    
    setRealTimeChats(user.profile?.realTimeChats ?? true)
    setThreadMessages(user.profile?.threadMessages ?? true)
  }, [user])
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="pt-20 pb-12">
          <div className="container mx-auto px-4">
            <div className="relative mb-8">
              <div className="h-48 rounded-2xl bg-gradient-to-r from-primary/20 via-primary/10 to-transparent animate-pulse" />
              <div className="absolute -bottom-16 left-8 flex items-end gap-6">
                <div className="h-32 w-32 rounded-full bg-secondary animate-pulse border-4 border-background" />
              </div>
            </div>
            <div className="mt-20 mb-8 px-8">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="space-y-2 w-full max-w-md">
                  <div className="h-8 w-48 bg-secondary rounded-md animate-pulse" />
                  <div className="h-4 w-32 bg-secondary/80 rounded-md animate-pulse" />
                  <div className="h-16 w-full bg-card rounded-xl border border-border/50 animate-pulse" />
                </div>
                <div className="flex gap-6 text-center">
                  {[1,2,3].map((i) => (
                    <div key={i} className="space-y-1">
                      <div className="h-7 w-12 bg-secondary rounded-md animate-pulse" />
                      <div className="h-3 w-16 bg-secondary/80 rounded-md animate-pulse" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 px-4 md:px-8">
              <div className="md:col-span-2 lg:col-span-3 h-56 rounded-2xl bg-card border border-border/50 animate-pulse" />
              <div className="md:col-span-2 h-40 rounded-2xl bg-card border border-border/50 animate-pulse" />
              <div className="h-40 rounded-2xl bg-card border border-border/50 animate-pulse" />
              <div className="lg:col-span-2 h-56 rounded-2xl bg-card border border-border/50 animate-pulse" />
              <div className="h-48 rounded-2xl bg-card border border-border/50 animate-pulse" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-20 pb-12">
        <div className="container mx-auto px-4">
          {/* Header Section */}
          <div className="relative mb-8">
            {/* Cover gradient */}
            <div className="h-48 rounded-2xl bg-gradient-to-r from-primary/20 via-primary/10 to-transparent" />
            
            {/* Profile info overlay */}
            <div className="absolute -bottom-16 left-8 flex items-end gap-6">
              <Avatar className="h-32 w-32 border-4 border-background shadow-xl">
                <AvatarImage src={viewUser?.avatarUrl} />
                <AvatarFallback className="text-4xl font-bold bg-primary/10 text-primary">
                  {viewUser?.displayName?.[0]?.toUpperCase() || viewUser?.username?.[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
            </div>

            {/* Edit button */}
            <div className="absolute bottom-4 right-4 flex gap-2">
              {(!searchParams.get('u') || searchParams.get('u') === user?.id || searchParams.get('u') === user?.username) && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)}>
                    <Settings className="h-4 w-4 mr-2" />
                    Settings
                  </Button>
                  <Button variant="glow" size="sm" onClick={() => setOpen(true)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Profile
                  </Button>
                </>
              )}
            </div>
          </div>

          {open && (
            <div className="fixed inset-0 z-50 bg-background">
              <div className="container mx-auto px-4 py-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-semibold">Edit Profile</h2>
                  <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
                </div>
                <Tabs defaultValue="basic" className="mt-6 grid md:grid-cols-[220px_1fr] gap-6 items-start">
                  <TabsList className="md:flex md:flex-col gap-2 bg-transparent p-0 mt-4 md:mt-8">
                    <TabsTrigger value="basic" className="justify-start w-full data-[state=active]:bg-muted">Basic Info</TabsTrigger>
                    <TabsTrigger value="avatar" className="justify-start w-full data-[state=active]:bg-muted">Avatar</TabsTrigger>
                    <TabsTrigger value="platforms" className="justify-start w-full data-[state=active]:bg-muted">Coding Platforms</TabsTrigger>
                    <TabsTrigger value="social" className="justify-start w-full data-[state=active]:bg-muted">Social Links</TabsTrigger>
                  </TabsList>
                  <div className="max-h-[calc(100vh-180px)] overflow-y-auto pr-2">
                    <TabsContent value="basic">
                      <div className="space-y-4">
                        <div className="grid gap-2">
                          <Label htmlFor="displayName">Name</Label>
                          <Input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="bio">Summary</Label>
                          <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={4} />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="website">Website</Label>
                          <Input id="website" value={website} onChange={(e) => setWebsite(e.target.value)} />
                        </div>
                      </div>
                    </TabsContent>
                    <TabsContent value="avatar">
                      <div className="space-y-4">
                        <div className="flex items-center gap-4 mb-6">
                          <Avatar className="h-20 w-20 border-2 border-border">
                            <AvatarImage src={avatarUrl} />
                            <AvatarFallback className="text-2xl font-bold">
                              {displayName?.[0]?.toUpperCase() || "U"}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-medium">Current Avatar</h3>
                            <p className="text-sm text-muted-foreground">Select a preset below or clear to use initials</p>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="mt-2"
                              onClick={() => setAvatarUrl("")}
                            >
                              Reset to Initials
                            </Button>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                          {["Felix", "Aneka", "Zack", "Molly", "Bear", "Caleb", "Jack", "Aiden", "Sarah", "Luna"].map((seed) => {
                            const url = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`
                            return (
                              <button
                                key={seed}
                                className={cn(
                                  "relative aspect-square rounded-xl overflow-hidden border-2 transition-all hover:scale-105",
                                  avatarUrl === url ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-primary/50"
                                )}
                                onClick={() => setAvatarUrl(url)}
                              >
                                <img src={url} alt={seed} className="w-full h-full object-cover" />
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </TabsContent>
                    <TabsContent value="platforms">
                      <div className="space-y-4">
                        <PlatformInput icon={Code} name="Codeforces" prefix="codeforces.com/profile/" value={codeforces} onChange={setCodeforces} />
                        <PlatformInput icon={Code} name="LeetCode" prefix="leetcode.com/" value={leetcode} onChange={setLeetcode} />
                        <PlatformInput icon={Code} name="CodeChef" prefix="codechef.com/users/" value={codechef} onChange={setCodechef} />
                        <PlatformInput icon={Code} name="AtCoder" prefix="atcoder.jp/users/" value={atcoder} onChange={setAtcoder} />
                        <PlatformInput icon={Code} name="HackerEarth" prefix="hackerearth.com/@" value={hackerearth} onChange={setHackerearth} />
                        <PlatformInput icon={Code} name="GeeksforGeeks" prefix="geeksforgeeks.org/user/" value={gfg} onChange={setGfg} />
                        <PlatformInput icon={Code} name="Code360" prefix="naukri.com/code360/profile/" value={code360} onChange={setCode360} />
                        <PlatformInput icon={Code} name="Coderbyte" prefix="coderbyte.com/profile/" value={coderbyte} onChange={setCoderbyte} />
                      </div>
                    </TabsContent>
                    <TabsContent value="social">
                      <div className="space-y-4">
                        <PlatformInput icon={Github} name="GitHub" prefix="github.com/" value={github} onChange={setGithub} />
                        <PlatformInput icon={Linkedin} name="LinkedIn" prefix="linkedin.com/in/" value={linkedin} onChange={setLinkedin} />
                        <PlatformInput icon={Twitter} name="X (Twitter)" prefix="twitter.com/" value={twitter} onChange={setTwitter} />
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                          <div className="flex items-center gap-2 w-40 shrink-0 text-muted-foreground">
                            <LinkIcon className="h-5 w-5" />
                            <span className="font-medium text-foreground">Website</span>
                          </div>
                          <div className="flex-1 flex items-center border rounded-md px-3 py-2 bg-background focus-within:ring-1 focus-within:ring-ring transition-all">
                            <input 
                              className="flex-1 bg-transparent outline-none min-w-0 text-sm"
                              value={website}
                              onChange={(e) => setWebsite(e.target.value)}
                              placeholder="https://your-website.com"
                            />
                            {website && (
                              <button onClick={() => setWebsite('')} className="ml-2 text-muted-foreground hover:text-foreground transition-colors">
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </TabsContent>
                  </div>
                </Tabs>
                <div className="sticky bottom-0 left-0 right-0 bg-background mt-6 border-t">
                  <div className="container mx-auto px-4 py-4 flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button variant="glow" disabled={saving} onClick={async () => {
                      setSaving(true)
                      const websiteValue = (() => {
                        const w = (website || '').trim()
                        if (!w) return undefined
                        if (w.startsWith('http://') || w.startsWith('https://')) return w
                        return undefined
                      })()
                      const handles: Record<string, string> = {}
                      if (codeforces !== undefined) handles.codeforces = codeforces.trim()
                      if (codechef !== undefined) handles.codechef = codechef.trim()
                      if (leetcode !== undefined) handles.leetcode = leetcode.trim()
                      if (atcoder !== undefined) handles.atcoder = atcoder.trim()
                      if (hackerearth !== undefined) handles.hackerearth = hackerearth.trim()
                      if (gfg !== undefined) handles.gfg = gfg.trim()
                      if (code360 !== undefined) handles.code360 = code360.trim()
                      if (coderbyte !== undefined) handles.coderbyte = coderbyte.trim()
                      if (github !== undefined) handles.github = github.trim()
                      if (linkedin !== undefined) handles.linkedin = linkedin.trim()
                      if (twitter !== undefined) handles.twitter = twitter.trim()
                      const solved: Record<string, number> = {}
                      const body: Record<string, unknown> = {
                        displayName: displayName?.trim() || undefined,
                        avatarUrl: avatarUrl || null,
                        bio: bio?.trim() || undefined,
                        website: websiteValue,
                        handles: Object.keys(handles).length ? handles : undefined,
                        // settings: {}, // Don't overwrite settings here
                        solved: Object.keys(solved).length ? solved : undefined
                      }
                      try {
                        const res = await api.put('/users/me', body)
                        if (res && res.user) {
                          await refresh()
                          setOpen(false)
                        }
                      } catch (e) {
                        // ignore
                      } finally {
                        setSaving(false)
                      }
                    }}>Save</Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {settingsOpen && (
            <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-card w-full max-w-md rounded-xl border shadow-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold">Settings</h2>
                  <Button variant="ghost" size="sm" onClick={() => setSettingsOpen(false)}>Close</Button>
                </div>
                
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Allow Messages</Label>
                      <p className="text-sm text-muted-foreground">Allow other users to send you direct messages</p>
                    </div>
                    <Switch checked={realTimeChats} onCheckedChange={setRealTimeChats} />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Allow Threads</Label>
                      <p className="text-sm text-muted-foreground">Allow other users to start threads with you</p>
                    </div>
                    <Switch checked={threadMessages} onCheckedChange={setThreadMessages} />
                  </div>
                </div>

                <div className="mt-8 flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setSettingsOpen(false)}>Cancel</Button>
                  <Button onClick={async () => {
                    setSaving(true)
                    try {
                      const res = await api.put('/users/me', {
                        settings: {
                          realTimeChats,
                          threadMessages
                        }
                      })
                      if (res && res.user) {
                        await refresh()
                        setSettingsOpen(false)
                      }
                    } catch (e) {
                      // ignore
                    } finally {
                      setSaving(false)
                    }
                  }} disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Profile Details */}
          <div className="mt-20 mb-8 px-8">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold">{viewUser?.displayName || viewUser?.email}</h1>

                <div className="flex flex-col gap-1">
                  <p className="text-muted-foreground">@{viewUser?.username}</p>
                  
                  {/* Action Buttons Row */}
                  {user && viewUser && user.id !== viewUser.id && (
                    <div className="flex items-center gap-2 mt-2">
                      <Button 
                        size="sm" 
                        variant={isFollowing ? "secondary" : "default"}
                        className="h-8"
                        onClick={async () => {
                          if (isFollowing) {
                            await api.post(`/social/unfollow/${viewUser.id}`)
                            setIsFollowing(false)
                            setFollowersCount(prev => Math.max(0, prev - 1))
                          } else {
                            await api.post(`/social/follow/${viewUser.id}`)
                            setIsFollowing(true)
                            setFollowersCount(prev => prev + 1)
                          }
                        }}
                      >
                        {isFollowing ? 'Unfollow' : 'Follow'}
                      </Button>
                      {viewUser?.id && viewUser?.profile?.realTimeChats !== false && (
                        <Link to={`/chats/${viewUser.id}`}>
                          <Button size="sm" variant="outline" className="h-8">
                            <MessageSquare className="h-3.5 w-3.5 mr-2" />
                            Message
                          </Button>
                        </Link>
                      )}
                      {viewUser?.username && viewUser?.profile?.threadMessages !== false && (
                        <Link to={`/threads?compose=${viewUser.username}`}>
                          <Button size="sm" variant="outline" className="h-8">
                            <Mail className="h-3.5 w-3.5 mr-2" />
                            Thread
                          </Button>
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                {searchParams.get('needUsername') === '1' && user && (viewUser?.id === user.id) && (
                  <div className="mt-3 p-3 border rounded-lg bg-card">
                    <div className="text-xs mb-2">Choose a username to complete sign up</div>
                    <div className="flex gap-2">
                      <Input placeholder="yourhandle" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} />
                      <Button size="sm" onClick={async () => {
                        setUsernameMsg(null)
                        if (!newUsername) { setUsernameMsg('Enter a username'); return }
                        const ok = await api.safeGet(`/auth/check-username?username=${encodeURIComponent(newUsername)}`)
                        if (!ok?.available) { setUsernameMsg('Username is taken'); return }
                        const res = await api.safePost('/users/me/username', { username: newUsername })
                        if (res && res.user) {
                          await refresh()
                          setUsernameMsg('Saved')
                          const params = new URLSearchParams(window.location.search)
                          params.set('u', newUsername)
                          params.delete('needUsername')
                          const url = `${window.location.pathname}?${params.toString()}`
                          window.history.replaceState(null, '', url)
                        }
                      }}>Save</Button>
                    </div>
                    {usernameMsg && (<div className="text-xs mt-2 text-muted-foreground">{usernameMsg}</div>)}
                  </div>
                )}
                <p className="mt-4 text-muted-foreground max-w-lg">
                  {user?.profile?.bio || ""}
                </p>

                <div className="flex flex-col gap-4 mt-6">
                  {/* Socials */}
                  <div className="flex flex-wrap gap-2">
                    {viewUser?.profile?.website && (
                      <a href={viewUser.profile.website} target="_blank" rel="noopener noreferrer">
                        <Badge variant="secondary" className="gap-1.5 py-1 px-3 hover:bg-secondary/80">
                          <LinkIcon className="h-3.5 w-3.5" />
                          Website
                        </Badge>
                      </a>
                    )}
                    {viewUser?.profile?.github && (
                      <a href={`https://github.com/${viewUser.profile.github.replace('https://github.com/','')}`} target="_blank" rel="noopener noreferrer">
                        <Badge variant="secondary" className="gap-1.5 py-1 px-3 hover:bg-secondary/80">
                          <Github className="h-3.5 w-3.5" />
                          GitHub
                        </Badge>
                      </a>
                    )}
                    {viewUser?.profile?.linkedin && (
                      <a href={viewUser.profile.linkedin.startsWith('http') ? viewUser.profile.linkedin : `https://linkedin.com/in/${viewUser.profile.linkedin}`} target="_blank" rel="noopener noreferrer">
                        <Badge variant="secondary" className="gap-1.5 py-1 px-3 hover:bg-secondary/80">
                          <Linkedin className="h-3.5 w-3.5" />
                          LinkedIn
                        </Badge>
                      </a>
                    )}
                    {viewUser?.profile?.twitter && (
                      <a href={viewUser.profile.twitter.startsWith('http') ? viewUser.profile.twitter : `https://twitter.com/${viewUser.profile.twitter}`} target="_blank" rel="noopener noreferrer">
                        <Badge variant="secondary" className="gap-1.5 py-1 px-3 hover:bg-secondary/80">
                          <Twitter className="h-3.5 w-3.5" />
                          Twitter
                        </Badge>
                      </a>
                    )}
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground ml-1 px-2 py-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Joined {viewUser?.createdAt ? new Date(viewUser.createdAt).toLocaleDateString() : ''}
                    </span>
                  </div>

                  {/* Coding Platforms */}
                  {(viewUser?.profile?.codeforces || viewUser?.profile?.leetcode || viewUser?.profile?.coderbyte) && (
                    <div className="flex flex-wrap gap-2">
                      {viewUser?.profile?.codeforces && (
                        <a href={`https://codeforces.com/profile/${viewUser.profile.codeforces}`} target="_blank" rel="noopener noreferrer">
                          <Badge variant="outline" className="gap-1.5 py-1 px-3 hover:bg-secondary/50 border-red-500/30 text-red-500">
                            <Code className="h-3.5 w-3.5" />
                            Codeforces
                          </Badge>
                        </a>
                      )}
                      {viewUser?.profile?.leetcode && (
                        <a href={`https://leetcode.com/${viewUser.profile.leetcode}`} target="_blank" rel="noopener noreferrer">
                          <Badge variant="outline" className="gap-1.5 py-1 px-3 hover:bg-secondary/50 border-yellow-500/30 text-yellow-500">
                            <Code className="h-3.5 w-3.5" />
                            LeetCode
                          </Badge>
                        </a>
                      )}
                      {viewUser?.profile?.coderbyte && (
                        <a href={`https://coderbyte.com/profile/${viewUser.profile.coderbyte}`} target="_blank" rel="noopener noreferrer">
                          <Badge variant="outline" className="gap-1.5 py-1 px-3 hover:bg-secondary/50 border-blue-500/30 text-blue-500">
                            <Code className="h-3.5 w-3.5" />
                            Coderbyte
                          </Badge>
                        </a>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 mt-4" />
              </div>
              
              <div className="flex gap-6 text-center">
                <div>
                  <div className="text-2xl font-bold">{followersCount}</div>
                  <div className="text-sm text-muted-foreground">Followers</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">{followingCount}</div>
                  <div className="text-sm text-muted-foreground">Following</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">{viewUser?._count?.posts ?? (stats ? stats.posts : '—')}</div>
                  <div className="text-sm text-muted-foreground">Posts</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-primary">{problemsTotal ?? '—'}</div>
                  <div className="text-sm text-muted-foreground">Problems</div>
                </div>
              </div>
            </div>
          </div>

          {/* Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 px-4 md:px-8">
            {/* Contribution Heatmap - Full width */}
            <BentoCard 
              className="md:col-span-2 lg:col-span-3"
              title="Contribution Activity"
              subtitle="Your coding activity over the past year"
              icon={<Activity className="h-5 w-5" />}
            >
              <ContributionHeatmap profile={viewUser?.profile} />
            </BentoCard>

            {/* Platform Stats - 2 columns */}
            <BentoCard 
              className="md:col-span-2"
              title="Platform Stats"
              subtitle="Your performance across platforms"
              icon={<Code className="h-5 w-5" />}
            >
              <PlatformStats 
                platformStats={viewUser?.platformStats} 
                userId={viewUser?.id} 
                onUpdate={refresh} 
              />
            </BentoCard>

            {/* Global Rank */}
            <BentoCard 
              title="Global Rank"
              subtitle="Sathi leaderboard"
              icon={<Trophy className="h-5 w-5" />}
            >
              <div className="flex flex-col items-center justify-center py-8">
                <div className="text-5xl font-bold text-gradient">{stats ? `#${stats.rank}` : '—'}</div>
                <div className="text-sm text-muted-foreground mt-2">Your rank on Sathi</div>
              </div>
            </BentoCard>

            {/* Skills Radar */}
            <BentoCard 
              className="lg:col-span-2"
              title="Skills Analysis"
              subtitle="Based on problems solved"
              icon={<Target className="h-5 w-5" />}
            >
              <SkillsRadar platformStats={viewUser?.platformStats} />
            </BentoCard>

            {/* Recent Activity */}
            <BentoCard 
              title="Recent Activity"
              subtitle="Latest submissions"
              icon={<Activity className="h-5 w-5" />}
            >
              <div className="space-y-3">
                {(() => {
                  // Merge posts and platform activity
                  const activities: Array<{
                    id: string, 
                    type: 'post' | 'submission', 
                    title: string, 
                    platform?: string, 
                    timestamp: number,
                    badge?: string
                  }> = []

                  // Add posts
                  recent.forEach(p => {
                    activities.push({
                      id: `post-${p.id}`,
                      type: 'post',
                      title: p.content,
                      platform: 'Sathi',
                      timestamp: new Date(p.createdAt).getTime(),
                      badge: 'Post'
                    })
                  })

                  // Add platform activity
                  if (viewUser?.platformStats) {
                    viewUser.platformStats.forEach((stat: any) => {
                      if (stat.recentActivity && Array.isArray(stat.recentActivity)) {
                        stat.recentActivity.forEach((act: any) => {
                          // act: { title, timestamp (seconds or ms), platform, type }
                          // LeetCode/CF timestamps are in seconds usually, need to check scraper
                          // LeetCode: timestamp is string seconds? "173..."
                          // Codeforces: creationTimeSeconds (number)
                          
                          let ts = Number(act.timestamp)
                          if (ts < 10000000000) ts *= 1000 // Convert seconds to ms
                          
                          activities.push({
                            id: `${stat.platformName}-${act.title}-${ts}`,
                            type: 'submission',
                            title: act.title,
                            platform: stat.platformName, // e.g. LEETCODE
                            timestamp: ts,
                            badge: act.type || 'Solved'
                          })
                        })
                      }
                    })
                  }

                  // Sort desc
                  activities.sort((a, b) => b.timestamp - a.timestamp)
                  
                  // Take top 6
                  const top = activities.slice(0, 6)

                  if (top.length === 0) return <div className="text-muted-foreground text-sm">No recent activity</div>

                  return top.map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                      <div className="flex flex-col gap-0.5 max-w-[70%]">
                        <span className="text-sm font-medium truncate" title={item.title}>{item.title}</span>
                        <span className="text-xs text-muted-foreground capitalize">
                          {item.platform?.toLowerCase()}
                        </span>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant={item.type === 'post' ? 'secondary' : 'outline'} className={cn(
                          "text-[10px] h-5 px-1.5 font-normal",
                          item.badge === 'Accepted' ? "border-green-500/30 text-green-500" : 
                          item.badge === 'Participated' ? "border-blue-500/30 text-blue-500" : ""
                        )}>
                          {item.badge}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {(() => {
                             const diff = (Date.now() - item.timestamp) / 1000
                             if (diff < 60) return 'Just now'
                             if (diff < 3600) return `${Math.floor(diff/60)}m ago`
                             if (diff < 86400) return `${Math.floor(diff/3600)}h ago`
                             return `${Math.floor(diff/86400)}d ago`
                          })()}
                        </span>
                      </div>
                    </div>
                  ))
                })()}
              </div>
            </BentoCard>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Profile;
