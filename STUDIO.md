# EFFORTLESS CRAFT STUDIO
- Open /admin/ and sign in once. All tools are available in EFFORTLESS CRAFT STUDIO. The old /admin/studio URL redirects here.
- Atelier: select a stage, record cost for the entire order, lot and QC; save to create private withdrawal/approval links. A new design proposal or image resets approval. Send links manually. Quality photos are admin-only.
- Material stock and recipes are maintained manually; recipe cost uses unit price × quantity. No automatic raw-material consumption is assumed.
- Products & stock: stock and delivery mode per model/construction/finish/hardware configuration. Made-to-order/preorder configurations allow zero stock; in-stock requires available inventory. Technology options share the same inventory configuration.
- Video: enter an authorized direct HTTPS MP4 URL (no video hosting is provided). Uploaded photos are managed in the same multimedia section.
- Sales: Cloudflare ORDERS_ENABLED=false is the overriding guard; Studio cannot turn it on. The Studio pause is an additional gate. Do not collect customer orders until the actual seller information and operational requirements are complete.
- Withdrawals: a private order tracking link offers a notice and downloadable timestamped receipt. Processing is manual. This is not a guarantee of legal compliance or a replacement for required confirmations and commercial review.
- Documents: automatic, versioned operational snapshots. Fill actual seller details before giving documents to customers. The PDF is produced by browser print; no fiscal invoice, tax receipt, or Packeta label is generated.
- Backup: download from Studio > Date & backup. The JSON is sensitive and includes customer data and access links; store encrypted and never share publicly. Export is paginated, not a transactional point-in-time snapshot. For a database-only offline verification:
  `node studio-restore.mjs backup.json`
  To reconstruct into a **new local** SQLite file:
  `node studio-restore.mjs backup.json new-shield.sqlite`
  Requires Node.js 24+. Existing files are never overwritten. Cloudflare production recovery must be performed separately, after verifying the backup. Authentication credentials are intentionally excluded.
- Run Node 24+ tests: `node test.mjs && node admin-test.mjs && node commerce-test.mjs && node rewards-test.mjs && node studio-test.mjs`.

## Notificări WhatsApp

Din Comenzi & atelier, deschide unul dintre cele patru tipuri de notificare, completează câmpurile, pregătește mesajul și verifică previzualizarea. Alege Deschide aplicația WhatsApp (`whatsapp://send`) sau alternativa `https://wa.me/`. Browserul nu poate determina fiabil dacă aplicația este instalată sau dacă mesajul a fost transmis. Fallback-ul este explicit, disponibil și atunci când deschiderea directă nu funcționează; nu se deschide o a doua conversație automat.

Telefonul, numele și ID-ul integral al comenzii provin din D1. Numărul este validat sintactic în format internațional; existența contului WhatsApp nu este verificată. AWB-ul este salvat în câmpul existent al comenzii, iar curierul și linkul sunt păstrate împreună cu mesajul pregătit. Starea comenzii, stocul și rambursul se gestionează prin mecanismele existente.

Șabloanele editabile se găsesc în Setări & backup → Șabloane notificări WhatsApp. Câmpurile dinamice sunt documentate în interfață; `{mesaj}` trebuie păstrat în șablonul personalizat. Tabelele private `whatsapp_templates` și `whatsapp_notifications` sunt create automat la prima accesare autorizată și incluse în exportul privat.

Istoricul separă mesajele pregătite, încercările de deschidere (prima și ultima, cu numărul de încercări) și confirmarea manuală a trimiterii. Deschiderea este solicitată în gestul de click și înregistrată concomitent prin cerere same-origin keepalive. Nu se confirmă deschiderea efectivă a aplicației, trimiterea, livrarea sau citirea. Nicio cerere WhatsApp nu este făcută de Worker. Nu se utilizează servicii sau abonamente suplimentare.

Verificare locală: `node whatsapp-test.mjs`.

## Planificare atelier
Panoul ASTĂZI afișează comenzi active, termene și contacte. Calendarul avertizează în funcție de capacitatea exprimată în comenzi pe zi. Termenul din prima confirmare manuală WhatsApp se salvează automat; modificarea ulterioară se face explicit în fișă. Statusul poate fi actualizat opțional la confirmarea manuală. Rezervă materialele conform rețetei după confirmare; consumul și eliberarea sunt acțiuni explicite, consumul nu se aplică de două ori. Anularea eliberează rezervările neconsumate. Urmărirea publică a stadiului este dezactivată; linkurile vechi deschid doar formularul de retragere, dacă sunt valide. În setări, deconectarea tuturor dispozitivelor invalidează sesiunile. Nu sunt generate AWB-uri și comenzile reale rămân dezactivate.

