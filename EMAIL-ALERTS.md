# Cloudflare Email – notificări administrative
Integrarea este dezactivată implicit până la configurarea infrastructurii Cloudflare.
1. Onboard un domeniu expeditor în Email Sending, pe contul Cloudflare al proiectului. Nu este necesar Workers Paid pentru destinatari verificați.
2. Verifică adresa destinatară în Email Service → Destination addresses.
3. Adaugă binding-ul send_email numit ADMIN_EMAIL cu destination_address limitat strict la destinatarul verificat. La publicarea prin Wrangler, păstrează binding-ul în fișierul de configurare (nu se include aici înainte de verificarea domeniului și a destinatarului).
4. Setează ADMIN_EMAIL_FROM și ADMIN_EMAIL_TO ca variabile/secrete server-side. Expeditorul trebuie să aparțină domeniului onboardat; destinatarul trebuie să coincidă cu allowlist-ul. Nu adăuga date personale în codul public.
5. În admin → Notificări e-mail, trimite test și verifică primirea. Acceptarea de Cloudflare nu confirmă livrarea în inbox.
Event hooks send only after successful creation in D1. No historical records replay, no automatic retries or false delivery claims. A failure is logged without customer data and never blocks the business transaction. No personal or medical content is sent. WhatsApp remains click-to-chat/manual.
