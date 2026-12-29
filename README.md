# SHIELD · Effortless Craft

Magazin RO / EN cu imagini de concept generate pe baza referințelor. Fotografiile finale, specificațiile, identitatea comerciantului, contactul public, condițiile comerciale, retururile și informarea privind datele personale sunt încă de completat. Domeniul propus este effortlesscraft.com. Nicio configurație DNS nu este inclusă.

## Teste locale

Cu Node.js 24, din directorul proiectului, rulează `node test.mjs` pentru verificarea API și `node local.mjs` pentru a simula fluxul complet la http://127.0.0.1:8787. Folosește doar date fictive. Simulatorul stochează date exclusiv în memorie și le pierde la oprire. Modul local simulează inclusiv confirmarea comenzii. Deschiderea directă a public/index.html prezintă doar interfața demonstrativă.

## Publicare

1. Conectează depozitul GitHub badeateodoradrian/effortless-craft, ramura main. Fișierul wrangler.toml este la rădăcină. Nu încărca date de clienți sau credențiale.
2. În Cloudflare Workers conectează proiectul GitHub, fără pas de build, cu comanda de deploy `npx wrangler@4 deploy`. Alternativ, din terminal autentificat cu `npx wrangler@4 login`, rulează direct aceeași comandă de deploy. Verifică versiunea demonstrativă pe workers.dev. Domeniul personalizat poate fi adăugat ulterior.
3. Pentru stocarea comenzilor folosește `npx wrangler@4 d1 create shield-orders`. Decomentează secțiunea d1_databases din wrangler.toml și înlocuiește identificatorul cu cel primit. Rulează `npx wrangler@4 d1 execute shield-orders --remote --file=schema.sql`. Păstrează ORDERS_ENABLED pe false până la finalizarea pregătirilor.
4. Configurează limite pentru POST /api/orders în Cloudflare și testează cu date fictive într-un mediu de test cu D1 separat. Verifică ofertele și comenzile în consola privată D1, tabelul orders. Validează prețurile, livrarea, stocurile, documentele comerciale și de confidențialitate, accesul operatorilor și perioada de păstrare a datelor. Confirmă că serviciul Packeta cu ramburs este activ la curier. După aceste verificări setează ORDERS_ENABLED la "true" și republică.
5. Prețurile apar în public/app.js și worker.mjs. Serverul recalculează totalul. La modificări actualizează și testele. Maximum 10 bucăți per model în această versiune.

Panoul privat /admin/ afișează comenzile. Punctul se alege din widgetul Packeta și se validează server-side la înregistrare. Expedierea și AWB-ul sunt exclusiv manuale. Nu există plăți online pe site.

Documentație
- https://developers.cloudflare.com/workers/wrangler/configuration/
- https://developers.cloudflare.com/d1/get-started/
- https://developers.cloudflare.com/workers/ci-cd/builds/

## Panoul privat de administrare

Adresa /admin. Setează în Cloudflare Worker Settings → Variables and Secrets un secret numit ADMIN_KEY, parola aleasă de tine (se recomandă una unică și puternică, dintr-un manager de parole). Nu îl introduce în GitHub. Dacă secretul nu este disponibil în runtime, se poate configura explicit în D1 un verificator PBKDF2-SHA256 (100000 iterații, salt aleator) și o cheie aleatoare de sesiune de 32 octeți în admin_credentials. Parola nu se păstrează în D1 sau GitHub; în lipsa ambelor configurații API-ul refuză accesul. La schimbarea parolei actualizează și verificatorul sau elimină rândul de rezervă; dacă ADMIN_KEY este disponibil, el are prioritate. Sesiunea expiră după o oră; schimbarea cheii invalidează toate sesiunile. Există maximum 12 încercări de autentificare pe interval de 10 minute pentru întreg magazinul. Logout șterge cookie-ul browserului; cheia trebuie schimbată dacă o sesiune este compromisă. Nu activa colectarea datelor până la configurarea termenilor, confidențialității și protecției anti-abuz. Stocul este evidență internă, fără rezervări automate. Listele afișează ultimele 200 solicitări/clienți, statisticile agregă toate rândurile. Prețurile sunt fixe conform catalogului.

Comenzi reale: ORDERS_ENABLED=false. D1 shield-orders-eu este dedicată magazinului. Pentru testare rulează node test.mjs și node admin-test.mjs.

### Packeta Widget v6
Documentație: https://docs.packeta.com/docs/pudo-delivery/widget. PACKETA_WIDGET_KEY este cheia publică destinată widgetului; parola API nu este folosită. Widgetul afișează punctele interne și ale partenerilor permise în cont, în România și Europa. Înainte de activarea comenzilor verifică țările, rambursul, livrarea gratuită și condițiile contractuale. Selectorul transmite către Packeta doar configurația hărții; la înregistrare serverul validează ID-ul punctului și rambursul, fără date de contact. Panoul admin afișează datele pentru copiere manuală în contul Packeta. ORDERS_ENABLED rămâne false.

## Configurator
AIR și CORE: FLEX 1 mm / RIGID 1,5 mm. PRO și SIGNATURE: doar RIGID. Finisaje CARBON / ORIGINAL / GRANITE, capse BRONZE / NICKEL / STEEL. PRO/SIGNATURE aleg o singură tehnologie NFC sau RFID. SIGNATURE: cel mult două personalizări, selectate fără descriere. BESPOKE: ofertă individuală și finisaj capse ales. Configurațiile diferite se păstrează separat în coș și în detaliile comenzii din admin. Serverul validează opțiunile și prețurile. Coșurile vechi, fără configurație, trebuie refăcute.
Fotografiile reale se adaugă în public/variants conform README.md din acel director. Până atunci, ilustrația de configurare este orientativă; fotografiile de concept ale modelelor rămân disponibile separat.

### Disponibilitate și personalizare
În admin, Produse & stocuri, fiecare model are stoc și mod de livrare independent (În stoc 1–3 zile, Pe comandă 3–7 zile, Precomandă 7–14 zile). Stocul este gestionat manual. Noua tabelă product_availability se creează idempotent și păstrează stocul vechi ca valoare de rezervă până la prima salvare. API-ul public catalog expune numai modurile de livrare. SIGNATURE acceptă maximum două opțiuni, BESPOKE acceptă toate opțiunile; detaliile se stabilesc ulterior prin contact, fără câmpuri de text.
