# Dictionaries and thesauri

Spell checking (Hunspell format) and synonyms (MyThes format) for the languages Wraither offers.
They are the files LibreOffice ships (github.com/LibreOffice/dictionaries), copied from its dictionary
extensions; each folder keeps the original readme and license files.

| Folder | Spelling | Thesaurus | Licenses |
|---|---|---|---|
| en | en_US, en_CA, en_AU (SCOWL), en_GB | th_en_US_v2 (WordNet), for all four | see README_en_US.txt, README_en_CA.txt, README_en_AU.txt, README_en_GB.txt, README_en_GB_thes.txt, WordNet_license.txt |
| es | es_ES, es_AR (RLA-ES) | th_es_v2, for both | GPL 3+ / LGPL 3+ / MPL 1.1+ (LICENSE.md) |
| fr | fr (Dicollecte / Grammalecte) | thes_fr | MPL 2.0 (README_dict_fr.txt, README_thes_fr.txt) |
| pt | pt_PT | th_pt_PT | see LICENSES.txt |

Used by src/spell.rs. Words a person adds ("Add to dictionary") are kept in their workspace, never in these files.

## Language packs

Languages with large synonym lists don't ship with the app; they're meant to come as optional language packs
(planned: free downloads through Steam). A pack is a folder in dicts/, and the language shows in the app's menus
as soon as its .aff and .dic are there (src/spell.rs `LANGS` lists every language the app knows, app.js
`SPELL_DICTS` their names). Known so far, with LibreOffice's files (github.com/LibreOffice/dictionaries):

| Pack folder | Spelling | Thesaurus | Size | Licenses | Preparing the files |
|---|---|---|---|---|---|
| de | de_DE_frami | th_de_DE_v2 | 37 MB | dictionary GPL 2 or 3; thesaurus LGPL 2.1+ | .aff/.dic are Latin-1: save as UTF-8 and change `SET ISO8859-1` to `SET UTF-8` (the spelling engine reads UTF-8 only); make the .idx with `node scripts/thes-index.js de/th_de_DE_v2.dat` |
| pt_BR | pt_BR | th_pt_BR | 20 MB | LGPL 3 / MPL | make the .idx with `node scripts/thes-index.js pt_BR/th_pt_BR.dat` |

Both were prepared and tested this way in commit 9d2695e, which still has the finished files.
