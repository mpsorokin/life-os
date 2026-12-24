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
        <h2 id="install-title">Планер как приложение</h2>
        {offer ? (
          <p className="muted">
            Откроется отдельным окном и будет работать без сети.
          </p>
        ) : (
          <p className="muted">
            В Safari: «Поделиться» <Icon name="share" />, затем «На экран
            „Домой“». Записи из браузера туда не перейдут, поэтому лучше
            поставить сразу.
          </p>
        )}
      </div>
      {offer && (
        <button
          type="button"
          className="btn"
          onClick={() => void promptInstall()}
        >
          Установить
        </button>
      )}
      <button
        type="button"
        className="icon-button"
        aria-label="Не предлагать установку"
        title="Не предлагать"
        onClick={() => dismissedStore.set(true)}
      >
        <Icon name="x" />
      </button>
    </section>
  );
}
