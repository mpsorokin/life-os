import { useStoredValue } from '@/shared/lib/index.ts';
import { isInstalled, isIos, offerStore, promptInstall } from '../model.ts';
import { InstallSteps } from './InstallSteps.tsx';

// The same offer in the settings: it is here even after the card was dismissed.
export function InstallOption() {
  const offer = useStoredValue(offerStore);
  if (isInstalled())
    return <p className="muted">The planner is installed as an app.</p>;
  if (offer)
    return (
      <button
        type="button"
        className="btn soft"
        onClick={() => void promptInstall()}
      >
        Install the app
      </button>
    );
  if (isIos()) return <InstallSteps />;
  return (
    <p className="muted">
      To install the planner as an app, look for “Install” in the menu of the
      browser.
    </p>
  );
}
