import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export default function PasswordInput({
  value,
  onChange,
  placeholder = '••••••••••••',
  required = true,
  minLength,
  withIcon = true,
  className = '',
  id,
  name,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {withIcon && (
        <Lock className="w-4 h-4 text-[#778398] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      )}
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full ${withIcon ? 'pl-10' : 'pl-3.5'} pr-10 py-2.5 text-sm bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8] ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#778398] hover:text-[#202B3C] cursor-pointer p-0.5"
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}
