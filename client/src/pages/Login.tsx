import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { toast } = useToast();
  const { isAuthenticated, isTeacher } = useAuth();

  // Redirect if already logged in and is teacher
  if (isAuthenticated && isTeacher) {
    window.location.href = "/admin";
    return null;
  }

  const loginMutation = useMutation({
    mutationFn: async (credentials: { username: string; password: string }) => {
      const response = await apiRequest("POST", "/api/login", credentials);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Inloggning lyckades",
        description: "Välkommen tillbaka!",
      });
      window.location.href = "/admin";
    },
    onError: (error: Error) => {
      toast({
        title: "Inloggning misslyckades",
        description: error.message || "Kontrollera användarnamn och lösenord",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      toast({
        title: "Fyll i alla fält",
        description: "Både användarnamn och lösenord krävs",
        variant: "destructive",
      });
      return;
    }
    loginMutation.mutate({ username, password });
  };

  return (
    <main className="pt-16 bg-dark min-h-screen flex items-center justify-center" data-testid="login-page">
      <div className="max-w-md w-full mx-auto px-4">
        <Card className="bg-dark-surface border-dark-elevated">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl md:text-3xl font-bold text-white" data-testid="login-title">
              Lärarinloggning
            </CardTitle>
            <CardDescription className="text-text-secondary">
              Logga in för att hantera boktips och administrera plattformen
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-white">
                  Användarnamn
                </Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-dark-elevated border-dark-elevated text-white"
                  placeholder="Ange ditt användarnamn"
                  data-testid="username-input"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-white">
                  Lösenord
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-dark-elevated border-dark-elevated text-white"
                  placeholder="Ange ditt lösenord"
                  data-testid="password-input"
                  required
                />
              </div>
              <Button 
                type="submit"
                className="w-full bg-accent-gold text-dark hover:bg-accent-gold/90 font-medium py-3"
                data-testid="login-button"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "Loggar in..." : "Logga in"}
              </Button>
            </form>
            
            <p className="text-text-secondary text-sm mt-6 text-center">
              Endast behöriga lärare kan komma åt admin-funktionerna
            </p>
            <div className="mt-4 p-4 bg-dark-elevated rounded-lg">
              <p className="text-sm text-accent-gold font-medium">Test-inloggning:</p>
              <p className="text-xs text-text-secondary">Användarnamn: larare1</p>
              <p className="text-xs text-text-secondary">Lösenord: test123</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}