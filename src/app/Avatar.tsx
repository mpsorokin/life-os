import { initialsOf, type Profile } from '@/entities/account/index.ts';
import { Icon } from '@/shared/ui/index.ts';

// The picture, the initials or a neutral figure
export default function Avatar({ profile }: { profile: Profile }) {
  if (profile.photo) return <img src={profile.photo} alt="" />;
  return initialsOf(profile.name) || <Icon name="user" />;
}
