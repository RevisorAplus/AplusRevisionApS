// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..');
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const isTest = (f: string) => /\.test\.tsx?$/.test(f) || f.endsWith('test-setup.ts');
const srcFiles = walk(join(root, 'src')).filter((f) => /\.(ts|tsx|css)$/.test(f) && !isTest(f));
const read = (f: string) => readFileSync(f, 'utf8');
const rel = (f: string) => f.replace(root + '/', '');

describe('guards', () => {
  it('has no hardcoded table prices outside pricing.ts', () => {
    const re = /(?<![\d.])(1\.495|3\.995|5\.995|1\.995|2\.495|3\.595|4\.695|5\.795|6\.895|8\.795|10\.695|15\.495|20\.195|795|995|495|195)(?![\d])(?!px|%)/;
    const files = [...srcFiles.filter((f) => !f.endsWith('lib/pricing.ts') && !f.endsWith('.css')), join(root, 'index.html')];
    const hits = files.filter((f) => re.test(read(f))).map((f) => `${rel(f)}: ${re.exec(read(f))?.[0]}`);
    expect(hits).toEqual([]);
  });
  it('uses no old names', () => {
    const re = /Fuld pakke|Kun årsregnskab|Opret din kundeside|ydelse=fuld|[Ss]elvangivelse/;
    const files = [...srcFiles.filter((f) => !f.endsWith('redirects.ts')), join(root, 'index.html')];
    expect(files.filter((f) => re.test(read(f))).map(rel)).toEqual([]);
  });
  it('keeps kr. and ekskl. moms together with non-breaking spaces', () => {
    const files = srcFiles.filter((f) => f.endsWith('.tsx') || f.endsWith('.ts'));
    const bad = files.filter((f) => /\d kr\.|ekskl\. moms/.test(read(f).replace(/\/\/.*$/gm, ''))).map(rel);
    expect(bad).toEqual([]);
  });
  it('has no double full stop after kr.', () => {
    const files = srcFiles.filter((f) => f.endsWith('.tsx') || f.endsWith('.ts'));
    const bad = files.filter((f) => /kr\([^)]*\)\}?\.(?!\w)|kr\.\./.test(read(f).replace(/\.\.\./g, ''))).map(rel);
    expect(bad).toEqual([]);
  });
  it('uses no dashes as punctuation in copy', () => {
    const files = srcFiles.filter((f) => f.endsWith('.tsx') && !f.includes('Ui.tsx'));
    const bad = files.filter((f) => /[A-Za-zæøå.!?)] [–—] [A-Za-zæøå]/.test(read(f))).map(rel);
    expect(bad).toEqual([]);
  });
  it('migration is safe', () => {
    const sql = read(join(root, 'supabase/migrations/20261216090000_contact_leads_lead_data.sql'));
    const code = sql.replace(/\/\*[\s\S]*?\*\//, '');
    expect(code).not.toMatch(/DROP TABLE|DROP COLUMN|DROP POLICY|DROP TRIGGER/i);
    expect(sql).not.toMatch(/eyJ|sgwgvgsistjjoqknqwqv/);
    expect(code).toContain('notify_lead_anon_key');
    expect(code).toContain('EXCEPTION WHEN OTHERS');
    expect(code).toMatch(/anon_key IS NULL OR anon_key = ''[\s\S]*RAISE WARNING[\s\S]*RETURN NEW[\s\S]*net\.http_post/);
    expect(code).not.toMatch(/lead_data'/);
  });
  it('does not load ads or clarity before consent', () => {
    const html = read(join(root, 'index.html')).toLowerCase();
    expect(html).not.toContain('googletagmanager');
    expect(html).not.toContain('clarity.ms');
  });
  it('site events migration leaves contact_leads alone', () => {
    const sql = read(join(root, 'supabase/migrations/20261218090000_site_events.sql'));
    expect(sql.toLowerCase()).not.toContain('contact_leads');
    expect(sql.toLowerCase()).toContain('enable row level security');
    expect(sql.toLowerCase()).toContain('revoke all on table public.site_events');
    expect(sql).not.toMatch(/eyJ/);
  });
  it('sitemap lists the privacy policy', () => {
    expect(read(join(root, 'public/sitemap.xml'))).toContain('https://www.aplusrevision.dk/privatlivspolitik/');
  });
  it('built html has no price placeholders', () => {
    try {
      const html = read(join(root, 'dist/index.html'));
      expect(html).not.toMatch(/%PRICE|%EX_MOMS/);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    }
  });
});
