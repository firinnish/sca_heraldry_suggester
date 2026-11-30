// forms.js: kingdoms' device submission forms, with the design put in.
//
// Built the same way as the maintainer's name form filler
// (https://firinnish.github.io/magicnameformfiller/): pdf-lib from cdnjs
// fills the kingdom's own PDF in the browser, and nothing is sent anywhere.
// The plan (maintainer, November 2026) is to join the two into one tool that
// fills in every form; this file is the part that knows the kingdoms' armory
// forms, so it can be shared.
//
// THE FORMS. Each kingdom's PDF is in kingdom_forms/ (supplied by the
// maintainer). They are all Laurel's standard device form with the kingdom's
// name on it: a text field "Blazon", and an image button "Emblazon" over the
// printed escutcheon. (A form without fields would still work: the picture is
// drawn onto the page, and so is the blazon; see `fillable`.)
//
// Device forms only, for now: a badge is not drawn on the shield shape, so
// badge forms wait until badges can be drawn on their own (ROADMAP.md).
//
// WHAT GOES IN. The design's picture, EXACTLY the size of the printed
// escutcheon (forms can be returned for a wrong size: the maintainer), and its
// blazon. Kingdoms ask for a coloured and an outline copy, so the PDF has two
// pages: the form coloured in, then the form again in outline. Every other
// field is left for the submitter to fill in, in any PDF reader.

// `form: false`: no form the tools can fill in yet (the kingdom's PDF is
// locked against changes), so only the instructions are offered.
export const KINGDOMS = [
  { id: 'antir', name: 'An Tir', fillable: true,
    instructions: 'https://antirheralds.org/registration/#submission' },
  // (Ansteorra's form as published is encrypted with an empty password,
  // which pdf-lib cannot open; the copy here is the same form saved without
  // it. It has no fields: the picture and blazon are drawn onto the page.)
  { id: 'ansteorra', name: 'Ansteorra', fillable: false,
    instructions: 'https://ansteorra.org/heraldry/submissions/' },
  { id: 'atenveldt', name: 'Atenveldt', fillable: true,
    instructions: 'https://wiki.atenveldt.org/index.php?title=Heraldry:Submission_Instructions' },
  { id: 'atlantia', name: 'Atlantia', fillable: true,
    instructions: 'https://herald.atlantia.sca.org/submissions.php' },
  { id: 'caid', name: 'Caid', fillable: true,
    instructions: 'https://heralds.sca-caid.org/submissions/heraldic-submission-process/' },
  { id: 'calontir', name: 'Calontir', fillable: true,
    instructions: 'https://www.calontir.org/heralds/submissions/' },
  { id: 'drachenwald', name: 'Drachenwald', fillable: true,
    instructions: 'https://drachenwald.sca.org/offices/herald/submittingnamesheraldry/#submission-forms' },
  { id: 'ealdormere', name: 'Ealdormere', fillable: true,
    instructions: 'https://ealdormere.ca/college-of-heralds/home/submitting-heraldry/' },
  { id: 'east', name: 'East', fillable: true,
    instructions: 'https://bth.eastkingdom.org/index.php/how/' },
  { id: 'lochac', name: 'Lochac', fillable: true,
    instructions: 'https://herald.lochac.sca.org/submissions/' },
  { id: 'midrealm', name: 'Midrealm', fillable: true,
    instructions: 'https://midrealm.org/herald/escutcheon/' },
  { id: 'west', name: 'West', fillable: true,
    instructions: 'https://heralds.westkingdom.org/Register.htm' },
  { id: 'artemisia', name: 'Artemisia', fillable: true,
    instructions: 'https://www.artemisia.sca.org/heraldry/submitterinstructions' },
  { id: 'avacal', name: 'Avacal', fillable: true,
    instructions: 'https://heraldry.avacal.org/submissions.html' },
  { id: 'meridies', name: 'Meridies', fillable: true,
    instructions: 'https://meridies.org/home/royaltyandofficers/herald/' },
  { id: 'northshield', name: 'Northshield', fillable: true,
    instructions: 'https://northshield.org/how-to-submit-names-and-devices/' },
  { id: 'outlands', name: 'Outlands', fillable: true,
    instructions: 'https://rampart.outlandsheralds.org/' },
  { id: 'trimaris', name: 'Trimaris', fillable: true,
    instructions: 'https://trimaris.org/greater-kingdom-officers-of-trimaris/office-of-the-triskele-herald/submissions/' },
  { id: 'aethelmearc', name: 'Æthelmearc', fillable: true,
    instructions: 'https://heraldry.aethelmearc.org/submissions/forms.html' },
  { id: 'gleannabhann', name: 'Gleann Abhann', fillable: true,
    instructions: 'https://gleannabhann.net/heraldic-submissions/' },
].sort((a, b) => a.name.localeCompare(b.name));

