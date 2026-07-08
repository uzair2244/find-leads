import * as cheerio from 'cheerio';

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

function extractEmails(text: string): string[] {
  const matches = text.match(EMAIL_REGEX);
  if (!matches) return [];
  return [...new Set(matches)].filter(
    (e) => !e.endsWith('.png') && !e.endsWith('.jpg') && !e.endsWith('.jpeg') && !e.endsWith('.gif') && !e.endsWith('.svg')
  );
}

async function scrapeWebsite(url: string): Promise<string[]> {
  try {
    const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
    const response = await fetch(normalizedUrl, {
      signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
    });
    if (!response.ok) return [];
    const html = await response.text();
    const $ = cheerio.load(html);

    const candidates: string[] = [];

    $('a[href^="mailto:"]').each((_, el) => {
      const href = $(el).attr('href') || '';
      const email = href.replace('mailto:', '').split('?')[0].trim();
      if (email) candidates.push(email);
    });

    const pageText = $('body').text();
    const found = extractEmails(pageText);
    candidates.push(...found);

    return [...new Set(candidates)];
  } catch {
    return [];
  }
}

function generateCommonPatterns(businessName: string, website: string): string[] {
  const slug = businessName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '')
    .trim();

  let domain = '';
  try {
    domain = website ? new URL(website.startsWith('http') ? website : `https://${website}`).hostname.replace(/^www\./, '') : '';
  } catch {
    domain = '';
  }

  const patterns = [
    domain ? `info@${domain}` : '',
    domain ? `contact@${domain}` : '',
    domain ? `hello@${domain}` : '',
    domain ? `admin@${domain}` : '',
    domain ? `support@${domain}` : '',
    domain ? `business@${domain}` : '',
    slug ? `info@${slug}.com` : '',
    slug ? `contact@${slug}.com` : '',
    slug ? `hello@${slug}.com` : '',
  ];

  return [...new Set(patterns)].filter(Boolean);
}

async function searchWebForEmail(businessName: string, category: string, address: string): Promise<string[]> {
  try {
    const location = address ? address.split(',').slice(0, 2).join(' ').trim() : '';
    const query = encodeURIComponent(`${businessName} ${category} ${location} email contact`);

    const response = await fetch(`https://lite.duckduckgo.com/lite/?q=${query}`, {
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    });

    if (!response.ok) return [];

    const html = await response.text();
    const $ = cheerio.load(html);
    const pageText = $('body').text();

    let emails = extractEmails(pageText);

    const businessSlug = businessName.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
    emails = emails.filter((e) => {
      const local = e.split('@')[0].toLowerCase();
      const domain = e.split('@')[1]?.toLowerCase() || '';
      return (
        domain.includes(businessSlug.slice(0, 8)) ||
        businessSlug.includes(local) ||
        ['info', 'contact', 'hello', 'admin', 'support', 'business', 'sales', 'inquiry'].includes(local)
      );
    });

    return emails;
  } catch {
    return [];
  }
}

export interface DiscoveredEmail {
  email: string;
  source: 'website' | 'pattern' | 'web_search';
}

export async function discoverEmail(
  businessName: string,
  category: string,
  address: string,
  website: string
): Promise<DiscoveredEmail[]> {
  const results: DiscoveredEmail[] = [];
  const seen = new Set<string>();

  if (website) {
    const scraped = await scrapeWebsite(website);
    for (const email of scraped) {
      if (!seen.has(email)) {
        seen.add(email);
        results.push({ email, source: 'website' });
      }
    }
  }

  const patterns = generateCommonPatterns(businessName, website);
  for (const email of patterns) {
    if (!seen.has(email)) {
      seen.add(email);
      results.push({ email, source: 'pattern' });
    }
  }

  const webEmails = await searchWebForEmail(businessName, category, address);
  for (const email of webEmails) {
    if (!seen.has(email)) {
      seen.add(email);
      results.push({ email, source: 'web_search' });
    }
  }

  return results;
}
