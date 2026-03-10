import { useEffect, useState } from "react";
import { TrendingUp, Flame } from "lucide-react";
import { trpc } from "..//lib/trpc";

interface SalesCounterProps {
  className?: string;
}

export default function SalesCounter({ className = "" }: SalesCounterProps) {
  const { data: counterData } = trpc.salesCounter.get.useQuery();
  const [displayCount, setDisplayCount] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  // Animate counter when data changes
  useEffect(() => {
    if (counterData?.count !== undefined) {
      setIsAnimating(true);
      const targetCount = counterData.count;
      const duration = 2000; // 2 seconds
      const steps = 60;
      const increment = targetCount / steps;
      let currentStep = 0;

      const timer = setInterval(() => {
        currentStep++;
        if (currentStep >= steps) {
          setDisplayCount(targetCount);
          setIsAnimating(false);
          clearInterval(timer);
        } else {
          setDisplayCount(Math.floor(increment * currentStep));
        }
      }, duration / steps);

      return () => clearInterval(timer);
    }
  }, [counterData?.count]);

  if (!counterData) return null;

  const getPeriodText = () => {
    switch (counterData.period) {
      case "today":
        return "hoje";
      case "week":
        return "esta semana";
      case "month":
        return "este mês";
      case "all":
        return "no total";
      default:
        return "hoje";
    }
  };

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <div className="relative">
        <Flame className="h-5 w-5 text-orange-500 animate-pulse" />
        {isAnimating && (
          <div className="absolute inset-0">
            <Flame className="h-5 w-5 text-orange-400 animate-ping" />
          </div>
        )}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl md:text-3xl font-bold tabular-nums">
          +{displayCount.toLocaleString("pt-AO")}
        </span>
        <span className="text-sm md:text-base font-medium">
          recargas {getPeriodText()}
        </span>
      </div>
      <TrendingUp className="h-4 w-4 text-green-500" />
    </div>
  );
}
