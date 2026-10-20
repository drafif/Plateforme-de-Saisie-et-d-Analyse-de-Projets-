import React from 'react';

interface RememberSessionProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}

export default function RememberSession({
  checked,
  onChange,
  id = 'login-remember-session',
}: RememberSessionProps) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-3 py-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-[18px] w-[18px] rounded-[5px] border-[#D6CDC3] text-[#9E1230] transition focus:ring-2 focus:ring-[#9E1230]/30"
      />
      <span className="text-[14px] text-[#6B625A]">
        Mémoriser ma session sur cet appareil
      </span>
    </label>
  );
}
