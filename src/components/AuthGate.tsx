import React, { useState } from 'react';
import { SignatureLogo } from './SignatureLogo';
import { signInWithGoogle } from '../lib/firebase';
import { ArrowRight } from 'lucide-react';

export const AuthGate: React.FC = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.';
      setError(message.includes('popup-closed') ? 'Sign-in window was closed before completing.' : message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3ED] flex flex-col justify-between p-6 md:p-12">
      <div className="flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <SignatureLogo size={36} showFlourish={false} />
          <span className="font-display text-lg tracking-wide text-[#F5F3ED]">Personal Career OS</span>
        </div>
        <span className="text-xs text-[#767676] whitespace-nowrap">Private Workspace</span>
      </div>

      <main className="max-w-xl w-full mx-auto my-auto py-16 text-center">
        <div className="flex justify-center mb-8">
          <SignatureLogo size={108} animate />
        </div>

        <p className="text-xs text-[#D4AF37] tracking-[0.18em] mb-4">
          Career Architecture · Skill Proof · Daily Execution
        </p>

        <h1 className="font-display text-4xl md:text-5xl font-semibold leading-[1.12] text-[#F5F3ED] mb-5 [text-wrap:balance]">
          Your private operating system for deliberate growth
        </h1>

        <p className="text-[15px] text-[#A5A5A5] leading-relaxed max-w-md mx-auto mb-10">
          Every worksheet, task, project, and reflection begins completely blank—ready for your own work and stored privately under your account.
        </p>

        <button
          type="button"
          onClick={handleSignIn}
          disabled={busy}
          className="btn-gold inline-flex items-center justify-center gap-2.5 px-7 py-3 text-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <span>{busy ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
          {!busy && <ArrowRight className="w-4 h-4" />}
        </button>

        {error && (
          <p className="mt-5 text-xs text-[#E59B9B] max-w-md mx-auto">
            {error}
          </p>
        )}

        <div className="mt-14 pt-8 border-t border-[#D4AF37]/15 grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="font-display text-xl text-[#F0D98A] tabular-nums">6</p>
            <p className="text-xs text-[#767676] mt-1">Interactive Worksheets</p>
          </div>
          <div>
            <p className="font-display text-xl text-[#F0D98A] tabular-nums">12</p>
            <p className="text-xs text-[#767676] mt-1">Monthly Project Slots</p>
          </div>
          <div>
            <p className="font-display text-xl text-[#F0D98A] tabular-nums">100%</p>
            <p className="text-xs text-[#767676] mt-1">Private to Your Account</p>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#767676] border-t border-[#F5F3ED]/8 pt-5">
        <span>Discover · Find Gaps · Prove · Combine · Ship · Execute</span>
        <span>Automatic cloud sync &amp; local PDF / JSON export</span>
      </footer>
    </div>
  );
};
