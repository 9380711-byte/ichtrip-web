import { useRef, useState, type FormEvent } from 'react';
import { useI18n } from '../i18n/context';
import { requestJson } from '../lib/api';

const fields = [
  ['name', 'Full Name'], ['craft_title', 'Intangible Cultural Heritage Craft'],
  ['city', 'City'], ['contact', 'WeChat / Email / WhatsApp'], ['bio', 'Brief Introduction'],
];

interface ApplyButtonProps {
  label?: string;
  className?: string;
}

export function ApplyButton({
  label = 'Become a Host',
  className = 'rounded-full bg-stone-100 px-3 py-2 text-xs font-semibold',
}: ApplyButtonProps) {
  const { translate } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<'ready' | 'saving' | 'done'>('ready');
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setState('saving');
    try {
      await requestJson('/api/applications', {
        method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))),
      });
      setState('done');
    } catch {
      setError('We could not submit your application. Please check your answers and try again.');
      setState('ready');
    }
  }
  return <>
    <button type="button" aria-haspopup="dialog" className={className} onClick={() => {
      setState('ready'); setError(''); dialog.current?.showModal();
    }}>{translate(label)}</button>
    <dialog ref={dialog} aria-label="Host application" onCancel={event => { if (state === 'saving') event.preventDefault(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,28rem)] rounded-3xl bg-white p-6 text-sm shadow-xl backdrop:bg-black/45">
      <button disabled={state === 'saving'} className="float-right text-sm underline" onClick={() => dialog.current?.close()}>{translate('Close')}</button>
      <h2 className="font-editorial text-2xl">{translate('Become a Host')}</h2>
      {state === 'done' ? <p role="status" className="mt-4">{translate('Thank you for applying! Our team will review your application.')}</p> :
        <form onSubmit={submit} className="mt-5 grid gap-3">
          {fields.map(([name, label]) => <label key={name}>{translate(label)}
            {name === 'bio' ? <textarea name={name} maxLength={4000} className="mt-1 block w-full rounded-lg border p-2" /> :
              <input name={name} required pattern=".*\S.*" maxLength={4000} className="mt-1 block w-full rounded-lg border p-2" />}
          </label>)}
          {error && <p role="alert">{translate(error)}</p>}
          <button disabled={state === 'saving'} className="rounded-xl bg-[#A62C2B] p-3 font-semibold text-white">{translate(state === 'saving' ? 'Submitting…' : 'Submit application')}</button>
        </form>}
    </dialog>
  </>;
}
