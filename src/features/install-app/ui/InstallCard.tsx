import { useStoredValue } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import {
  dismissedStore,
  isInstalled,
  isIos,
  offerStore,
  promptInstall,
} from '../model.ts';
import './installCard.css';

// A button where the browser can install by itself, steps on iPhone and iPad.
export function InstallCard() {
  const offer = useStoredValue(offerStore);
  const dismissed = useStoredValue(dismissedStore);
  if (dismissed || isInstalled() || !(offer || isIos())) return null;

  return (
    <section className="card install" aria-labelledby="install-title">
      <Icon name="download" />
      <div>
        <h2 id="install-title">The planner as an app</h2>
        {offer ? (
          <p className="muted">Opens in its own window and works offline.</p>
        ) : (
          <p className="muted">
            In Safari: Share <Icon name="share" />, then “Add to Home Screen”.
            What you enter in the browser stays there, so it is better to
            install it first.
          </p>
        )}
      </div>
      {offer && (
        <button
          type="button"
          className="btn"
          onClick={() => void promptInstall()}
        >
          Install
        </button>
      )}
      <button
        type="button"
        className="icon-button"
        aria-label="Do not offer to install"
        title="Do not offer"
        onClick={() => dismissedStore.set(true)}
      >
        <Icon name="x" />
      </button>
    </section>
  );
}
