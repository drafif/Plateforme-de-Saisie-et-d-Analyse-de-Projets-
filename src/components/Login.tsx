/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { User } from '../types';
import { ApiClientError, apiClient } from '../services/apiClient';
import { platformApi } from '../services/platformApi';
import ministryLogo from '@/img/logoV2.png';
import LoginCard from './login/LoginCard';
import { REMEMBER_EMAIL_STORAGE_KEY } from './login/loginStats';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberSession, setRememberSession] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const remembered = localStorage.getItem(REMEMBER_EMAIL_STORAGE_KEY);
    if (remembered) {
      setEmail(remembered);
      setRememberSession(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsSubmitting(true);

    try {
      await apiClient.login(email.trim(), password);
      const user = await platformApi.fetchCurrentUser();
      if (!user.active) {
        apiClient.clearTokens();
        setLoginError('Ce compte est désactivé. Contactez un administrateur.');
        return;
      }

      if (rememberSession) {
        localStorage.setItem(REMEMBER_EMAIL_STORAGE_KEY, email.trim());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_STORAGE_KEY);
      }

      onLoginSuccess(user);
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'Identifiant (e-mail) ou mot de passe incorrect.';
      setLoginError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-[100dvh] w-full grid-cols-1 bg-[#F7F4EF] font-sans lg:h-[100dvh] lg:grid-cols-2 lg:overflow-hidden">
      <section
        className="relative flex items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_20%_10%,#9E2240_0%,#5C1022_42%,#2A0812_100%)] px-8 py-14 lg:px-14"
        aria-label="Ministère de la Jeunesse et des Sports"
      >
        <div className="login-glow pointer-events-none absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E11D48]/25 blur-3xl" aria-hidden />
        <svg className="pointer-events-none absolute -right-16 -top-10 h-[420px] w-[420px] text-white/10" viewBox="0 0 200 200" aria-hidden>
          <path fill="currentColor" d="M126 24 A74 74 0 1 0 126 176 A52 52 0 1 1 126 24 Z" />
        </svg>
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(circle at center, black, transparent 72%)',
          }}
          aria-hidden
        />
        <div className="relative overflow-hidden rounded-[32px] bg-white p-7 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.65)] ring-1 ring-white/80 sm:p-9">
          <div className="login-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white to-transparent" aria-hidden />
          <img
            src={ministryLogo}
            alt="وزارة الشباب والرياضة — Ministère de la Jeunesse et des Sports"
            className="relative h-auto w-full max-w-[230px] object-contain sm:max-w-[280px] lg:max-h-[min(56vh,500px)] lg:max-w-[340px]"
            decoding="async"
          />
        </div>
      </section>

      <main className="relative flex items-center justify-center overflow-hidden px-5 py-12 sm:px-10" id="login-container">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_80%_0%,rgba(183,15,58,0.08),transparent_70%)]" aria-hidden />
        <div className="login-rise w-full max-w-[440px] rounded-[28px] border border-white/80 bg-white/80 p-7 shadow-[0_24px_70px_-36px_rgba(42,8,18,0.45)] backdrop-blur-md sm:p-8">
          <div className="mb-6 h-1 w-12 rounded-full bg-[#9E1230]" />
          <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#9E1230]">
            Espace professionnel
          </p>
          <h1 className="mt-2 text-[34px] font-semibold leading-none tracking-tight text-[#1C1917]">
            Connexion
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#6B625A]">
            Identifiez-vous pour accéder au suivi des projets.
          </p>

          <div className="mt-8">
            <LoginCard
              email={email}
              password={password}
              rememberSession={rememberSession}
              loginError={loginError}
              isSubmitting={isSubmitting}
              onEmailChange={setEmail}
              onPasswordChange={setPassword}
              onRememberChange={setRememberSession}
              onSubmit={handleLogin}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
