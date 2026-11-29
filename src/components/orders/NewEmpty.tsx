import { useTranslation } from 'react-i18next';
import { PendingButton } from '../ui/PendingButton';

interface Props {
  soundOn: boolean;
  soundEnabling: boolean;
  /** Same handler as the header sound chip, so error handling is identical. */
  onTurnSoundOn: () => void;
}

/** Empty state of the "New" group: never promises a sound that will not play. */
export function NewEmpty({ soundOn, soundEnabling, onTurnSoundOn }: Props) {
  const { t } = useTranslation();
  if (soundOn) return <>{t('orders.live.emptyNew')}</>;
  return (
    <>
      {t('orders.live.emptyNewSoundOff')}{' '}
      <PendingButton isPending={soundEnabling} className="font-bold underline underline-offset-2" onClick={onTurnSoundOn}>
        {t('orders.live.turnSoundOn')}
      </PendingButton>
    </>
  );
}
