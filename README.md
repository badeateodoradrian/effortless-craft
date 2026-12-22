# SHIELD · Effortless Craft

Magazin RO / EN cu imagini de concept generate pe baza referințelor. Fotografiile finale, specificațiile, identitatea comerciantului, contactul public, condițiile comerciale, retururile și informarea privind datele personale sunt încă de completat. Domeniul propus este effortlesscraft.com. Nicio configurație DNS nu este inclusă.

## Teste locale

Cu Node.js 24, din directorul proiectului, rulează `node test.mjs` pentru verificarea API și `node local.mjs` pentru a simula fluxul complet la http://127.0.0.1:8787. Folosește doar date fictive. Simulatorul stochează date exclusiv în memorie și le pierde la oprire. Modul local simulează inclusiv confirmarea comenzii. Deschiderea directă a public/index.html prezintă doar interfața demonstrativă.

## Publicare

1. Conectează depozitul GitHub badeateodoradrian/effortless-craft, ramura main. Fișierul wrangler.toml este la rădăcină. Nu încărca date de clienți sau credențiale.
2. În Cloudflare Workers conectează proiectul GitHub, fără pas de build, cu comanda de deploy `npx wrangler@4 deploy`. Alternativ, din terminal autentificat cu `npx wrangler@4 login`, rulează direct aceeași comandă de deploy. Verifică versiunea demonstrativă pe workers.dev. Domeniul personalizat poate fi adăugat ulterior.
3. Pentru stocarea comenzilor folosește `npx wrangler@4 d1 create shield-orders`. Decomentează secțiunea d1_databases din wrangler.toml și înlocuiește identificatorul cu cel primit. Rulează `npx wrangler@4 d1 execute shield-orders --remote --file=schema.sql`. Păstrează ORDERS_ENABLED pe false până la finalizarea pregătirilor.
4. Configurează limite pentru POST /api/orders în Cloudflare și testează cu date fictive într-un mediu de test cu D1 separat. Verifică ofertele și comenzile în consola privată D1, tabelul orders. Validează prețurile, livrarea, stocurile, documentele comerciale și de confidențialitate, accesul operatorilor și perioada de păstrare a datelor. Confirmă că serviciul easybox cu ramburs este activ la curier. După aceste verificări setează ORDERS_ENABLED la "true" și republică.
5. Prețurile apar în public/app.js și worker.mjs. Serverul recalculează totalul. La modificări actualizează și testele. Maximum 10 bucăți per model în această versiune.

Nu există panou public de administrare. Verifică solicitările noi în D1 prin SELECT * FROM orders WHERE status='new' ORDER BY created_at DESC. Punctul easybox este introdus manual. Verificarea locației, confirmarea către client și generarea AWB se fac manual. Nu sunt incluse notificări automate, integrare cu stocuri sau API Sameday. O comandă se consideră înregistrată doar după răspunsul pozitiv al serverului. Nu există plăți online pe site.

Documentație
- https://developers.cloudflare.com/workers/wrangler/configuration/
- https://developers.cloudflare.com/d1/get-started/
- https://developers.cloudflare.com/workers/ci-cd/builds/

## Panoul privat de administrare

Adresa /admin. Setează în Cloudflare Worker Settings → Variables and Secrets un secret numit ADMIN_KEY, parola aleasă de tine (se recomandă una unică și puternică, dintr-un manager de parole). Nu îl introduce în GitHub. Dacă secretul nu este disponibil în runtime, se poate configura explicit în D1 un verificator PBKDF2-SHA256 (100000 iterații, salt aleator) și o cheie aleatoare de sesiune de 32 octeți în admin_credentials. Parola nu se păstrează în D1 sau GitHub; în lipsa ambelor configurații API-ul refuză accesul. La schimbarea parolei actualizează și verificatorul sau elimină rândul de rezervă; dacă ADMIN_KEY este disponibil, el are prioritate. Sesiunea expiră după o oră; schimbarea cheii invalidează toate sesiunile. Există maximum 12 încercări de autentificare pe interval de 10 minute pentru întreg magazinul. Logout șterge cookie-ul browserului; cheia trebuie schimbată dacă o sesiune este compromisă. Nu activa colectarea datelor până la configurarea termenilor, confidențialității și protecției anti-abuz. Stocul este evidență internă, fără rezervări automate. Listele afișează ultimele 200 solicitări/clienți, statisticile agregă toate rândurile. Prețurile sunt fixe conform catalogului.

Comenzi reale: ORDERS_ENABLED=false. D1 shield-orders-eu este dedicată magazinului. Pentru testare rulează node test.mjs și node admin-test.mjs.

### SAMEDAY

În modul manual, copiază datele comenzii către easyway, generează AWB manual și înscrie referința în panou. Nu este transmisă automat nicio informație către SAMEDAY. Pentru integrarea API, confirmă accesul contractual, utilizatorul/parola API, serviciul easybox, identificatorii lockerelor, punctul de ridicare, coletul și rambursul. Folosește mediul de test și SDK-ul oficial https://github.com/sameday-courier/php-sdk și referința https://github.com/sameday-courier/php-sdk/blob/master/docs/reference.md. Ulterior, autentificarea și apelurile se fac exclusiv server-side cu secrete Cloudflare și lista de servicii confirmate; crearea AWB trebuie să fie explicită și idempotentă. Până la validare nu există apeluri curier în cod.

### Harta SAMEDAY Locker Plugin

Documentație: https://cdn.sameday.ro/locker-plugin/techdoc.html. Configurează în Cloudflare runtime variabilele `SAMEDAY_LOCKER_CLIENT_ID` și `SAMEDAY_LOCKER_API_USERNAME` cu valorile furnizate de SAMEDAY pentru domeniul de producție. Aceste două valori sunt parametri publici ai SDK-ului, nu parola contului ori date de autentificare API. Nu introduce parola SAMEDAY aici. Fără ambele valori, este disponibilă harta oficială externă și completarea manuală.

Selectorul folosește un iframe sandbox separat, care nu primește datele de contact ale clientului. ID-ul numeric, numele, orașul, județul și adresa sunt preluate din callback și stocate în JSON-ul comenzii; datele introduse sau modificate manual nu primesc ID automat. Se validează forma datelor, nu existența lockerului în rețeaua SAMEDAY; verificarea efectivă trebuie efectuată înainte de expediere. Înainte de activarea comenzilor verifică SDK-ul cu credențialele reale pe domeniul autorizat, inclusiv comportamentul iframe-ului în Safari/iOS, și actualizează informarea privind confidențialitatea (SDK terț la cerere). ORDERS_ENABLED rămâne false.
