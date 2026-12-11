const regionBook={
 aix:{name:"Aix-en-Provence",country:"France",bzn:"FR",geo:[5.45,43.53],exchange:30,style:"Équilibré · Soleil et mistral",zones:[["Pays d’Aix",30,.87,1.04,0,45,5.45,43.53],["Étang de Berre",49,1.22,.91,1600,70,5.17,43.46],["Vallée du Rhône",65,1.08,1.13,2400,90,4.81,44.14],["Littoral varois",77,.92,1.19,3200,105,5.93,43.12]]},
 lyon:{name:"Lyon",country:"France",bzn:"FR",geo:[4.84,45.76],exchange:34,style:"Demande élevée · Accès aux vallées",zones:[["Métropole de Lyon",41,1,1,0,52,4.84,45.76],["Plaine de l’Ain",53,1.13,.98,1780,76,5.31,45.95],["Vienne",62,.89,1.02,2480,95,4.87,45.52],["Nord-Isère",69,.93,1.03,2910,99,5.28,45.59]]},
 bordeaux:{name:"Bordeaux",country:"France",bzn:"FR",geo:[-.58,44.84],exchange:28,style:"Atlantique · Vent et façade solaire",zones:[["Métropole bordelaise",33,.92,1.03,0,48,-.58,44.84],["Médoc",43,1.24,.96,1450,68,-.87,45.21],["Bassin d’Arcachon",56,1.12,1.09,1990,82,-1.15,44.66],["Entre-deux-Mers",63,.85,1.06,2470,95,-.23,44.75]]},
 lille:{name:"Lille",country:"France",bzn:"FR",geo:[3.06,50.63],exchange:35,style:"Marché dense · Éolien du Nord",zones:[["Métropole lilloise",39,.94,.94,0,54,3.06,50.63],["Flandre intérieure",48,1.16,1,1510,72,2.74,50.72],["Bassin minier",62,1.03,.94,2460,89,2.83,50.43],["Valenciennois",70,1,.96,2950,98,3.52,50.35]]},
 strasbourg:{name:"Strasbourg",country:"France",bzn:"FR",geo:[7.75,48.58],exchange:33,style:"Couloir rhénan · Demande industrielle",zones:[["Eurométropole",36,.92,1.02,0,49,7.75,48.58],["Nord Alsace",45,1.09,.98,1650,71,7.79,48.82],["Plaine d’Alsace",58,.89,1.07,2270,87,7.47,48.27],["Porte des Vosges",68,1.17,.93,2820,97,7.36,48.59]]},
 bruxelles:{name:"Bruxelles",country:"Belgique",bzn:"BE",geo:[4.35,50.85],exchange:31,style:"Prix belges · Réseau urbain compact",zones:[["Bruxelles-Capitale",42,.95,1,0,53,4.35,50.85],["Brabant flamand",51,1.08,1.01,1780,75,4.67,50.9],["Brabant wallon",57,1.08,1.04,2290,84,4.39,50.69],["Malines",65,1.18,.97,2770,92,4.48,51.02]]},
 berlin:{name:"Berlin",country:"Allemagne",bzn:"DE-LU",geo:[13.4,52.52],exchange:38,style:"Marché DE–LU · Vent de plaine",zones:[["Berlin",46,.89,1,0,57,13.4,52.52],["Havelland",53,1.24,1.02,1840,77,12.91,52.55],["Barnim",63,1.14,.98,2550,91,13.63,52.83],["Dahme",72,1.02,1.05,3170,104,13.62,52.23]]},
 madrid:{name:"Madrid",country:"Espagne",bzn:"ES",geo:[-3.70,40.42],exchange:26,style:"Prix espagnols · Fort potentiel solaire",zones:[["Madrid",41,.9,1.06,0,54,-3.7,40.42],["Corredor del Henares",51,1.03,1.08,1700,76,-3.36,40.49],["Plaine de Tolède",61,1.09,1.13,2310,88,-4.02,39.86],["Sierra de Guadarrama",72,1.19,1.04,3030,104,-4.06,40.66]]}
};
for(const hub of Object.values(regionBook))hub.zones=hub.zones.map(([name,d,wind,sun,fee,line,lon,lat])=>({name,d,wind,sun,fee,line,geo:[lon,lat]}));
const difficultyBook={
 easy:{label:"Facile",desc:"Trésorerie de 58 M€, dont 22 M€ de prêt accordé.",cash:58000,debt:22000,limit:65000,tranche:10000,rate:.028},
 medium:{label:"Moyen",desc:"Trésorerie de 33 M€, dont 7 M€ de prêt accordé.",cash:33000,debt:7000,limit:30000,tranche:3500,rate:.042},
 realistic:{label:"Réaliste",desc:"18 M€ de fonds propres, aucun prêt ou subvention garanti.",cash:18000,debt:0,limit:0,tranche:0,rate:.057},
 legacy:{label:"Contrat historique",desc:"Conditions préexistantes conservées.",cash:48000,debt:0,limit:0,tranche:10000,rate:.042}
};
