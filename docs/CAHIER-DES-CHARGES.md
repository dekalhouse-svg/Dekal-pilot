# Cahier des charges — DEKAL PILOT

## 1. Mission
Construire un agent numérique autonome qui découvre et développe des activités numériques légales, réalise les tâches permises et augmente progressivement les revenus nets de son propriétaire.

## 2. Périmètre économique
Le moteur pourra explorer les prestations freelance, tests de sites et applications autorisés, micro-missions conformes, création et vente de produits numériques, logiciels et applications, affiliation, création de contenu, services récurrents, prospection commerciale transparente et nouvelles opportunités découvertes par l'agent.

Chaque opportunité est évaluée selon l'éligibilité géographique, les conditions d'utilisation, le paiement, le coût, le temps requis et le risque.

## 3. Autonomie et validations
Automatique dans les limites approuvées : recherche et classement, préparation de livrables et propositions, exécution de tâches expressément autorisées, suivi des résultats et optimisation.

Validation humaine obligatoire : identité, KYC, documents officiels, OTP, secrets personnels, contrats, engagements juridiques, changement de bénéficiaire, retraits ou transferts sensibles et dépenses dépassant les plafonds.

Aucun contournement de CAPTCHA, fausse identité, faux clic ou usurpation humaine.

## 4. Budget et réinvestissement
- Capital initial : 0 USD.
- Aucune dépense avant financement réel et autorisation budgétaire.
- Dépenses plafonnées par jour, mois et catégorie.
- Réinvestissement calculé uniquement sur les bénéfices réellement reçus et disponibles.
- Interrupteur d'arrêt des dépenses et arrêt d'urgence global.
- Le 24/7 dépendra du financement et des limites des services utilisés.

## 5. Registre financier
Chaque opération conserve plateforme, activité, devise, montant brut, frais, statut, date et preuve de réception. Statuts : estimé, soumis, en attente, approuvé, disponible, retrait demandé, reçu et vérifié, rejeté ou annulé.

Un montant n'est jamais déclaré reçu avant vérification. Le tableau de bord calcule revenus bruts, frais, dépenses, bénéfice net et budget de réinvestissement.

## 6. Architecture technique cible
Backend API avec authentification ; PostgreSQL ; file de tâches et workers ; planificateur ; fournisseur IA interchangeable configuré par secret ; recherche et intégrations autorisées ; automatisation navigateur limitée aux sites et actions approuvés ; tableau de bord, audit, alertes, supervision, sauvegardes et protection contre les doublons.

## 7. Sécurité
Secrets uniquement dans un gestionnaire de secrets ou variables d'environnement protégées. Aucun secret, jeton, PIN ou OTP dans Git. Chiffrement des données sensibles, permissions minimales, journalisation sans secrets et arrêt immédiat possible.

## 8. Tableau de bord
Consultation et contrôle des opportunités, tâches, comptes autorisés, finances, limites de dépenses, journaux, alertes, état des services, pause et arrêt d'urgence.

## 9. Phases
1. Socle, configuration et documentation.
2. API, base de données, authentification et audit.
3. Tableau de bord et registre financier.
4. Moteur d'opportunités et notation.
5. Exécution contrôlée et validations humaines.
6. Workers, planification, supervision et reprise.
7. Tests de sécurité, déploiement et activation progressive.

## 10. Critères de réussite
Démontrer avec des traces vérifiables les opportunités évaluées, actions exécutées, tâches acceptées, paiements reçus et coûts engagés. La rentabilité nette prime sur le volume d'activité.
