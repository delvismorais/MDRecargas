import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "..//_core/hooks/useAuth";
import { Loader2 } from "lucide-react";

export default function Admin() {
  const [, setLocation] = useLocation();
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    setLocation("/");
    return null;
  }

  // Redirecionar para o dashboard por padrão
  useEffect(() => {
    setLocation("/admin/dashboard");
  }, [setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin" />
    </div>
  );
}
