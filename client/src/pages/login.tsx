import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import { BookOpen } from "lucide-react";

export default function LoginPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [, setLocation] = useLocation();
  
  const [loginForm, setLoginForm] = useState({
    username: "",
    password: "",
  });

  const [registerForm, setRegisterForm] = useState({
    username: "",
    password: "",
  });

  // Redirect if already logged in
  if (user) {
    setLocation("/admin");
    return null;
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate(loginForm, {
      onSuccess: () => {
        setLocation("/admin");
      },
    });
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    registerMutation.mutate(registerForm, {
      onSuccess: () => {
        setLocation("/admin");
      },
    });
  };

  return (
    <main className="min-h-screen bg-dark flex flex-col" data-testid="login-page">
      <div className="flex-1 grid lg:grid-cols-2">
        {/* Left side - Login/Register Form */}
        <div className="flex items-center justify-center p-6 lg:p-8">
          <div className="w-full max-w-md space-y-6">
            <div className="text-center space-y-2">
              <div className="flex items-center justify-center mb-4">
                <BookOpen className="h-8 w-8 text-accent-gold mr-2" />
                <h1 className="text-2xl font-bold text-white">TTC:s Boktips</h1>
              </div>
              <p className="text-text-secondary">
                Logga in för att hantera boktips och administratörsinställningar
              </p>
            </div>

            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-dark-surface">
                <TabsTrigger 
                  value="login" 
                  className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark"
                  data-testid="login-tab"
                >
                  Logga in
                </TabsTrigger>
                <TabsTrigger 
                  value="register" 
                  className="data-[state=active]:bg-accent-gold data-[state=active]:text-dark"
                  data-testid="register-tab"
                >
                  Registrera
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <Card className="bg-dark-surface border-gray-600">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-xl text-white">Logga in</CardTitle>
                    <CardDescription className="text-text-secondary">
                      Använd dina administratörsuppgifter för att logga in
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleLogin} className="space-y-4">
                      <div>
                        <Label htmlFor="username" className="text-white">Användarnamn</Label>
                        <Input
                          id="username"
                          type="text"
                          value={loginForm.username}
                          onChange={(e) => setLoginForm(prev => ({ ...prev, username: e.target.value }))}
                          className="bg-dark-elevated border-gray-600 text-white"
                          placeholder="admin"
                          required
                          data-testid="login-username"
                        />
                      </div>
                      <div>
                        <Label htmlFor="password" className="text-white">Lösenord</Label>
                        <Input
                          id="password"
                          type="password"
                          value={loginForm.password}
                          onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                          className="bg-dark-elevated border-gray-600 text-white"
                          placeholder="admin123"
                          required
                          data-testid="login-password"
                        />
                      </div>
                      <Button
                        type="submit"
                        className="w-full bg-accent-gold text-dark hover:bg-accent-gold/90"
                        disabled={loginMutation.isPending}
                        data-testid="login-submit"
                      >
                        {loginMutation.isPending ? "Loggar in..." : "Logga in"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="register">
                <Card className="bg-dark-surface border-gray-600">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-xl text-white">Registrera</CardTitle>
                    <CardDescription className="text-text-secondary">
                      Skapa ett nytt administratörskonto
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleRegister} className="space-y-4">
                      <div>
                        <Label htmlFor="new-username" className="text-white">Användarnamn</Label>
                        <Input
                          id="new-username"
                          type="text"
                          value={registerForm.username}
                          onChange={(e) => setRegisterForm(prev => ({ ...prev, username: e.target.value }))}
                          className="bg-dark-elevated border-gray-600 text-white"
                          placeholder="Välj användarnamn"
                          required
                          data-testid="register-username"
                        />
                      </div>
                      <div>
                        <Label htmlFor="new-password" className="text-white">Lösenord</Label>
                        <Input
                          id="new-password"
                          type="password"
                          value={registerForm.password}
                          onChange={(e) => setRegisterForm(prev => ({ ...prev, password: e.target.value }))}
                          className="bg-dark-elevated border-gray-600 text-white"
                          placeholder="Välj lösenord"
                          required
                          data-testid="register-password"
                        />
                      </div>
                      <Button
                        type="submit"
                        className="w-full bg-accent-gold text-dark hover:bg-accent-gold/90"
                        disabled={registerMutation.isPending}
                        data-testid="register-submit"
                      >
                        {registerMutation.isPending ? "Registrerar..." : "Registrera"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <div className="text-center text-sm text-text-secondary">
              <p>Standard inloggning: <strong>admin</strong> / <strong>admin123</strong></p>
            </div>
          </div>
        </div>

        {/* Right side - Hero section */}
        <div className="hidden lg:flex bg-gradient-to-br from-dark-elevated to-dark-surface items-center justify-center p-8">
          <div className="max-w-md text-center space-y-6">
            <div className="w-24 h-24 mx-auto bg-accent-gold/10 rounded-full flex items-center justify-center">
              <BookOpen className="h-12 w-12 text-accent-gold" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-white mb-4">
                Administratörspanel
              </h2>
              <p className="text-text-secondary text-lg leading-relaxed">
                Hantera boktips, moderera recensioner och anpassa karusellvisningen för att skapa den bästa läsupplevelsen för eleverna.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 text-sm">
              <div className="flex items-center text-text-secondary">
                <div className="w-2 h-2 bg-accent-gold rounded-full mr-3"></div>
                Godkänn och redigera recensioner
              </div>
              <div className="flex items-center text-text-secondary">
                <div className="w-2 h-2 bg-accent-gold rounded-full mr-3"></div>
                Hantera karusellvisning
              </div>
              <div className="flex items-center text-text-secondary">
                <div className="w-2 h-2 bg-accent-gold rounded-full mr-3"></div>
                Skapa utskriftsvänliga rapporter
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}