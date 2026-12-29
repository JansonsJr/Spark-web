# SPARK /admin: struktūra un plāns

Statuss (2026-12-21): uzlikts tikai karkass (`frontend/admin/`). Neviena sadaļa vēl nelasa un neraksta datus. Klikšķināmais funkcionālais prototips ar izdomātiem datiem ir atsevišķs artefakts "SPARK /admin prototips".

Izvēlētais variants: **savs /admin + Git**. Saturs glabājas repozitorijā JSON failos, katra publicēšana ir viens commit, un Vercel to izvieto. Datubāzes nav. Saites uz SPARK-CRM iet caur Vercel servera funkcijām, un atslēgas glabājas tikai serverī.

## Kas kur dzīvo

| Dati | Īpašnieks | /admin drīkst |
|---|---|---|
| Lapu teksti EN/LV, BUJ, sauklis | Vietne | labot |
| Attēli, video, PDF, 3D | Vietne | augšupielādēt, aizstāt |
| SEO title un description | Vietne | labot |
| Opciju un krāsu nosaukumi, apraksti, foto, rādīt/slēpt | Vietne | labot |
| Laivu sludinājuma foto, teksts, publicēt | Vietne | labot |
| Modeļi, bāzes cena, opciju cena un pieejamība | CRM | tikai skatīt |
| Laivas: HIN, statuss, cena | CRM | tikai skatīt |
| Klienti, darījumi, pieprasījumi | CRM | skatīt, atzīmēt izskatītu, atvērt CRM |

Abas puses sasaista ar CRM kodiem (opcijas id, RAL kods, HIN). /admin nekad neglabā cenu.

## Sadaļas

| Grupa | Sadaļa | Ko dara | Dati | Kas redz | Kārta |
|---|---|---|---|---|---|
| | Panelis | CRM statuss, pēdējās izmaiņas, saņemtais, ātrās darbības | Abi | Visi | 1 |
| Saturs | Lapas dizaineris | Vizuāli maina sadaļas un elementus no gatavu bloku bibliotēkas | Vietne | Admin, Redaktors | 1 |
| Saturs | Lapas | Teksti EN/LV pa lapām, trūkstošie tulkojumi, BUJ | Vietne | Admin, Redaktors | 1 |
| Saturs | Mediji | Augšupielāde, aizstāšana visur, kur izmantots, alt teksti | Vietne | Admin, Redaktors | 1 |
| Saturs | SEO | Title un description EN/LV, Google priekšskatījums | Vietne | Admin, Redaktors | 1 |
| Katalogs no CRM | Konfigurators | Nosaukumi, apraksti, foto, rādīt/slēpt; cena no CRM | Abi | Admin, Redaktors | 3 |
| Katalogs no CRM | Pieejamās laivas | CRM laivas ar foto, tekstu un "publicēt" | Abi | Admin, Pārdošana | 3 |
| Saņemtais | No klientiem | Pieprasījumi no CRM, atzīmēt izskatītu | CRM | Admin, Pārdošana | 2 |
| Saņemtais | No CRM | Izmaiņas CRM un kas jāizdara vietnē | CRM | Admin, Redaktors, Pārdošana | 3 |
| Iestatījumi | Vietne | Vispārīgi, valodas, publicēšana, paziņojumi, funkcijas, vēsture | Vietne | Admin | 1 |
| Iestatījumi | Integrācijas | CRM adrese, plūsmu slēdži, rezerves režīms, drošība | Abi | Admin | 2 |
| Iestatījumi | Lietotāji un lomas | Uzaicināt, lomas, tiesību matrica, 2FA, sesijas | Vietne | Admin | 1 |

## Lomas

Administrators (viss), Redaktors (saturs, mediji, SEO, konfiguratora teksti; publicē ar apstiprinājumu), Pārdošana (laivas, pieprasījumi ar personas datiem), Skatītājs (tikai panelis). Administratora tiesības nemaina. Pēdējo administratoru nevar izslēgt.

## Brandbook standarti (Spark_Brand_04, 03.2024)

- Fonts tikai DM Sans, svars 300, 400 un 500 (pašu mitināts `/fonts/`).
- Krāsas tikai no brandbook: `#231F20`, `#474747`, `#1770FF`, `#498EFF`, `#8DB8FF`, `#E9F1FF`. Zaļš, oranžs un sarkans tikai stāvokļiem.
- Pogas ar tādu pašu formu kā vietnē (`ds.css`): nogriezts augšējais labais stūris un rombs.
- Izvēlne kā brandbook: tumšas rindas ar plānām līnijām, aktīvā rinda zila.
- Logo no `media/spark-logo.png`, neko nezīmē no jauna.
- Visi stili ir `frontend/admin/brand.css`. Sadaļā "Brandbook standarti" (`/admin#stils`) ir paraugi.
- Lapas dizainerī tikai gatavi SPARK bloki. Brīva izkārtojuma nav, lai saglabātu zīmolu un noteikumu "viens ritenis = viens ekrāns".

