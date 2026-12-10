//! Spelling and synonyms, the way LibreOffice does them: Hunspell dictionaries (read by the spellbook crate)
//! and MyThes thesauri, bundled in dicts/. Each language loads the first time a file in it is checked.

use std::collections::HashMap;
use std::fs;
use std::io::{BufRead, BufReader, Read, Seek, SeekFrom};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

type Dict = spellbook::Dictionary;

pub struct Spell {
    dir: PathBuf,
    dicts: Mutex<HashMap<String, Arc<Dict>>>,
    thes: Mutex<HashMap<String, Arc<Thesaurus>>>,
}

/// Every language Wraither knows: (code from the page, folder in dicts/, dictionary name, thesaurus name).
/// Only some ship with the app; the others come as language packs (planned: optional downloads through Steam) that
/// put their folder in dicts/. A language shows in the app once its dictionary's .aff and .dic are there.
const LANGS: &[(&str, &str, &str, &str)] = &[
    ("en_US", "en", "en_US", "th_en_US_v2"),
    ("en_GB", "en", "en_GB", "th_en_US_v2"),
    ("en_CA", "en", "en_CA", "th_en_US_v2"),
    ("en_AU", "en", "en_AU", "th_en_US_v2"),
    ("es_AR", "es", "es_AR", "th_es_v2"),
    ("es_BO", "es", "es_BO", "th_es_v2"),
    ("es_CL", "es", "es_CL", "th_es_v2"),
    ("es_CO", "es", "es_CO", "th_es_v2"),
    ("es_CR", "es", "es_CR", "th_es_v2"),
    ("es_CU", "es", "es_CU", "th_es_v2"),
    ("es_EC", "es", "es_EC", "th_es_v2"),
    ("es_SV", "es", "es_SV", "th_es_v2"),
    ("es_ES", "es", "es_ES", "th_es_v2"),
    ("es_US", "es", "es_US", "th_es_v2"),
    ("es_PH", "es", "es_PH", "th_es_v2"),
    ("es_GT", "es", "es_GT", "th_es_v2"),
    ("es_GQ", "es", "es_GQ", "th_es_v2"),
    ("es_HN", "es", "es_HN", "th_es_v2"),
    ("es_MX", "es", "es_MX", "th_es_v2"),
    ("es_NI", "es", "es_NI", "th_es_v2"),
    ("es_PA", "es", "es_PA", "th_es_v2"),
    ("es_PY", "es", "es_PY", "th_es_v2"),
    ("es_PE", "es", "es_PE", "th_es_v2"),
    ("es_PR", "es", "es_PR", "th_es_v2"),
    ("es_DO", "es", "es_DO", "th_es_v2"),
    ("es_UY", "es", "es_UY", "th_es_v2"),
    ("es_VE", "es", "es_VE", "th_es_v2"),
    ("fr", "fr", "fr", "thes_fr"),
    ("pt_PT", "pt", "pt_PT", "th_pt_PT"),
    // language packs
    ("de_DE", "de", "de_DE_frami", "th_de_DE_v2"),
    ("pt_BR", "pt_BR", "pt_BR", "th_pt_BR"),
];

/// language code from the page → (folder, dictionary name, thesaurus name)
fn files(lang: &str) -> Option<(&'static str, &'static str, &'static str)> {
    LANGS.iter().find(|l| l.0 == lang).map(|l| (l.1, l.2, l.3))
}

/// The languages whose dictionaries are installed, for the language menus
#[tauri::command]
pub fn spell_langs(spell: tauri::State<'_, Spell>) -> Vec<String> {
    LANGS
        .iter()
        .filter(|(_, folder, dict, _)| {
            let base = spell.dir.join(folder);
            base.join(format!("{dict}.aff")).is_file() && base.join(format!("{dict}.dic")).is_file()
        })
        .map(|l| l.0.to_string())
        .collect()
}

impl Spell {
    pub fn new(dir: PathBuf) -> Self {
        Spell { dir, dicts: Mutex::new(HashMap::new()), thes: Mutex::new(HashMap::new()) }
    }

    fn dict(&self, lang: &str) -> Result<Arc<Dict>, String> {
        if let Some(d) = self.dicts.lock().unwrap().get(lang) {
            return Ok(d.clone());
        }
        let (folder, name, _) = files(lang).ok_or("no dictionary for that language")?;
        let base = self.dir.join(folder);
        let aff = fs::read_to_string(base.join(format!("{name}.aff"))).map_err(|e| format!("{name}.aff: {e}"))?;
        let dic = fs::read_to_string(base.join(format!("{name}.dic"))).map_err(|e| format!("{name}.dic: {e}"))?;
        let d = Arc::new(Dict::new(&aff, &dic).map_err(|e| format!("{name}: {e}"))?);
        self.dicts.lock().unwrap().insert(lang.to_string(), d.clone());
        Ok(d)
    }

    fn thesaurus(&self, lang: &str) -> Result<Arc<Thesaurus>, String> {
        let (folder, _, name) = files(lang).ok_or("no thesaurus for that language")?;
        if let Some(t) = self.thes.lock().unwrap().get(name) {
            return Ok(t.clone());
        }
        let t = Arc::new(Thesaurus::open(self.dir.join(folder), name)?);
        self.thes.lock().unwrap().insert(name.to_string(), t.clone());
        Ok(t)
    }
}

/// Where the dictionaries are: next to the app when installed, the source folder in a development build
pub fn dicts_dir(app: &tauri::App) -> PathBuf {
    use tauri::Manager;
    if let Ok(r) = app.path().resource_dir() {
        let p = r.join("dicts");
        if p.join("en").is_dir() {
            return p;
        }
    }
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("dicts")
}

