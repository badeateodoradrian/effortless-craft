# EFFORTLESS CRAFT STUDIO
- Open /admin/ and sign in once. All tools are available in EFFORTLESS CRAFT STUDIO. The old /admin/studio URL redirects here.
- Atelier: select a stage, record cost for the entire order, lot and QC; save to create private tracking/approval links. A new design proposal or image resets approval. Send links manually. Quality photos are admin-only.
- Material stock and recipes are maintained manually; recipe cost uses unit price × quantity. No automatic raw-material consumption is assumed.
- Passports: register a unique serial and link to an order. Registry verification exposes only serial, model and issue date. The QR is generated locally. A QR is not counterfeit-proof.
- NFC: inactive by default. Share the public profile link, write it to the NFC tag with a compatible NFC writer, and give the private edit link only to its holder. Administrative locking disables both viewing and editing; rotate the edit link on compromise.
- Products & stock: stock and delivery mode per model/construction/finish/hardware configuration. Made-to-order/preorder configurations allow zero stock; in-stock requires available inventory. Technology options share the same inventory configuration.
- Video: enter an authorized direct HTTPS MP4 URL (no video hosting is provided). Uploaded photos are managed in the same multimedia section.
- Sales: Cloudflare ORDERS_ENABLED=false is the overriding guard; Studio cannot turn it on. The Studio pause is an additional gate. Do not collect customer orders until the actual seller information and operational requirements are complete.
- Withdrawals: a private order tracking link offers a notice and downloadable timestamped receipt. Processing is manual. This is not a guarantee of legal compliance or a replacement for required confirmations and commercial review.
- Documents: printable informational templates, not tax invoices or independent certificates. Fill seller details before use.
- Backup: download from Studio > Date & backup. The JSON is sensitive and includes customer data and access links; store encrypted and never share publicly. Export is paginated, not a transactional point-in-time snapshot. For a database-only offline verification:
  `node studio-restore.mjs backup.json`
  To reconstruct into a **new local** SQLite file:
  `node studio-restore.mjs backup.json new-shield.sqlite`
  Requires Node.js 24+. Existing files are never overwritten. Cloudflare production recovery must be performed separately, after verifying the backup. Authentication credentials are intentionally excluded.
- Run Node 24+ tests: `node test.mjs && node admin-test.mjs && node commerce-test.mjs && node rewards-test.mjs && node studio-test.mjs`.