const PDF_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
const FORMS_URL = new URL('../kingdom_forms/', import.meta.url);

// THE PRINTED ESCUTCHEON, in PDF points from the bottom left. Read from the
// forms' own drawing instructions (not measured off a picture), November
// 2026; the same on all the kingdoms' forms (checked for each one). It is drawn as a line 2 points
// wide; these are the middle of that line: its left and right sides, its top
// edge and its point. (Its curves are those of our shield to within a
// fraction of a point: both come from Traceable Heraldic Art's form.)
const PRINTED = { left: 218.42, right: 580.41, top: 588.21, point: 153.93, line: 2 };

// The shield in our pictures (geometry.js): the picture is 100 x 120 and the
// outline's middle runs from 1 to 99 across and from 1 to 118.5 down.
const PICTURE = { width: 100, height: 120, left: 1, right: 99, top: 1, point: 118.5 };
const SCALE_X = (PRINTED.right - PRINTED.left) / (PICTURE.right - PICTURE.left);
const SCALE_Y = (PRINTED.top - PRINTED.point) / (PICTURE.point - PICTURE.top);

// What to ask export.js for: an outline as wide as the printed one, and
// enough dots for a sharp print (about 400 dots to the inch).
export const FORM_PICTURE = {
  outlineWidth: PRINTED.line / ((SCALE_X + SCALE_Y) / 2),
  width: 2000,
};

// The "Blazon" box (for a form with no field to type into).
const BLAZON_BOX = { x: 32, y: 366, width: 169, height: 169 };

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

// Where the picture goes, so that its outline lies exactly on the printed one.
function picturePlace() {
  const top = PRINTED.top + PICTURE.top * SCALE_Y;
  return { x: PRINTED.left - PICTURE.left * SCALE_X, y: top - PICTURE.height * SCALE_Y,
           width: PICTURE.width * SCALE_X, height: PICTURE.height * SCALE_Y };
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
async function oneCopy(L, kingdom, png, blazonText, suffix) {
  const bytes = await fetch(new URL(`${kingdom.id}_device_form.pdf`, FORMS_URL)).then(r => {
    if (!r.ok) throw new Error(`could not load the ${kingdom.name} device form`);
    return r.arrayBuffer();
  });
  const doc = await L.PDFDocument.load(bytes);
  const page = doc.getPage(0);
  page.drawImage(await doc.embedPng(png), picturePlace());
  if (kingdom.fillable) {
    const form = doc.getForm();
    // (The "Emblazon" image button over the escutcheon has no appearance of its
    // own, so it does not hide the picture drawn under it; it is left in
    // place, and pdf-lib cannot remove it anyway.)
    let field = null;
    try { field = form.getTextField('Blazon'); } catch (e) { /* not on this form */ }
    if (field) {
      // The forms' Blazon field names no font, so its size cannot simply be
      // set (and left alone, the text is drawn huge): name one, as the name
      // form filler does. If even that fails the blazon still goes in.
      try { field.acroField.setDefaultAppearance('/Helv 11 Tf 0 g'); } catch (e) { /* keep the form's own */ }
      field.setText(blazonText);
    }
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
    const box = BLAZON_BOX, size = 10;
    wrap(blazonText, font, size, box.width - 8).forEach((line, i) => {
      page.drawText(line, { x: box.x + 4, y: box.y + box.height - 14 - i * (size + 2), size, font });
    });
  }
  return doc;
}

// The device form as a PDF (Uint8Array): the coloured copy, then the outline copy.
//   kingdom:  one of KINGDOMS
//   colour, outline: the design's two PNG pictures (Blob or ArrayBuffer), made
//             by export.js with FORM_PICTURE's settings
//   blazon:   the design's blazon
export async function makeForm(kingdom, { colour, outline, blazon }) {
  const L = await pdfLib();
  const asBytes = async b => (b instanceof Blob ? new Uint8Array(await b.arrayBuffer()) : b);
  const doc = await oneCopy(L, kingdom, await asBytes(colour), blazon, '');
  const second = await oneCopy(L, kingdom, await asBytes(outline), blazon, ' (outline copy)');
  const [page] = await doc.copyPages(second, [0]);
  doc.addPage(page);
  // (copyPages leaves the copied boxes naming a page that is not in the file,
  // and a PDF reader may then ignore them)
  const boxes = page.node.Annots();
  for (let i = 0; boxes && i < boxes.size(); i++) {
    const box = boxes.lookup(i);
    if (box instanceof L.PDFDict) box.set(L.PDFName.of('P'), page.ref);
  }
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
