import { Icon } from '@/shared/ui/index.ts';

// How to install on an iPhone or iPad, where no button can do it
export function InstallSteps() {
  return (
    <p className="muted">
      In Safari: Share <Icon name="share" />, then “Add to Home Screen”. What
      you enter in the browser stays there, so it is better to install it first.
    </p>
  );
}
