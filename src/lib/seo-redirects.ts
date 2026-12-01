/**
 * Old Norwegian public URLs, pointed at the English page about the same subject.
 * A redirect to the homepage drops the query the old URL ranked for.
 */
export type LegacyPublicRedirect = {
  source: string;
  destination: string;
  permanent: true;
};

const permanent = (source: string, destination: string): LegacyPublicRedirect => ({
  source,
  destination,
  permanent: true,
});

export const LEGACY_PUBLIC_REDIRECTS: LegacyPublicRedirect[] = [
  permanent("/priser", "/pricing"),
  permanent("/registrer-bedrift", "/register"),
  permanent("/registrer-bedrift/:path*", "/register"),
  permanent("/digital-hms-tavle", "/digital-safety-board"),
  permanent("/digital-hms-tavle-hotell", "/digital-safety-board"),
  permanent("/hms-handbok", "/health-and-safety-policy"),
  permanent("/hms-system", "/health-safety-software"),
  permanent("/hms-system/:path*", "/health-safety-software"),
  permanent("/gratis-hms-system", "/pricing"),
  permanent("/gratis-hms-system/:path*", "/pricing"),
  permanent("/komplett-pakke", "/pricing"),
  permanent("/komplett-pakke/:path*", "/pricing"),
  permanent("/bedriftshelsetjeneste", "/health-safety-software"),
  permanent("/bedriftshelsetjeneste/:path*", "/health-safety-software"),
  permanent("/bransjer", "/health-safety-software"),
  permanent("/bransjer/:path*", "/health-safety-software"),
  permanent("/blogg", "/news"),
  permanent("/blogg/:path*", "/news/:path*"),
  permanent("/blog", "/news"),
  permanent("/blog/:path*", "/news/:path*"),
  permanent("/varsling", "/health-and-safety-policy"),
  permanent("/varsling/:path*", "/health-and-safety-policy"),
  permanent("/hms-kurs", "/training"),
  permanent("/hms-kurs/:path*", "/training"),
  permanent("/hms-statistikk", "/riddor"),
  permanent("/hms-statistikk/:path*", "/riddor"),
  permanent("/hms-lover-regler", "/health-and-safety-policy"),
  permanent("/hms-lover-regler/:path*", "/health-and-safety-policy"),
  permanent("/hva-er-hms-nova", "/about"),
  permanent("/hva-er-hms-nova/:path*", "/about"),
  permanent("/anmeldelser", "/about"),
  permanent("/anmeldelser/:path*", "/about"),
  permanent("/vernerunde-guide", "/health-safety-software"),
  permanent("/vernerunde-guide/:path*", "/health-safety-software"),
  permanent("/risikovurdering-mal", "/rams"),
  permanent("/risikovurdering-mal/:path*", "/rams"),
  permanent("/iso-9001-sjekkliste", "/health-safety-software"),
  permanent("/iso-9001-sjekkliste/:path*", "/health-safety-software"),
  permanent("/tavle-registrering", "/digital-safety-board"),
  permanent("/tavle-registrering/:path*", "/digital-safety-board"),
  permanent("/beste-hms-system-bygg", "/rams"),
  permanent("/beste-hms-system-bygg/:path*", "/rams"),
  permanent("/beste-hms-system-helse", "/health-safety-software"),
  permanent("/beste-hms-system-helse/:path*", "/health-safety-software"),
  permanent("/beste-hms-system-transport", "/health-safety-software"),
  permanent("/beste-hms-system-transport/:path*", "/health-safety-software"),
  permanent("/beste-hms-system-kontor", "/health-safety-software"),
  permanent("/beste-hms-system-kontor/:path*", "/health-safety-software"),
  permanent("/beste-hms-system-sma-bedrifter", "/pricing"),
  permanent("/beste-hms-system-sma-bedrifter/:path*", "/pricing"),
  permanent("/beste-hms-system-iso-9001", "/health-safety-software"),
  permanent("/beste-hms-system-iso-9001/:path*", "/health-safety-software"),
  permanent("/personvern", "/privacy"),
  permanent("/vilkar", "/terms"),
];
