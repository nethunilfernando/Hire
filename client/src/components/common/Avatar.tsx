import { initials } from '../../utils/format';

const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-12 w-12 text-sm', lg: 'h-24 w-24 text-2xl' };

export function Avatar({ name, src, size = 'md' }: { name: string; src?: string | null; size?: keyof typeof sizes }) {
  if (src) return <img src={src} alt={name} className={`${sizes[size]} shrink-0 rounded-full object-cover`} />;
  return (
    <span
      className={`${sizes[size]} inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700`}
    >
      {initials(name)}
    </span>
  );
}
