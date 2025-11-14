import { useState, useEffect } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { Button } from './ui/Button';
import { auth } from '../firebaseConfig';
import { signOut } from 'firebase/auth';
import { useAuth } from '../hooks/useAuth';
import { Toaster } from './ui/Toaster';
import { 
  LayoutDashboard, Scale, MessageSquare, LogOut, Loader2, 
  ShieldCheck, Newspaper, BookOpen, Sparkles 
} from 'lucide-react';
import iconlogo from '../assets/icon.png';
import { ThemeToggle } from './ThemeToggle';
import ChatWidget from './chat/ChatWidget';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";

export default function AppLayout() {
  const { user, isLoading, role } = useAuth();
  
  const [showRagModal, setShowRagModal] = useState(false);

  useEffect(() => {
    const hasSeenModal = sessionStorage.getItem('hasSeenRagModal');
    if (!hasSeenModal) {
      const timer = setTimeout(() => {
        setShowRagModal(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleModalClose = () => {
    sessionStorage.setItem('hasSeenRagModal', 'true');
    setShowRagModal(false);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const navLinks = [
    { to: '/app/dashboard', icon: LayoutDashboard, text: 'Dashboard' },
    { to: '/app/compare', icon: Scale, text: 'Compare Deals' },
    { to: '/app/chat', icon: MessageSquare, text: 'Chat Agent' },
    { to: '/app/feed', icon: Newspaper, text: 'Market Feed' },
    { to: '/app/manual', icon: BookOpen, text: 'User Guide' },
  ];

  const isAdmin = role === 'admin' || role === 'benchmarking_admin';

  return (
    <div className="min-h-screen w-full flex bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r border-primary/10 flex flex-col p-4">
        <Link to="/" className="flex items-center gap-3 px-2 py-4 group cursor-pointer">
          <img src={iconlogo} alt="SealDeal.ai icon Logo" className="h-12 w-auto transition-transform group-hover:scale-110" />
          <span className="text-xl font-bold text-primary">SealDeal.ai</span>
        </Link>

        <nav className="flex flex-col gap-2 mt-8 flex-grow">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-secondary ${
                  isActive ? 'bg-secondary text-primary font-semibold' : 'text-muted-foreground'
                }`
              }
            >
              <link.icon className="h-5 w-5" />
              {link.text}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/app/admin"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:bg-secondary ${
                  isActive ? 'bg-secondary text-primary font-semibold' : 'text-muted-foreground'
                }`
              }
            >
              <ShieldCheck className="h-5 w-5" />
              Admin Panel
            </NavLink>
          )}
        </nav>
        <div className="mt-auto">
          <Button variant="ghost" onClick={handleLogout} className="w-full justify-start">
            <LogOut className="mr-2 h-4 w-4" /> Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <header className="flex h-16 items-center justify-between border-b border-primary/10 px-6">
          <div />
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <div className="text-sm text-right">
              <p className="font-semibold">{user?.displayName || user?.email}</p>
              <p className="text-xs text-muted-foreground capitalize">{role || 'Analyst'}</p>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <Outlet />
        </main>
      </div>

      <Toaster />
      <ChatWidget />

      {/* ✅ CORRECT: AlertDialog with REQUIRED AlertDialogDescription */}
      <AlertDialog open={showRagModal} onOpenChange={setShowRagModal}>
        <AlertDialogContent className="max-w-2xl max-h-96 overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-primary text-lg">
              <Sparkles className="h-5 w-5" />
              Advanced RAG Pipeline now available!
            </AlertDialogTitle>
          </AlertDialogHeader>

          {/* ✅ REQUIRED: AlertDialogDescription as single text child */}
          <AlertDialogDescription className="text-sm text-muted-foreground space-y-3">
            <p className="font-semibold text-foreground">
              Hey Testers and Hackathon Evaluators,
            </p>
            <p>
              Our more powerful and advanced RAG pipeline is here for mass analysis.
              To try this feature, please drop a message with your name, role, and the line
              <code className="bg-secondary text-secondary-foreground px-1 rounded mx-1 font-mono text-xs">'ActivateRAGmode'</code>
              to:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Email: <code className="bg-secondary text-secondary-foreground px-1 rounded font-mono text-xs">shakthishivaniga@gmail.com</code></li>
              <li>Telegram: <code className="bg-secondary text-secondary-foreground px-1 rounded font-mono text-xs">@AIcommanderstg</code></li>
            </ul>
            <p>
              Our operators will activate this feature within 2 hours.
            </p>
            <p className="font-semibold text-foreground pt-2">Important Notes:</p>
            <ol className="list-decimal pl-5 space-y-1 text-xs">
              <li>Request this feature only for analyzing multiple documents, multiple deals, or files with huge contexts.</li>
              <li>You will receive a notification email once the feature is activated.</li>
              <li>The feature will stay active for <span className="font-semibold">one hour</span> from the moment of activation.</li>
            </ol>
            
            <p className="text-xs italic pt-2">
              This model is followed to avail pay-as-you-go model for advanced features, which reduces cloud infra overhead.
              <br />
              <span className="font-semibold">More Workload = RAGmode</span>
            </p>
          </AlertDialogDescription>

          <AlertDialogFooter>
            <AlertDialogAction onClick={handleModalClose} className="w-full">
              I Understand
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}