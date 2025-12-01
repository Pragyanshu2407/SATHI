import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Profile from "./pages/Profile";
import Leaderboard from "./pages/Leaderboard";
import Contests from "./pages/Contests";
import Study from "./pages/Study";
import SheetDetail from "./pages/SheetDetail";
import Problems from "./pages/Problems";
import Feed from "./pages/Feed";
import NotFound from "./pages/NotFound";

import { AuthProvider, useAuth } from "@/hooks/useAuth";
import CreateSheet from "./pages/CreateSheet";
import Threads from "./pages/Threads";
import ThreadDetail from "./pages/ThreadDetail";
import Chat from "./pages/Chat";
import { ErrorBoundary } from "./components/ErrorBoundary";

const queryClient = new QueryClient();

const RequireAuth = ({ children }: { children: JSX.Element }) => {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  if (!user) return <Navigate to="/auth" replace />
  return children
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/profile" element={<RequireAuth><ErrorBoundary><Profile /></ErrorBoundary></RequireAuth>} />
            <Route path="/leaderboard" element={<RequireAuth><Leaderboard /></RequireAuth>} />
            <Route path="/contests" element={<RequireAuth><Contests /></RequireAuth>} />
            <Route path="/study" element={<RequireAuth><Study /></RequireAuth>} />
            <Route path="/study/create" element={<RequireAuth><CreateSheet /></RequireAuth>} />
            <Route path="/study/sheet/:id" element={<RequireAuth><SheetDetail /></RequireAuth>} />
            <Route path="/problems" element={<RequireAuth><Problems /></RequireAuth>} />
            <Route path="/feed" element={<RequireAuth><Feed /></RequireAuth>} />
            <Route path="/threads" element={<RequireAuth><Threads /></RequireAuth>} />
            <Route path="/threads/:id" element={<RequireAuth><ThreadDetail /></RequireAuth>} />
            <Route path="/chats" element={<RequireAuth><Chat /></RequireAuth>} />
            <Route path="/chats/:userId" element={<RequireAuth><Chat /></RequireAuth>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
