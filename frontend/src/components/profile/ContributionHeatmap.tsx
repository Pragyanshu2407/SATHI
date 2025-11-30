import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { 
  eachDayOfInterval, 
  endOfMonth, 
  format, 
  isSameMonth, 
  startOfMonth, 
  subMonths, 
  isAfter,
  startOfWeek,
  endOfWeek,
  isSameDay
} from "date-fns";

interface ContributionHeatmapProps {
  data?: Record<string, number>;
  profile?: any;
}

export function ContributionHeatmap({ data = {}, profile }: ContributionHeatmapProps) {
  const { user } = useAuth();
  const [dynamicData, setDynamicData] = useState<Record<string, number>>(data);

  useEffect(() => {
    const effective = profile || user?.profile;
    const handle = effective?.codeforces;
    if (!handle) return;
    api.safeGet(`/integrations/codeforces/${encodeURIComponent(handle)}`).then((resp) => {
      const counts: Record<string, number> = {};
      for (const p of (resp?.solvedProblems || [])) {
        if (!p.solvedAtSeconds) continue;
        const d = new Date(p.solvedAtSeconds * 1000).toISOString().split('T')[0];
        counts[d] = (counts[d] || 0) + 1;
      }
      setDynamicData(counts);
    });
  }, [profile?.codeforces, user?.profile?.codeforces]);

  const getColorClass = (count: number) => {
    if (count === 0) return "bg-secondary";
    if (count <= 2) return "bg-primary/20";
    if (count <= 4) return "bg-primary/40";
    if (count <= 6) return "bg-primary/60";
    return "bg-primary";
  };

  // Generate last 12 months
  const today = new Date();
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = subMonths(today, 11 - i);
    return d;
  });

  return (
    <div className="space-y-6 w-full overflow-x-auto pb-4">
      <div className="flex flex-nowrap gap-4 min-w-max">
        {months.map((monthDate) => {
          const monthStart = startOfMonth(monthDate);
          let monthEnd = endOfMonth(monthDate);
          
          if (isSameMonth(monthDate, today)) {
             monthEnd = today;
          }

          const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

          // Calculate padding for the first column to align days to weekdays (Sun start)
          // getDay(): 0 = Sun, 1 = Mon, ..., 6 = Sat
          // We want Sun = 0 index, Sat = 6 index
          const startDay = monthStart.getDay();
          const paddingCount = startDay;
          const paddingDays = Array.from({ length: paddingCount });

          return (
            <div key={monthDate.toISOString()} className="flex flex-col gap-2">
              <h3 className="text-xs font-medium text-muted-foreground text-center">
                {format(monthDate, "MMM")}
              </h3>
              <div className="grid grid-rows-7 grid-flow-col gap-1">
                {paddingDays.map((_, i) => (
                  <div key={`pad-${i}`} className="w-3 h-3" />
                ))}
                
                {days.map((day) => {
                  const dateStr = format(day, "yyyy-MM-dd");
                  const count = dynamicData[dateStr] || 0;
                  return (
                    <div
                      key={dateStr}
                      className={cn(
                        "w-3 h-3 rounded-full transition-colors",
                        getColorClass(count)
                      )}
                      title={`${format(day, "PPP")}: ${count} submissions`}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground pr-4">
        <span>Less</span>
        <div className="flex gap-1">
          {[0, 2, 4, 6, 8].map((level) => (
            <div
              key={level}
              className={cn("w-3 h-3 rounded-full", getColorClass(level))}
            />
          ))}
        </div>
        <span>More</span>
      </div>
    </div>
  );
}
