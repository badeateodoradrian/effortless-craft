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
    ["Produse și prețuri","Modelele, opțiunile și prețurile în lei sunt afișate în catalog. Pentru SHIELD BESPOKE se solicită ofertă individuală, fără obligație de cumpărare. Imaginile de concept sunt orientative; caracteristicile și finisajele exacte vor fi confirmate înainte de cumpărare. Totalul final, inclusiv taxele aplicabile și eventualele costuri suplimentare, trebuie comunicat înainte de asumarea unei obligații de plată."],
    ["Comenzi și încheierea contractului","Clientul selectează produsul, cantitatea și punctul de ridicare și verifică datele și totalul. La activarea vânzărilor, comanda se va putea transmite numai printr-o acțiune explicită care indică obligația de plată. Confirmarea primirii comenzii nu constituie automat acceptarea ei. Contractul se încheie când vânzătorul confirmă acceptarea printr-un mesaj pe suport durabil; termenii aplicabili și informațiile obligatorii se comunică odată cu confirmarea. Clientul poate corecta datele înainte de transmitere."],
    ["Drepturile consumatorului","Consultați paginile <a href='#/ro/delivery'>Plată și livrare</a>, <a href='#/ro/returns'>Retur</a> și <a href='#/ro/warranty'>Garanția produselor</a>. Nicio prevedere nu limitează drepturile obligatorii ale consumatorilor. Se aplică legislația română și protecția imperativă aplicabilă consumatorului în statul de reședință, după caz."],
    ["Reclamații","Reclamațiile se adresează vânzătorului prin datele comerciale ce vor fi publicate. Consumatorii pot apela și la <a href='#/ro/anpc'>ANPC și SAL</a> sau la instanțele competente. Textele revizuite se aplică numai contractelor viitoare."]
  ],
  privacy:[
    ["Operatorul și aria de aplicare","Această politică privește magazinul SHIELD. Identitatea juridică a operatorului, sediul și contactul pentru exercitarea drepturilor vor fi completate înaintea colectării datelor prin comenzi reale."],
    ["Date și scopuri","În fluxul de comandă sunt prevăzute numele, emailul, telefonul, produsele, cantitățile, punctul de ridicare și datele aferente comenzii; la o cerere personalizată, detaliile furnizate de client. Datele sunt necesare pentru ofertare, contract, livrare, retururi și asistență (art. 6 alin. 1 lit. b GDPR) și pentru obligațiile legale, inclusiv fiscale (lit. c). Datele tehnice de acces, cum ar fi adresa IP și jurnalele de securitate, pot fi prelucrate pentru protejarea serviciului și prevenirea abuzurilor (lit. f, interes legitim). Nu sunt solicitate datele cardului în formularul magazinului."],
    ["Destinatari și transferuri","Infrastructura este găzduită prin Cloudflare. Harta de ridicare este furnizată de Packeta și se încarcă la cerere; interacțiunea cu harta poate implica date tehnice și locația aleasă. La efectuarea unei comenzi, furnizorii de transport primesc numai informațiile necesare expediției. Autoritățile și prestatorii de contabilitate pot primi date când legea sau executarea contractului o impun. Furnizorii și garanțiile aplicabile eventualelor transferuri în afara SEE vor fi documentate înaintea activării vânzărilor."],
    ["Păstrare și securitate","Datele de comandă vor fi păstrate cât este necesar executării contractului, gestionării reclamațiilor și respectării termenelor legale de evidență fiscală și de prescripție. Solicitările fără contract și jurnalele tehnice vor fi păstrate doar atât cât este necesar scopului; termenele operaționale trebuie stabilite înainte de activare. Accesul administrativ este restricționat. Nicio măsură tehnică nu garantează securitate absolută."],
    ["Stocare în browser","Coșul utilizează sessionStorage pentru cantități, pe durata sesiunii. Widgetul Packeta poate utiliza propriile tehnologii atunci când este deschis. Nu sunt implementate aici cookie-uri proprii pentru publicitate sau analiză de marketing. Politica Packeta este disponibilă pe <a href='https://www.packeta.com/' rel='noopener noreferrer'>site-ul furnizorului</a>."],
    ["Drepturile dumneavoastră","În condițiile GDPR, puteți solicita accesul, rectificarea, ștergerea, restricționarea, portabilitatea și vă puteți opune prelucrărilor bazate pe interes legitim. Dacă se utilizează consimțământul pentru un scop opțional, acesta poate fi retras oricând. Furnizarea datelor necesare comenzii este necesară pentru executarea contractului. Puteți depune o plângere la <a href='https://www.dataprotection.ro/' rel='noopener noreferrer'>ANSPDCP</a>. Nu sunt prevăzute decizii exclusiv automatizate cu efect juridic în fluxul actual."],
    ["Formularul de retur","Formularul imprimabil de pe site păstrează datele introduse doar în pagina deschisă și permite tipărirea sau salvarea locală ca PDF. În prezent nu transmite aceste date magazinului."]
  ],
  delivery:[
    ["Plată","Pentru modelele cu preț afișat, metoda prevăzută este plata ramburs la ridicare, conform modalităților acceptate la punctul selectat. Magazinul nu colectează date de card. Disponibilitatea rambursului în fiecare țară și orice condiții specifice se confirmă înainte de acceptarea comenzii."],
    ["Livrare prin Packeta","Livrarea la punctele de ridicare și lockerele eligibile din România și Europa, disponibile prin Packeta, este prevăzută fără taxă de transport pentru client. Clientul selectează un punct pe hartă; disponibilitatea depinde de rețea și de serviciile active pentru destinație. Expedierea este organizată manual de comerciant. Nu toate țările sau punctele oferă aceleași servicii."],
    ["Termen de livrare","Termenul concret este comunicat înainte de confirmarea comenzii; în lipsa unui termen convenit, produsele trebuie livrate fără întârziere nejustificată și în maximum 30 de zile de la încheierea contractului. În caz de imposibilitate, clientului i se comunică situația și drepturile legale aplicabile. Produsele la comandă au termene individuale."],
    ["Ridicare și probleme la transport","Respectați termenul de ridicare comunicat de rețeaua de livrare. În caz de colet deteriorat, incomplet sau neridicat, contactați comerciantul pentru soluționare. Riscul trece la consumator la intrarea în posesia fizică, în condițiile legii."]
  ],
  returns:[
    ["Dreptul de retragere","Consumatorul se poate retrage dintr-o achiziție la distanță, fără justificare, în 14 zile calendaristice de la intrarea în posesia fizică a produsului (sau a ultimului produs, dacă o comandă se livrează separat), sub rezerva excepțiilor legale. Termenul începe conform OUG nr. 34/2014."],
    ["Cum se face returul","Comunicați decizia de retragere înainte de expirarea termenului, printr-o declarație neechivocă. <a href='#/ro/form'>Formularul de retur</a> este un model opțional. După notificare, expediați produsul în cel mult 14 zile către adresa de retur comunicată de comerciant. Adresa și canalul de notificare vor fi afișate înainte de lansarea vânzărilor. Funcția de transmitere online va fi activată înainte de acceptarea comenzilor."],
    ["Costuri și starea produsului","Pentru retragerea fără defect, clientul suportă costul direct al returului. Puteți inspecta produsul pentru a stabili natura, caracteristicile și funcționarea sa; răspundeți doar pentru diminuarea valorii rezultată din manipulări ce depășesc această verificare, conform legii. Ambalajul original este recomandat dacă este disponibil, fără a condiționa dreptul legal de retragere. Pentru neconformitate se aplică <a href='#/ro/warranty'>garanția legală</a>."],
    ["Rambursare","Sumele primite, inclusiv costul livrării standard dacă a fost încasat, se rambursează fără întârziere nejustificată și în cel mult 14 zile de la notificare. Rambursarea poate fi amânată până la primirea bunului sau a dovezii expedierii, oricare intervine prima, exceptând cazul în care comerciantul se oferă să îl preia. Se utilizează același mijloc de plată, dacă nu conveniți expres altul fără costuri suplimentare (inclusiv, pentru ramburs, transfer bancar convenit)."],
    ["Produse personalizate","Produsele executate după specificațiile consumatorului sau personalizate în mod clar pot fi exceptate de la retragerea fără motiv potrivit art. 16 lit. c din OUG nr. 34/2014. Excepția se stabilește pentru produsul concret și se comunică înainte de cumpărare; simpla denumire BESPOKE nu exclude automat returul. Drepturile privind neconformitatea rămân aplicabile."]
  ],
  warranty:[
    ["Garanția legală de conformitate","Pentru bunurile noi, vânzătorul răspunde pentru neconformitățile existente la livrare și constatate în termen de doi ani de la livrare, potrivit OUG nr. 140/2021. O neconformitate constatată în primul an este prezumată a fi existat la livrare, în condițiile legii."],
    ["Soluționare","Consumatorul poate solicita repararea sau înlocuirea fără costuri, în condițiile legii. Remedierea se face într-un termen rezonabil, de maximum 15 zile calendaristice de la informarea vânzătorului, stabilit în scris de comun acord, fără inconvenient semnificativ. Dacă neconformitatea este constatată în cel mult 30 de zile de la livrare, consumatorul beneficiază de înlocuire, potrivit legii. În cazurile prevăzute de lege, consumatorul poate solicita reducerea prețului ori încetarea contractului."],
    ["Solicitarea garanției","Comunicați referința comenzii sau dovada achiziției, produsul și descrierea problemei. Fotografii relevante pot ajuta, dar nu sunt o condiție absolută pentru exercitarea drepturilor. Pentru o neconformitate acoperită, costurile necesare remedierii, inclusiv transportul, revin vânzătorului."],
    ["Întreținere și utilizare","Uzura normală, deteriorările accidentale ulterioare livrării sau utilizarea necorespunzătoare nu constituie în sine neconformități. Evaluarea se face individual, fără restrângerea drepturilor legale. Nu este declarată o garanție comercială extinsă suplimentară."]
  ],
  anpc:[
    ["Autoritatea Națională pentru Protecția Consumatorilor","Informații și îndrumări pentru consumatori: <a href='https://anpc.ro/'>anpc.ro</a>. Depunerea unei reclamații: <a href='https://eservicii.anpc.ro/Depune-Cerere?AppId=217&amp;serviciufilter-Category=Reclamatii+Consumatori&amp;serviciufilter-SubCategory=Reclamatii&amp;serviciupagesize=8'>eservicii.anpc.ro</a>."],
    ["Soluționarea alternativă a litigiilor (SAL)","Dacă problema nu se rezolvă direct cu vânzătorul, puteți analiza procedura de soluționare alternativă disponibilă la <a href='https://anpc.ro/sal/'>ANPC — SAL</a> și pe platforma <a href='https://reclamatiisal.anpc.ro/'>reclamatiisal.anpc.ro</a>. Aceste opțiuni nu înlătură dreptul de acces la instanță. Fosta platformă europeană SOL a fost desființată."]
  ]
};
const english = {
  terms:[
    ["Seller identity","EFFORTLESS CRAFT is the brand under which the SHIELD collection is presented. The trader's full legal name, legal form, tax and registration numbers, registered office, address and contact information will be published before sales are enabled."],
    ["Products and pricing","Models, options and prices in Romanian lei are shown in the catalogue. SHIELD BESPOKE requires an individual quote without an obligation to purchase. Concept renderings are illustrative; exact characteristics and finishes will be confirmed before purchase. The final total including applicable taxes and any additional costs must be disclosed before any payment obligation."],
    ["Orders and contract","Select the product, quantity and pickup point and check the details and total. When sales are enabled, placing an order will require an explicit action indicating an obligation to pay. Acknowledgement of an order does not automatically constitute acceptance. The contract is concluded when the seller confirms acceptance on a durable medium; the applicable terms and mandatory information will accompany confirmation. Details can be corrected before submission."],
    ["Consumer rights","See <a href='#/en/delivery'>Payment and delivery</a>, <a href='#/en/returns'>Returns</a> and <a href='#/en/warranty'>Product guarantee</a>. Nothing limits mandatory consumer rights. Romanian law applies subject to mandatory consumer protection in the consumer's country of residence, where applicable."],
    ["Complaints","Complaints may be addressed to the trader using the business contact details to be published. Consumers may also contact <a href='#/en/anpc'>ANPC and ADR</a> or the competent courts. Revised terms apply to future contracts only."]
  ],
  privacy:[
    ["Controller and scope","This policy concerns the SHIELD store. The controller's legal identity, address and contact for data protection requests will be completed before collecting real order data."],
    ["Data and purposes","The order flow provides for name, email, phone, products, quantities, pickup point and order details; bespoke requests include details provided by the customer. Data is needed for quotes, contract performance, delivery, returns and support (GDPR Article 6(1)(b)), and compliance with legal obligations including tax law (point (c)). Technical access data, such as IP addresses and security logs, may be processed to protect the service and prevent abuse (point (f), legitimate interest). The store's form does not request card details."],
    ["Recipients and transfers","Cloudflare provides hosting infrastructure. Packeta supplies the pickup map, loaded on request; using it may involve technical data and the chosen location. When an order is made, shipping providers receive the information required for delivery. Authorities and accounting service providers may receive data where required by law or contract performance. Providers and safeguards for any transfers outside the EEA will be documented before sales are enabled."],
    ["Retention and security","Order data will be retained as necessary for performance, complaint handling, statutory accounting requirements and limitation periods. Requests without a contract and technical logs will be retained only for as long as needed for their purposes; operational retention periods must be established before activation. Administrative access is restricted. No technical measure guarantees absolute security."],
    ["Browser storage","The shopping bag uses sessionStorage for quantities during the session. The Packeta widget may use its own technologies when opened. No first-party advertising or marketing analytics cookies are implemented here. Packeta's policy can be found on <a href='https://www.packeta.com/'>its website</a>."],
    ["Your rights","Subject to GDPR, you may request access, rectification, erasure, restriction and portability and object to processing based on legitimate interests. Where consent is used for an optional purpose, it may be withdrawn at any time. Data necessary for orders is required for contract performance. You may complain to <a href='https://www.dataprotection.ro/'>ANSPDCP</a>. The current flow does not provide for solely automated decisions with legal effect."],
    ["Return form","The printable form keeps entered details in the open page and allows printing or saving locally as PDF. It does not currently send this information to the store."]
  ],
  delivery:[
    ["Payment","For priced models the intended payment method is cash on delivery at collection, using methods accepted at the selected point. The store does not collect card details. Availability of payment on collection in each country and any specific conditions are confirmed before order acceptance."],
    ["Packeta delivery","Delivery to eligible pickup points and lockers in Romania and Europe available through Packeta is intended to be free of shipping charges for the customer. Select a point on the map; eligibility depends on the network and active services for the destination. Dispatch is arranged manually by the trader. Services vary between countries and points."],
    ["Delivery times","The specific lead time is communicated before order acceptance. Unless another period is agreed, goods must be delivered without undue delay and within 30 days of contract conclusion. If delivery becomes impossible, the customer will be informed of the situation and applicable rights. Made-to-order products have individual lead times."],
    ["Collection and transit issues","Follow the collection deadline communicated by the network. Contact the trader if a parcel is damaged, incomplete or uncollected. Risk passes to consumers upon physical possession subject to applicable law."]
  ],
  returns:[
    ["Right of withdrawal","Consumers may withdraw from a distance purchase without giving a reason within 14 calendar days of taking physical possession of the product (or the final product when an order is delivered separately), subject to statutory exceptions."],
    ["How to return","Notify your decision unambiguously before the deadline. The <a href='#/en/form'>return form</a> is optional. Send the product back within 14 days of notice to the return address provided by the trader. The return address and notification channel will be published before sales launch. Online submission will be enabled before orders are accepted."],
    ["Costs and condition","For a change-of-mind return, the direct return shipping cost is paid by the customer. You may inspect the product to establish its nature, characteristics and functioning; you are liable only for diminished value resulting from handling beyond such inspection, in accordance with law. Original packaging is recommended if available and does not determine the statutory right. For lack of conformity see the <a href='#/en/warranty'>legal guarantee</a>."],
    ["Refund","Amounts received, including any standard outbound delivery charge, will be refunded without undue delay and within 14 days of notice. A refund may be withheld until the goods or evidence of dispatch are received, whichever is earlier, unless the trader offers to collect the goods. The original payment method is used unless another method is expressly agreed at no extra cost (including agreed bank transfer for payment on collection)."],
    ["Personalised goods","Goods made to consumer specifications or clearly personalised may be exempt from change-of-mind withdrawal under Article 16(c) of Romanian Emergency Ordinance 34/2014. The exception depends on the actual product and must be disclosed before purchase; the BESPOKE name alone does not remove return rights. Rights relating to lack of conformity remain applicable."]
  ],
  warranty:[
    ["Statutory guarantee of conformity","For new goods, the seller is liable for lack of conformity existing at delivery and detected within two years of delivery under Romanian Emergency Ordinance 140/2021. Lack of conformity detected in the first year is presumed to have existed at delivery, subject to statutory conditions."],
    ["Remedies","Consumers may request repair or replacement free of charge under applicable law. Remedy must occur within a reasonable period of at most 15 calendar days from notifying the seller, agreed in writing, without significant inconvenience. Where lack of conformity is detected within 30 days of delivery, consumers benefit from replacement as provided by law. Price reduction or termination is available in statutory circumstances."],
    ["Making a claim","Provide an order reference or proof of purchase, the product and a description of the issue. Relevant photographs can assist but are not an absolute requirement for statutory rights. For covered lack of conformity, necessary remedy costs including transport are borne by the seller."],
    ["Care and use","Normal wear, accidental damage after delivery and improper use do not themselves constitute lack of conformity. Claims are assessed individually without restricting statutory rights. No additional extended commercial warranty is stated."]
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
  const page=Object.hasOwn(labels,requested)?requested:"terms";
  document.documentElement.lang=l;
  document.title=labels[page][i]+" — EFFORTLESS CRAFT";
  document.getElementById("legal-ro").href="#/ro/"+page;
  document.getElementById("legal-en").href="#/en/"+page;
  for(const id of ["legal-home","legal-back","legal-footer-home"])document.getElementById(id).href="/#/"+l+"/";
  document.getElementById("legal-back").textContent=en?"← Store":"← Magazin";
  document.getElementById("legal-navigation").innerHTML=Object.entries(labels).map(([k,v])=>`<a href="#/${l}/${k}"${k===page?' aria-current="page"':''}>${v[i]}</a>`).join("");
  const note=en?"The seller's business and contact details are being completed before sales are enabled.":"Datele juridice și de contact ale vânzătorului sunt în curs de completare, înainte de activarea vânzărilor.";
  const sections=page==="form"?returnForm(en):(en?english:content)[page].map(([h,p])=>`<h2>${h}</h2><p>${p}</p>`).join("");
  document.getElementById("legal-content").innerHTML=`<h1>${labels[page][i]}</h1>${page==="anpc"?"":'<p class="legal-note">'+note+'</p>'}${sections}`;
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
