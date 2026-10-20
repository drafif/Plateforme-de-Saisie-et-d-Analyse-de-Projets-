import React from 'react';
import { AlertCircle } from 'lucide-react';
import EmailField from './EmailField';
import PasswordField from './PasswordField';
import RememberSession from './RememberSession';
import LoginButton from './LoginButton';

interface LoginCardProps {
  email: string;
  password: string;
  rememberSession: boolean;
  loginError: string | null;
  isSubmitting: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberChange: (checked: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function LoginCard({
  email,
  password,
  rememberSession,
  loginError,
  isSubmitting,
  onEmailChange,
  onPasswordChange,
  onRememberChange,
  onSubmit,
}: LoginCardProps) {
  const errorId = loginError ? 'login-error-alert' : undefined;

  return (
    <div className="w-full">
      {loginError && (
        <div
          id="login-error-alert"
          role="alert"
          className="login-rise mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden />
          <span>{loginError}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <EmailField
          id="login-email"
          value={email}
          onChange={onEmailChange}
          invalid={!!loginError}
          errorId={errorId}
        />
        <PasswordField
          id="login-password"
          value={password}
          onChange={onPasswordChange}
          invalid={!!loginError}
          errorId={errorId}
        />
        <RememberSession checked={rememberSession} onChange={onRememberChange} />
        <LoginButton loading={isSubmitting} disabled={isSubmitting} />
      </form>
    </div>
  );
}
