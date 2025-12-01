import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { MessageSquare, Heart, Share2, UserPlus, Send, Image as ImageIcon, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";

export default function Feed() {
  const [posts, setPosts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [newPost, setNewPost] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const [achievementTitle, setAchievementTitle] = useState("")
  const [achievementPlatform, setAchievementPlatform] = useState("")
  const [showImageInput, setShowImageInput] = useState(false)
  const [showAchievementInput, setShowAchievementInput] = useState(false)
  const [posting, setPosting] = useState(false)
  const { user } = useAuth()

  const [feedType, setFeedType] = useState<'following' | 'global'>('following')

  useEffect(() => {
    setLoading(true)
    api.safeGet(`/social/feed?type=${feedType}`).then(data => {
      if (data && data.posts) setPosts(data.posts)
      setLoading(false)
    })
  }, [feedType])

  const handlePost = async () => {
    if (!newPost.trim()) return
    setPosting(true)
    const res = await api.post('/social/posts', { 
      content: newPost,
      imageUrl: imageUrl || undefined,
      achievementTitle: achievementTitle || undefined,
      achievementPlatform: achievementPlatform || undefined
    })
    if (res && res.post) {
      if (feedType === 'following' || feedType === 'global') {
         setPosts([res.post, ...posts])
      }
      setNewPost("")
      setImageUrl("")
      setAchievementTitle("")
      setAchievementPlatform("")
      setShowImageInput(false)
      setShowAchievementInput(false)
    }
    setPosting(false)
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-12 container mx-auto px-4 max-w-2xl">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Your Feed</h1>
          <div className="flex bg-muted rounded-lg p-1">
            <button 
              onClick={() => setFeedType('following')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${feedType === 'following' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Following
            </button>
            <button 
              onClick={() => setFeedType('global')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${feedType === 'global' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Global
            </button>
          </div>
        </div>
        
        {/* Create Post */}
        <Card className="mb-8 border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <Avatar>
                <AvatarImage src={user?.avatarUrl} />
                <AvatarFallback>{user?.displayName?.[0] || "U"}</AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-4">
                <Textarea 
                  placeholder="Share your thoughts, achievements, or code snippets..." 
                  className="min-h-[100px] resize-none bg-background/50"
                  value={newPost}
                  onChange={(e) => setNewPost(e.target.value)}
                />
                
                {showImageInput && (
                  <Input 
                    placeholder="Image URL..." 
                    value={imageUrl} 
                    onChange={e => setImageUrl(e.target.value)}
                    className="bg-background/50"
                  />
                )}

                {showAchievementInput && (
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Achievement Title (e.g. Specialist)" 
                      value={achievementTitle} 
                      onChange={e => setAchievementTitle(e.target.value)}
                      className="bg-background/50"
                    />
                    <Input 
                      placeholder="Platform (e.g. Codeforces)" 
                      value={achievementPlatform} 
                      onChange={e => setAchievementPlatform(e.target.value)}
                      className="bg-background/50"
                    />
                  </div>
                )}

                <div className="flex justify-between items-center">
                  <div className="flex gap-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className={showImageInput ? "bg-accent" : ""}
                      onClick={() => setShowImageInput(!showImageInput)}
                    >
                      <ImageIcon className="h-4 w-4 mr-2" />
                      Photo
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className={showAchievementInput ? "bg-accent" : ""}
                      onClick={() => setShowAchievementInput(!showAchievementInput)}
                    >
                      <Trophy className="h-4 w-4 mr-2" />
                      Achievement
                    </Button>
                  </div>
                  <Button onClick={handlePost} disabled={posting || !newPost.trim()}>
                    {posting ? "Posting..." : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Post
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 rounded-xl bg-card border border-border/50 animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12 border rounded-xl bg-card/50">
            <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <UserPlus className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold mb-2">
              {feedType === 'following' ? "Your feed is empty" : "No posts yet"}
            </h2>
            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
              {feedType === 'following' 
                ? "Follow other developers to see their posts, achievements, and updates here."
                : "Be the first to post something!"}
            </p>
            {feedType === 'following' && (
              <Button asChild>
                <Link to="/leaderboard">Find People to Follow</Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {posts.map(post => (
              <Card key={post.id} className="overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm">
                <CardHeader className="flex flex-row items-start gap-4 pb-4">
                  <Link to={`/profile?u=${post.author.username}`}>
                    <Avatar>
                      <AvatarImage src={post.author.avatarUrl} />
                      <AvatarFallback>{post.author.displayName?.[0] || post.author.username[0]}</AvatarFallback>
                    </Avatar>
                  </Link>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <Link to={`/profile?u=${post.author.username}`} className="font-semibold hover:underline">
                        {post.author.displayName}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-muted-foreground">@{post.author.username}</p>
                      {post.achievementTitle && (
                        <Trophy className="h-3 w-3 text-yellow-500" />
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap mb-4">{post.content}</p>
                  
                  {post.achievementTitle && (
                    <div className="flex gap-2 mb-4">
                      <Badge variant="secondary" className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20">
                        <Trophy className="h-3 w-3 mr-1" />
                        {post.achievementTitle}
                      </Badge>
                      {post.achievementPlatform && (
                        <Badge variant="outline">
                          {post.achievementPlatform}
                        </Badge>
                      )}
                    </div>
                  )}

                  {post.imageUrl && (
                    <div className="mb-4 rounded-lg overflow-hidden border border-border/50">
                      <img src={post.imageUrl} alt="Post attachment" className="w-full h-auto object-cover max-h-[400px]" />
                    </div>
                  )}

                  <div className="flex items-center gap-6 text-muted-foreground text-sm">
                    <button className="flex items-center gap-2 hover:text-primary transition-colors">
                      <Heart className="h-4 w-4" />
                      <span>Like</span>
                    </button>
                    <button className="flex items-center gap-2 hover:text-primary transition-colors">
                      <MessageSquare className="h-4 w-4" />
                      <span>Comment</span>
                    </button>
                    <button className="flex items-center gap-2 hover:text-primary transition-colors">
                      <Share2 className="h-4 w-4" />
                      <span>Share</span>
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