// ---- MyThes thesaurus: an index ("word|byte offset", one per line) and a data file of entries:
//      "word|number of meanings", then per meaning "(part of speech)|synonym|synonym|…"
struct Thesaurus {
    dat: PathBuf,
    latin1: bool,
    index: HashMap<String, u64>,
}

fn decode(bytes: &[u8], latin1: bool) -> String {
    if latin1 { bytes.iter().map(|&b| b as char).collect() } else { String::from_utf8_lossy(bytes).into_owned() }
}

impl Thesaurus {
    fn open(dir: PathBuf, name: &str) -> Result<Self, String> {
        let raw = fs::read(dir.join(format!("{name}.idx"))).map_err(|e| format!("{name}.idx: {e}"))?;
        let mut lines = raw.split(|&b| b == b'\n');
        let enc = decode(lines.next().unwrap_or_default(), false);
        let latin1 = enc.trim().to_ascii_uppercase().starts_with("ISO8859");
        lines.next(); // number of entries
        let mut index = HashMap::new();
        for l in lines {
            let l = decode(l, latin1);
            let l = l.trim_end_matches('\r');
            if let Some((w, off)) = l.rsplit_once('|') {
                if let Ok(off) = off.parse() {
                    index.insert(w.to_lowercase(), off);
                }
            }
        }
        Ok(Thesaurus { dat: dir.join(format!("{name}.dat")), latin1, index })
    }

    fn lookup(&self, word: &str) -> Result<Vec<Meaning>, String> {
        let Some(&off) = self.index.get(&word.to_lowercase()) else { return Ok(vec![]) };
        let mut f = fs::File::open(&self.dat).map_err(|e| e.to_string())?;
        f.seek(SeekFrom::Start(off)).map_err(|e| e.to_string())?;
        let mut r = BufReader::new(f.take(64 * 1024));
        let mut line = Vec::new();
        let mut next = |r: &mut BufReader<_>| -> Option<String> {
            line.clear();
            match r.read_until(b'\n', &mut line) {
                Ok(0) | Err(_) => None,
                Ok(_) => Some(decode(&line, self.latin1).trim_end().to_string()),
            }
        };
        let head = next(&mut r).unwrap_or_default();
        let n: usize = head.rsplit_once('|').and_then(|(_, n)| n.parse().ok()).unwrap_or(0);
        let mut out = Vec::new();
        for _ in 0..n.min(40) {
            let Some(l) = next(&mut r) else { break };
            let mut parts = l.split('|');
            let mut pos = parts.next().unwrap_or("").trim().to_string();
            // Brazilian Portuguese labels each meaning "(Sinônimo)word" or "(Antônimo)word" instead of a word type
            if let Some(rest) = pos.strip_prefix('(') {
                if let Some((label, _)) = rest.split_once(')') {
                    let label = label.trim().to_lowercase();
                    if label.starts_with("antônimo") || label.starts_with("antonimo") {
                        continue;
                    }
                    if label.starts_with("sinônimo") || label.starts_with("sinonimo") {
                        pos.clear();
                    }
                }
            }
            let pos = pos.trim_matches(|c| c == '(' || c == ')' || c == '-').trim().to_string();
            let mut words: Vec<String> = Vec::new();
            for p in parts {
                if p.contains("(antonym)") {
                    continue;
                }
                // "cheerful (related term)", "city (generic term)" → the word alone, ready to put in the text
                let w = p.split(" (").next().unwrap_or(p).trim().to_string();
                if !w.is_empty() && !w.eq_ignore_ascii_case(word) && !words.contains(&w) {
                    words.push(w);
                }
            }
            if !words.is_empty() {
                out.push(Meaning { pos, words });
            }
        }
        Ok(out)
    }
}

#[derive(serde::Serialize)]
pub struct Meaning {
    pos: String,
    words: Vec<String>,
}

// ---- commands (run off the main thread: loading a dictionary or a thesaurus index takes a moment)

/// Which of these words are spelled right (same order)
#[tauri::command]
pub async fn spell_check(spell: tauri::State<'_, Spell>, lang: String, words: Vec<String>) -> Result<Vec<bool>, String> {
    let d = spell.dict(&lang)?;
    tauri::async_runtime::spawn_blocking(move || words.iter().map(|w| d.check(w)).collect())
        .await
        .map_err(|e| e.to_string())
}

/// Up to 7 suggestions for a misspelled word, best first
#[tauri::command]
pub async fn spell_suggest(spell: tauri::State<'_, Spell>, lang: String, word: String) -> Result<Vec<String>, String> {
    let d = spell.dict(&lang)?;
    tauri::async_runtime::spawn_blocking(move || {
        let mut s = Vec::new();
        d.suggest(&word, &mut s);
        // whole-word replacements first; splits ("writ ting") only after them
        s.sort_by_key(|x| x.contains(' ') || x.contains('-') && !word.contains('-'));
        s.truncate(7);
        s
    })
    .await
    .map_err(|e| e.to_string())
}

/// Synonyms grouped by meaning
#[tauri::command]
pub async fn thes_lookup(spell: tauri::State<'_, Spell>, lang: String, word: String) -> Result<Vec<Meaning>, String> {
    let t = spell.thesaurus(&lang)?;
    tauri::async_runtime::spawn_blocking(move || t.lookup(&word)).await.map_err(|e| e.to_string())?
}

/// Loads a language ahead of time (when a file in it opens), so the first check is instant
#[tauri::command]
pub async fn spell_warm(spell: tauri::State<'_, Spell>, lang: String) -> Result<(), String> {
    spell.dict(&lang)?;
    let _ = spell.thesaurus(&lang);   // the thesaurus' index too, so the first Synonyms menu opens at once
    Ok(())
}
