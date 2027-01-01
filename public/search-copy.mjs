const copy={
 ro:{
 home:["Portofele SHIELD | Effortless Craft","Descoperă colecția de portofele SHIELD. Compară construcțiile FLEX și RIGID, finisajele și modelele cu protecție RFID sau NFC pentru cartea de vizită digitală."],
 air:["SHIELD AIR – Portofel FLEX sau RIGID","Alege construcția FLEX de 1 mm sau RIGID de 1,5 mm. Combină finisajul CARBON, ORIGINAL sau GRANITE cu capse STEEL, NICKEL sau BRONZE."],
 core:["SHIELD CORE – Portofel cu finisaj la alegere","Compară finisajele CARBON, ORIGINAL și GRANITE pe portofelul SHIELD CORE. Alege grosimea construcției și nuanța capselor."],
 pro:["SHIELD PRO – Portofel cu protecție RFID sau NFC","Alege protecția RFID pentru carduri sau un tag NFC pentru cartea ta de vizită digitală. SHIELD PRO are construcție RIGID de 1,5 mm."],
 signature:["SHIELD SIGNATURE – Portofel personalizat","Personalizează până la două detalii, de la culoare și model la semnătură sau logo. Alege separat între protecția RFID și un tag NFC."],
 bespoke:["SHIELD BESPOKE – Portofel creat la comandă","Stabilește împreună cu atelierul configurația, finisajul și detaliile portofelului tău. Prețul și termenul se stabilesc prin ofertă individuală."]
 },
 en:{
 home:["SHIELD wallets | Effortless Craft","Explore the SHIELD wallet collection. Compare FLEX and RIGID construction, finishes and models with RFID protection or an NFC digital business card."],
 air:["SHIELD AIR – FLEX or RIGID wallet","Choose 1 mm FLEX or 1.5 mm RIGID construction. Pair a CARBON, ORIGINAL or GRANITE finish with STEEL, NICKEL or BRONZE snaps."],
 core:["SHIELD CORE – Wallet with a choice of finishes","Compare CARBON, ORIGINAL and GRANITE finishes on the SHIELD CORE wallet. Choose the thickness and snap finish for your configuration."],
 pro:["SHIELD PRO – RFID protection or NFC wallet","Choose RFID protection for your cards or an NFC tag for your digital business card. SHIELD PRO features 1.5 mm RIGID construction."],
 signature:["SHIELD SIGNATURE – Personalised wallet","Personalise up to two details, from colour and pattern to a signature or logo. Choose between RFID protection and an NFC tag."],
 bespoke:["SHIELD BESPOKE – Custom wallet","Work with the studio to define the configuration, finish and details of your wallet. Price and lead time are agreed in an individual quote."]
 }
};
export function pageCopy(lang,id,product){
 const [title,description]=copy[lang][id||"home"];
 return {title:id?title+" | Effortless Craft":title,description:product?.specs?.[lang==="en"?"descriptionEn":"descriptionRo"]?.trim()||description};
}
export function storePath(lang,page=""){
 const home=lang==="en"?"/en/":"/";
 if(!page)return home;
 return Object.hasOwn(copy[lang],page)&&page!=="home"?"/"+lang+"/"+page:home+"#"+page;
}
