import { I18N, Lang } from '../data/store';
import type { StoreSettings } from '../types/admin';

interface FooterProps {
  lang: Lang;
  settings?: StoreSettings | null;
  onOpenAdmin: () => void;
}

export function Footer({ lang, settings, onOpenAdmin }: FooterProps) {
  const t = I18N[lang];
  const addrText = settings
    ? `${lang === 'bn' ? settings.storeAddressBn : settings.storeAddressEn} • ${settings.supportEmail}`
    : t.footerAddr;

  return (
    <footer className="bg-light-surface-container-low border-t border-light-outline-variant py-5 px-4 sm:py-gutter-xl sm:px-page-margin mt-8 sm:mt-section">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row flex-wrap items-center justify-between gap-2 sm:gap-gutter-lg text-center sm:text-left">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-headline text-label-lg sm:text-headline-sm text-light-on-surface">
            <span className="hidden sm:inline">{t.footerBrand}</span>
            <span className="sm:hidden">{t.footerBrandMobile}</span>
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">{t.footerCopy}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 sm:gap-gutter-lg">
          <span className="hidden sm:inline font-body text-body-sm text-light-on-surface-variant">
            {addrText}
          </span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="font-label text-label-sm sm:text-label-md text-light-on-surface-variant hover:text-light-primary underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {lang === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Panel'}
          </button>
        </div>
      </div>
    </footer>
  );
}
