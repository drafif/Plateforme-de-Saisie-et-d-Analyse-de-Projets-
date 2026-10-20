import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';

interface PasswordFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  errorId?: string;
}

export default function PasswordField({ id, value, onChange, invalid, errorId }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-[#1C1917]">
        Mot de passe <span className="text-[#D8103B]">*</span>
      </label>
      <div className="login-field group relative">
        <KeyRound className="login-field-icon pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9BB3] transition-colors" aria-hidden />
        <input
          id={id}
          name="password"
          type={visible ? 'text' : 'password'}
          autoComplete="current-password"
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="••••••••••••"
          aria-invalid={invalid || undefined}
          aria-describedby={errorId}
          className="h-12 w-full rounded-xl border border-[#E4DDD4] bg-white pl-10 pr-11 text-[15px] text-[#1C1917] shadow-[0_1px_0_rgba(255,255,255,0.8)] outline-none transition duration-200 placeholder:text-[#A3988E] hover:border-[#D3C6BA] focus:border-[#B70F3A] focus:shadow-[0_8px_24px_-16px_rgba(183,15,58,0.7)] focus:ring-4 focus:ring-[#B70F3A]/10 aria-invalid:border-red-400"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#71829C] hover:bg-[#EEF2F6] hover:text-[#14233D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B70F3A]"
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
