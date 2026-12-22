# Calcul Mental 6ᵉ · 1.1.0

[Jouer en ligne](https://rachid598.github.io/APP1/) · [Essayer Le nombre mystère](https://rachid598.github.io/APP1/?op=mystery)

## Deux façons de s’entraîner

**Chrono** propose dix calculs d’addition, de soustraction, de multiplication, de division ou un mélange. Les quatre niveaux donnent respectivement 120, 90, 60 et 45 secondes de réflexion. Le chronomètre s’arrête pendant les corrections. Le jeu accepte les nombres entiers positifs ou nuls.

**Le nombre mystère** propose dix égalités à compléter sans chronomètre. Chaque opération apparaît au moins deux fois. Le nombre manquant peut être à gauche ou à droite du signe opératoire. Pour trouver le diviseur dans **48 ÷ ? = 8**, on calcule **48 ÷ 8 = 6**. On vérifie ensuite **48 ÷ 6 = 8**.

Le bilan signale les types de nombres à retravailler. **Reprendre mes erreurs** propose seulement les égalités ratées. Cette reprise ne change aucun record.

## Lire le bilan

| Indicateur | Calcul |
| --- | --- |
| Score de la série | Bonnes réponses sur le nombre de questions prévues |
| Précision | Bonnes réponses sur les réponses données |
| Sans réponse | Questions restantes à la fin du temps |
| Temps de calcul | Temps de réflexion des séries chronométrées, corrections exclues |
| Meilleure série | Plus grand nombre de bonnes réponses consécutives |

Une réponse juste et neuf questions sans réponse donnent **1/10**, soit 10 % de la série et 100 % de précision sur la seule réponse donnée.

## Anciens records

Sur le même navigateur et la même origine (protocole, domaine et port), l’application reprend automatiquement la clé de stockage local `calculMentalStats`. Le score et la série sont vérifiés séparément. Tout entier de 0 à 10 est conservé. Un ancien score de 11 est ignoré, sans enlever un autre record valide. Les records du nombre mystère restent séparés des anciens records chronométrés.

### Transférer ses records

Dans la version 1.1.0, ouvrir **Mes sauvegardes**, exporter le fichier JSON, puis l’importer dans le navigateur de destination. L’import conserve le meilleur record valide de chaque catégorie.

Si l’ancienne version était sur un autre domaine et ne propose pas encore d’export, ouvrir cette ancienne adresse dans le navigateur d’origine. Dans les outils de développement, trouver le stockage local du site, copier uniquement la valeur de `calculMentalStats` et la sauvegarder dans un fichier texte avec l’extension `.json`. Voici un exemple de l’ancien format.

```json
{
  "bestScore": 9,
  "bestStreak": 5
}
```

Ouvrir ensuite **Mes sauvegardes** sur le nouveau site et importer le fichier. Si le stockage est illisible ou inaccessible, le bilan reste disponible. Les records de la session peuvent être exportés avant la fermeture de l’onglet.

## Hors connexion et tests

Ouvrir le jeu une première fois en ligne et laisser le navigateur préparer le mode hors connexion. Les raccourcis Addition, Multiplication et Le nombre mystère ouvrent le choix du niveau correspondant.

Site statique sans compilation. Utiliser un serveur local ou HTTPS pour le mode hors connexion. Les tests de calcul, de reprise des records et de cache s’exécutent depuis la racine du dépôt avec Node.js 20 ou plus récent.

```sh
node --test tests/rules.test.cjs
```
