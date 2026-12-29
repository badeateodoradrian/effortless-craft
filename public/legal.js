"use strict";
const labels = {
  terms:["Termeni și condiții","Terms and conditions"],
  privacy:["Politica de confidențialitate","Privacy policy"],
  delivery:["Plată și livrare","Payment and delivery"],
  returns:["Retur","Returns"],
  warranty:["Garanția produselor","Product guarantee"],
  form:["Formular de retur","Return form"],
  anpc:["ANPC & SAL","Consumer protection & ADR"]
};
const content = {
  terms: [
    ["Identitatea vânzătorului","EFFORTLESS CRAFT este marca sub care este prezentată colecția SHIELD. Datele profesionistului (denumire legală, formă juridică, CUI, număr de înregistrare, sediu, adresă și date de contact) vor fi afișate complet înainte de activarea vânzărilor."],
    ["Colecția SHIELD","Portofelele SHIELD sunt creații de design propriu. Forma, textura, culoarea și configurația diferă în funcție de model. Fotografiile și randările prezintă produsul sau conceptul acestuia; specificațiile concrete și eventualele variații de finisaj se comunică înainte de comandă. O variație estetică nu este, prin ea însăși, un defect dacă produsul corespunde caracteristicilor convenite."],
    ["Prețuri și personalizare","Prețurile modelelor standard sunt afișate în lei. Totalul, cu taxele aplicabile și eventualele costuri adiționale, este comunicat înainte de comandă. Pentru SHIELD BESPOKE, stabilim împreună detaliile, prețul și termenul de realizare; solicitarea unei oferte nu obligă la cumpărare. Dacă produsul este personalizat după cerințele dumneavoastră, vă informăm înainte de acceptarea comenzii despre eventuala excepție de la dreptul de retragere."],
    ["Cum comandați","Alegeți modelul și cantitatea, introduceți datele de contact și selectați punctul Packeta. Verificați coșul și totalul înainte de trimitere. Comanda implică obligația de plată după acceptarea ei de către noi. Confirmarea primirii nu este acceptare; contractul se încheie când acceptăm comanda explicit, printr-o confirmare transmisă pe suport durabil împreună cu informațiile contractuale. Puteți corecta datele înainte de a trimite comanda."],
    ["Disponibilitate și drepturi de autor","Dacă un model nu este disponibil sau o personalizare nu poate fi realizată, vă comunicăm alternativele; orice schimbare a comenzii necesită acordul dumneavoastră. Designurile originale și materialele de prezentare sunt protejate conform legislației aplicabile."],
    ["Drepturile consumatorului","Consultați paginile <a href='#/ro/delivery'>Plată și livrare</a>, <a href='#/ro/returns'>Retur</a> și <a href='#/ro/warranty'>Garanția produselor</a>. Nicio prevedere nu limitează drepturile obligatorii ale consumatorilor. Se aplică legislația română și protecția imperativă aplicabilă consumatorului în statul de reședință, după caz."],
    ["Reclamații","Reclamațiile se adresează vânzătorului prin datele comerciale ce vor fi publicate. Consumatorii pot apela și la <a href='#/ro/anpc'>ANPC și SAL</a> sau la instanțele competente. Textele revizuite se aplică numai contractelor viitoare."]
  ],
  privacy:[
    ["Cine răspunde de datele dumneavoastră","Această politică privește magazinul SHIELD. Identitatea juridică a operatorului, sediul și contactul pentru exercitarea drepturilor vor fi completate înaintea colectării datelor prin comenzi reale."],
    ["Ce date folosim și de ce","Pentru comandă avem nevoie de nume, email, telefon, produsele alese, cantități, punctul de ridicare și informațiile aferente comenzii; pentru personalizări, detaliile furnizate de dumneavoastră. Datele sunt necesare pentru ofertare, contract, livrare, retururi și asistență (art. 6 alin. 1 lit. b GDPR) și pentru obligațiile legale, inclusiv fiscale (lit. c). Datele tehnice de acces, cum ar fi adresa IP și jurnalele de securitate, pot fi prelucrate pentru protejarea serviciului și prevenirea abuzurilor (lit. f, interes legitim). Nu sunt solicitate datele cardului în formularul magazinului."],
    ["Cu cine partajăm datele","Infrastructura este găzduită prin Cloudflare. Harta de ridicare este furnizată de Packeta și se încarcă la cerere; interacțiunea cu harta poate implica date tehnice și locația aleasă. La efectuarea unei comenzi, furnizorii de transport primesc numai informațiile necesare expediției. Autoritățile și prestatorii de contabilitate pot primi date când legea sau executarea contractului o impun. Furnizorii și garanțiile aplicabile eventualelor transferuri în afara SEE vor fi documentate înaintea activării vânzărilor."],
    ["Cât timp păstrăm datele","Datele de comandă vor fi păstrate cât este necesar executării contractului, gestionării reclamațiilor și respectării termenelor legale de evidență fiscală și de prescripție. Solicitările fără contract și jurnalele tehnice vor fi păstrate doar atât cât este necesar scopului; termenele operaționale trebuie stabilite înainte de activare. Accesul administrativ este restricționat. Nicio măsură tehnică nu garantează securitate absolută."],
    ["SHIELD Rewards","La solicitarea unei recompense se prelucrează numele, emailul, telefonul, limba, categoria aleasă și textul feedbackului (dacă este cazul), pentru a verifica eligibilitatea, a contacta solicitantul și a gestiona codul individual (art. 6 alin. 1 lit. b GDPR, demersuri la cererea persoanei). Datele nu sunt înscrise într-o listă de marketing. Solicitările sunt păstrate numai cât este necesar gestionării lor și eventualelor reclamații; codul expiră după 180 de zile de la aprobare."],
    ["Stocare în browser","Coșul utilizează sessionStorage pentru cantități, pe durata sesiunii. Widgetul Packeta poate utiliza propriile tehnologii atunci când este deschis. Nu sunt implementate aici cookie-uri proprii pentru publicitate sau analiză de marketing. Politica Packeta este disponibilă pe <a href='https://www.packeta.com/' rel='noopener noreferrer'>site-ul furnizorului</a>."],
    ["Drepturile dumneavoastră","În condițiile GDPR, puteți solicita accesul, rectificarea, ștergerea, restricționarea, portabilitatea și vă puteți opune prelucrărilor bazate pe interes legitim. Dacă se utilizează consimțământul pentru un scop opțional, acesta poate fi retras oricând. Furnizarea datelor necesare comenzii este necesară pentru executarea contractului. Puteți depune o plângere la <a href='https://www.dataprotection.ro/' rel='noopener noreferrer'>ANSPDCP</a>. Nu sunt prevăzute decizii exclusiv automatizate cu efect juridic în fluxul actual."],
    ["Formularul de retur","Formularul imprimabil de pe site păstrează datele introduse doar în pagina deschisă și permite tipărirea sau salvarea locală ca PDF. În prezent nu transmite aceste date magazinului."]
  ],
  delivery:[
    ["Plată ramburs","Achitați produsele la ridicarea coletului, prin modalitățile acceptate de punctul ales. Nu efectuăm plăți online prin formularul nostru. Verificăm dacă rambursul este disponibil pentru destinația selectată înainte să confirmăm comanda. Pentru BESPOKE, condițiile de plată sunt precizate în oferta individuală."],
    ["Livrare gratuită la locker sau punct de ridicare","Selectați pe hartă lockerul sau punctul Packeta preferat din rețelele disponibile în România și Europa. Transportul standard către punctul eligibil este gratuit. Vă confirmăm disponibilitatea înainte de expediere și vă comunicăm detaliile de ridicare."],
    ["Termen de livrare","Termenul concret este comunicat înainte de confirmarea comenzii; în lipsa unui termen convenit, produsele trebuie livrate fără întârziere nejustificată și în maximum 30 de zile de la încheierea contractului. În caz de imposibilitate, clientului i se comunică situația și drepturile legale aplicabile. Produsele la comandă au termene individuale."],
    ["Ridicare și probleme la transport","Respectați termenul de ridicare comunicat de rețeaua de livrare. În caz de colet deteriorat, incomplet sau neridicat, contactați comerciantul pentru soluționare. Riscul trece la consumator la intrarea în posesia fizică, în condițiile legii."]
  ],
  returns:[
    ["14 zile pentru a vă răzgândi","Dacă portofelul standard nu vi se potrivește, puteți solicita returul fără să justificați decizia în 14 zile calendaristice de la primire (de la primirea ultimului produs dacă livrările sunt separate). Se aplică excepțiile legale pentru produsele personalizate în mod clar."],
    ["Cum se face returul","Comunicați decizia de retragere înainte de expirarea termenului, printr-o declarație neechivocă. <a href='#/ro/form'>Formularul de retur</a> este un model opțional. După notificare, expediați produsul în cel mult 14 zile către adresa de retur comunicată de comerciant. Adresa și canalul de notificare vor fi afișate înainte de lansarea vânzărilor. Funcția de transmitere online va fi activată înainte de acceptarea comenzilor."],
    ["Cine achită returul","Dumneavoastră achitați transportul de retur dacă vă răzgândiți. Nu deducem costul livrării standard care a fost gratuită. Dacă ați primit un produs greșit sau un produs neconform, suportăm costurile necesare remedierii potrivit <a href='#/ro/warranty'>garanției legale</a>."],
    ["Pregătirea coletului","Vă rugăm să protejați portofelul în timpul transportului și să includeți accesoriile primite. Recomandăm folosirea ambalajului original, dacă îl aveți. Aveți dreptul să verificați produsul; dacă îl utilizați peste ceea ce este necesar pentru verificare, puteți răspunde pentru diminuarea reală și dovedită a valorii, conform legii. Verificăm starea produsului și, dacă este cazul, vă comunicăm justificarea deducerii. Nu aplicăm penalități fixe de retur."],
    ["Rambursare","Sumele primite, inclusiv costul livrării standard dacă a fost încasat, se rambursează fără întârziere nejustificată și în cel mult 14 zile de la notificare. Rambursarea poate fi amânată până la primirea bunului sau a dovezii expedierii, oricare intervine prima, exceptând cazul în care comerciantul se oferă să îl preia. Se utilizează același mijloc de plată, dacă nu conveniți expres altul fără costuri suplimentare (inclusiv, pentru ramburs, transfer bancar convenit)."],
    ["Produse personalizate","Produsele executate după specificațiile consumatorului sau personalizate în mod clar pot fi exceptate de la retragerea fără motiv potrivit art. 16 lit. c din OUG nr. 34/2014. Excepția se stabilește pentru produsul concret și se comunică înainte de cumpărare; simpla denumire BESPOKE nu exclude automat returul. Drepturile privind neconformitatea rămân aplicabile."]
  ],
  warranty:[
    ["Primele 30 de zile – înlocuirea produsului","Dacă observați o neconformitate în primele 30 de zile de la livrare, aveți dreptul la înlocuirea produsului, conform legii. Contactați-ne cât mai curând și precizați problema întâmpinată. Transportul necesar soluționării este suportat de noi. Acest interval nu limitează garanția legală."],
    ["Garanție legală de conformitate – 24 de luni","Pentru produsele noi, inclusiv cele realizate artizanal sau personalizate, răspundem pentru neconformitățile existente la livrare și constatate în următorii doi ani, conform art. 9 din OUG nr. 140/2021. În primul an, legea prezumă că neconformitatea exista la livrare, cu excepțiile prevăzute de lege."],
    ["Soluționare","Consumatorul poate solicita repararea sau înlocuirea fără costuri, în condițiile legii. Remedierea se face într-un termen rezonabil, de maximum 15 zile calendaristice de la informarea vânzătorului, stabilit în scris de comun acord, fără inconvenient semnificativ. În cazurile prevăzute de lege, consumatorul poate solicita reducerea prețului ori încetarea contractului."],
    ["Solicitarea garanției","Contactați-ne cu referința comenzii sau o altă dovadă a achiziției, modelul și descrierea problemei. Recomandăm fotografii ale zonei afectate și păstrarea produsului în starea în care a fost constatată problema. Produsul va fi evaluat pentru a identifica natura și cauza neconformității. Pentru o solicitare justificată, costurile necesare remedierii, inclusiv transportul, sunt suportate de noi. Vă comunicăm soluția conform legii."],
    ["Ce nu acoperă garanția","Urmele firești de utilizare, deteriorările provocate după livrare prin șocuri, tăieturi, suprasolicitare, expunere la temperaturi extreme, substanțe incompatibile, modificări sau intervenții necorespunzătoare nu sunt acoperite dacă acestea au cauzat problema. Variațiile estetice comunicate și acceptate în condițiile legii nu reprezintă, prin ele însele, neconformități. Evaluarea se face individual, cu respectarea sarcinii probei și a drepturilor legale. Nu acordăm o garanție comercială de durabilitate suplimentară."],
    ["Îngrijirea portofelului","Evitați forțarea compartimentelor, contactul cu obiecte ascuțite și expunerea la temperaturi extreme. Nu utilizați solvenți sau detergenți agresivi. Respectați instrucțiunile specifice modelului și materialului."]
  ],
  anpc:[
    ["Autoritatea Națională pentru Protecția Consumatorilor","Informații și îndrumări pentru consumatori: <a href='https://anpc.ro/'>anpc.ro</a>. Depunerea unei reclamații: <a href='https://eservicii.anpc.ro/Depune-Cerere?AppId=217&amp;serviciufilter-Category=Reclamatii+Consumatori&amp;serviciufilter-SubCategory=Reclamatii&amp;serviciupagesize=8'>eservicii.anpc.ro</a>."],
    ["Soluționarea alternativă a litigiilor (SAL)","Dacă problema nu se rezolvă direct cu vânzătorul, puteți analiza procedura de soluționare alternativă disponibilă la <a href='https://anpc.ro/sal/'>ANPC — SAL</a> și pe platforma <a href='https://reclamatiisal.anpc.ro/'>reclamatiisal.anpc.ro</a>. Aceste opțiuni nu înlătură dreptul de acces la instanță. Fosta platformă europeană SOL a fost desființată."]
  ]
};
const english = {
  terms:[
    ["Seller identity","EFFORTLESS CRAFT is the brand under which the SHIELD collection is presented. The trader's full legal name, legal form, tax and registration numbers, registered office, address and contact information will be published before sales are enabled."],
    ["The SHIELD collection","SHIELD wallets are original designs. Shape, texture, colour and configuration vary by model. Photographs and renderings show the product or its concept; specific characteristics and any finish variations will be communicated before purchase. An aesthetic variation is not in itself a defect if the product meets the agreed characteristics."],
    ["Pricing and personalisation","Standard models are priced in Romanian lei. The final total including applicable taxes and any additional costs is disclosed before ordering. For SHIELD BESPOKE we agree details, price and lead time with you; requesting a quote does not oblige you to buy. If a product is made to your specifications, we inform you before order acceptance of any applicable exception to the right of withdrawal."],
    ["How to order","Choose the model and quantity, enter your contact details and select a Packeta pickup point. Review your bag and total before submitting. An order entails an obligation to pay once accepted by us. Acknowledgement is not acceptance; the contract is concluded when we explicitly accept the order on a durable medium together with the contractual information. You can correct your details before submitting."],
    ["Availability and intellectual property","If a model is unavailable or a customisation cannot be produced, we will communicate the alternatives; changes to your order require your agreement. Original designs and presentation materials are protected under applicable law."],
    ["Consumer rights","See <a href='#/en/delivery'>Payment and delivery</a>, <a href='#/en/returns'>Returns</a> and <a href='#/en/warranty'>Product guarantee</a>. Nothing limits mandatory consumer rights. Romanian law applies subject to mandatory consumer protection in the consumer's country of residence, where applicable."],
    ["Complaints","Complaints may be addressed to the trader using the business contact details to be published. Consumers may also contact <a href='#/en/anpc'>ANPC and ADR</a> or the competent courts. Revised terms apply to future contracts only."]
  ],
  privacy:[
    ["Who is responsible for your data","This policy concerns the SHIELD store. The controller's legal identity, address and contact for data protection requests will be completed before collecting real order data."],
    ["What data we use and why","For orders we need your name, email, phone, selected products, quantities, pickup point and order details; for bespoke requests, the details you provide. Data is needed for quotes, contract performance, delivery, returns and support (GDPR Article 6(1)(b)), and compliance with legal obligations including tax law (point (c)). Technical access data, such as IP addresses and security logs, may be processed to protect the service and prevent abuse (point (f), legitimate interest). The store's form does not request card details."],
    ["Who we share data with","Cloudflare provides hosting infrastructure. Packeta supplies the pickup map, loaded on request; using it may involve technical data and the chosen location. When an order is made, shipping providers receive the information required for delivery. Authorities and accounting service providers may receive data where required by law or contract performance. Providers and safeguards for any transfers outside the EEA will be documented before sales are enabled."],
    ["How long we keep data","Order data will be retained as necessary for performance, complaint handling, statutory accounting requirements and limitation periods. Requests without a contract and technical logs will be retained only for as long as needed for their purposes; operational retention periods must be established before activation. Administrative access is restricted. No technical measure guarantees absolute security."],
    ["SHIELD Rewards","When a reward is requested, we process the name, email, phone, language, chosen category and feedback text (if applicable) to verify eligibility, contact the requester and manage the individual code (GDPR Article 6(1)(b), steps at the person’s request). Details are not added to a marketing list. Requests are retained only as long as needed for handling and any complaints; the code expires 180 days after approval."],
    ["Browser storage","The shopping bag uses sessionStorage for quantities during the session. The Packeta widget may use its own technologies when opened. No first-party advertising or marketing analytics cookies are implemented here. Packeta's policy can be found on <a href='https://www.packeta.com/'>its website</a>."],
    ["Your rights","Subject to GDPR, you may request access, rectification, erasure, restriction and portability and object to processing based on legitimate interests. Where consent is used for an optional purpose, it may be withdrawn at any time. Data necessary for orders is required for contract performance. You may complain to <a href='https://www.dataprotection.ro/'>ANSPDCP</a>. The current flow does not provide for solely automated decisions with legal effect."],
    ["Return form","The printable form keeps entered details in the open page and allows printing or saving locally as PDF. It does not currently send this information to the store."]
  ],
  delivery:[
    ["Pay on collection","Pay for your products when you collect your parcel using the payment methods accepted by the selected point. We do not process online payments through our form. We check availability of payment on collection for the selected destination before accepting your order. For BESPOKE, payment terms are specified in the individual quote."],
    ["Free delivery to a locker or pickup point","Select your preferred Packeta locker or pickup point on the map from the available networks in Romania and Europe. Standard delivery to an eligible point is free. We confirm availability before dispatch and provide collection details."],
    ["Delivery times","The specific lead time is communicated before order acceptance. Unless another period is agreed, goods must be delivered without undue delay and within 30 days of contract conclusion. If delivery becomes impossible, the customer will be informed of the situation and applicable rights. Made-to-order products have individual lead times."],
    ["Collection and transit issues","Follow the collection deadline communicated by the network. Contact the trader if a parcel is damaged, incomplete or uncollected. Risk passes to consumers upon physical possession subject to applicable law."]
  ],
  returns:[
    ["14 days to change your mind","If a standard wallet is not right for you, you may withdraw without giving a reason within 14 calendar days of receipt (from receipt of the final item if deliveries are separate). Statutory exceptions apply to clearly personalised products."],
    ["How to return","Notify your decision unambiguously before the deadline. The <a href='#/en/form'>return form</a> is optional. Send the product back within 14 days of notice to the return address provided by the trader. The return address and notification channel will be published before sales launch. Online submission will be enabled before orders are accepted."],
    ["Who pays for the return","You pay return shipping for a change-of-mind return. We do not deduct a standard delivery charge that was free. If you receive the wrong product or a non-conforming product, we cover necessary remedy costs under the <a href='#/en/warranty'>legal guarantee</a>."],
    ["Preparing your parcel","Please protect the wallet during transport and include the accessories received. Use the original packaging if available. You may inspect the product; use beyond what is necessary for inspection may result in liability for actual, demonstrated diminished value under applicable law. We inspect the product and, where applicable, explain the deduction. We do not charge fixed return penalties."],
    ["Refund","Amounts received, including any standard outbound delivery charge, will be refunded without undue delay and within 14 days of notice. A refund may be withheld until the goods or evidence of dispatch are received, whichever is earlier, unless the trader offers to collect the goods. The original payment method is used unless another method is expressly agreed at no extra cost (including agreed bank transfer for payment on collection)."],
    ["Personalised goods","Goods made to consumer specifications or clearly personalised may be exempt from change-of-mind withdrawal under Article 16(c) of Romanian Emergency Ordinance 34/2014. The exception depends on the actual product and must be disclosed before purchase; the BESPOKE name alone does not remove return rights. Rights relating to lack of conformity remain applicable."]
  ],
  warranty:[
    ["First 30 days – product replacement","If you discover a lack of conformity within 30 days of delivery, you are entitled to replacement under applicable law. Contact us as soon as possible and describe the issue. We bear the necessary transport costs. This period does not limit the statutory guarantee."],
    ["Statutory guarantee of conformity – 24 months","For new goods, including artisan-made and personalised products, we are liable for lack of conformity existing at delivery and detected within the following two years, under Article 9 of Romanian Emergency Ordinance 140/2021. In the first year, lack of conformity is presumed to have existed at delivery, subject to statutory exceptions."],
    ["Remedies","Consumers may request repair or replacement free of charge under applicable law. Remedy must occur within a reasonable period of at most 15 calendar days from notifying the seller, agreed in writing, without significant inconvenience. Price reduction or termination is available in statutory circumstances."],
    ["Making a claim","Contact us with an order reference or other proof of purchase, the model and a description of the issue. We recommend photographs of the affected area and keeping the product in the condition in which the issue was discovered. We assess the product to establish the nature and cause of the issue. For a justified claim, we bear necessary remedy costs including transport. We communicate the solution in accordance with applicable law."],
    ["What the guarantee does not cover","Normal signs of use, damage caused after delivery by impacts, cuts, overloading, extreme temperatures, incompatible substances, modifications or improper interventions is not covered where it caused the issue. Aesthetic variations communicated and accepted in accordance with applicable law are not in themselves a lack of conformity. We assess each case individually and respect the statutory burden of proof and consumer rights. We do not offer an additional commercial durability guarantee."],
    ["Caring for your wallet","Avoid forcing compartments, contact with sharp objects and exposure to extreme temperatures. Do not use solvents or harsh detergents. Follow instructions specific to the model and material."]
  ],
  anpc:[
    ["Romanian National Authority for Consumer Protection","Consumer information and guidance: <a href='https://anpc.ro/'>anpc.ro</a>. Complaints: <a href='https://eservicii.anpc.ro/Depune-Cerere?AppId=217&amp;serviciufilter-Category=Reclamatii+Consumatori&amp;serviciufilter-SubCategory=Reclamatii&amp;serviciupagesize=8'>eservicii.anpc.ro</a>."],
    ["Alternative dispute resolution (ADR/SAL)","If a problem cannot be resolved with the seller, consult <a href='https://anpc.ro/sal/'>ANPC — SAL</a> and <a href='https://reclamatiisal.anpc.ro/'>reclamatiisal.anpc.ro</a>. These options do not remove access to courts. The former European ODR platform has been discontinued."]
  ]
};
function returnForm(en) {
  const t=(ro,eng)=>en?eng:ro;
  const field=(label,kind="text",wide=false)=>'<label'+(wide?' class="wide"':'')+'>'+label+'<input type="'+kind+'" maxlength="200" autocomplete="off"></label>';
  return `<p>${t("Model de declarație de retragere, conform anexei la OUG nr. 34/2014. Completați doar dacă doriți retragerea din contract.","Model withdrawal declaration under the annex to Emergency Ordinance 34/2014. Complete only if you wish to withdraw from the contract.")}</p>
  <p>${t("Către: EFFORTLESS CRAFT — datele vânzătorului și adresa de retur vor fi completate înainte de activarea vânzărilor.","To: EFFORTLESS CRAFT — seller details and the return address will be completed before sales are enabled.")}</p>
  <p>${t("Vă informez prin prezenta că doresc să mă retrag din contractul privind vânzarea următoarelor produse.","I hereby notify you that I wish to withdraw from my contract for the sale of the following goods.")}</p>
  <div class="return-fields">
  ${field(t("Nume complet","Full name"),"text",true)}
  ${field(t("Adresa consumatorului","Consumer address"),"text",true)}
  ${field("Email","email")}
  ${field(t("Referința comenzii (dacă este disponibilă)","Order reference (if available)"))}
  <label class="wide">${t("Produse și cantități","Products and quantities")}<textarea maxlength="500"></textarea></label>
  ${field(t("Data comenzii","Order date"),"date")}
  ${field(t("Data primirii","Date received"),"date")}
  ${field(t("Data declarației","Declaration date"),"date")}
  ${field(t("Semnătura (doar pentru formular pe hârtie)","Signature (paper form only)"))}
  </div>
  <div class="print-fields" id="print-fields"></div><button type="button" class="legal-print" id="print-return">${t("Tipărește / Salvează PDF","Print / Save PDF")}</button>
  <p class="legal-return-note">${t("Formularul este destinat imprimării. Salvarea sau tipărirea nu notifică vânzătorul; transmiterea online va fi disponibilă înaintea activării vânzărilor. Nu introduceți date bancare.","This form is for printing. Saving or printing does not notify the seller; online submission will be available before sales are enabled. Do not enter bank details.")}</p>`;
}
function render(){
  const [,lang,requested]=location.hash.split("/");
  const en=lang==="en",l=en?"en":"ro",i=en?1:0;
  const page=requested==="notice"||Object.hasOwn(labels,requested)?requested:"terms";
  const title=page==="notice"?(en?"Legal guarantee":"Garanția legală"):labels[page][i];
  document.documentElement.lang=l;
  document.title=title+" — EFFORTLESS CRAFT";
  document.getElementById("legal-ro").href="#/ro/"+page;
  document.getElementById("legal-en").href="#/en/"+page;
  for(const id of ["legal-home","legal-back","legal-footer-home"])document.getElementById(id).href="/#/"+l+"/";
  document.getElementById("legal-back").textContent=en?"← Store":"← Magazin";
  document.getElementById("legal-navigation").innerHTML=Object.entries(labels).map(([k,v])=>`<a href="#/${l}/${k}"${k===(page==="notice"?"warranty":page)?' aria-current="page"':''}>${v[i]}</a>`).join("");
  const note=en?"The seller's business and contact details are being completed before sales are enabled.":"Datele juridice și de contact ale vânzătorului sunt în curs de completare, înainte de activarea vânzărilor.";
  const notice=page==="notice"?`<p><a href="#/${l}/warranty">${en?"← Product guarantee policy":"← Condițiile de garanție"}</a></p><a class="guarantee-notice" href="/brand/guarantee-${l}.webp" target="_blank" rel="noopener"><img src="/brand/guarantee-${l}.webp" width="1075" height="1521" alt="${en?"Legal guarantee: minimum two years.":"Garanția legală: minimum doi ani."}"></a><p><a href="${en?"https://europa.eu/youreurope/guarantees":"https://europa.eu/youreurope/garanții"}">${en?"Consumer guarantee rights in the EU":"Drepturile consumatorilor privind garanția în UE"}</a></p>`:"";
  const policyLink=page==="warranty"?`<p class="guarantee-policy-link"><a href="#/${l}/notice">${en?"Your legal guarantee rights":"Drepturile privind garanția legală"}</a></p>`:"";
  const sections=page==="notice"?notice:page==="form"?returnForm(en):(en?english:content)[page].map(([h,p])=>`<h2>${h}</h2><p>${p}</p>`).join("")+policyLink;
  document.getElementById("legal-content").innerHTML=`<h1>${title}</h1>${page==="anpc"||page==="notice"?"":'<p class="legal-note">'+note+'</p>'}${sections}`;
  if(page==="form")document.getElementById("print-return").addEventListener("click",()=>{
    const target=document.getElementById("print-fields");
    target.replaceChildren(...Array.from(document.querySelectorAll(".return-fields label"),label=>{
      const row=document.createElement("p");
      const value=label.querySelector("input,textarea").value;
      row.textContent=label.firstChild.textContent+": "+(value||"________________________________");
      return row;
    }));
    window.print();
  });
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",render);
render();
