import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bookmark, 
  BookmarkCheck, 
  LogOut, 
  User, 
  Image as ImageIcon, 
  Loader2,
  Trash2
} from 'lucide-react';

interface UserData {
  id: string;
  email: string;
}

interface BookmarkData {
  id: string;
  imageUrl: string;
  title: string;
  createdAt: string;
}

const SAMPLE_IMAGES = [
  { url: 'https://picsum.photos/seed/tech1/800/600', title: 'Cybernetic Horizon' },
  { url: 'https://picsum.photos/seed/nature1/800/600', title: 'Ethereal Forest' },
  { url: 'https://picsum.photos/seed/city1/800/600', title: 'Neon Metropolis' },
  { url: 'https://picsum.photos/seed/space1/800/600', title: 'Galactic Drift' },
  { url: 'https://picsum.photos/seed/abstract1/800/600', title: 'Prismatic Flow' },
  { url: 'https://picsum.photos/seed/mountain1/800/600', title: 'Summit Silence' },
  { url: 'https://picsum.photos/seed/ocean1/800/600', title: 'Azure Depths' },
  { url: 'https://picsum.photos/seed/desert1/800/600', title: 'Golden Dunes' },
];

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [bookmarks, setBookmarks] = useState<BookmarkData[]>([]);
  const [view, setView] = useState<'gallery' | 'saved'>('gallery');

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (user) {
      fetchBookmarks();
    }
  }, [user]);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } catch (err) {
      console.error('Auth check failed', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBookmarks = async () => {
    try {
      const res = await fetch('/api/bookmarks');
      if (res.ok) {
        const data = await res.json();
        setBookmarks(data.bookmarks);
      }
    } catch (err) {
      console.error('Failed to fetch bookmarks', err);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/signup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
      } else {
        setError(data.error || 'Authentication failed');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setBookmarks([]);
    setView('gallery');
  };

  const toggleBookmark = async (imageUrl: string, title: string) => {
    const existing = bookmarks.find(b => b.imageUrl === imageUrl);
    if (existing) {
      await fetch(`/api/bookmarks/${existing.id}`, { method: 'DELETE' });
      setBookmarks(prev => prev.filter(b => b.id !== existing.id));
    } else {
      const res = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl, title }),
      });
      if (res.ok) {
        const data = await res.json();
        setBookmarks(prev => [data.bookmark, ...prev]);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-white animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-white flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-[#141414] border border-white/10 rounded-2xl p-8 shadow-2xl"
        >
          <div className="flex justify-center mb-8">
            <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
              <ImageIcon className="w-8 h-8 text-white" />
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-center mb-2">VisionVault</h1>
          <p className="text-white/50 text-center mb-8">
            {authMode === 'login' ? 'Welcome back to your collection' : 'Start your visual journey today'}
          </p>

          <form onSubmit={handleAuth} className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-white/40 mb-2">Email Address</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30 transition-colors"
                placeholder="name@example.com"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-white/40 mb-2">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-white/30 transition-colors"
                placeholder="••••••••"
                required
              />
            </div>
            
            {error && (
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-red-400 text-sm text-center"
              >
                {error}
              </motion.p>
            )}

            <button 
              type="submit"
              className="w-full bg-white text-black font-semibold py-3 rounded-xl hover:bg-white/90 transition-colors mt-4"
            >
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="mt-8 pt-8 border-t border-white/5 text-center">
            <button 
              onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
              className="text-white/50 hover:text-white text-sm transition-colors"
            >
              {authMode === 'login' ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/5 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-8">
            <h2 className="text-xl font-bold tracking-tight">VisionVault</h2>
            <div className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/10">
              <button 
                onClick={() => setView('gallery')}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${view === 'gallery' ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}
              >
                Discover
              </button>
              <button 
                onClick={() => setView('saved')}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${view === 'saved' ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}
              >
                Saved
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/10">
              <User className="w-4 h-4 text-white/40" />
              <span className="text-xs font-medium text-white/60">{user.email}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 hover:bg-white/5 rounded-full transition-colors text-white/40 hover:text-white"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <header className="mb-12">
          <h1 className="text-4xl font-bold mb-4">
            {view === 'gallery' ? 'Explore Inspiration' : 'Your Curated Collection'}
          </h1>
          <p className="text-white/40 text-lg">
            {view === 'gallery' 
              ? 'Discover high-quality visual content for your next project.' 
              : `You have ${bookmarks.length} saved items in your vault.`}
          </p>
        </header>

        <AnimatePresence mode="wait">
          <motion.div 
            key={view}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {(view === 'gallery' ? SAMPLE_IMAGES : bookmarks).map((item, idx) => {
              const imageUrl = 'imageUrl' in item ? item.imageUrl : item.url;
              const title = 'title' in item ? item.title : item.title;
              const isSaved = bookmarks.some(b => b.imageUrl === imageUrl);

              return (
                <motion.div 
                  key={imageUrl}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group relative aspect-[4/5] bg-[#141414] rounded-2xl overflow-hidden border border-white/5 hover:border-white/20 transition-all"
                >
                  <img 
                    src={imageUrl} 
                    alt={title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-80 group-hover:opacity-100"
                  />
                  
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  
                  <div className="absolute bottom-0 left-0 right-0 p-6 translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300">
                    <h3 className="text-lg font-semibold mb-1">{title}</h3>
                    <p className="text-xs text-white/40 uppercase tracking-widest mb-4">VisionVault Original</p>
                    
                    <button 
                      onClick={() => toggleBookmark(imageUrl, title)}
                      className={`w-full py-2.5 rounded-xl flex items-center justify-center gap-2 font-medium transition-all ${
                        isSaved 
                          ? 'bg-white text-black' 
                          : 'bg-white/10 backdrop-blur-md text-white hover:bg-white/20'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="w-4 h-4" />
                          Saved
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-4 h-4" />
                          Save to Vault
                        </>
                      )}
                    </button>
                  </div>

                  {view === 'saved' && (
                    <button 
                      onClick={() => toggleBookmark(imageUrl, title)}
                      className="absolute top-4 right-4 p-2 bg-black/40 backdrop-blur-md rounded-full text-white/60 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </motion.div>
              );
            })}

            {view === 'saved' && bookmarks.length === 0 && (
              <div className="col-span-full py-32 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/10">
                    <Bookmark className="w-8 h-8 text-white/20" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">No saved items yet</h3>
                  <p className="text-white/40 mb-8">Start exploring the gallery to build your vault.</p>
                  <button 
                    onClick={() => setView('gallery')}
                    className="bg-white text-black px-6 py-2.5 rounded-xl font-medium hover:bg-white/90 transition-colors"
                  >
                    Go to Gallery
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-white/5 mt-24">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 bg-white/5 rounded-lg flex items-center justify-center border border-white/10">
              <ImageIcon className="w-4 h-4 text-white/40" />
            </div>
            <span className="text-sm font-medium text-white/40">© 2026 VisionVault. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-8 text-sm text-white/40">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
