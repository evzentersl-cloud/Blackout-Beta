# 3D modely a jejich autoři

Modely byly pro hru upravené (převod, zmenšení textur, přebarvení, odstranění log). Stejný seznam je ve hře: pauza, Autoři modelů a zdroje.

## Auta (cars3d.js, vyrábí tools/cars.py)
- 2005 Škoda Octavia, tonielpro520, CC BY 4.0: https://sketchfab.com/3d-models/2005-skoda-octavia-c31169ccfd354b6c9b6f09964c113ae3
- Škoda Octavia, barking_dogo, CC BY 4.0: https://sketchfab.com/3d-models/skoda-octavia-af57731baf6647f2a58364c1b3dbccba
- Škoda Fabia Mk2, barking_dogo, CC BY 4.0: https://sketchfab.com/3d-models/skoda-fabia-mk2-e2e0be2c52994e3bb6cae225f3e7482d
- Model of Saab 9000, SDX-LV, Apache 2.0: https://github.com/SDX-LV/model_of_Saab_9000

## Lidé (d_people.json, d_rodina_data.json a d_sousede_data.json, vyrábí tools/people.py, rodina_cast.py a sousede_cast.py)
- MakeHuman, těla, kůže, vlasy a základní oblečení, CC0: https://static.makehumancommunity.org
- Winter coat, Denim Jacket, Uniform Jacket, punkduck, CC BY 3.0
- EMT Uniform Jacket, Elvaerwyn a punkduck, CC BY 4.0
- Knitted Sweater 01, F Lusekofta, Mindfront, CC BY 4.0

## Předměty a zařízení bytů (items3d.js, shop3d.js, byty3d.js a voj3d.js, vyrábí tools/items.py)
- Poly Haven, CC0: https://polyhaven.com/models
- Velká data modelů, postav, obrázků a zvuků leží vedle skriptů v souborech d_*.json (vyrábí tools/balik.cjs), zdroje a licence jsou stejné.

## Starší vybavení bytu a domu (models.js, vyrábí tools/bake.js), vše CC0
- Quaternius, Kenney, Poly Haven, Vuena (Free Apartment Props), kayquer (Rally Cars Low Poly)

## Zvuky (zvuk_data.js, vyrábí tools/sounds.py)
Nahrávky jsou pro hru sestříhané, vyčištěné, smíchané a převedené.
- Oculus Audio Pack 01, Oculus VR, LLC, CC BY 4.0: https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/
- RPG Audio a Impact Sounds, Kenney, CC0: https://kenney.nl/assets
- 68 Workshop Sounds, bart, CC0: https://opengameart.org/content/68-workshop-sounds
- Liquid Bottle Drink Set, Crash Collision, Doorbell ring, Genuine Sneeze Sound, qubodup, CC0: https://opengameart.org/content/liquid-bottle-drink-set
- Crows singing a Wind, IgnasD, CC0: https://opengameart.org/content/crows-singing
- cutlery sounds a boiling water loops, TinyWorlds, CC0: https://opengameart.org/content/cutlery-sounds
- Dog barking mono, HaelDB, CC0: https://opengameart.org/content/dog-barking-mono
- Engine sounds(2), pauliuw, CC0: https://opengameart.org/content/engine-sounds2
- Fire Crackling, AntumDeluge, CC0: https://opengameart.org/content/fire-crackling
- 100 CC0 SFX, 100 CC0 wood/metal SFX, 80 CC0 creature SFX, 30 CC0 SFX loops, rubberduck, CC0: https://opengameart.org/content/100-cc0-sfx
- Peníze a pokladna (sfx-kit), Wyzowl, CC0
- Smyk pneumatik, Landeplage (Kenney Starter Kit Racing), CC0: https://github.com/KenneyNL/Starter-Kit-Racing
- Wind, felix.blume, CC0: https://freesound.org/people/felix.blume/sounds/139337/
- Fireplace, inchadney, CC0: https://freesound.org/people/inchadney/sounds/132534/
Zvuk motorů (zvuk_motor.js, vyrábí tools/motor.cjs a tools/motory.py) je spočítaný vlastní simulací čtyřválce (tlak ve válcích, výfuk, sání, turbo) a smíchaný s nahrávkami motoru z Oculus Audio Pack 01.
Hvízdání turba, převodů a brzd, valení pneumatik, smyk na sněhu a ledu, pérování a šplouchání vody jsou vlastní syntéza nebo sestřih nahrávek výše.
Mumlání postav, hlas z rádia a tlampače, píšťalka, telefon a ladička kytary jsou vlastní, počítané přímo ve hře (zvuk.js, game.js).

Knihovna three.js r147 je pod licencí MIT. Licence CC BY 4.0: https://creativecommons.org/licenses/by/4.0/ , CC BY 3.0: https://creativecommons.org/licenses/by/3.0/ , Apache 2.0: https://www.apache.org/licenses/LICENSE-2.0

