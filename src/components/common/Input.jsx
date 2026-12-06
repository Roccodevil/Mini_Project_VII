export default function Input({
  label,
  icon: Icon,
  iconRight: IconRight,
  error,
  hint,
  className = '',
  ...props
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-sm font-medium text-gray-300">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
            <Icon size={16} />
          </span>
        )}
        <input
          className={`input-field ${Icon ? 'pl-10' : ''} ${IconRight ? 'pr-10' : ''} ${error ? '!border-red-500/70 !ring-red-500/20' : ''} ${className}`}
          {...props}
        />
        {IconRight && (
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
            <IconRight size={16} />
          </span>
        )}
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
      {hint && !error && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
