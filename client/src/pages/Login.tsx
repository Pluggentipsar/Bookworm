import { Button } from "@/components/ui/button";

export default function Login() {
  return (
    <main className="pt-16 bg-dark min-h-screen flex items-center justify-center" data-testid="login-page">
      <div className="max-w-md w-full mx-auto px-4">
        <div className="bg-dark-surface rounded-xl p-8 text-center">
          <h1 className="text-2xl md:text-3xl font-bold text-white mb-4" data-testid="login-title">
            Lärarinloggning
          </h1>
          <p className="text-text-secondary mb-8">
            Logga in för att hantera boktips och administrera plattformen
          </p>
          
          <Button 
            onClick={() => window.location.href = '/api/login'}
            className="w-full bg-accent-gold text-dark hover:bg-accent-gold/90 font-medium py-3"
            data-testid="login-button"
          >
            Logga in med Replit
          </Button>
          
          <p className="text-text-secondary text-sm mt-6">
            Endast behöriga lärare kan komma åt admin-funktionerna
          </p>
        </div>
      </div>
    </main>
  );
}