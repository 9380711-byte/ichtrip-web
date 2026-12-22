import { useId, useRef, useState } from 'react';
import { useI18n } from '../i18n/context';
import { ApplyButton } from './ApplyButton';

const information = {
  'How It Works': 'Choose a workshop to see what you’ll make, who will teach you and where to meet. Pick an available session, select your group size and enter your contact details. Keep the booking reference shown after you reserve.',
  'Cancellation Policy': 'If your plans change, ask the workshop team to review your booking. Include your booking reference and session date. Your reservation remains active until the team confirms the cancellation.',
  'Contact Concierge': 'Email our concierge with questions about a workshop or an upcoming visit. If you’ve already booked, please include your booking reference.',
  'Curation Standards': 'We look for a clear connection between the artisan, the craft and the place where it is practiced. A workshop should explain what guests will make, how the artisan will guide them and what group size the studio can comfortably welcome.',
  'About IchTrip': 'IchTrip brings travelers into the studios where China’s living craft traditions are practiced. Each experience centers on time with an artisan and the chance to learn through making.',
  'Terms & Privacy': 'Please review the session details and price before reserving, and provide contact information you have permission to share. The team uses booking details to arrange visits and host application details to assess workshops and follow up with applicants.',
};

const groups = [
  { title: 'Support', items: ['How It Works', 'Cancellation Policy', 'Contact Concierge'] },
  { title: 'For Artisans', items: ['Apply as a Master Host', 'Curation Standards'] },
  { title: 'IchTrip', items: ['About IchTrip', 'Terms & Privacy'] },
] as const;

const itemStyle = 'rounded-sm py-1 text-left text-sm text-stone-700 hover:text-[#9E2A2B] hover:underline underline-offset-4 focus-visible:outline-[#9E2A2B]';

export function Footer() {
  const { translate } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [topic, setTopic] = useState<keyof typeof information>('How It Works');

  return (
    <footer className="mt-16 border-t border-stone-200 bg-[#FAF8F5] text-[#1C1917]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <nav aria-label="Footer" className="grid gap-7 py-10 sm:grid-cols-3 sm:py-12">
          {groups.map(group => (
            <section key={translate(group.title)}>
              <h2 className="font-editorial text-xl font-semibold">{translate(group.title)}</h2>
              <ul className="mt-3 space-y-1">
                {group.items.map(item => (
                  <li key={translate(item)}>
                    {item === 'Apply as a Master Host' ? (
                      <ApplyButton label={translate(item)} className={itemStyle} />
                    ) : (
                      <button type="button" aria-haspopup="dialog" className={itemStyle} onClick={() => {
                        setTopic(item);
                        dialog.current?.showModal();
                      }}>{translate(item)}</button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
        <div className="flex items-center gap-3 border-t border-stone-200 py-5 text-xs text-stone-600">
          <img src="/logo-icon.png" width="28" height="28" alt="" />
          <span>© 2026 IchTrip. All rights reserved.</span>
        </div>
      </div>
      <dialog ref={dialog} aria-labelledby={headingId}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(92vw,28rem)] rounded-2xl bg-[#FAF8F5] p-6 text-[#1C1917] shadow-xl backdrop:bg-black/40">
        <h2 id={headingId} className="font-editorial text-2xl">{translate(topic)}</h2>
        <p className="my-5 text-sm leading-relaxed">{translate(information[topic])}</p>
        {topic === 'Contact Concierge' && (
          <p className="mb-5">
            <a href="mailto:hello@ichtrip.com" className="font-medium text-[#9E2A2B] underline underline-offset-4">
              hello@ichtrip.com
            </a>
          </p>
        )}
        <form method="dialog">
          <button className="rounded-full bg-[#9E2A2B] px-5 py-2 text-sm font-medium text-white">{translate('Close')}</button>
        </form>
      </dialog>
    </footer>
  );
}
