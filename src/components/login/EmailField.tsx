import React from 'react';
import { Mail } from 'lucide-react';

interface EmailFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  errorId?: string;
}

export default function EmailField({ id, value, onChange, invalid, errorId }: EmailFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-[#1C1917]">
        Identifiant institutionnel ou email <span className="text-[#D8103B]">*</span>
      </label>
      <div className="login-field group relative">
        <Mail className="login-field-icon pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9BB3] transition-colors" aria-hidden />
        <input
          id={id}
          name="email"
          type="email"
          autoComplete="username"
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="nom.prenom@mjs.tn"
          aria-invalid={invalid || undefined}
          aria-describedby={errorId}
          className="h-12 w-full rounded-xl border border-[#E4DDD4] bg-white pl-10 pr-3 text-[15px] text-[#1C1917] shadow-[0_1px_0_rgba(255,255,255,0.8)] outline-none transition duration-200 placeholder:text-[#A3988E] hover:border-[#D3C6BA] focus:border-[#B70F3A] focus:shadow-[0_8px_24px_-16px_rgba(183,15,58,0.7)] focus:ring-4 focus:ring-[#B70F3A]/10 aria-invalid:border-red-400"
        />
      </div>
    </div>
  );
}
