'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { ArrowRight, Shield, Zap, BarChart3, Loader2 } from 'lucide-react';
import { createClient as createBrowserSupabaseClient } from '@/lib/supabase/client';
import { completeOnboardingAction, signInWithGoogleAction } from '@/app/actions/auth';
import { triggerGlobalSync, checkSyncStatus } from '@/app/actions/sync';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface TerminalLog {
  text: string;
  type: 'info' | 'success' | 'error' | 'command' | 'result';
  timestamp?: string;
}

export default function OnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([
    { text: 'NNH AI Studio v1.0.0', type: 'info' },
    { text: 'Waiting for Google Business Profile connection...', type: 'info' },
  ]);
  const terminalRef = useRef<HTMLDivElement>(null);
  const syncStartedRef = useRef(false);

  // Get current time for terminal
  const getTimestamp = () => {
    return new Date().toLocaleTimeString('en-US', { hour12: false });
  };

  // Add log to terminal
  const addLog = useCallback((text: string, type: TerminalLog['type'] = 'info') => {
    setTerminalLogs(prev => [...prev, { text, type, timestamp: getTimestamp() }]);
  }, []);

  // Sync Process after OAuth return - defined BEFORE the useEffect that uses it
  const startSyncProcess = useCallback(async (email: string) => {
    // Prevent double-trigger
    if (syncStartedRef.current) return;
    syncStartedRef.current = true;

    const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

    const log = (text: string, type: TerminalLog['type'] = 'info') => {
      setTerminalLogs(prev => [...prev, { text, type, timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }) }]);
    };

    // Clear initial logs and start fresh
    setTerminalLogs([
      { text: 'NNH AI Studio v1.0.0', type: 'info' },
      { text: '─'.repeat(50), type: 'info' },
    ]);

    await delay(300);
    log(`$ nnh auth verify`, 'command');
    await delay(500);
    log(`✓ Connected as ${email}`, 'success');
    
    await delay(400);
    log('', 'info');
    log('$ nnh sync --all --verbose', 'command');
    await delay(300);
    log('Starting global sync...', 'info');

    // Trigger actual sync
    const syncResult = await triggerGlobalSync({});
    
    if (syncResult?.data) {
      log('Sync job initiated successfully', 'result');
    }

    await delay(500);
    log('', 'info');
    log('Discovering locations from Google Business Profile...', 'info');

    // Smart Polling
    const MAX_ATTEMPTS = 60;
    const POLLING_INTERVAL = 2000;
    
    let attempts = 0;
    let lastReviewsCount = 0;
    let stableCount = 0;
    let lastLoggedLocations = 0;
    let lastLoggedReviews = 0;

    while (attempts < MAX_ATTEMPTS) {
      attempts++;
      await delay(POLLING_INTERVAL);

      const status = await checkSyncStatus();
      
      if (status?.data) {
        const { 
          locationsCount, 
          reviewsCount, 
          businessInfoCount,
          mediaCount,
          socialCount,
          isSyncing 
        } = status.data as {
          locationsCount: number;
          reviewsCount: number;
          businessInfoCount: number;
          mediaCount: number;
          socialCount: number;
          isSyncing: boolean;
        };

        // Log new discoveries
        if (locationsCount > 0 && locationsCount !== lastLoggedLocations) {
          log(`→ Found ${locationsCount} location${locationsCount > 1 ? 's' : ''}`, 'result');
          lastLoggedLocations = locationsCount;
        }

        if (reviewsCount > lastLoggedReviews && reviewsCount > 0) {
          log(`→ Synced ${reviewsCount} review${reviewsCount > 1 ? 's' : ''}`, 'result');
          lastLoggedReviews = reviewsCount;
        }

        if (businessInfoCount > 0 && attempts === 8) {
          log(`→ Loaded business information`, 'result');
        }

        if (mediaCount > 0 && attempts === 12) {
          log(`→ Synced photos & media`, 'result');
        }

        // Check stability
        if (reviewsCount === lastReviewsCount && reviewsCount > 0) {
          stableCount++;
        } else {
          stableCount = 0;
        }
        lastReviewsCount = reviewsCount;

        // Success condition
        const syncComplete = !isSyncing && locationsCount > 0 && (reviewsCount > 0 && stableCount >= 3);
        const timeoutWithData = attempts > 30 && locationsCount > 0;

        if (syncComplete || timeoutWithData) {
          log('', 'info');
          log('─'.repeat(50), 'info');
          log('✓ Sync complete!', 'success');
          log(`  ${locationsCount} locations`, 'result');
          log(`  ${reviewsCount} reviews`, 'result');
          if (mediaCount > 0) log(`  ${mediaCount} with photos`, 'result');
          if (socialCount > 0) log(`  ${socialCount} social profiles`, 'result');
          
          await delay(800);
          log('', 'info');
          log('$ nnh dashboard --launch', 'command');
          log('Launching dashboard...', 'info');

          await completeOnboardingAction();
          
          await delay(1000);
          window.location.href = '/dashboard';
          return;
        }
      }

      // Progress indicator
      if (attempts % 5 === 0 && attempts < 30) {
        log('...', 'info');
      }
    }

    // Timeout fallback
    log('', 'info');
    log('Sync taking longer than expected...', 'info');
    log('Continuing in background. Launching dashboard.', 'info');
    await completeOnboardingAction();
    window.location.href = '/dashboard';
  }, []);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [terminalLogs]);

  // Guard: redirect if already onboarded
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();

    const checkStatus = async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.replace('/login');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('onboarding_completed')
        .eq('id', user.id)
        .single();

      if (profile?.onboarding_completed) {
        router.replace('/dashboard');
        return;
      }

      // Check if returning from OAuth
      const hasCode = Boolean(searchParams.get('code'));
      const isConnectedParam = searchParams.get('connected') === '1';

      const { data: googleAccount } = await supabase
        .from('google_accounts')
        .select('id, status, google_email')
        .eq('profile_id', user.id)
        .limit(1)
        .maybeSingle();

      const hasConnectedAccount = Boolean(googleAccount && googleAccount.status === 'connected');

      if (hasCode || isConnectedParam || hasConnectedAccount) {
        setIsConnected(true);
        // Start the sync process
        startSyncProcess(googleAccount?.google_email || 'your account');
      }
    };

    checkStatus();
  }, [router, searchParams, startSyncProcess]);

  // Handle Google Connect
  const handleConnectGoogle = async () => {
    setIsConnecting(true);
    addLog('$ nnh connect --provider google', 'command');
    addLog('Initializing OAuth 2.0 flow...', 'info');
    
    try {
      const url = await signInWithGoogleAction();
      addLog('Redirecting to Google authorization...', 'info');
      setTimeout(() => {
        window.location.href = url;
      }, 500);
    } catch {
      addLog('Error: Failed to initialize OAuth', 'error');
      setIsConnecting(false);
    }
  };

  const features = [
    { icon: Zap, text: 'Sync all your locations instantly' },
    { icon: BarChart3, text: 'AI-powered review management' },
    { icon: Shield, text: 'Enterprise-grade security' },
  ];

  return (
    <div className="min-h-screen bg-black flex">
      {/* Left Panel - Instructions */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center p-8 lg:p-16 relative">
        {/* Background gradient */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-primary/10 rounded-full blur-[120px]" />
        </div>

        <div className="relative z-10 max-w-md mx-auto lg:mx-0">
          {/* Logo */}
          <div className="flex items-center gap-2.5 mb-12">
            <Image src="/nnh-logo.png" alt="NNH AI Studio" width={32} height={32} className="w-8 h-8" />
            <span className="text-white font-medium text-lg">NNH AI Studio</span>
          </div>

          {/* Heading */}
          <h1 className="text-3xl lg:text-4xl font-semibold text-white tracking-tight mb-4">
            Connect your Google<br />Business Profile
          </h1>
          <p className="text-zinc-400 text-lg mb-8">
            One click to import all your locations, reviews, and analytics.
          </p>

          {/* Features */}
          <div className="space-y-4 mb-10">
            {features.map((feature, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                  <feature.icon className="w-4 h-4 text-primary" />
                </div>
                <span className="text-zinc-300 text-sm">{feature.text}</span>
              </div>
            ))}
          </div>

          {/* Connect Button */}
          {!isConnected && (
            <Button
              onClick={handleConnectGoogle}
              disabled={isConnecting}
              size="lg"
              className="w-full sm:w-auto bg-white hover:bg-zinc-100 text-black font-medium px-8 h-12 text-base"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="w-5 h-5 mr-2" fill="none">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  Connect with Google
                  <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          )}

          {isConnected && (
            <div className="flex items-center gap-3 text-emerald-500">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <span className="font-medium">Connected! Setting up your dashboard...</span>
            </div>
          )}

          {/* Security note */}
          <p className="text-xs text-zinc-600 mt-6">
            We use OAuth 2.0 and never store your Google password.
            <br />
            You can revoke access anytime from your Google account.
          </p>
        </div>
      </div>

      {/* Right Panel - Terminal */}
      <div className="hidden lg:flex w-1/2 bg-zinc-950 border-l border-zinc-800 flex-col">
        {/* Terminal Header */}
        <div className="flex items-center gap-2 px-4 py-3 bg-zinc-900 border-b border-zinc-800">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/40" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/40" />
            <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/40" />
          </div>
          <span className="text-xs text-zinc-500 font-mono ml-2">nnh-ai-studio — bash</span>
        </div>

        {/* Terminal Body */}
        <div
          ref={terminalRef}
          className="flex-1 p-4 overflow-y-auto font-mono text-sm"
        >
          {terminalLogs.map((log, idx) => (
            <div
              key={idx}
              className={cn(
                'leading-relaxed',
                log.type === 'command' && 'text-cyan-400',
                log.type === 'success' && 'text-emerald-400',
                log.type === 'error' && 'text-red-400',
                log.type === 'result' && 'text-zinc-400',
                log.type === 'info' && 'text-zinc-500'
              )}
            >
              {log.text}
            </div>
          ))}
          
          {/* Blinking cursor */}
          <div className="flex items-center mt-1">
            <span className="text-zinc-500">$ </span>
            <span className="w-2 h-4 bg-zinc-400 animate-pulse ml-1" />
          </div>
        </div>
      </div>

      {/* Mobile Terminal (shown below on small screens) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 h-48 bg-zinc-950 border-t border-zinc-800">
        <div className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border-b border-zinc-800">
          <div className="flex gap-1.5">
            <div className="w-2 h-2 rounded-full bg-red-500/30" />
            <div className="w-2 h-2 rounded-full bg-yellow-500/30" />
            <div className="w-2 h-2 rounded-full bg-green-500/30" />
          </div>
          <span className="text-[10px] text-zinc-600 font-mono ml-2">terminal</span>
        </div>
        <div className="p-3 overflow-y-auto h-[calc(100%-32px)] font-mono text-xs">
          {terminalLogs.slice(-6).map((log, idx) => (
            <div
              key={idx}
              className={cn(
                'leading-relaxed',
                log.type === 'command' && 'text-cyan-400',
                log.type === 'success' && 'text-emerald-400',
                log.type === 'error' && 'text-red-400',
                log.type === 'result' && 'text-zinc-400',
                log.type === 'info' && 'text-zinc-500'
              )}
            >
              {log.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
