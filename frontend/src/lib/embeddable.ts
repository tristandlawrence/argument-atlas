/**
 * Publishers whose pages open inside our reader, with the rating bar above them. Every address we link was tested in a
 * browser on 25 December 2026. Most publishers, The Conversation among them, tell browsers not to show their pages
 * inside another site, so those open in a new tab and the reader rates them on coming back.
 *
 * Add a publisher only after watching one of its pages load in the reader.
 */
const TESTED = [
  "biodiversitycouncil.org.au",
  "brokernews.com.au",
  "brookings.edu",
  "claremontindependent.com",
  "climatecouncil.org.au",
  "corrs.com.au",
  "crikey.com.au",
  "dinglepartners.com.au",
  "edo.org.au",
  "en.wikipedia.org",
  "globalvoices.org",
  "greatergood.berkeley.edu",
  "hrmasia.com",
  "illawarramercury.com.au",
  "indailysa.com.au",
  "insurancebusinessmag.com",
  "liberal.org.au",
  "news.northeastern.edu",
  "openaustralia.org.au",
  "pittwateronlinenews.com",
  "reneweconomy.com.au",
  "spectator.com.au",
  "thenewdaily.com.au",
  "thesenior.com.au",
  "wattclarity.com.au",
];

export function opensInReader(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && TESTED.includes(hostname.replace(/^www\./, ""));
  } catch {
    return false;
  }
}
