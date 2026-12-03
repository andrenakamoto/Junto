import path from 'path';
import { stripEmojiFromPdf } from './pdfText';
import PDFDocument from 'pdfkit';
import prisma from './prisma';
import { type Locale } from './i18n';
import { mail } from './emailText';
import { orderedItems, scheduleItems } from './program';

// Feuille de route du Déroulé (PDF à imprimer pour l'équipe et les prestataires) : chaque moment avec ses heures,
// sa durée, son lieu, ses responsables, le matériel et la technique, les remarques. Même mise en page que le
// récapitulatif (lib/planRecap.ts). Prénom et @pseudo, jamais de nom de famille.

const FONT_DIR = path.resolve(__dirname, '..', '..', 'assets', 'fonts');
const F = {
  regular: path.join(FONT_DIR, 'Inter-Regular.ttf'),
  semibold: path.join(FONT_DIR, 'Inter-SemiBold.ttf'),
  bold: path.join(FONT_DIR, 'Inter-ExtraBold.ttf'),
  serif: path.join(FONT_DIR, 'Fraunces-ExtraBold.ttf'),
  serifLight: path.join(FONT_DIR, 'Fraunces-LightItalic.ttf'),
};
const CORAL = '#ea5a2b', INK = '#1c1410', DIM = '#6b5850', LINE = '#f0ddd3', SKY = '#0284c7', GREY = '#64748b';
// Les polices du PDF n'ont pas d'emoji
const noEmoji = (s: string) => s.replace(/[\p{Extended_Pictographic}️‍]/gu, '').replace(/\s{2,}/g, ' ').trim();

