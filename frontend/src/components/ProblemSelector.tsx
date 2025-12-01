import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Problem = {
  id: string;
  title: string;
  platform: string;
  difficulty: string;
};

interface ProblemSelectorProps {
  onSelect: (problem: Problem | null) => void;
  selectedProblem?: Problem | null;
}

export function ProblemSelector({ onSelect, selectedProblem }: ProblemSelectorProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query.length < 3) {
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      api.safeGet(`/problems?search=${encodeURIComponent(query)}&limit=5`)
        .then(res => {
          setResults(res?.problems || []);
        })
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  if (selectedProblem) {
    return (
      <div className="flex items-center justify-between p-3 border rounded-md bg-accent/20">
        <div>
          <div className="font-medium text-sm">{selectedProblem.title}</div>
          <div className="text-xs text-muted-foreground">{selectedProblem.platform} • {selectedProblem.difficulty}</div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => onSelect(null)}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search problem..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-8"
        />
      </div>
      {results.length > 0 && (
        <div className="border rounded-md max-h-[200px] overflow-y-auto bg-popover">
          {results.map(p => (
            <div
              key={p.id}
              className="p-2 hover:bg-accent cursor-pointer text-sm"
              onClick={() => {
                onSelect(p);
                setQuery("");
                setResults([]);
              }}
            >
              <div className="font-medium">{p.title}</div>
              <div className="text-xs text-muted-foreground">{p.platform} • {p.difficulty}</div>
            </div>
          ))}
        </div>
      )}
      {loading && <div className="text-xs text-muted-foreground text-center">Searching...</div>}
    </div>
  );
}
