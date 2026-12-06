import { ApplyButton } from './ApplyButton';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useI18n } from '../i18n/context';

export function Footer() {
  const { t } = useI18n();

  return (
    <footer className="mt-16 border-t border-[#EBEBEB] bg-[#F7F7F7]">
      <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-10">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#A62C2B] text-white">
              <Compass className="h-4 w-4" />
            </div>
            <span className="font-editorial text-base font-semibold text-[#222222]">
              ICH Trip
            </span>
          </div>
          <p className="mt-2 text-xs text-[#717171]">{t.footerDesc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#222222]">
          <Link to="/" className="hover:underline">
            {t.navExplore}
          </Link>
          <ApplyButton />
          <span className="text-[#717171]">{t.footerRights}</span>
        </div>
      </div>
    </footer>
  );
}
