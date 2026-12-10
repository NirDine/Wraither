# Dictionaries and thesauri

Spell checking (Hunspell format) and synonyms (MyThes format) for the languages Wraither offers.
They are the files LibreOffice ships (github.com/LibreOffice/dictionaries), copied from its dictionary
extensions; each folder keeps the original readme and license files.

| Folder | Spelling | Thesaurus | Licenses |
|---|---|---|---|
| en | en_US, en_CA, en_AU (SCOWL), en_GB | th_en_US_v2 (WordNet), for all four | see README_en_US.txt, README_en_CA.txt, README_en_AU.txt, README_en_GB.txt, README_en_GB_thes.txt, WordNet_license.txt |
| es | 23 variants, es_AR to es_VE (RLA-ES, as LibreOffice ships them) | th_es_v2, for all | GPL 3+ / LGPL 3+ / MPL 1.1+ (LICENSE.md) |
| fr | fr (Dicollecte / Grammalecte) | thes_fr | MPL 2.0 (README_dict_fr.txt, README_thes_fr.txt) |
| pt | pt_PT | th_pt_PT | see LICENSES.txt |

Used by src/spell.rs. Words a person adds ("Add to dictionary") are kept in their workspace, never in these files.

## German and Brazilian Portuguese

| Folder | Spelling | Thesaurus | Licenses |
|---|---|---|---|
| de | de_DE_frami | th_de_DE_v2 | dictionary GPL 2 or 3; thesaurus LGPL 2.1+ (COPYING_*, README_*) |
| pt_BR | pt_BR | th_pt_BR | LGPL 3 / MPL (README_pt_BR.txt, license-thes.readme) |

Every dictionary ships in the installer; its Spelling languages page (src-tauri/installer/installer.nsi) has a
tickbox per dictionary, grouped by language, and removes the ones left unticked (a language's whole folder, synonyms
included, when none of its variants is ticked). At first English (US), Spanish (Spain), French and Portuguese
(Portugal) are ticked, or the variant matching Windows' language instead; German and Brazilian Portuguese (37 MB and
20 MB) start unticked. The app lists only the languages whose .aff and .dic are there (src/spell.rs `spell_langs`).

A new language: add its folder, its entry in src/spell.rs `LANGS` and app.js `SPELL_DICTS`, and a section in the
installer's script. German's files were made from LibreOffice's by saving the .aff/.dic as UTF-8 with `SET UTF-8`
(the spelling engine reads UTF-8 only); thesaurus indexes come from `node scripts/thes-index.js <folder>/<file>.dat`.