export async function buildProgramPdf(planId: string, locale: Locale = 'fr'): Promise<{ buffer: Buffer; filename: string } | null> {
  const plan = await prisma.plan.findUnique({ where: { id: planId }, select: { title: true, eventDate: true, endDate: true, location: true } });
  if (!plan) return null;
  const m = mail(locale);
  const items = scheduleItems(await orderedItems(planId), plan.eventDate);
  const zurich = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(m.intl, { timeZone: 'Europe/Zurich', ...opts });
  const time = zurich({ hour: '2-digit', minute: '2-digit' });
  const day = zurich({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const doc = stripEmojiFromPdf(new PDFDocument({ size: 'A4', bufferPages: true, margins: { top: 40, bottom: 50, left: 50, right: 50 }, info: { Title: `${m.s('programPdf.file')} — ${plan.title}` } }));
  const chunks: Buffer[] = [];
  doc.on('data', c => chunks.push(c));
  const done = new Promise<Buffer>(resolve => doc.on('end', () => resolve(Buffer.concat(chunks))));
  for (const [name, file] of Object.entries(F)) doc.registerFont(name, file);
  const left = doc.page.margins.left;
  const width = doc.page.width - left - doc.page.margins.right;

  doc.font('serifLight').fontSize(20).fillColor(INK).text('Ev', left, 44, { continued: true }).font('serif').fillColor(CORAL).text('LY');
  doc.font('bold').fontSize(8).fillColor(CORAL).text(m.s('programPdf.header'), left, 52, { width, align: 'right', characterSpacing: 1.2 });
  doc.moveTo(left, 76).lineTo(left + width, 76).lineWidth(0.8).strokeColor(LINE).stroke();
  doc.y = 92;
  doc.font('serif').fontSize(22).fillColor(INK).text(noEmoji(plan.title) || plan.title, left, doc.y, { width });
  doc.moveDown(0.4);
  const line = (label: string, value: string) => doc.font('semibold').fontSize(10).fillColor(DIM).text(`${label}  `, { continued: true }).font('regular').fillColor(INK).text(value);
  if (plan.eventDate) line(m.s('programPdf.date'), `${day.format(plan.eventDate)}, ${time.format(plan.eventDate)} – ${time.format(plan.endDate)}`);
  if (plan.location) line(m.s('programPdf.place'), plan.location);
  doc.moveDown(1);

  if (items.length === 0) doc.font('regular').fontSize(10).fillColor(DIM).text(m.s('programPdf.empty'));
  // Programme des invités et préparation (2026-12-03) : légende seulement si l'équipe a des moments à elle
  const anyTeam = items.some(i => i.audience === 'team');
  if (anyTeam) {
    doc.font('regular').fontSize(8.5).fillColor(DIM).text(m.s('programPdf.legend'), left, doc.y, { width });
    doc.moveDown(0.8);
  }

  const timeCol = 92;
  for (const [k, item] of items.entries()) {
    // En parallèle (2026-12-03 : il apparaissait en séquence) : décalé, avec un trait bleu et « EN MÊME TEMPS »
    const parallel = item.parallel && !!item.fixedStart;
    const textX = left + timeCol + (parallel ? 16 : 0);
    const textW = width - timeCol - (parallel ? 16 : 0);
    const team = item.audience === 'team';
    const who = item.assignees.map(a => a.user.firstName ? `${a.user.firstName} (@${a.user.pseudo})` : `@${a.user.pseudo}`).join(', ');
    const rows: [string, string][] = [];
    if (item.place) rows.push([m.s('programPdf.place'), item.place]);
    if (who) rows.push([m.s('programPdf.who'), who]);
    if (item.tech) rows.push([m.s('programPdf.tech'), item.tech]);
    if (item.note) rows.push([m.s('programPdf.note'), item.note]);
    // Hauteur du bloc, pour ne pas le couper en bas de page
    doc.font('semibold').fontSize(11);
    let h = doc.heightOfString(noEmoji(item.title) || item.title, { width: textW }) + 20;
    doc.font('regular').fontSize(9.5);
    for (const [label, value] of rows) h += doc.heightOfString(`${label}  ${value}`, { width: textW, lineGap: 1 }) + 2;
    if (doc.y + h > doc.page.height - doc.page.margins.bottom - 10) doc.addPage();

    const y = doc.y;
    const accent = parallel ? SKY : team ? GREY : CORAL;
    doc.font('bold').fontSize(11).fillColor(accent).text(item.start ? time.format(item.start) : '—', left + (parallel ? 10 : 0), y, { width: timeCol - 8 });
    if (item.end && item.durationMin > 0) doc.font('regular').fontSize(8.5).fillColor(DIM).text(`→ ${time.format(item.end)} · ${m.s('programPdf.minutes', { count: item.durationMin })}`, left, doc.y, { width: timeCol - 8 });
    const afterTime = doc.y;
    // Étiquette : à qui s'adresse le moment, et « en même temps »
    // (l'étiquette Invités / Préparation seulement si l'équipe a des moments à elle)
    const who4 = anyTeam ? m.s(team ? 'programPdf.team' : 'programPdf.guests') : '';
    const together = parallel ? m.s('programPdf.together') : '';
    const tags = who4 || together;
    if (tags) {
      doc.font('bold').fontSize(7.5).fillColor(team ? GREY : CORAL).text(who4, textX, y, { width: textW, characterSpacing: 0.8, continued: !!together });
      if (together) doc.fillColor(SKY).text(`${who4 ? ' · ' : ''}${together}`, { characterSpacing: 0.8 });
    }
    doc.font('semibold').fontSize(11).fillColor(team ? DIM : INK).text(noEmoji(item.title) || item.title, textX, tags ? doc.y + 1 : y, { width: textW });
    doc.moveDown(0.15);
    for (const [label, value] of rows) {
      doc.font('semibold').fontSize(9.5).fillColor(DIM).text(`${label}  `, textX, doc.y, { continued: true, width: textW, lineGap: 1 }).font('regular').fillColor(INK).text(value, { width: textW, lineGap: 1 });
    }
    const bottom = Math.max(doc.y, afterTime);
    if (parallel) doc.moveTo(textX - 9, y).lineTo(textX - 9, bottom).lineWidth(2).strokeColor(SKY).stroke();
    // Pas de trait avant un moment en parallèle : il reste collé au moment qu'il accompagne
    const nextParallel = !!items[k + 1]?.parallel && !!items[k + 1]?.fixedStart;
    if (nextParallel) doc.y = bottom + 10;
    else {
      doc.y = bottom + 8;
      doc.moveTo(left, doc.y).lineTo(left + width, doc.y).lineWidth(0.5).strokeColor(LINE).stroke();
      doc.y += 8;
    }
    doc.x = left;
  }

  // Pied de page : date de la version (sous la marge du bas : marge remise à 0 le temps de l'écrire)
  const range = doc.bufferedPageRange();
  const stamp = m.s('programPdf.version', { date: zurich({ day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date()) });
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.font('regular').fontSize(8).fillColor(DIM).text(`${stamp} · ${i + 1}/${range.count}`, left, doc.page.height - 32, { width, align: 'right' });
    doc.page.margins.bottom = bottom;
  }
  doc.end();
  const safe = plan.title.replace(/[/\\:*?"<>|]/g, '_').slice(0, 80);
  return { buffer: await done, filename: `${safe} - ${m.s('programPdf.file')}.pdf` };
}