## Povrchy (textures.js, vyrábí tools/textures.py)
Fotografické povrchy Poly Haven, licence CC0, https://polyhaven.com/textures : herringbone_parquet, floor_tiles_06, terrazzo_tiles, painted_plaster_wall, beige_wall_001, concrete_wall_008, concrete_floor_worn_001, asphalt_snow, snow_02, large_grey_tiles, oak_veneer_01, waffle_pique_cotton. Tapeta, kachličky, sokl a spáry panelů jsou vlastní kresba.

## Zdroje rad ve hře
- 72 hodin, Ministerstvo vnitra: https://www.72h.gov.cz , https://hzscr.gov.cz/soubor/pripravenost-zachranuje-zivoty-72h-pdf.aspx
- SZÚ, nouzové zásobování vodou: https://archiv.szu.cz/uploads/documents/chzp/voda/pdf/nouzvod.pdf
- CDC, voda v domácnosti: https://www.cdc.gov/water-emergency/about/how-to-find-clean-water-in-an-emergency.html
- CDC, zima bez topení: https://www.cdc.gov/winter-weather/safety/stay-safe-during-after-a-winter-storm-safety.html
- Washington DOH, záchod bez vody: https://doh.wa.gov/node/5926
- London Fire Brigade, květináčové topení: https://www.london-fire.gov.uk/news/2013-news/fire-chiefs-express-concern-over-viral-video-of-tea-light-flower-pot-heater

### Měsíc bez proudu (mesic.js, mesic_deje.js, skola.js, bozena.js)
- Ledová bouře v Québeku 1998, kamna, útočiště ve školách a sousedé: https://thecanadianencyclopedia.ca/en/article/surviving-1998s-great-ice-storm
- Regulační plán, proč a jak se omezuje dodávka elektřiny: https://www.cez.cz/cs/o-cez/vyrobni-zdroje/regulacni-plan
- Kyjev v zimě 2026, život podle rozpisu dodávek: https://euromaidanpress.com/2026/02/04/how-kyiv-survives-a-winter-in-the-dark/
- Dlouhý výpadek a jeho následky (studie TAB pro Bundestag, shrnutí): https://existentialcrunch.substack.com/p/the-consequences-of-blackouts
- Zákon 241/2000 Sb., přídělový systém a regulace prodeje v krizi: https://www.dauc.cz/predpisy/2335/241-2000-sb
- Události, úřady, jména, jednotka i transformátor Božena jsou smyšlené.

### Týden bez proudu (week.js)
- CPSC, centrála jen venku a aspoň 20 stop od domu: https://www.cpsc.gov/s3fs-public/Portable_Generator_Safety_Alert_2017_5123.pdf
- CPSC, nikdy negrilovat uvnitř: https://www.cpsc.gov/Newsroom/News-Releases/1999/CPSC-Warns-Never-Use-Charcoal-Grills-Indoors
- CDC, co dělat při výpadku proudu: https://www.cdc.gov/natural-disasters/response/what-to-do-protect-yourself-during-a-power-outage.html
- Vaření v peřině (haybox): https://lowimpact.org/haybox-retained-heat-cooking-and-food-safety
- D. Aldrich, sousedé a přežití pohrom: https://www.npr.org/2011/07/04/137526401/the-key-to-disaster-survival-friends-and-neighbors
- Krizport, blackout 2025: https://www.krizport.cz/system/files/files/download/rady-pro-obcany-blackout_2025.pdf
- HZS ČR, blackout: https://hzscr.gov.cz/soubor/blackout-pdf.aspx
- NIOSH, únava při krizových službách: https://www.cdc.gov/niosh/bulletin/2020/fatigue-crisis.html
- TAB, následky dlouhého blackoutu: https://www.tab-beim-bundestag.de/english/projects_hazards-and-vulnerability-in-modern-societies-blackout.php
- Bublinková fólie na okně, Salford: https://salford-repository.worktribe.com/output/1391498/
- Prasklá trubka a duše z kola: https://www.1tomplumber.com/?p=23147
Pravidla vztahů, soudržnosti a body jsou herní odhady.

### Auto a televize (car.js, tv.js)
Televizní obraz a hudba jsou vlastní. Mluvené slovo čte hlas z prohlížeče.
- CDC, výfuk zasypaný sněhem: https://www.cdc.gov/natural-disasters/psa-toolkit/clear-snow-from-tailpipes.html
- NWS, topení v autě v zimě: https://www.weather.gov/media/twc/WinterSafety-OnePager-2-27-19.pdf

### Ulice, batoh, kamna a hudba (street.js, items.js, cars.js, things.js, music.js)
Hudba je vlastní. Část drobných předmětů je vymodelovaná přímo ve hře (items.js). Ceny výměn, chování lidí a lov ve městě jsou herní odhady.
- Které dřevo z palet nepálit (HT ano, MB, nátěr a chemicky ošetřené ne): https://www.ecan.govt.nz/get-involved/news-and-events/2025/treated-wood-if-in-doubt-leave-it-out-of-the-burn-pile
- Značky a barvy palet: https://extension.psu.edu/be-safe-around-wooden-pallets
- Propečení ptáků, 74 °C: https://extension.psu.edu/proper-processing-of-wild-game-and-fish
- Propečení králíka, 71 °C: https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/meat/rabbit-farm-table

