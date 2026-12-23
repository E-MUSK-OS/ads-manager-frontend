'use client';

import { clearTokens } from '@/lib/auth';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Target, Settings, LogOut, ChevronDown, Sparkles, SlidersHorizontal, Menu, X,
  Search, CheckCircle2, Star, Plus
} from 'lucide-react';
import { useActiveAccount } from '@/lib/useActiveAccount';
import { getRecommendationsSummary } from '@/lib/recommendations-api';
import { BrandLogo } from '@/components/ui/BrandLogo';
import React, { useState, useEffect, useRef } from 'react';

const MY_LIST_STORAGE_KEY = 'netuads_my_profile_list';

function AccountSwitcher() {
  const { accounts, account, setActiveAccountId, loading } = useActiveAccount();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'all' | 'my_list'>('all');
  const [search, setSearch] = useState('');
  const [pinnedIds, setPinnedIds] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem(MY_LIST_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (loading) {
    return <span className="text-xs font-mono text-slate-400">Loading account...</span>;
  }

  if (accounts.length === 0) {
    return (
      <Link href="/connect-amazon" className="text-xs font-medium text-primary hover:underline">
        Connect Amazon Ads
      </Link>
    );
  }

  // Deduplicate accounts: keep unique by profile_id if present, else by id
  const seenProfiles = new Set<string>();
  const uniqueAccounts: typeof accounts = [];
  for (const acc of accounts) {
    const key = acc.profile_id ? `prof_${acc.profile_id}` : `id_${acc.id}`;
    if (!seenProfiles.has(key)) {
      seenProfiles.add(key);
      uniqueAccounts.push(acc);
    }
  }

  const MARKETPLACE_CURRENCY: Record<string, string> = {
    IN: 'INR',
    US: 'USD',
    UK: 'GBP',
    GB: 'GBP',
    DE: 'EUR',
    FR: 'EUR',
    IT: 'EUR',
    ES: 'EUR',
    NL: 'EUR',
    BE: 'EUR',
    CA: 'CAD',
    MX: 'MXN',
    BR: 'BRL',
    AE: 'AED',
    SA: 'SAR',
    AU: 'AUD',
    JP: 'JPY',
    SG: 'SGD',
  };

  const activeAcc = account ?? uniqueAccounts[0];
  const activeMp = (activeAcc?.marketplace || 'IN').toUpperCase();
  const activeName = activeAcc?.amazon_account_name || activeAcc?.account_name || 'Amazon Account';

  const togglePin = (e: React.MouseEvent, accId: number) => {
    e.stopPropagation();
    setPinnedIds((prev) => {
      const next = prev.includes(accId) ? prev.filter((x) => x !== accId) : [...prev, accId];
      try {
        localStorage.setItem(MY_LIST_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const q = search.trim().toLowerCase();
  const filteredAccounts = uniqueAccounts.filter((a) => {
    if (tab === 'my_list' && !pinnedIds.includes(a.id)) return false;
    if (!q) return true;
    const name = (a.amazon_account_name || a.account_name || '').toLowerCase();
    const mp = (a.marketplace || 'IN').toLowerCase();
    const pid = (a.profile_id || '').toLowerCase();
    const curr = (MARKETPLACE_CURRENCY[mp.toUpperCase()] || 'INR').toLowerCase();
    return name.includes(q) || mp.includes(q) || pid.includes(q) || curr.includes(q);
  });

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200/80 border border-border-dim font-mono text-xs text-slate-900 font-semibold transition-colors cursor-pointer"
      >
        <span className="text-slate-500 font-bold">{activeMp}</span>
        <span className="text-slate-300">|</span>
        <span className="max-w-[140px] sm:max-w-[200px] truncate">{activeName}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 w-72 sm:w-80 max-w-[calc(100vw-2rem)] bg-white border border-border-dim rounded-lg shadow-xl z-50 overflow-hidden">
          {/* Tabs: All profiles | My List */}
          <div className="p-2 border-b border-border-dim bg-slate-50">
            <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/70 rounded-md text-xs font-medium">
              <button
                type="button"
                onClick={() => setTab('all')}
                className={`py-1.5 rounded text-center transition-colors cursor-pointer ${
                  tab === 'all' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All profiles ({uniqueAccounts.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('my_list')}
                className={`py-1.5 rounded text-center transition-colors cursor-pointer ${
                  tab === 'my_list' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                My List ({pinnedIds.filter((id) => uniqueAccounts.some((a) => a.id === id)).length})
              </button>
            </div>

            {/* Search profile */}
            <div className="relative mt-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search profile..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-border-dim rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-primary"
                autoFocus
              />
            </div>
          </div>

          {/* Profiles list */}
          <div className="max-h-64 overflow-y-auto divide-y divide-border-dim/60">
            {filteredAccounts.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500">
                {tab === 'my_list' && !q
                  ? 'Star any profile to pin it to My List.'
                  : 'No matching Amazon profiles found.'}
              </div>
            ) : (
              filteredAccounts.map((acc) => {
                const mp = (acc.marketplace || 'IN').toUpperCase();
                const curr = MARKETPLACE_CURRENCY[mp] || 'INR';
                const name = acc.amazon_account_name || acc.account_name || 'Amazon Account';
                const isSelected = acc.id === activeAcc?.id;
                const isPinned = pinnedIds.includes(acc.id);

                return (
                  <div
                    key={acc.id}
                    onClick={() => {
                      setActiveAccountId(acc.id);
                      setOpen(false);
                    }}
                    className={`px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSelected ? 'bg-primary/5' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <span>{curr}</span>
                        {acc.profile_id && (
                          <>
                            <span>&middot;</span>
                            <span className="truncate">{acc.profile_id}</span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-xs font-mono font-semibold text-slate-900">
                        <span className="px-1.5 py-0.2 bg-slate-100 border border-slate-200 rounded text-[10px] text-slate-700 shrink-0">
                          {mp}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className="truncate">{name}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => togglePin(e, acc.id)}
                        title={isPinned ? 'Remove from My List' : 'Pin to My List'}
                        className={`p-1 rounded hover:bg-slate-200/70 transition-colors cursor-pointer ${
                          isPinned ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-400' : ''}`} />
                      </button>
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Add / Connect More Profiles */}
          <div className="p-2 border-t border-border-dim bg-slate-50 flex items-center justify-between gap-2">
            <Link
              href="/connect-amazon"
              onClick={() => setOpen(false)}
              className="w-full px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/5 rounded flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add / Connect Amazon Profiles
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { account } = useActiveAccount();
  const [openCount, setOpenCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    const fetchOpenCount = async () => {
      if (!account?.id) {
        if (active) setOpenCount(0);
        return;
      }
      try {
        const s = await getRecommendationsSummary(account.id);
        if (active) setOpenCount(s.open || 0);
      } catch {
        // ignore background fetch error
      }
    };

    const timer = setTimeout(() => {
      fetchOpenCount();
    }, 0);

    const handleChanged = () => {
      fetchOpenCount();
    };

    window.addEventListener('recommendations:changed', handleChanged);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener('recommendations:changed', handleChanged);
    };
  }, [account]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    clearTokens();
    window.location.href = '/login';
  };

  const navLinks = [
    { href: '/campaigns', label: 'Campaigns', icon: Target },
    { href: '/recommendations', label: 'Recommendations', icon: Sparkles, badge: openCount },
    { href: '/rules', label: 'Rules', icon: SlidersHorizontal },
  ];

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Mobile drawer backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar System (Static on md+, Drawer on mobile) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 md:z-30 w-64 bg-surface border-r border-border-dim flex flex-col shadow-xl md:shadow-sm transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 flex items-center justify-between px-4 border-b border-border-dim">
          <Link
            href="/"
            className="flex items-center group cursor-pointer min-w-0"
            onClick={() => setMobileMenuOpen(false)}
          >
            <BrandLogo size="md" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-600 md:hidden"
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>
        
        <nav className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-1">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(link.href + '/');
            const Icon = link.icon;
            return (
              <Link 
                key={link.href} 
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-slate-100 text-primary font-semibold' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                <span>{link.label}</span>
                {Boolean(link.badge && link.badge > 0) && (
                  <span className="ml-auto px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-full bg-indigo-50 text-primary border border-indigo-200">
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 relative overflow-hidden">
        {/* Topbar */}
        <header className="relative h-14 bg-surface border-b border-border-dim flex items-center justify-between px-3 sm:px-6 z-40 shadow-sm">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 md:hidden shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="size-4" />
            </button>
            <span className="text-sm font-medium text-slate-500 hidden sm:inline">Workspace /</span>
            <AccountSwitcher />
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <Link 
              href="/settings" 
              className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
              title="Account settings & Amazon connection"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </Link>
            <div className="w-px h-4 bg-slate-200"></div>
            <button 
              onClick={handleLogout} 
              className="flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        {/* Dynamic Page Content injected here on top of the graph paper background */}
        <div className="flex-1 overflow-auto relative">
          <div className="fixed inset-0 bg-graph-paper pointer-events-none opacity-60 z-0"></div>
          <div className="relative z-10 p-3 sm:p-5 lg:p-8 min-h-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