## Kārtas

1. **Bez CRM:** pieteikšanās ar Google un lomas, saturs JSON failos, Lapas, Mediji, SEO, Lapas dizaineris, Vietnes iestatījumi, publicēšana caur Git commit.
2. **Pieprasījumi:** `/api/lead` pārsūta formu uz CRM `POST /api/public/v1/leads`, Integrācijas, Panelis ar statusu. Vajag CRM publisku adresi.
3. **Katalogs un laivas:** CRM `GET /catalog`, `GET /boats`, notikumi "No CRM". Vajag jaunus CRM laukus un galapunktus.

## CRM pieslēgšana soli pa solim

1. CRM hostings un publiska HTTPS adrese (CRM puse). Bloķē visu tālāko.
2. `CRM_URL` un `CRM_KEY` Vercel vidē (vietne). Pārlūks tos neredz.
3. Pieprasījumi → CRM: `/api/lead` → `POST /api/public/v1/leads` (CRM puse jau uzbūvēta). Pārbaude: testa pieprasījums parādās CRM "Jauns".
4. Pieprasījumu saraksts /admin: vajag CRM `GET /leads` ar atslēgu (tikai lasīšana).
5. Katalogs: CRM lauks "publicēts" opcijām un piedāvājumiem, `GET /api/public/v1/catalog`. Vietne kešo 5 min. Ja CRM nav pieejama, vietne rāda "Cena pēc pieprasījuma". Pēc tam cenas izņem no vietnes koda.
6. Laivas: CRM `boats` cena un "publicēt", `GET /boats`. /admin pievieno foto un tekstu pēc HIN.
7. Notikumi "No CRM": /admin salīdzina ar iepriekšējo sinhronizāciju. CRM izmaiņas nav vajadzīgas.

Līgums starp abām pusēm ir `INTEGRATION.md` (šeit) un `docs/SHOWROOM-INTEGRATION.md` (SPARK-CRM). Lauka nosaukumu maina tikai ar jaunu API versiju.

## Riski un atvērtie jautājumi

- Bez CRM hostinga 2. un 3. kārta stāv.
- Lapas tagad veido `tools/build_pages.py` ar roku. Publicēšanai no /admin šis skripts jāpalaiž Vercel būvē (jāpārbauda Python Vercel būvē).
- Pieteikšanās: Google konts (Jansons izvēlējās 2026-12-21), sk. sadaļu "Pieteikšanās".
- Pieprasījumu personas dati /admin netiek glabāti, tikai rādīti no CRM.

## Pieteikšanās (uzbūvēta)

- `/admin-login` → `/api/auth/login` → Google (konts @sparkboats.eu, OAuth klients Internal) → `/api/auth/callback`.
- Callback pārbauda state un nonce, apmaina kodu pret ID token ar Client Secret serverī, pārbauda `iss`, `aud`, `exp`, `email_verified`, `hd = sparkboats.eu` un vai e-pasts ir `ADMIN_EMAILS`.
- Sesija: sīkdatne `__Host-spark_admin` (HttpOnly, Secure, SameSite=Lax), HMAC-SHA256 ar `SESSION_SECRET`, 8 h.
- `middleware.js` sargā visu `/admin` (izņemot `brand.css`). Ja e-pastu izņem no `ADMIN_EMAILS`, pieeja beidzas uzreiz.
- Lomas: `ADMIN_EMAILS` = `e-pasts` (Administrators) vai `e-pasts:editor|sales|viewer`.
- Vercel vide: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET`, `ADMIN_EMAILS`, pēc izvēles `ADMIN_DOMAIN`.
- Google atļautās adreses: `https://<host>/api/auth/callback` katram hostam, kur jāstrādā pieteikšanās.
- Testi: `node tools/admin-auth.test.mjs`.