### Povrchy a obloha ve verzi z 24. 12. (textures2.js, vyrábí tools/textures2.py)
Poly Haven a ambientCG, CC0.

### Krajina, jízda a obchody z 25. 12. (mapa.js, drive.js, trh.js, prodejny.js, shop3d.js)
Nábytek, rostliny, nářadí a vybavení obchodů: Poly Haven, CC0, https://polyhaven.com (vyrábí tools/items.py). Terén, silnice, vlak, pumpa, vesnice, přívěs a budovy jsou vlastní. Názvy obchodů jsou smyšlené. Ceny, zásoby, jízdní vlastnosti a výdej benzinu jsou herní odhady.

### Obaly zboží, plakáty a vnitřky prodejen z 27. 12. (obaly.js, baleni.js, interier.js, pudorysy.js, zbozi.js)
Etikety, cenovky, cedule a plakáty jsou vlastní, vyrábí je tools/obaly.cjs a tools/obaly_svg.cjs. Názvy výrobků a obchodů jsou smyšlené. Tvary obalů, regálů, chladniček a pokladen jsou vlastní (baleni.js, interier.js).
- Ikony ve zprávách: Lucide, Copyright (c) Lucide Icons and Contributors, licence ISC: https://lucide.dev (celý text licence je na začátku souboru ikony.js)
- Písmo vlastních myšlenek: Lora Italic, Copyright 2011 The Lora Project Authors, licence SIL OFL 1.1: https://github.com/cyrealtype/Lora-Cyrillic
- Obrázky na obalech: Microsoft Fluent Emoji, Copyright (c) Microsoft Corporation, licence MIT: https://github.com/microsoft/fluentui-emoji (celý text licence je na začátku souboru obaly.js)
- Písma na obalech, SIL Open Font License 1.1, https://fonts.google.com : Alfa Slab One, Baloo 2, Bangers, Bebas Neue, Caveat, Kanit, Lobster, Oswald, Pacifico, Passion One, Playfair Display, Righteous, Rubik, Titan One
- Zjednodušené tvary do regálů (regal_data.js) vyrobil nástroj meshoptimizer, MIT.

## Verze pro Windows a zpracování

- Ruce hráče (hand3d.js) vycházejí z kůže MakeHuman, CC0.
- Zjednodušené tvary do dálky (d_lod_data.json, d_lod_sousede.json) vyrobil nástroj meshoptimizer, MIT: https://github.com/zeux/meshoptimizer
- Program pro Windows používá Electron, MIT: https://www.electronjs.org (licence jsou ve složce hry v souborech LICENSE a LICENSES.chromium.html)
- Písma Asap a Big Shoulders Display, SIL Open Font License 1.1 (texty licencí jsou ve složce fonts)
- Písmo Caveat (rukopis na vývěsce, přídělovém lístku a v deníku, pismo.css), Copyright 2014 The Caveat Project Authors (https://github.com/googlefonts/caveat), SIL Open Font License 1.1: https://openfontlicense.org

## Hlasy, rozhlas a televize (verze 24 a 25)
- Hlasy postav, rozhlasu a televize (soubory hl_*.ogg) vytvořil počítač modelem Supertonic 3 od Supertone Inc., licence OpenRAIL-M: https://huggingface.co/Supertone/supertonic-3 . Jednotlivé hlasy jsou smíchané z deseti základních hlasů modelu a upravené. Žádný nepatří skutečnému člověku. Licence modelu si nedělá nárok na výsledné nahrávky, ale žádá, aby bylo řečeno, že je vytvořil počítač, a zakazuje je používat ke klamání lidí.
- Zprávy, reklamy, rozhovory i předpovědi počasí ve vysílání jsou smyšlené, stejně jako názvy stanic.
- Hudba (hudba_data.js, vyrábí tools/hudba.py): volná díla (Smetana: Vltava, Dvořák: Largo, Pachelbel: Kánon, Satie: Gymnopédie, Grieg: Jitro, Brahms: Ukolébavka, Beethoven: Pro Elišku, Gruber: Tichá noc) ve vlastním zápisu a vlastní skladby a znělky. Zvuky nástrojů FluidR3 GM, Copyright (c) 2000-2002, 2008 Frank Wen, licence MIT.
- Záběry v televizních zprávách (tv_foto.js, vyrábí tools/tv_foto.py a tools/tv_mesic.py): výřezy z panoramat a modely Poly Haven, CC0 (https://polyhaven.com), povrchy ambientCG, CC0 (https://ambientcg.com), vlastní modely a snímky ze samotné hry.
- Lidé v televizi (tv_data.js, vyrábí tools/tv_cast.py): MakeHuman, stejné zdroje a licence jako ostatní postavy.

## Fyzika jízdy (fyzika.js)
Vlastní program. Tvar křivek přilnavosti (Magic Formula) a poměry mezi suchem, mokrem, sněhem a ledem podle:
- Björn Olofsson, Kristoffer Lundahl, Karl Berntorp, Lars Nielsen: An Investigation of Optimal Vehicle Maneuvers for Different Road Conditions, 2013: https://www.fs.isy.liu.se/Publications/Articles/AAC_13_BO_KL_KB_LN.pdf
