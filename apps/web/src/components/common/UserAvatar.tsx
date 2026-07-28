import { getInitials } from '@llave/shared';
import { cn } from '@/lib/utils';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  className?: string;
}

/** Foto de perfil circular con iniciales como respaldo si no hay `avatarUrl`. */
function UserAvatar({ name, avatarUrl, className }: UserAvatarProps): JSX.Element {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={`Foto de perfil de ${name}`}
        loading="lazy"
        decoding="async"
        className={cn('size-16 rounded-full border object-cover', className)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={`Foto de perfil de ${name}`}
      className={cn(
        'flex size-16 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary',
        className,
      )}
    >
      {getInitials(name)}
    </div>
  );
}

export default UserAvatar;
