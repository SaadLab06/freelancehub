import { InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
    return (
      <div className="w-full">
        {label && <label htmlFor={inputId} className="block text-sm font-medium text-heading mb-1.5">{label}</label>}
        <input
          ref={ref}
          id={inputId}
          className={`w-full px-4 py-3 rounded border text-sm transition-colors
            focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary
            ${error ? 'border-red-400 bg-red-50' : 'border-neutral-200 bg-white'}
            ${className}`}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        {hint && !error && <p className="mt-1 text-xs text-neutral-600">{hint}</p>}
      </div>
    )
  }
)
Input.displayName = 'Input'
