'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Building2,
  Store,
  Globe,
  Loader2,
  Check,
  HelpCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { createClient as createBrowserSupabaseClient } from '@/lib/supabase/client';
import { completeOnboardingAction, signInWithGoogleAction } from '@/app/actions/auth';
import { triggerGlobalSync, checkSyncStatus } from '@/app/actions/sync';
import { Button } from '@/components/ui/button';

type Step = 1 | 2 | 3 | 'final';
type Role = 'agency' | 'business' | '';

interface TerminalLog {
  text: string;
  type: 'debug' | 'success' | 'info';
}

export default function OnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [selectedRole, setSelectedRole] = useState<Role>('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanComplete, setScanComplete] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([
    { text: 'Initializing workspace environment...', type: 'info' },
  ]);
  const terminalRef = useRef<HTMLDivElement>(null);

  // Guard: redirect if already onboarded or auto-advance to terminal when returning from OAuth / detected account
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();

    const run = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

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

      // If returning from Google OAuth (code or connected param) or account is connected, jump to terminal step
      const hasCode = Boolean(searchParams.get('code'));
      const isConnectedParam = searchParams.get('connected') === '1';

      const { data: googleAccount } = await supabase
        .from('google_accounts')
        .select('id, status')
        .eq('profile_id', user.id)
        .limit(1)
        .maybeSingle();

      const hasConnectedAccount = Boolean(googleAccount && googleAccount.status === 'connected');

      if (hasCode || isConnectedParam || hasConnectedAccount) {
        setCurrentStep('final');
      }
    };

    run();
  }, [router, searchParams]);

  // Auto-scroll terminal
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [terminalLogs]);

  // Step 4: trigger sync, then smart polling
  useEffect(() => {
    if (currentStep !== 'final') return;

    let cancelled = false;
    const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const run = async () => {
      setIsFinishing(true);
      setTerminalLogs([{ text: 'Initializing sync engine...', type: 'info' }]);

      // 1. Trigger Global Sync
      const syncResult = await triggerGlobalSync({});
      if (cancelled) return;

      setTerminalLogs((prev) => [
        ...prev,
        { text: syncResult?.data?.message ? 'Sync job started...' : 'Sync initiated.', type: 'info' },
      ]);

      // 2. Smart Polling Loop
      const MAX_ATTEMPTS = 60; // 120 seconds max (increased for full sync)
      const POLLING_INTERVAL = 2000;
      
      let attempts = 0;
      let lastReviewsCount = 0;
      let stableCount = 0; // عداد الاستقرار
      
      while (!cancelled && attempts < MAX_ATTEMPTS) {
        attempts += 1;
        await delay(POLLING_INTERVAL);
        if (cancelled) break;

        // Check Status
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
          
          // تحديث اللوج للمستخدم ليشعر بالتقدم مع تفاصيل أكثر
          if (attempts % 2 === 0) {
             if (isSyncing) {
                // بناء رسالة تفصيلية
                const parts = [];
                if (locationsCount > 0) parts.push(`${locationsCount} locations`);
                if (reviewsCount > 0) parts.push(`${reviewsCount} reviews`);
                if (businessInfoCount > 0) parts.push(`${businessInfoCount} business info`);
                if (mediaCount > 0) parts.push(`${mediaCount} with photos`);
                if (socialCount > 0) parts.push(`${socialCount} social profiles`);
                
                const message = parts.length > 0 
                  ? `Syncing... ${parts.join(', ')}`
                  : 'Syncing... scanning data';
                setTerminalLogs(prev => [...prev, { text: message, type: 'debug' }]);
             } else if (locationsCount > 0 && reviewsCount === 0) {
                setTerminalLogs(prev => [...prev, { text: `Found ${locationsCount} locations. Fetching reviews...`, type: 'debug' }]);
             } else if (locationsCount > 0 && mediaCount === 0) {
                setTerminalLogs(prev => [...prev, { text: `Loading photos & media...`, type: 'debug' }]);
             } else {
                setTerminalLogs(prev => [...prev, { text: `Processing data...`, type: 'debug' }]);
             }
          }

          // التحقق من استقرار البيانات (توقف الزيادة)
          if (reviewsCount === lastReviewsCount && reviewsCount > 0) {
            stableCount++;
          } else {
            stableCount = 0;
          }
          lastReviewsCount = reviewsCount;

          // 🎯 شرط النجاح المحسّن:
          // 1. لا يوجد مزامنة جارية (isSyncing = false)
          // 2. لدينا مراجعات والعدد مستقر (لم يتغير لـ 3 محاولات)
          // 3. أو مر وقت طويل ولدينا مواقع على الأقل
          const syncComplete = !isSyncing && locationsCount > 0 && (reviewsCount > 0 && stableCount >= 3);
          const timeoutWithData = attempts > 30 && locationsCount > 0;
          
          if (syncComplete || timeoutWithData) {
            // رسالة نجاح مفصلة
            const successParts = [`${locationsCount} locations`, `${reviewsCount} reviews`];
            if (businessInfoCount > 0) successParts.push('business info');
            if (mediaCount > 0) successParts.push('photos');
            if (socialCount > 0) successParts.push('social links');
            
            setTerminalLogs((prev) => [
              ...prev,
              { text: `✓ Synced: ${successParts.join(', ')}`, type: 'success' },
            ]);

            // إنهاء الإعداد في قاعدة البيانات
            await completeOnboardingAction();
            
            setTerminalLogs((prev) => [
              ...prev,
              { text: 'Redirecting to dashboard...', type: 'success' },
            ]);

            // الانتظار قليلاً ثم التوجيه الإجباري
            setTimeout(() => {
              if (!cancelled) window.location.href = '/dashboard'; // ⚡️ كسر الكاش
            }, 1500);
            
            return; // إنهاء الدالة
          }
        }
      }

      // Timeout fallback (في حال طال الانتظار جداً)
      if (!cancelled) {
        setTerminalLogs((prev) => [...prev, { text: 'Sync taking longer than expected. Redirecting...', type: 'info' }]);
        await completeOnboardingAction();
        window.location.href = '/dashboard';
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [currentStep]);

  const handleSelectRole = (role: Role) => {
    setSelectedRole(role);
  };

  const handleNextStep = (next: Step) => {
    setCurrentStep(next);
  };

  const handlePrevStep = (prev: Step) => {
    setCurrentStep(prev);
  };

  const finishOnboarding = async () => {
    setCurrentStep('final');
  };

  const handleScanWebsite = async () => {
    if (!websiteUrl) return;

    setIsScanning(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsScanning(false);
    setScanComplete(true);
  };

  const isStep2Valid = workspaceName.length > 2;
  const progressPercentage =
    currentStep === 'final' ? 100 : ((currentStep as number) / 3) * 100;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 selection:bg-orange-500/30 selection:text-white overflow-hidden relative bg-black">
      <style jsx>{`
        .glass-card {
          background: linear-gradient(
            180deg,
            rgba(24, 24, 27, 0.6) 0%,
            rgba(24, 24, 27, 0.8) 100%
          );
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
        }

        .selection-card {
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .selection-card:hover {
          background: rgba(255, 255, 255, 0.03);
          border-color: rgba(255, 255, 255, 0.15);
        }

        .selection-card.selected {
          background: rgba(255, 107, 0, 0.08);
          border-color: #ff6b00;
          box-shadow: 0 0 0 1px #ff6b00;
        }

        .toggle-label {
          width: 36px;
          height: 20px;
          position: relative;
          display: block;
          background: #27272a;
          border-radius: 20px;
          cursor: pointer;
          transition: 0.3s;
        }

        .toggle-checkbox:checked + .toggle-label {
          background-color: #ff6b00;
        }

        .toggle-checkbox:checked + .toggle-label:before {
          transform: translateX(16px);
        }

        .toggle-label:before {
          content: '';
          position: absolute;
          top: 2px;
          left: 2px;
          width: 16px;
          height: 16px;
          background: #fff;
          border-radius: 50%;
          transition: 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }

        .scan-line {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 2px;
          background: #ff6b00;
          box-shadow: 0 0 10px #ff6b00;
          animation: scan 2s linear infinite;
          opacity: 0;
        }

        @keyframes scan {
          0% {
            top: 0;
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 1;
          }
          100% {
            top: 100%;
            opacity: 0;
          }
        }

        @keyframes slideUp {
          0% {
            transform: translateY(10px);
            opacity: 0;
          }
          100% {
            transform: translateY(0);
            opacity: 1;
          }
        }

        @keyframes fadeIn {
          0% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }

        .animate-slide-up {
          animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .animate-fade-in {
          animation: fadeIn 0.4s ease-out;
        }

        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus,
        input:-webkit-autofill:active {
          -webkit-box-shadow: 0 0 0 30px #1e1e22 inset !important;
          -webkit-text-fill-color: white !important;
        }
      `}</style>

      {/* Ambient Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[20%] w-[600px] h-[600px] bg-orange-500/10 rounded-full blur-[120px] opacity-40"></div>
        <div className="absolute bottom-[-10%] right-[20%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] opacity-30"></div>
        <div className="absolute inset-0 opacity-30" style={{
          backgroundImage: `url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LCAyNTUsIDI1NSwgMC4wNSkiLz48L3N2Zz4=')`
        }}></div>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-2xl relative z-10 flex flex-col">
        {/* Header / Logo */}
        <div className="flex items-center justify-between mb-8 px-2">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-700 rounded-lg flex items-center justify-center text-white font-mono font-bold text-sm shadow-lg shadow-orange-500/20">
              N
            </div>
            <span className="text-white font-medium tracking-tight font-mono text-sm">
              NNH AI Studio
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button className="text-xs text-zinc-500 hover:text-white transition-colors font-mono flex items-center gap-1">
              <HelpCircle className="w-3 h-3" /> Help
            </button>
            <div className="h-3 w-[1px] bg-zinc-800"></div>
            <button className="text-xs text-zinc-500 hover:text-white transition-colors font-mono">
              Esc to exit
            </button>
          </div>
        </div>

        {/* Glass Card Wizard */}
        <div className="glass-card rounded-2xl overflow-hidden min-h-[480px] flex flex-col relative transition-all duration-500">
          {/* Progress Bar */}
          <div className="w-full h-1 bg-zinc-800/50">
            <div
              className="h-full bg-orange-500 transition-all duration-500 ease-out"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>

          {/* Content Area */}
          <div className="flex-1 p-8 md:p-10 flex flex-col">
            {/* STEP 1: Role Selection */}
            {currentStep === 1 && (
              <div className="step-content flex flex-col h-full animate-slide-up">
                <div className="mb-8">
                  <span className="text-xs font-mono text-orange-500 mb-2 block uppercase tracking-wider">
                    Step 1 of 3
                  </span>
                  <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight mb-2">
                    How do you plan to use NNH?
                  </h1>
                  <p className="text-zinc-400 text-sm">
                    We'll customize your dashboard based on your role.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                  {/* Agency Option */}
                  <div
                    onClick={() => handleSelectRole('agency')}
                    className={cn(
                      'selection-card group relative p-5 rounded-xl cursor-pointer bg-zinc-900/40',
                      selectedRole === 'agency' && 'selected'
                    )}
                  >
                    {selectedRole === 'agency' && (
                      <div className="absolute top-4 right-4 text-orange-500">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                    )}
                    <div className={cn(
                      'w-10 h-10 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center mb-4 text-zinc-300 transition-colors',
                      selectedRole === 'agency' && 'text-orange-500 border-orange-500/30'
                    )}>
                      <Building2 className="w-5 h-5" />
                    </div>
                    <h3 className="text-white font-medium mb-1">Marketing Agency</h3>
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      I manage multiple client locations and need automated reporting.
                    </p>
                  </div>

                  {/* Business Owner Option */}
                  <div
                    onClick={() => handleSelectRole('business')}
                    className={cn(
                      'selection-card group relative p-5 rounded-xl cursor-pointer bg-zinc-900/40',
                      selectedRole === 'business' && 'selected'
                    )}
                  >
                    {selectedRole === 'business' && (
                      <div className="absolute top-4 right-4 text-orange-500">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                    )}
                    <div className={cn(
                      'w-10 h-10 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center mb-4 text-zinc-300 transition-colors',
                      selectedRole === 'business' && 'text-orange-500 border-orange-500/30'
                    )}>
                      <Store className="w-5 h-5" />
                    </div>
                    <h3 className="text-white font-medium mb-1">Business Owner</h3>
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      I want to improve the ranking of my own local business.
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex justify-end">
                  <button
                    onClick={() => handleNextStep(2)}
                    disabled={!selectedRole}
                    className={cn(
                      'px-6 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2 font-mono',
                      selectedRole
                        ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-[0_0_15px_rgba(255,107,0,0.3)]'
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                    )}
                  >
                    Continue
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Workspace & URL */}
            {currentStep === 2 && (
              <div className="step-content flex flex-col h-full animate-slide-up">
                <div className="mb-8">
                  <button
                    onClick={() => handlePrevStep(1)}
                    className="text-zinc-500 hover:text-zinc-300 mb-4 flex items-center gap-1 text-xs font-mono transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                  <span className="text-xs font-mono text-orange-500 mb-2 block uppercase tracking-wider">
                    Step 2 of 3
                  </span>
                  <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight mb-2">
                    Setup your workspace
                  </h1>
                  <p className="text-zinc-400 text-sm">
                    Create a home for your data. We can auto-import details from your site.
                  </p>
                </div>

                <div className="space-y-5 max-w-md">
                  {/* Workspace Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 font-mono">
                      Workspace Name
                    </label>
                    <input
                      type="text"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="Acme Corp"
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                    />
                  </div>

                  {/* Website URL */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 font-mono">
                      Website URL (Optional)
                    </label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Globe className="w-4 h-4 text-zinc-500 group-focus-within:text-orange-500 transition-colors" />
                      </div>
                      <input
                        type="url"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        placeholder="https://example.com"
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-9 pr-24 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all"
                      />
                      <button
                        type="button"
                        onClick={handleScanWebsite}
                        disabled={isScanning}
                        className="absolute right-1 top-1 bottom-1 px-3 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-xs rounded-md font-medium transition-colors border border-zinc-600 font-mono disabled:opacity-50"
                      >
                        {isScanning ? (
                          <Loader2 className="w-3 h-3 animate-spin inline" />
                        ) : scanComplete ? (
                          <>
                            <Check className="w-3 h-3 inline mr-1" /> Scanned
                          </>
                        ) : (
                          'Auto-Fetch'
                        )}
                      </button>
                    </div>
                    <p className="text-[10px] text-zinc-500 mt-1">
                      We'll scan for existing business profiles and assets.
                    </p>
                  </div>

                  {/* Scan Preview */}
                  {isScanning && (
                    <div className="mt-4 p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg relative overflow-hidden animate-fade-in">
                      <div className="scan-line"></div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-zinc-800 rounded flex items-center justify-center">
                          <Loader2 className="animate-spin text-orange-500 w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-white font-mono">
                            Analyzing Site Structure...
                          </p>
                          <p className="text-[10px] text-zinc-500">
                            Detecting SEO metadata & location schemas
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {scanComplete && !isScanning && (
                    <div className="mt-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg animate-fade-in">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-500/20 rounded flex items-center justify-center">
                          <Check className="text-green-500 w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-white font-mono">
                            Analysis Complete
                          </p>
                          <p className="text-[10px] text-zinc-400">
                            Found: Address, Phone, 12 Service Pages
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-auto flex justify-end">
                  <button
                    onClick={() => handleNextStep(3)}
                    disabled={!isStep2Valid}
                    className={cn(
                      'px-6 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2 font-mono',
                      isStep2Valid
                        ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-[0_0_15px_rgba(255,107,0,0.3)]'
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed opacity-50'
                    )}
                  >
                    Continue
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Integrations */}
            {currentStep === 3 && (
              <div className="step-content flex flex-col h-full animate-slide-up">
                <div className="mb-6">
                  <button
                    onClick={() => handlePrevStep(2)}
                    className="text-zinc-500 hover:text-zinc-300 mb-4 flex items-center gap-1 text-xs font-mono transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                  <span className="text-xs font-mono text-orange-500 mb-2 block uppercase tracking-wider">
                    Step 3 of 3
                  </span>
                  <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight mb-2">
                    Connect Data Sources
                  </h1>
                  <p className="text-zinc-400 text-sm">
                    Select the platforms you want the AI to manage.
                  </p>
                </div>

                <div className="space-y-3 mb-8 max-h-[280px] overflow-y-auto pr-2">
                  {/* Google Business Profile */}
                  <div className="flex items-center justify-between p-4 rounded-xl border border-orange-500/40 bg-zinc-900/30 hover:bg-zinc-900/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shrink-0">
                        <svg
                          viewBox="0 0 24 24"
                          className="w-6 h-6"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            fill="#4285F4"
                          />
                          <path
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            fill="#34A853"
                          />
                          <path
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                            fill="#FBBC05"
                          />
                          <path
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                            fill="#EA4335"
                          />
                        </svg>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-white">
                          Google Business Profile
                        </h4>
                        <p className="text-xs text-zinc-500">Reviews, Posts, Q&A</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={async () => {
                        const url = await signInWithGoogleAction();
                        window.location.href = url;
                      }}
                      className="bg-orange-500 hover:bg-orange-600 border border-orange-500/60 text-white shadow-[0_0_15px_rgba(255,107,0,0.25)]"
                    >
                      Connect Google Business Profile
                    </Button>
                  </div>
                </div>

                <div className="mt-auto flex justify-center">
                  <p className="text-xs text-zinc-500 font-mono">
                    Click the button above to connect your Google Business Profile
                  </p>
                </div>
              </div>
            )}

            {/* STEP 4: Terminal Loader (Final) */}
            {currentStep === 'final' && (
              <div className="step-content flex flex-col h-full animate-slide-up justify-center items-center">
                <div className="w-full max-w-md bg-black border border-zinc-800 rounded-xl overflow-hidden shadow-2xl font-mono text-xs">
                  {/* Terminal Header */}
                  <div className="bg-zinc-900/80 border-b border-zinc-800 px-4 py-2 flex items-center gap-2">
                    <div className="flex gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/50"></div>
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/50"></div>
                      <div className="w-2.5 h-2.5 rounded-full bg-green-500/20 border border-green-500/50"></div>
                    </div>
                    <div className="flex-1 text-center text-zinc-500">
                      ai-studio-init.exe
                    </div>
                  </div>

                  {/* Terminal Body */}
                  <div
                    ref={terminalRef}
                    className="p-4 h-64 overflow-y-auto space-y-1.5 text-zinc-300 relative"
                  >
                    {terminalLogs.map((log, idx) => (
                      <div key={idx} className="flex gap-2">
                        <span
                          className={cn(
                            'font-bold whitespace-nowrap',
                            log.type === 'success'
                              ? 'text-green-500'
                              : log.type === 'debug'
                              ? 'text-zinc-600'
                              : 'text-zinc-400'
                          )}
                        >
                          {log.type === 'success' ? '✓' : '→'}
                        </span>
                        <span className={cn(
                          log.type === 'success' && 'text-green-500'
                        )}>
                          {log.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 text-center space-y-2">
                  <h2 className="text-xl font-semibold text-white">
                    Setting up your dashboard
                  </h2>
                  <p className="text-zinc-500 text-sm">
                    Our AI is calibrating your local SEO settings.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Help */}
        <div className="mt-6 flex justify-between items-center text-[10px] text-zinc-600 font-mono uppercase tracking-wider px-2">
          <span>Secured by Enterprise SSL</span>
          <span>ID: 8392-AX-29</span>
        </div>
      </div>
    </div>
  );
}
