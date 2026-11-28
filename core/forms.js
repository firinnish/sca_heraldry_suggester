// forms.js: kingdoms' device and badge submission forms, with the design put in.
//
// Built the same way as the maintainer's name form filler
// (https://firinnish.github.io/magicnameformfiller/): pdf-lib from cdnjs
// fills the kingdom's own PDF in the browser, and nothing is sent anywhere.
// The plan (maintainer, November 2026) is to join the two into one tool that
// fills in every form; this file is the part that knows the kingdoms' armory
// forms, so it can be shared.
//
// THE FORMS. Each kingdom's PDF is in kingdom_forms/ (supplied by the
// maintainer). Caid, Drachenwald, the West and Atenveldt use the same
// fillable form (Laurel's standard one, with the kingdom's name on it): it has
// a text field "Blazon" and an image button "Emblazon" over the printed
// escutcheon. Atlantia's is the same form with its fields removed (flat), so
// the same places on the page are used.
//
// WHAT GOES IN. The design's picture, placed so that the shield's outline lies
// exactly on the form's printed escutcheon (device) or fills the box (badge),
// and its blazon. Kingdoms ask for a coloured and an outline copy, so the PDF
// has two pages: the form coloured in, then the form again in outline. Every
// other field is left for the submitter to fill in, in any PDF reader.

export const KINGDOMS = [
  { id: 'atenveldt', name: 'Atenveldt', fillable: true,
    instructions: 'https://wiki.atenveldt.org/index.php?title=Heraldry:Submission_Instructions' },
  { id: 'atlantia', name: 'Atlantia', fillable: false,
    instructions: 'https://herald.atlantia.sca.org/submissions.php' },
  { id: 'caid', name: 'Caid', fillable: true,
    instructions: 'https://heralds.sca-caid.org/submissions/heraldic-submission-process/' },
  { id: 'drachenwald', name: 'Drachenwald', fillable: true,
    instructions: 'https://drachenwald.sca.org/offices/herald/submittingnamesheraldry/#submission-forms' },
  { id: 'west', name: 'West', fillable: true,
    instructions: 'https://heralds.westkingdom.org/Register.htm' },
];

const PDF_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
const FORMS_URL = new URL('../kingdom_forms/', import.meta.url);

// Where things go on the page, in PDF points from the bottom left (measured
// from the forms, November 2026; the same on all five kingdoms' forms).
// The printed escutcheon on the device form: its outline's left and right
// edges, top edge and point.
const DEVICE_OUTLINE = { left: 217, right: 580, top: 588.5, bottom: 146 };
// The square on the badge form (the "Emblazon" button's box).
const BADGE_BOX = { x: 231, y: 199, width: 340, height: 339 };
// The "Blazon" box (for Atlantia's form, which has no field to type into).
const BLAZON_BOX = { device: { x: 32, y: 366, width: 169, height: 169 }, badge: { x: 31, y: 340, width: 169, height: 169 } };

// The shield in our pictures (geometry.js): the picture is 100 x 120 and the
// outline runs from 1 to 99 across and from 1 to 118.5 down.
const PICTURE = { width: 100, height: 120, left: 1, right: 99, top: 1, bottom: 118.5 };

let loading = null;
function pdfLib() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  if (!loading) {
    loading = new Promise((done, fail) => {
      const script = document.createElement('script');
      script.src = PDF_LIB;
      script.onload = () => done(window.PDFLib);
      script.onerror = () => { loading = null; fail(new Error('could not load pdf-lib')); };
      document.head.append(script);
    });
  }
  return loading;
}

// Where the picture goes: { x, y, width, height } in points.
function picturePlace(kind) {
  if (kind === 'badge') {
    // The whole shield, centred in the square with a little room around it.
    const height = BADGE_BOX.height * 0.9, width = height * PICTURE.width / PICTURE.height;
    return { x: BADGE_BOX.x + (BADGE_BOX.width - width) / 2, y: BADGE_BOX.y + (BADGE_BOX.height - height) / 2, width, height };
  }
  // Scaled so the shield's outline lands on the printed one.
  const sx = (DEVICE_OUTLINE.right - DEVICE_OUTLINE.left) / (PICTURE.right - PICTURE.left);
  const sy = (DEVICE_OUTLINE.top - DEVICE_OUTLINE.bottom) / (PICTURE.bottom - PICTURE.top);
  const top = DEVICE_OUTLINE.top + PICTURE.top * sy;
  return { x: DEVICE_OUTLINE.left - PICTURE.left * sx, y: top - PICTURE.height * sy, width: PICTURE.width * sx, height: PICTURE.height * sy };
}