## Autentificare opțională în doi pași
Pentru activare configurează secretul Cloudflare ADMIN_TOTP_SECRET (Base32, minimum 20 bytes aleatori) și același secret în aplicația autentificator. Nu stoca secretul în GitHub. Codul este obligatoriu la autentificare doar când secretul este configurat. Păstrează o copie de recuperare offline și accesul Cloudflare. Codurile deja folosite sunt respinse. Deconectează toate sesiunile după activare.
Recenzii: din fișa comenzii livrate, trimite linkul de recenzie verificată; textul anonim este publicat după moderare. Nu publica date personale. Recompensele rămân independente de evaluare.


## Documente și contabilitate Packeta
Pașapoartele, certificatele cu verificare online și profilurile NFC găzduite sunt retrase; linkurile publice sunt dezactivate și datele istorice rămân exclusiv în backup. Opțiunea fizică NFC Tag este păstrată pentru programarea proprie. Retragerea și aprobarea designului rămân active.
Documentele se generează automat la primirea comenzii, la schimbarea statusului sau editarea fișei de producție, a termenului și la confirmarea WhatsApp. Documente / PDF din fișa comenzii sincronizează și comenzile vechi; versiunile identice nu se dublează. Selectează documentele curente sau arhivate, imprimă / salvează PDF sau descarcă HTML. Pentru documente client, verifică identitatea vânzătorului. Documentele interne nu se trimit clientului în mod automat.
Contabilitate Packeta: exportă comenzile confirmate/pregătite fără AWB, folosind intervalul de dată. CSV-ul este unul personalizat, nu șablon oficial. Mapează coloanele în contul Packeta, verifică moneda, greutatea, serviciul și datele; pentru alte țări decât RO completează COD și moneda potrivite manual. Expedierea și emiterea AWB rămân manuale.
Registrul Packeta acceptă înregistrare manuală ori import CSV (50 rânduri per lot) cu mapare și previzualizare. Coloane: awb, reference, day (AAAA-LL-ZZ), amount (zecimal, fără separatori de mii), currency, kind (cod_report, bank, shipping, return, fee, credit), note. Poți folosi valori implicite pentru tip, monedă, dată și referință. Pentru ramburs și bancă este necesar un AWB unic în comenzi; alocă fiecare virament la AWB pe baza raportului. Referințele duplicate nu sunt înscrise din nou; conflictul sau AWB necunoscut blochează lotul. Sumele sunt stocate în unități de 1/100 și grupate pe monedă. Confirmă virat numai după verificarea extrasului; butonul este disponibil dacă raportul și viramentul RON coincid exact cu valoarea comenzii livrate. Pentru alte monede verifică manual, fără conversie automată. Costurile și creditele sunt separate. Anularea unei înregistrări păstrează motivul și istoricul; folosește o referință distinctă pentru corecție și verifică statusul rambursului. Exportul CSV include starea și motivul anulării. Nu sunt emise facturi fiscale, nu se accesează API-ul Packeta și nu se transmite nicio cerere de expediere.
Teste: node documents-packeta-test.mjs.

## Centru Documente & certificate
Activitate → Documente & certificate funcționează și cu zero comenzi. Cele zece șabloane RO/EN au titlu, corp (obligatoriu variabila {standard}, cu datele operaționale calculate) și semnătură editabile, salvate separat pe limbă în D1. Alte variabile: {customer}, {order}, {items}, {seller}, {date}, {details}. Modificările afectează documentele generate ulterior, nu versiunile arhivate. Restaurează implicit șterge numai personalizarea selectată.
Modelele demonstrative sunt generate fără comenzi și nu se salvează în arhivă. Generarea manuală salvează o copie ne-fiscală independentă, cu referință opțională, date introduse manual și marcaj distinct; nu confirmă stări, plăți, verificări sau expediții. Arhiva unificată separă documentele de comandă și cele manuale; imprimare A4 pe alb, descărcare PDF rasterizat (diacritice păstrate) sau PDF nativ prin dialogul de imprimare. Șabloanele și arhiva manuală sunt incluse în backup. Nu sunt emise facturi, chitanțe, certificate digitale, AWB-uri sau comenzi. Test: node document-center-test.mjs.
