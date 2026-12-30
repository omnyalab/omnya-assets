// sitemap.xml: every public page in both languages (Learn's DM copies and the thanks pages stay out)
import type { APIRoute } from 'astro';
import { projects, slug } from '../lib/data';

const pages = ['/', '/demo/kilvan/', '/work', '/studio', '/pricing', '/learn', '/contact', '/privacy-policy', '/terms', ...projects.map((p) => `/work/${slug(p)}`)];
const site = 'https://www.omnyalab.com';
const url = (p: string) => {
  const en = site + p, it = site + (p === '/' ? '/it' : `/it${p}`);
  const alt = `<xhtml:link rel="alternate" hreflang="en" href="${en}"/><xhtml:link rel="alternate" hreflang="it" href="${it}"/>`;
  return `<url><loc>${en}</loc>${alt}</url><url><loc>${it}</loc>${alt}</url>`;
};

// 6/12 (Nico, ID): search pages that exist in English only (Base.astro onlyLang), no Italian alternate
const enOnly = ['/interactive-3d-real-estate-dubai', '/agents']; // 10/12 programma agenti (la pagina privata /agents/register resta fuori)
const urlEn = (p: string) => `<url><loc>${site + p}</loc></url>`;

export const GET: APIRoute = () =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${pages.map(url).join('')}${enOnly.map(urlEn).join('')}</urlset>`, {
    headers: { 'Content-Type': 'application/xml' },
  });
