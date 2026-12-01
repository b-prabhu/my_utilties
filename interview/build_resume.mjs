/* Any one candidate's CV on its own, typeset from the portal's own structured
   resume: node build_resume.mjs <SL> [out.pdf]. No assessment, no commercials,
   no covering notes - the document as submitted. */
import { HERE, esc, load, sections, CSS, renderPdf } from './resume_pdf_common.mjs';

const sl = Number(process.argv[2]);
if (!sl) throw new Error('usage: node build_resume.mjs <SL> [out.pdf]');
const { c, r } = load(sl);

const doc = `<!doctype html>
<html><head><meta charset="utf-8"><title>Curriculum Vitae — ${esc(c.name)}</title>
<style>${CSS}
  .job { margin-bottom: 7pt; }
  li { margin-bottom: 2.6pt; }
  .res p { margin-bottom: 6.5pt; }
  .res h3 { margin: 11pt 0 5pt; page-break-after: avoid; }
</style></head><body>

<header class="brief">
  <div class="eyebrow">Curriculum vitae</div>
  <h1>${esc(c.name)}</h1>
  <div class="role">${esc(r.title)}</div>
  <div class="contact">${esc(r.contact)}</div>
</header>

${sections(r)}

</body></html>`;

const out = process.argv[3] ||
  HERE + '/' + c.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_Resume.pdf';
await renderPdf(doc, out, esc(c.name) + ' &middot; curriculum vitae');