// Greedy word wrap for text drawn straight onto a page.
function wrap(text, font, size, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && font.widthOfTextAtSize(next, size) > width) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// One copy of the form with the picture and blazon put in.
async function oneCopy(L, kingdom, kind, png, blazonText, suffix) {
  const bytes = await fetch(new URL(`${kingdom.id}_${kind}_form.pdf`, FORMS_URL)).then(r => {
    if (!r.ok) throw new Error(`could not load the ${kingdom.name} ${kind} form`);
    return r.arrayBuffer();
  });
  const doc = await L.PDFDocument.load(bytes);
  const page = doc.getPage(0);
  const image = await doc.embedPng(png);
  page.drawImage(image, picturePlace(kind));
  if (kingdom.fillable) {
    const form = doc.getForm();
    // (The "Emblazon" image button over the escutcheon has no appearance of its
    // own, so it does not hide the picture drawn under it; it is left in
    // place, and pdf-lib cannot remove it anyway.)
    try {
      const field = form.getTextField('Blazon');
      field.setFontSize(11);
      field.setText(blazonText);
    } catch (e) { /* not on this form */ }
    form.updateFieldAppearances();
    // A second copy's fields get their own names, or a PDF reader would
    // treat the two copies' fields as one.
    if (suffix) {
      for (const field of form.getFields()) {
        field.acroField.dict.set(L.PDFName.of('T'), L.PDFHexString.fromText(field.getName() + suffix));
      }
    }
  } else {
    const font = await doc.embedFont(L.StandardFonts.Helvetica);
    const box = BLAZON_BOX[kind], size = 10;
    wrap(blazonText, font, size, box.width - 8).forEach((line, i) => {
      page.drawText(line, { x: box.x + 4, y: box.y + box.height - 14 - i * (size + 2), size, font });
    });
  }
  return doc;
}

// The form as a PDF (Uint8Array): the coloured copy, then the outline copy.
//   kingdom:  one of KINGDOMS
//   kind:     'device' or 'badge'
//   colour, outline: the design's two PNG pictures (Blob or ArrayBuffer), as
//             made by export.js
//   blazon:   the design's blazon
export async function makeForm(kingdom, kind, { colour, outline, blazon }) {
  const L = await pdfLib();
  const asBytes = async b => (b instanceof Blob ? new Uint8Array(await b.arrayBuffer()) : b);
  const doc = await oneCopy(L, kingdom, kind, await asBytes(colour), blazon, '');
  const second = await oneCopy(L, kingdom, kind, await asBytes(outline), blazon, ' (outline copy)');
  const [page] = await doc.copyPages(second, [0]);
  doc.addPage(page);
  if (kingdom.fillable) {
    // The copied page's fields must be listed in the form, or readers ignore them.
    const fields = doc.getForm().acroForm.dict.lookup(L.PDFName.of('Fields'));
    const annots = page.node.Annots();
    const seen = new Set();
    if (annots && fields) {
      for (let i = 0; i < annots.size(); i++) {
        let ref = annots.get(i), dict = doc.context.lookup(ref);
        // (a widget that belongs to a field: the field is its parent)
        while (dict && dict.get(L.PDFName.of('Parent'))) { ref = dict.get(L.PDFName.of('Parent')); dict = doc.context.lookup(ref); }
        if (dict && dict.get(L.PDFName.of('T')) && !seen.has(ref.toString())) { seen.add(ref.toString()); fields.push(ref); }
      }
    }
  }
  // (Each copy's fields were drawn when filled; redrawing them all here trips
  // over the copied page's fields, so it is skipped.)
  return doc.save({ updateFieldAppearances: false });
}