## Satura un attēlu labošana (uzbūvēta)
- **Lapas**: visi teksti ar `data-en` + `data-lv` lapās index, st-series, about, pa sadaļām. Izvēlne, augšējā josla un kājene ir cilnē "Izvēlne un kājene": labo vienreiz, mainās visās lapās. Lapu virsraksti (title) ir SEO sadaļā. Konfiguratora teksti ir lapas skriptā, tos ies CRM kataloga kārtā.
- **Mediji**: attēlu aizstāšana. Pārlūks jauno attēlu apgriež katram esošajam izmēram (dators, telefons) un formātam, serveris to saglabā ar jaunu nosaukumu `media/<vecais>-r<laiks>.<ext>` un nomaina atsauces avota lapās. Vecais fails paliek. Līdz 3 MB vienā saglabāšanā (Vercel limits 4,5 MB). Video un PDF: vēlāk (vajag lielu failu glabātuvi).
- **Priekšskatījums uzreiz** (Jansons 2026-12-22): Lapas sadaļā blakus sarakstam ir īstā lapa rāmī (EN/LV, dators/telefons). Rakstot teksts tajā mainās uzreiz, klikšķis uz teksta lapā atver tā lauku. Avots: saglabātais melnraksts (`api/preview.js`, tikai ienākušiem, noindex, rāmī tikai /admin) vai bez GitHub atslēgas pati vietnes lapa. Vietne un SEO nemainās līdz "Publicēt".
- **Saglabāšana**: `api/content.js`, `api/media.js` raksta vienu commit melnraksta zarā (`CMS_BRANCH`, noklusēti `cms-draft`, izveido no `CMS_BASE`, noklusēti `main`) caur GitHub API. Katrā saglabāšanā LV lapas, st270.html un sitemap ģenerējas no jauna (`api/_lib/build-pages.js`, tas pats kods kā `tools/build_pages.mjs`). Ja kāds saglabāja pa vidu, atbilde ir 409, un /admin lūdz ielādēt no jauna.
- **Vercel env**: `GITHUB_TOKEN` (fine-grained, tikai repo Spark-web, Contents: Read and write), pēc vajadzības `CMS_BRANCH`, `CMS_BASE`, `GITHUB_REPO`.
- **Drošība**: lasīt var ikviens ienācis lietotājs, saglabāt tikai admin un editor. POST pieņem tikai no tās pašas vietnes ar galveni `X-Spark-Admin: 1`.
- **Publicēšana** (Jansons 2026-12-21: `main` ir vienīgais produkcijas avots): poga "Publicēt" (tikai admin) sapludina `cms-draft` zarā `main` (`api/publish.js`), Vercel Git integrācija no `main` izveido produkciju. Pēc publicēšanas melnraksts nākamajā saglabāšanā sāk no jauna no `main`. Citi darbi pirms publicēšanas arī jāsapludina `main`. Priekšskatījuma saite: env `CMS_PREVIEW_URL` (cms-draft zara Vercel adrese).
- Testi: `node tools/admin-content.test.mjs` (46 pārbaudes, GitHub aizstāts ar lokāliem failiem).

## Klientu piedāvājumu saites (uzbūvēts, Jansons 2026-12-22: "Tagad, bez CRM")

- `/admin#piedavajumi` (admin un sales): konfiguratora saite + klients, numurs, termiņš → `POST /api/offers` → `/offers/<numurs>-<128 bitu atslēga>`.
- Serveris nolasa cenas un datus no `window.SPARK` (`explore.html`) un iesaldē tos ierakstā. Vēlāka cenu maiņa nosūtītu piedāvājumu nemaina.
- Klienta lapa (`api/offer.js`, `api/_lib/offer.js`, `offer-page.css/js`): ekrānā tīmekļa lapa, drukā brandbook PDF, 3 lapas, no tā paša HTML. 3D un AR ielādējas tikai pēc pogas.
- Konfiguratora PDF (`pdfDoc()` failā `explore.html`) izmanto to pašu `offer-page.css`: vāks, komplektācija, tehniskie dati. Maini CSS vienā vietā, skaties abus.
- Pēc termiņa (Rīgas laiks) vai atsaukšanas lapā vairs nav ne cenas, ne klienta, ne komplektācijas. `noindex`, `no-store`, `no-referrer`.
- Individuālai korpusa krāsai gatavu attēlu nav: /admin tos uztaisa no 3D modeļa (`boat-3d.js`) un saglabā piedāvājumā.
- Dati: privāta Vercel Blob krātuve, `offers/<id>.json`. Klientu dati nekad nav Git. Vide: `BLOB_READ_WRITE_TOKEN` (vai `BLOB_STORE_ID` ar OIDC), ko Vercel ieliek, pieslēdzot krātuvi.
- Vēl nav: ST270 (nav cenas), demo laiva, atlaides, "Accept offer", pārsūtīšana uz CRM.
- Testi: `node tools/offers.test.mjs`.

Jansons 2026-12-22: klienta piedāvājums turpmāk dzīvo CRM. Lapa `/offers/<40 burti un cipari>` to nolasa no CRM, sk. `INTEGRATION.md`, sadaļu "Client offers".

