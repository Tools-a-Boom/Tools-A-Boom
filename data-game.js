/* ================= DONNÉES (à mettre à jour ici) ================= */
const APP_VER='0.30.3-1';   // identifiant de version du SITE (indépendant de la version du jeu) : à incrémenter à chaque mise à jour pour réafficher une fois les Notes de mise à jour
// Chars : [Crédits, Crédits d'amél.] pour passer au niveau 2, 3 ... 20
const LEVEL_COSTS=[[100,45],[225,110],[405,195],[640,310],[930,450],[1280,615],[1680,810],[2140,1130],[2655,1280],[3225,1555],[3860,1860],[4545,2190],[5290,2550],[6095,2935],[6955,3350],[7880,3795],[8855,4265],[9895,4765],[10995,5295]];
// Modules : [niveau requis, coût en Crédits]
const MODS=[[5,5000],[9,10500],[13,8400],[17,10500],[20,14000]];
// Industriels et classes des chars (codes utilisés dans CHARS) ; couleur = pastille des filtres
const INDUSTRIES={a:'ARES',b:'BASALTIC',i:'IMPACT',u:'UNION'};
const CLASSES={r:['Rare','#4aa3ff'],e:['Épique','#b66cff'],l:['Légendaire','#ffc233']};
// Chars du jeu (« boutique » masquée, à glisser dans le Hangar) : [nom d'origine = nom du fichier assets/<nom>.webp, traduction FR ou '', industriel, classe, (facultatif) identifiant du lien Wiki si différent du nom en minuscules]
const CHARS=[['Dauntless','Intrépide','u','e'],['Atlas','','a','l'],['Blaze','Brasier','b','l'],['Vulcan','Vulcain','b','l'],['Unstoppable','Imparable','u','l'],['SWRD-11','ÉPÉE-11','i','l'],['STLETT-0','','i','e'],['RAZR-9','','i','e'],['Powerhouse','Surpuissant','u','l'],['Phobos','','a','e'],['Permafrost','Pergélisol','b','r'],['Obsidian','Obsidienne','b','e'],['MSTR-102','','i','e'],['Mjolnir','','a','l'],['Mars','','a','l'],['Kratos','','a','e'],['Inevitable','Inéluctable','u','r'],['Hurricane','Ouragan','u','e'],['HTCHT-12','HATCH-12','i','r'],['Heracles','Héraclès','a','r'],['HAMR-7','MART-7','i','l'],['Earthshaker','Fracasseur','u','e'],['Destroyer','Destructeur','u','e'],['Chromite','','b','e'],['Adamant','Adamantin','b','l']];
// Liens Wiki des chars : https://boomarsenal.io[préfixe de langue]/tank/<identifiant>. Identifiant = nom d'origine en minuscules (ou 5e valeur de la ligne CHARS). Langue absente de WIKI_LANG = lien anglais ; pour ajouter une langue, ex. de:'/de'.
const WIKI_LANG={fr:'/fr'};
const wikiUrl=(x,lang)=>`https://boomarsenal.io${WIKI_LANG[lang]||''}/tank/${x[4]||x[0].toLowerCase()}`;
// Image par défaut des chars créés sans image (fichier à placer dans assets/)
const DEFAULT_CHAR_IMG='assets/icontankdefault.webp';
// Opérateurs : prix en Hypercrédits (0 = débloquée par défaut)
const OPS={mia:{n:'Mia',price:0},hank:{n:'Hank',price:299},serra:{n:'Serra',price:299}};
// Matchs requis pour passer du niveau N au niveau N+1 (index 0 = niveau 1 → 2)
const OP_MATCHES=[3,3,3,4,4,4,4,4,4,6,8,9,9,10,10,10,10,10,10,25,32,35,37,39,41,41,42,43,45];
// Récompenses automatiques à l'obtention du niveau N (index 0 = niveau 1) : [Crédits, Crédits d'amél.]
const OP_REWARDS=[[800,0],[0,500],[800,0],[0,500],[800,0],[0,500],[800,0],[0,500],[800,0],[0,1000],[1500,0],[0,1000],[1500,0],[0,1000],[1500,0],[0,1000],[1500,0],[0,1000],[1500,0],[0,0],[0,2000],[3000,0],[0,0],[0,2000],[0,0],[3500,0],[0,0],[0,2000],[0,0],[4000,0]];
// Aptitudes : [niveau requis, coût en Crédits]
const OP_SKILLS=[[8,8000],[16,9000],[24,10500],[30,12500]];
// Battle Pass : récompenses par palier [palier, Crédits, Crédits d'amél., Hypercrédits, ×2 si VIP (1 = oui, 0 = non)]
const BP_MAX=50;
const BP_REWARDS=[[1,0,1000,0,1],[4,4000,0,0,1],[6,0,1000,0,1],[9,4000,0,0,1],[10,0,0,10,1],[13,4000,0,0,1],[14,0,1000,0,1],[16,0,1000,0,1],[18,4000,0,0,1],[20,0,0,10,1],[21,0,1000,0,1],[23,4000,0,0,1],[25,0,2500,0,0],[27,0,1000,0,1],[30,0,0,10,1],[31,0,1000,0,1],[33,4000,0,0,1],[36,0,1000,0,1],[37,4000,0,0,1],[39,4000,0,0,1],[42,4000,0,0,1],[43,0,1000,0,1],[45,0,0,20,1],[46,0,1000,0,1],[48,4000,0,0,1]];
const DAILY_CAP=2000; // Plafond de farm : Crédits de combat gagnés par jour
const CR_PER_FIGHT=180; // Crédits moyens gagnés par combat normal (indicatif)
// Simulateur : combats par jour et minutes par match
const SIM={act:5,min:3.5,extra:1}; // Valeurs par défaut : combats/jour, durée d'un match (min, fixe : 3 min 30). « extra » = temps hors combat par match (matchmaking, transitions) : utilisé dans les calculs, non paramétrable.
// Réinitialisation du Battle Pass : 1er jeudi du mois à 9h (heure serveur, UTC+0), rectifiable dans Paramètres.
// Bonus à l'activation du Battle Pass VIP niv2 : [Crédits, Crédits d'amél., Hypercrédits]
const BP_V2=[20000,10000,50];
// XP requise pour passer du palier N au palier N+1 (index 1 = palier 1→2 ... index 49 = palier 49→50)
const BP_XP_REQ=[25,50,200,225,250,275,325,375,425,500,600,750,...Array(38).fill(950)];
// Missions quotidiennes (reset chaque jour, non cumulables) : 3 missions de 275 XP réparties sur 5 matchs max (165 XP/match)
const BP_DAILY_MISSION_XP=275,BP_DAILY_MISSION_COUNT=3,BP_DAILY_MISSION_MATCHES=5;
// Missions de saison (ajoutées chaque jour, cumulables) : F2P 2×600 XP, VIP (niv.1 ou 2) 3×600 XP ; consommées à 120 (F2P) ou 180 (VIP) XP/match
const BP_SEASON_MISSION_XP=600,BP_SEASON_MISSION_COUNT_F2P=2,BP_SEASON_MISSION_COUNT_VIP=3;
const BP_SEASON_RATE_F2P=120,BP_SEASON_RATE_VIP=180;
// Bonus de vitesse d'XP de Battle Pass quand le VIP niv.2 est actif
const BP_VIP2_BONUS=1.2;
/* ================= FIN DES DONNÉES ================= */
