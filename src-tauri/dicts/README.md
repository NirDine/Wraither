# Dictionaries and thesauri

Spell checking (Hunspell format) and synonyms (MyThes format) for the languages Wraither offers.
They are the files LibreOffice ships (github.com/LibreOffice/dictionaries), copied from its dictionary
extensions; each folder keeps the original readme and license files. Two changes, neither to the words:
- de_DE_frami.aff/.dic were Latin-1 and are saved as UTF-8 (SET UTF-8), the only encoding the spelling engine reads.
- th_de_DE_v2.idx and th_pt_BR.idx are made from the .dat files by scripts/thes-index.js (LibreOffice makes them
  when it builds the extensions): the encoding, the number of entries, then "word|byte offset" for each entry.

| Folder | Spelling | Thesaurus | Licenses |
|---|---|---|---|
| en | en_US, en_CA, en_AU (SCOWL), en_GB | th_en_US_v2 (WordNet), for all four | see README_en_US.txt, README_en_CA.txt, README_en_AU.txt, README_en_GB.txt, README_en_GB_thes.txt, WordNet_license.txt |
| es | es_ES, es_AR (RLA-ES) | th_es_v2, for both | GPL 3+ / LGPL 3+ / MPL 1.1+ (LICENSE.md) |
| de | de_DE_frami (igerman98 + frami) | th_de_DE_v2 (OpenThesaurus) | dictionary GPL 2 or 3 (README_de_DE_frami.txt, COPYING_GPLv2, COPYING_GPLv3); thesaurus LGPL 2.1+ (README_thesaurus.txt, COPYING_LGPL_v2.1.txt) |
| pt_BR | pt_BR (VERO) | th_pt_BR | LGPL 3 / MPL (README_pt_BR.txt, README_en.txt, license-thes.readme) |
| fr | fr (Dicollecte / Grammalecte) | thes_fr | MPL 2.0 (README_dict_fr.txt, README_thes_fr.txt) |
| pt | pt_PT | th_pt_PT | see LICENSES.txt |

Used by src/spell.rs. Words a person adds ("Add to dictionary") are kept in their workspace, never in these files.
