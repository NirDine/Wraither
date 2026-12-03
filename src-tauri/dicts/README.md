# Dictionaries and thesauri

Spell checking (Hunspell format) and synonyms (MyThes format) for the languages Writing Editor offers.
They are the same files LibreOffice ships, copied unchanged from its dictionary extensions; each folder keeps
the original readme and license files.

| Folder | Spelling | Thesaurus | Licenses |
|---|---|---|---|
| en | en_US (SCOWL), en_GB | th_en_US_v2 (WordNet) | see README_en_US.txt, README_en_GB.txt, README_en_GB_thes.txt, WordNet_license.txt |
| es | es_ES (RLA-ES) | th_es_v2 | GPL 3+ / LGPL 3+ / MPL 1.1+ (LICENSE.md) |
| fr | fr (Dicollecte / Grammalecte) | thes_fr | MPL 2.0 (README_dict_fr.txt, README_thes_fr.txt) |
| pt | pt_PT | th_pt_PT | see LICENSES.txt |

Used by src/spell.rs. Words a person adds ("Add to dictionary") are kept in their workspace, never in these files.
