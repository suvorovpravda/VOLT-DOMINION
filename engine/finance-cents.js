/** Devis positifs, prix en centimes et taux de TVA en points de base.
 * Le régime applicable et le choix du taux restent à la charge de l'appelant. */
function quoteVatCents(net, rateBp){
 if(!Number.isSafeInteger(net)||net<0||!Number.isSafeInteger(rateBp)||rateBp<0||rateBp>10000){
  throw new RangeError("Devis : centimes et taux entiers attendus.");
 }
 // Les opérations intermédiaires sont exactes, même lorsque le produit excède 2^53.
 const tax=(BigInt(net)*BigInt(rateBp)+5000n)/10000n;
 const total=BigInt(net)+tax;
 if(total>BigInt(Number.MAX_SAFE_INTEGER))throw new RangeError("Devis : limite de précision dépassée.");
 return {net,tax:Number(tax),total:Number(total)};
}