## Ieeja /admin (2026-12-22, kā "SPARK zīmola pārvaldība")
- `/admin-login`: pieteikšanās ekrāns zīmola pārvaldības izskatā (pa kreisi tumšs ar trim rindām, pa labi balts). Izvēle **Vietne / CRM / Brends**, tad "Ienākt ar Google". Izvēle iet Google `state` sīkdatnē (`?to=`), pēc pieteikšanās `destination()` (`api/_lib/session.js`) aizved uz to.
- `/admin` = sākums zīmola pārvaldības `#sakums` izskatā: sānu izvēlne, trīs kartītes, "Savienojumi" (`/api/auth/me` lauks `status`: vai iestatīts CRM_URL, GITHUB_TOKEN; adreses nedod). Panelis ir `/admin/vietne`; vecās saites `/admin#…` pārsūta uz turieni.
- Kreisajā pusē divas rindas (Jansons 2026-12-22): "Vietnes un zīmola pārvaldība" = Google, pēc tam `/admin`; "Ražošanas un pārdošanas vadība" = CRM lietotāji, poga atver `CRM_URL/login` bez Google (paroles vietnē nevāc). Brends iet caur `/api/auth/login?to=brand`: bez pieteikšanās uz Google, pēc tās uz vai `BRAND_URL` (ja nav, zīmola pārvaldības saite). CRM adrese publiskajās lapās nav redzama. CRM ir sava pieteikšanās. PDF repo neliek, jo repo ir publisks.

## Vienotais izskats, moduļi un mediji lapā (Jansons 2026-12-25: "taisām optimizeto versiju")
- Visām /admin lapām viena izvēlne un izskats (`admin/shell.js`, `admin/shell.css`), kā "SPARK zīmola pārvaldība". Līdz 900 px: apakšējā josla un virs tās lapas galvenā poga (`data-main`). Neuzbūvētās sadaļas izvēlnē nerāda, plāns ir tabulā augstāk.
- **Vietne / Zīmols** (Jansons 2026-12-25): `/admin` pēc pieteikšanās ir izvēle, katra puse atver savu sistēmu. Tālāk pārslēdz izvēlnes augšā, tajā pašā logā. Zīmola pusē to pašu slēdzi rāda zīmola pārvaldība (`/_site` ved uz `/admin/sakums`). Kustība no pieteikšanās uz izvēli: tā pati, kas CRM login (`admin/reveal.js`): nākamais ekrāns atveras zem vecā, veco no augšējā labā stūra noslauka pa 45°, 650 ms, 2 px zila līnija. Izvēlētā puse piepildās ar zilo kā vietnes poga (450 ms), tad atveras nākamais ekrāns bez kustības.
- **Sākums** (`/admin/sakums`): "Gaida Jūs" rāda tikai melnrakstus vai bojātu savienojumu. "Pārskatīt un publicēt" ir visur, kur ir melnraksti.
- **Lapas**: trīs skati. Lapā (`labot.html`): uzspiež uz teksta, attēla vai video. Moduļi: sadaļu slēdži. Saraksts (`vietne.html#lapas`): visi teksti EN/LV.
- **Moduļi**: izslēgtai `<section>` pieliek `data-off`, `site.css` to paslēpj. Saitēm uz tās `id` visās lapās (arī privātuma un noteikumu) arī pieliek `data-off`. Izslēgtam BUJ nav FAQ datu Google. Teksts paliek HTML. Pirmo ekrānu, pieprasījuma formu (`.lp-ask`) un `#model270` izslēgt nevar. `api/content.js` POST `modules`.
- **Video**: `api/media.js` POST `video`. Viens MP4 aizstāj visus šī video izmērus un formātus visās lapās, kopā ar pirmo kadru. No ierīces līdz 3 MB, no Zīmola līdz 25 MB.
- **Izvēle no Zīmola**: serveris lasa zīmola pārvaldības `/api/web/*` ar atslēgu, ko pats atvasina no `SESSION_SECRET`: to nekur neievada un nerāda. Zīmola pusē ir tikai tās SHA-256 `WEB_KEY_HASH` (`/api/auth/me?brand_key`, lauks `web`). Ja maina `SESSION_SECRET`, zīmola pusē atjauno `PASS_KEY` un `WEB_KEY_HASH`. Izvēlē ir tikai tas, kas zīmola pārvaldībā atzīmēts sadaļā Mediji > Mājaslapa.
- **Priekšskatījums**: vēl nepublicētus attēlus rāda no melnraksta (`/api/preview?file=`), video no publiskā repo.

## Faili

- `frontend/admin/index.html`: izvēle Vietne / Zīmols pēc pieteikšanās.
- `frontend/admin/sakums.html`: vietnes sākums.
- `frontend/admin/shell.js`, `shell.css`: izvēlne, telefona josla, melnraksti, publicēšana, izskats.
- `frontend/admin/labot.html`, `labot.js`: Lapas > Lapā un Moduļi.
- `frontend/admin/vietne.html`: Lapas > Saraksts, Mediji, Piedāvājumi.
- `frontend/admin/admin.js`: sadaļu maršruti (`#lapas`, `#mediji`, `#piedavajumi`).
- `frontend/admin/brand.css`: brandbook stili.
- `frontend/vercel.json`: `/admin` saņem `noindex`, `no-store`, `X-Frame-Options: DENY`.
