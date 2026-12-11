# Atelier ASIC : actualisation et gestes

Candidat revalidé sur la base web 704b046. Aucun changement de moteur, de tarifs, de devis ni de sauvegarde.
Le rendu passif s'efface le temps d'un clic ou d'une activation clavier sur l'atelier ASIC.
Les valeurs continuent à être reçues. Le rendu reprend au prochain relevé ; une navigation
explicite n'est pas retardée. Après un rendu passif, le focus suit uniquement une commande
identifiable sans ambiguïté et encore active. Un devis reste soumis aux règles serveur existantes.

## Recette
- `node scripts/smoke-asic-refresh.cjs` : rafraîchissement entre appui et clic, Espace,
  relâchement, annulation, perte de focus, Entrée répétée et navigation explicite.
- `python3 scripts/recipe-asic-refresh.py` : Chromium sur banc local jetable, 1 440 et
  1 024 pixels. Sélection d'un arrivage, vérification que le bon arrivage ouvre son
  configurateur, retour, menu technique au clavier, conservation du focus,
  reprise du relevé et absence d'ordre métier. Ne pas utiliser sur une partie réelle.
- Ne pas assimiler cette recette à une preuve d'idempotence des achats ASIC en cas de
  réponse perdue : la protection durable des commandes payantes reste un chantier distinct.
