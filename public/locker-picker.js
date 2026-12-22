"use strict";
// The provider SDK is loaded only inside this sandboxed document, never in the checkout.
const channel = location.hash.slice(1);
const parentOrigin = new URL(location.href).origin;
let started = false, plugin;
function tell(type, result) {
  parent.postMessage({ channel, type, result }, parentOrigin);
}
window.addEventListener("message", (event) => {
  if (started || event.source !== parent || event.origin !== parentOrigin || event.data?.channel !== channel || event.data?.type !== "init") return;
  started = true;
  const { config, lang, city, county } = event.data;
  if (!config?.clientId || !config?.apiUsername) return tell("error");
  const sdk = document.createElement("script");
  sdk.src = "https://cdn.sameday.ro/locker-plugin/lockerpluginsdk.js";
  sdk.onerror = () => tell("error");
  sdk.onload = () => {
    try {
      window.LockerPlugin.init({ clientId: config.clientId, apiUsername: config.apiUsername, countryCode: "RO", langCode: lang === "en" ? "en" : "ro", ...(city ? {city} : {}), ...(county ? {county} : {}), theme: "light", filters: [{ showLockers: true }, { showPudos: false }] });
      plugin = window.LockerPlugin.getInstance();
      plugin.subscribe((result) => { tell("selected", result); plugin.close(); });
      if (typeof plugin.subscribeToPluginClosed === "function") plugin.subscribeToPluginClosed(() => tell("closed"));
      plugin.open();
      tell("opened");
    } catch { tell("error"); }
  };
  document.body.append(sdk);
});
tell("ready");
