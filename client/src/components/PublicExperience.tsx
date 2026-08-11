import type { ReactNode } from "react";
import { useLocation } from "wouter";

export default function PublicExperience({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const isAdmin = location.startsWith("/admin");

  return <div className={isAdmin ? "" : "md-public-experience"}>{children}</div>;
}
