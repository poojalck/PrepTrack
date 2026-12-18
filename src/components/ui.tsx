import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import type { ReactNode, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes, ButtonHTMLAttributes } from 'react';

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-charcoal/10 bg-cream shadow-card ${className}`}>{children}</div>
  );
}

export function SectionTitle({
  icon: Icon,
  title,
  action,
}: {
  icon?: typeof X;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-terracotta-deep" />}
        <h3 className="text-sm font-semibold text-charcoal">{title}</h3>
      </div>
      {action}
    </div>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none';
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-terracotta text-cream hover:bg-terracotta-deep shadow-sm',
    secondary: 'bg-cream text-charcoal border border-charcoal/15 hover:border-charcoal/30 shadow-sm',
    ghost: 'text-charcoal-soft hover:text-charcoal hover:bg-charcoal/5',
    danger: 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100',
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`rounded-xl border border-charcoal/15 bg-cream px-3.5 py-2.5 text-sm text-charcoal placeholder-charcoal-light focus:outline-none focus:ring-2 focus:ring-terracotta/50 focus:border-terracotta transition ${className}`}
      {...props}
    />
  );
}

export function Textarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full resize-none rounded-xl border border-charcoal/15 bg-cream px-3.5 py-2.5 text-sm text-charcoal placeholder-charcoal-light leading-relaxed focus:outline-none focus:ring-2 focus:ring-terracotta/50 focus:border-terracotta transition ${className}`}
      {...props}
    />
  );
}

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`rounded-xl border border-charcoal/15 bg-cream px-3 py-2.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-terracotta/50 transition ${className}`}
      {...props}
    />
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-charcoal/40 backdrop-blur-sm sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-cream border border-charcoal/10 rounded-t-3xl sm:rounded-3xl shadow-pop max-h-[88vh] overflow-y-auto"
          >
            <div className="sticky top-0 flex items-center justify-between px-6 py-4 bg-cream/95 backdrop-blur border-b border-charcoal/10 rounded-t-3xl">
              <h2 className="text-base font-bold text-charcoal">{title}</h2>
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-charcoal-soft hover:text-charcoal hover:bg-charcoal/5 transition"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Pill({ children, color, className = '' }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}
      style={
        color
          ? { backgroundColor: `${color}1f`, color, border: `1px solid ${color}44` }
          : { backgroundColor: 'rgba(57,56,50,0.06)', color: '#6B6A62', border: '1px solid rgba(57,56,50,0.1)' }
      }
    >
      {children}
    </span>
  );
}

export function ProgressBar({ pct, color = '#D99A7C' }: { pct: number; color?: string }) {
  return (
    <div className="h-2 rounded-full bg-sand overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.round(pct)}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}
