export default function Loader({ lines = 3 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="glass rounded-2xl overflow-hidden">
          <div className="shimmer h-48" />
        </div>
      ))}
    </div>
  );
}

export function FullPageLoader() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-dark-900/90 backdrop-blur-md">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-2 border-primary-500/30 animate-spin-slow" />
        <div className="absolute inset-2 rounded-full border-2 border-t-accent-400 border-transparent animate-spin" />
        <div className="absolute inset-4 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 animate-pulse" />
      </div>
      <p className="mt-4 text-sm text-gray-400 animate-pulse">Loading your health data…</p>
    </div>
  );
}

export function InlineLoader({ size = 20 }) {
  return (
    <div className="flex items-center justify-center py-8">
      <div
        className="rounded-full border-2 border-primary-500/30 border-t-primary-500 animate-spin"
        style={{ width: size, height: size }}
      />
    </div>
  );
}
