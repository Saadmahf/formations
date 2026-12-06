/**
 * STE Bac Soutien & PFE Lab : réception des formulaires, comptage des visites, données du tableau de bord.
 * À coller dans un projet Google Apps Script lié à une feuille Google Sheets (Extensions > Apps Script).
 * 1. Exécuter setup() une fois : crée les onglets et affiche la clé admin dans le journal.
 * 2. Déployer > Nouveau déploiement > Application Web : exécuter en tant que « Moi », accès « Tout le monde ».
 * 3. Copier l'URL /exec dans config.js du site.
 */

const TABS = {
  Inscriptions: ['date', 'site', 'statut', 'type', 'programme', 'suggestion', 'nom', 'telephone', 'email', 'ville', 'niveau',
    'etablissement', 'filiere', 'groupe', 'nb_personnes', 'membres', 'mineur', 'parent', 'tel_parent', 'accord_parent',
    'sujets', 'objectif', 'niveau_actuel', 'sujet_pfe', 'besoin', 'format', 'debut', 'disponibilites', 'source', 'visiteur'],
  Competitions: ['date', 'site', 'statut', 'competition', 'participation', 'nom', 'telephone', 'niveau', 'membres', 'idee', 'mineur', 'source', 'visiteur'],
  Visites: ['date', 'site', 'event', 'page', 'source', 'campaign', 'ref', 'device', 'vid'],
};

function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(name => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold').setBackground('#f3f3f3');
    sh.setFrozenRows(1);
  });
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('ADMIN_KEY');
  if (!key) { key = Utilities.getUuid().replace(/-/g, '').slice(0, 20); props.setProperty('ADMIN_KEY', key); }
  Logger.log('Clé admin du tableau de bord : ' + key);
}

function clean(v, max) {
  let s = String(v == null ? '' : v).slice(0, max || 1000);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // empêche l'injection de formules
  return s;
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    if (d.kind === 'admin_delete') return adminDelete(d);
    if (d.website) return out({ ok: true }); // champ piège anti-robot
    const site = d.site === 'ste' || d.site === 'pfe' ? d.site : '';
    if (!site) return out({ ok: false });
    const tab = d.kind === 'inscription' ? 'Inscriptions' : d.kind === 'competition' ? 'Competitions' : d.kind === 'visit' ? 'Visites' : '';
    if (!tab) return out({ ok: false });
    if (tab !== 'Visites') {
      if (!d.nom || !d.telephone) return out({ ok: false });
      const cache = CacheService.getScriptCache(), k = 'n_' + clean(d.vid, 40);
      const n = Number(cache.get(k) || 0);
      if (n >= 5) return out({ ok: false, error: 'trop de demandes' });
      cache.put(k, String(n + 1), 3600);
    }
    const row = TABS[tab].map(c => c === 'date' ? new Date() : c === 'site' ? site : c === 'statut' ? 'Nouveau' :
      c === 'visiteur' ? clean(d.vid, 40) : clean(d[c], c === 'besoin' || c === 'idee' || c === 'membres' ? 2000 : 300));
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    SpreadsheetApp.getActive().getSheetByName(tab).appendRow(row);
    lock.releaseLock();
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false });
  }
}

function doGet(e) {
  const key = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!key || !e.parameter || e.parameter.key !== key) return out({ ok: false, error: 'cle' });
  const ss = SpreadsheetApp.getActive(), res = { ok: true, now: new Date().toISOString() };
  Object.keys(TABS).forEach(name => {
    const v = ss.getSheetByName(name).getDataRange().getValues();
    const head = v.shift();
    res[name] = v.map((r, k) => { const o = { _row: k + 2 }; head.forEach((h, i) => o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i]); return o; });
  });
  return out(res);
}

// Suppression d'une ligne depuis le tableau de bord (clé admin obligatoire).
function adminDelete(d) {
  const key = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!key || d.key !== key) return out({ ok: false, error: 'cle' });
  if (d.tab !== 'Inscriptions' && d.tab !== 'Competitions') return out({ ok: false });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(d.tab), row = Number(d.row);
    if (!(row >= 2 && row <= sh.getLastRow())) return out({ ok: false, error: 'ligne' });
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    const vals = sh.getRange(row, 1, 1, head.length).getValues()[0];
    const date = vals[head.indexOf('date')], nom = String(vals[head.indexOf('nom')]);
    const same = nom === String(d.nom) && date instanceof Date && date.toISOString() === d.date;
    if (!same) return out({ ok: false, error: 'change' }); // la feuille a bougé : recharger avant de supprimer
    sh.deleteRow(row);
    return out({ ok: true });
  } finally { lock.releaseLock(); }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
