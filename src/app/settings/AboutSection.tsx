import { useState } from 'react';
import { updateStore } from '@/app/appUpdates.ts';
import { InstallOption } from '@/features/install-app/index.ts';
import { appVersion } from '@/shared/config/index.ts';
import { useStoredValue } from '@/shared/lib/index.ts';
import { CHANGES } from './changes.ts';

const checkNow = async (registration: ServiceWorkerRegistration) => {
  await registration.update();
  return registration.installing || registration.waiting
    ? 'A new version is being downloaded.'
    : 'This is the latest version.';
};

function Updates() {
  const { registration, ready } = useStoredValue(updateStore);
  const [answer, setAnswer] = useState('');
  if (ready)
    return (
      <>
        <p>A new version is ready. It opens with the next page or right now.</p>
        <button
          type="button"
          className="btn soft"
          onClick={() => window.location.reload()}
        >
          Open the new version
        </button>
      </>
    );
  if (!registration)
    return <p className="muted">A new version comes when the page reloads.</p>;
  const check = async () => {
    setAnswer('Checking…');
    try {
      setAnswer(await checkNow(registration));
    } catch {
      setAnswer('Could not check. Is there a connection?');
    }
  };
  return (
    <>
      <p className="muted" role="status">
        {answer || 'The planner updates itself.'}
      </p>
      <button type="button" className="btn soft" onClick={() => void check()}>
        Check for updates
      </button>
    </>
  );
}

export default function AboutSection() {
  return (
    <>
      <div className="about-brand">
        <span className="brand-mark" aria-hidden="true" />
        <div>
          <h4>Life OS</h4>Version <b>{appVersion}</b>
        </div>
      </div>
      <div className="settings-group">
        <h4>Updates</h4>
        <Updates />
      </div>
      <div className="settings-group">
        <h4>On this device</h4>
        <InstallOption />
      </div>
      <div className="settings-group">
        <h4>What has changed</h4>
        <dl className="settings-changes">
          {CHANGES.map(([version, text]) => (
            <div key={version}>
              <dt>{version}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
