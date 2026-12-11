async function validateCampaignCopy(file){
 if(file?.format!=="volt-campaign-copy/v2"||file.encoding!=="utf-8"||
 !Number.isSafeInteger(file.revision)||file.revision<0||typeof file.gameJson!=="string"||
 !Number.isSafeInteger(file.bytes)||!(/^[a-f0-9]{64}$/).test(file.sha256??"")){
  throw Error("Format de copie inattendu.");
 }
 const bytes=new TextEncoder().encode(file.gameJson);
 if(bytes.byteLength!==file.bytes)throw Error("Copie tronquée ou longueur incohérente.");
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
 if(digest!==file.sha256)throw Error("L’empreinte de la sauvegarde ne correspond pas.");
 const state=JSON.parse(file.gameJson);
 if(!state||Array.isArray(state)||!Number.isSafeInteger(state.t)||state.t<0||
 !Number.isFinite(state.cash)||!Array.isArray(state.plants)||!state.mining||Array.isArray(state.mining)){
  throw Error("La copie ne contient pas les données d’une campagne.");
 }
 return state;
}
