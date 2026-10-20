import React from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';

interface LoginButtonProps {
  loading?: boolean;
  disabled?: boolean;
}

export default function LoginButton({ loading, disabled }: LoginButtonProps) {
  return (
    <button
      id="btn-submit-login"
      type="submit"
      disabled={disabled || loading}
      className="group relative mt-2 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#8C102A] to-[#C0183C] text-[15px] font-semibold text-white shadow-[0_16px_32px_-16px_rgba(158,18,48,0.95)] transition duration-200 hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
          <span>Connexion en cours…</span>
        </>
      ) : (
        <>
          <span>Accéder au Portail</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" strokeWidth={2.4} aria-hidden />
        </>
      )}
    </button>
  );
}
