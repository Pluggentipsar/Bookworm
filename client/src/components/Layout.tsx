import { useState } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, Menu, X, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [location] = useLocation();
  const { user, logoutMutation } = useAuth();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const navigation = [
    { name: "Hem", href: "/", testId: "nav-home" },
    { name: "Alla Tips", href: "/all-tips", testId: "nav-all-tips" },
    { name: "Lämna Recension", href: "/submit-review", testId: "nav-submit" },
    { name: "Admin", href: "/admin", testId: "nav-admin" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location === "/";
    return location.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-dark-elevated text-text-primary">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 glassmorphism border-b border-gray-800/50" data-testid="main-navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            {/* Logo */}
            <Link href="/" className="hover:opacity-80 transition-opacity" data-testid="logo-link">
              <h1 className="text-xl font-bold text-white">TTC-boktips</h1>
            </Link>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              <Link href="/all-tips">
                <span
                  className={cn(
                    "hover:text-accent-gold transition-colors duration-300 cursor-pointer text-white",
                    isActive("/all-tips") && "text-accent-gold"
                  )}
                  data-testid="nav-all-tips"
                >
                  Alla boktips
                </span>
              </Link>
              <Link href="/submit-review">
                <span
                  className={cn(
                    "hover:text-accent-gold transition-colors duration-300 cursor-pointer text-white",
                    isActive("/submit-review") && "text-accent-gold"
                  )}
                  data-testid="nav-submit"
                >
                  Lämna boktips
                </span>
              </Link>
              {user ? (
                <>
                  <Link href="/admin">
                    <span
                      className={cn(
                        "hover:text-accent-gold transition-colors duration-300 cursor-pointer text-white",
                        isActive("/admin") && "text-accent-gold"
                      )}
                      data-testid="nav-admin"
                    >
                      Admin
                    </span>
                  </Link>
                  <div className="flex items-center space-x-2 text-text-secondary">
                    <User className="h-4 w-4" />
                    <span className="text-sm">{user.username}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleLogout}
                      className="text-text-secondary hover:text-accent-gold p-2"
                      data-testid="logout-btn"
                    >
                      <LogOut className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              ) : (
                <Link href="/login">
                  <span
                    className={cn(
                      "hover:text-accent-gold transition-colors duration-300 cursor-pointer text-white",
                      isActive("/login") && "text-accent-gold"
                    )}
                    data-testid="nav-login"
                  >
                    Logga in
                  </span>
                </Link>
              )}
            </div>
            
            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden text-text-primary hover:text-accent-gold"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              data-testid="mobile-menu-btn"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>

          {/* Mobile Navigation */}
          {isMobileMenuOpen && (
            <div className="md:hidden border-t border-gray-800 py-4" data-testid="mobile-navigation">
              <div className="flex flex-col space-y-4">
                <Link href="/all-tips">
                  <span
                    className={cn(
                      "block px-4 py-2 text-base hover:text-accent-gold transition-colors duration-300 cursor-pointer text-white",
                      isActive("/all-tips") && "text-accent-gold"
                    )}
                    onClick={() => setIsMobileMenuOpen(false)}
                    data-testid="mobile-nav-all-tips"
                  >
                    Alla boktips
                  </span>
                </Link>
                <Link href="/submit-review">
                  <span
                    className={cn(
                      "block px-4 py-2 text-base hover:text-accent-gold transition-colors duration-300 cursor-pointer text-white",
                      isActive("/submit-review") && "text-accent-gold"
                    )}
                    onClick={() => setIsMobileMenuOpen(false)}
                    data-testid="mobile-nav-submit"
                  >
                    Lämna boktips
                  </span>
                </Link>
{user ? (
                  <>
                    <Link href="/admin">
                      <span
                        className={cn(
                          "block px-4 py-2 text-base hover:text-accent-gold transition-colors duration-300 cursor-pointer text-white",
                          isActive("/admin") && "text-accent-gold"
                        )}
                        onClick={() => setIsMobileMenuOpen(false)}
                        data-testid="mobile-nav-admin"
                      >
                        Admin
                      </span>
                    </Link>
                    <div className="px-4 py-2 flex items-center justify-between text-text-secondary">
                      <div className="flex items-center space-x-2">
                        <User className="h-4 w-4" />
                        <span className="text-sm">{user.username}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          handleLogout();
                          setIsMobileMenuOpen(false);
                        }}
                        className="text-text-secondary hover:text-accent-gold p-2"
                        data-testid="mobile-logout-btn"
                      >
                        <LogOut className="h-4 w-4" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <Link href="/login">
                    <span
                      className={cn(
                        "block px-4 py-2 text-base hover:text-accent-gold transition-colors duration-300 cursor-pointer text-white",
                        isActive("/login") && "text-accent-gold"
                      )}
                      onClick={() => setIsMobileMenuOpen(false)}
                      data-testid="mobile-nav-login"
                    >
                      Logga in
                    </span>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main>{children}</main>

      {/* Footer */}
      <footer className="bg-dark-elevated border-t border-gray-800 py-12" data-testid="main-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <BookOpen className="text-accent-gold text-2xl" />
            <h3 className="text-xl font-bold">TTC:s Boktips</h3>
          </div>
          <p className="text-text-secondary mb-4">Upptäck, dela och inspireras av läsning tillsammans</p>
          <p className="text-text-muted text-sm">© 2024 TTC:s Boktips. Med kärlek för böcker och läsning.</p>
        </div>
      </footer>
    </div>
  );
}
