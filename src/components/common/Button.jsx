import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Loader2 } from 'lucide-react';

const cn = (...args) => twMerge(clsx(args));

const variants = {
  primary:   'btn-primary',
  secondary: 'btn-secondary',
  ghost:     'btn-ghost',
  danger:    'btn-danger',
};

const sizes = {
  xs: 'text-xs py-1.5 px-3 !gap-1',
  sm: 'text-sm py-2 px-4',
  md: '',
  lg: 'text-base py-4 px-8',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  iconRight = false,
  className,
  ...props
}) {
  return (
    <button
      className={cn(variants[variant], sizes[size], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <Loader2 className="animate-spin flex-shrink-0" size={16} />
      ) : Icon && !iconRight ? (
        <Icon size={16} className="flex-shrink-0" />
      ) : null}
      {children}
      {!loading && Icon && iconRight && <Icon size={16} className="flex-shrink-0" />}
    </button>
  );
}
