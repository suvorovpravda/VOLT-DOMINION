/* Original scale dioramas: model units are illustrative, not site survey data. */
const voltModels=(()=>{
 const catalog={
  solar:{name:"Parc photovoltaïque",parts:["Tables photovoltaïques inclinées","Onduleurs et transformateur","Piste de maintenance"]},
  wind:{name:"Parc éolien",parts:["Turbines à trois pales","Plateformes de grutage","Poste collecteur"]},
  gas:{name:"Centrale à gaz",parts:["Hall turbines","Cheminées et récupération thermique","Conduite et poste électrique"]},
  oil:{name:"Centrale au fioul",parts:["Réservoirs en cuvette","Hall de génération","Cheminée et réseau combustible"]},
  hydro:{name:"Barrage hydroélectrique",parts:["Retenue et aval","Vannes de décharge","Bâtiment turbines"]},
  nuclear:{name:"Centrale nucléaire",parts:["Enceinte de confinement","Hall turbines","Tours aéroréfrigérantes"]},
  battery:{name:"Stockage par batteries",parts:["Conteneurs de batteries","Ventilation et accès service","Conversion et transformateur"]},
  heat:{name:"Récupération de chaleur",parts:["Hall d’échange","Tuyaux aller et retour","Sous-station de livraison"]},
  hydrogen:{name:"Électrolyse et stockage H₂",parts:["Modules d’électrolyse","Stockage sous pression","Compression et collecteurs"]},
  grid:{name:"Interconnexion électrique",parts:["Pylônes à treillis","Jeux de barres et isolateurs","Transformateurs de puissance"]},
  mining:{name:"Centre de calcul et minage",parts:["Halles de calcul","Refroidisseurs de toiture","Entrée électrique et transformateur"]},
  depot:{name:"Dépôt de combustibles",parts:["Réservoirs en cuvettes","Collecteur de transfert","Aire de chargement"]}
 };
 const mat=(hex,r=.85)=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255).concat(r);
 const stone=mat("afaaa0"), asphalt=mat("414951"), white=mat("e0e4df",.56), dark=mat("25313a"), steel=mat("819aa4",.34), silver=mat("adbdc1",.28), light=mat("dcc47c"), hazard=mat("d88c46"), roof=mat("64727c",.56), blue=mat("1b3f60",.24), copper=mat("a55d41",.4), water=mat("35757d",.19), glass=mat("3e6a81",.24), grass=mat("63735e");
 const sub=(a,b)=>a.map((v,i)=>v-b[i]), cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a], norm=(v)=>{const h=Math.hypot(...v)||1;return v.map(x=>x/h);};
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function mesh(kind,{diorama=true}={}){
  if(!Object.hasOwn(catalog,kind))return null;
  const out=[];
  function tri(a,b,c,m,n){n??=norm(cross(sub(b,a),sub(c,a)));if(!n.some(Boolean))return;out.push(...a,...n,...m,...b,...n,...m,...c,...n,...m);}
  function q(a,b,c,d,m,n){tri(a,b,c,m,n);tri(a,c,d,m,n);}
  function cub(x,y,z,w,h,d,m,rx=0){
   const pts=[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]].map(([i,j,k])=>[x+i*w/2,y+(j*h*Math.cos(rx)-k*d*Math.sin(rx))/2,z+(j*h*Math.sin(rx)+k*d*Math.cos(rx))/2]);
   for(const [a,b,c,d] of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])q(pts[a],pts[b],pts[c],pts[d],m);
  }
  function tube(a,b,r,s,m,n=20,cap=true){
   const axis=norm(sub(b,a)), u=norm(cross(Math.abs(axis[1])>.93?[0,0,1]:[0,1,0],axis)), v=cross(axis,u);
   const point=(p,rad,i)=>p.map((k,h)=>k+rad*(u[h]*Math.cos(i*2*Math.PI/n)+v[h]*Math.sin(i*2*Math.PI/n)));
   for(let i=0;i<n;i++){const a0=point(a,r,i),a1=point(a,r,i+1),b0=point(b,s,i),b1=point(b,s,i+1);q(a0,a1,b1,b0,m);if(cap){if(r)tri(a1,a0,a,m);if(s)tri(b0,b1,b,m);}}
  }
  const cyl=(x,z,y0,y1,r,s,m,n=20,cap=true)=>tube([x,y0,z],[x,y1,z],r,s,m,n,cap);
  const beam=(a,b,r,m)=>tube(a,b,r,r,m,6,false);
  function hall(x,z,w,d,h,m=white){
   cub(x,.13+h/2,z,w,h,d,m);cub(x,.19+h,z,w+.13,.15,d+.13,roof);
   for(let i=0;i<w-.35;i+=.44){
    cub(x-w/2+.23+i,h*.62+.14,z+d/2+.009,.22,.14,.024,glass);
    cub(x-w/2+.17+i,h*.38+.14,z-d/2-.01,.045,h*.7,.035,steel);
   }
   cub(x+w*.22,h*.24+.14,z+d/2+.018,w*.22,h*.49,.03,dark);
   cub(x+w*.22,.18,z+d/2+.17,w*.28,.06,.34,stone);
   for(let i=0;i<4;i++)cub(x-w*.35+i*w*.14,.30,z+d/2+.03,.13,.12,.05,steel);
  }
  function stack(x,z,h){
   cyl(x,z,.1,.24,.35,.35,stone);cyl(x,z,.24,h,.21,.152,steel);
   for(let i=1;i<=2;i++)cyl(x,z,h-i*.19,h-i*.19+.085,.17,.17,white);
   cyl(x,z,h,h+.075,.18,.18,dark);
  }
  function tank(x,z,r,h,m){
   cyl(x,z,.13,.22,r+.15,r+.15,stone);cyl(x,z,.22,h,r,r,m,32);cyl(x,z,h,h+.20,r,.15,m,32);
   for(const y of [.38,h-.13])cyl(x,z,y,y+.035,r+.015,r+.015,silver,32,false);
   cyl(x,z,h+.16,h+.27,.12,.12,dark);beam([x+r*.87,.25,z+r*.55],[x+r*.87,h,z+r*.55],.032,hazard);
  }
  function yard(x,z){
   cub(x,.134,z,2.2,.09,1.85,stone);
   for(const d of [-.53,.53]){
    cub(x+d,.43,z,.59,.52,.75,steel);cub(x+d,.68,z,.65,.085,.82,roof);
    for(let k=0;k<5;k++)cub(x+d-.30+k*.15,.43,z+.40,.065,.36,.12,silver);
    for(const a of [-.18,0,.18]){cyl(x+d+a,z-.15,.69,.95,.041,.037,dark,10);cyl(x+d+a,z-.15,.92,1.0,.037,.047,white,10);}
   }
  }
  function fence(x,z,w,d){
   for(let side=0;side<4;side++){
    const ends=[[[-w,-d],[w,-d]],[[w,-d],[w,d]],[[w,d],[-w,d]],[[-w,d],[-w,-d]]][side];
    for(let j=0;j<2;j++)beam([x+ends[0][0],.24+j*.21,z+ends[0][1]],[x+ends[1][0],.24+j*.21,z+ends[1][1]],.014,silver);
    for(let j=0;j<10;j++){const t=j/10,c=mix(...ends,t);cub(x+c[0],.30,z+c[1],.033,.42,.033,steel);}
   }
  }
  function tower(x,z,h){
   const foot=[[-.61,-.61],[.61,-.61],[.61,.61],[-.61,.61]], node=(i,t)=>[x+foot[i][0]*(1-t*.85),.06+h*t,z+foot[i][1]*(1-t*.85)];
   for(let i=0;i<4;i++){
    beam(node(i,0),node(i,1),.044,steel);
    for(let j=0;j<5;j++){
     const a=node(i,j/5),b=node((i+1)%4,j/5),c=node(i,(j+1)/5),d=node((i+1)%4,(j+1)/5);
     beam(a,d,.021,silver);beam(b,c,.021,silver);beam(c,d,.019,steel);
    }
   }
   for(const [k,w] of [[.66,.85],[.82,1.1],[.96,.74]]){
    beam([x-w,h*k,z],[x+w,h*k,z],.041,steel);
    for(const s of [-1,1]){beam([x,h*(k+.06),z],[x+s*w,h*k,z],.028,silver);cyl(x+s*w,z,h*k-.24,h*k,.033,.037,white,10);}
   }
  }
  // Shared civil works: asphalt road, stripes, and a raised lot with visible exposed cut.
  if(diorama){
   cub(0,-.29,0,12,.54,9,kind==="hydro"?stone:grass);
   cub(0,.04,0,10,.14,7.4,kind==="solar"||kind==="wind"?mat("8e9270"):stone);
  }
  if(kind!=="hydro"){
   cub(0,.121,3.1,10,.027,.78,asphalt);
   for(let x=-4.4;x<4.8;x+=.8)cub(x,.14,3.10,.42,.012,.024,light);
   for(const x of [-4.54,4.54])cub(x,.119,0,.43,.022,5.52,asphalt);
   fence(0,-.05,4.82,2.74);
  }
  switch(kind){
   case "solar":
    for(let row=0;row<4;row++)for(let col=0;col<7;col++){
     const x=-3.62+col*1.08,z=-2.32+row*1.32;
     cub(x,.30,z,.052,.39,.052,steel);cub(x,.55,z,1.02,.055,.74,silver,.36);
     for(const s of [-1,1])cub(x+s*.247,.578,z+.010,.478,.012,.716,blue,.36);
     for(const u of [-1,1])cub(x,.579+u*.084,z-u*.225,.977,.006,.012,steel,.36);
    }yard(4.00,1.5);break;
   case "wind":
    for(const [x,z,h] of [[-2.8,-.9,3.24],[.35,-1.55,3.89],[2.95,.40,3.15]]){
     cyl(x,z,.10,.16,.86,.86,stone);cyl(x,z,.16,h,.17,.076,white,20);cub(x,h,z,.29,.23,.51,white);
     const zz=z+.34;cyl(x,z,.16,.39,.068,.068,hazard);
     tube([x,h,z+.19],[x,h,zz+.04],.15,.095,white,18);
     for(let i=0;i<3;i++){
      const a=.18+i*2.0944,s=Math.sin(a),c=Math.cos(a);
      const p=(r,w)=>[x+s*r+c*w,h+c*r-s*w,zz-.045+r*.027];
      q(p(.07,-.055),p(.40,.14),p(1.48,.045),p(1.39,-.070),white,[0,0,1]);
      q(p(1.32,.063),p(1.48,.045),p(1.45,-.031),p(1.32,-.066),hazard,[0,0,1]);
     }
    }yard(-.2,1.68);break;
   case "gas":
    hall(-.9,-.35,4.4,2.43,1.34);
    for(const x of [-2.1,-.65,1.04]){cub(x,1.63,-.8,.57,.45,.47,steel);stack(x,-1.91,2.84);}
    for(const z of [-.48,.05]){beam([.98,.65,z],[3.57,.65,z],.084,hazard);beam([3.57,.65,z],[3.57,.3,z+.63],.084,hazard);}
    yard(3.27,1.58);break;
   case "oil":
   case "depot":
    for(const [x,z,r] of [[-3.02,-1.27,1.04],[-.66,-1.35,1.03],[-2.14,1.12,.71]]){
     cub(x,.17,z,r*2.15,.1,r*2.08,dark);tank(x,z,r*.86,kind==="oil"?1.45:1.73,white);
     beam([x,.28,z+r*.88],[x,.28,2.02],.067,copper);
    }
    beam([-3.27,.28,2],[3.58,.28,2],.08,copper);
    if(kind==="oil"){hall(2.68,-.55,2.98,2.3,1.15);stack(3.79,-1.82,2.66);}
    else{hall(2.80,-.9,2.8,1.5,.68);cub(2.75,.99,.65,2.96,.12,1.12,steel);
     for(const x of [1.43,4.06])for(const z of [.28,.99])cyl(x,z,.14,.94,.045,.045,white,10);
     cub(2.82,.33,.72,1.55,.42,.44,silver);cub(3.76,.36,.72,.4,.44,.48,blue);}
    break;
   case "hydro":
    cub(0,.14,-1.98,10.1,.22,3.48,water);cub(0,.14,2.71,9.99,.15,1.92,water);
    cub(0,.63,.34,9.2,1.05,.78,stone);cub(0,1.18,.16,9.75,.12,.65,asphalt);
    for(let j=0;j<7;j++){const x=-3.85+j*1.18;cub(x,.79,.76,.18,.96,1.19,white);cub(x+.60,.51,.73,.8,.56,.07,dark);cub(x+.60,.345,1.44,.68,.058,1.02,water,.20);}
    hall(-2.9,2.12,2.26,1.36,.72);yard(3.9,-2.44);break;
   case "nuclear":
    cyl(-2.60,-.91,.13,1.8,.91,.91,stone,32);
    for(let j=0;j<8;j++){
     const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
     cyl(-2.60,-.91,1.8+Math.sin(a)*.82,1.8+Math.sin(b)*.82,.91*Math.cos(a),.91*Math.cos(b),white,32,false);
    }
    hall(-1.37,1.03,3.31,1.63,.91);
    for(const [x,z] of [[1.23,-1.17],[3.47,.21]]){
     const profile=[1.02,.86,.73,.65,.61,.61,.64,.69,.73];
     for(let i=0;i<profile.length-1;i++)cyl(x,z,.14+i*.33,.47+i*.33,profile[i],profile[i+1],stone,32,false);
     cyl(x,z,2.78,2.85,.735,.735,white,32,false);cyl(x,z,2.56,2.565,.65,.65,dark,32);
    }yard(-3.59,1.71);break;
   case "battery":
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){
     const x=-3.70+col*1.60,z=-1.89+row*1.64;
     cub(x,.50,z,1.27,.72,.82,white);cub(x,.87,z,1.33,.05,.87,steel);
     cub(x,.47,z+.421,.45,.58,.021,dark);
     for(let j=0;j<8;j++)cub(x+.01,.26+j*.047,z+.437,.32,.014,.023,silver);
     for(const side of [-1,1])cub(x+side*.54,.48,z+.428,.037,.66,.03,steel);
     cub(x+.50,.695,z+.447,.056,.048,.028,light);
    }yard(3.31,-.07);break;
   case "heat":
    hall(-2.51,-.57,2.89,2.06,1.26);
    for(const x of [-3.02,-1.96]){cyl(x,-.65,1.6,1.71,.29,.29,dark,20);for(let j=0;j<5;j++)cub(x,1.72,-.85+j*.105,.43,.024,.035,silver);}
    hall(2.80,1.21,2.15,1.24,.71);
    for(const [z,m] of [[-.26,copper],[.27,blue]]){
     beam([-1.2,.68,z],[2.77,.68,z],.116,m);beam([2.77,.68,z],[2.77,.68,1.12],.116,m);
     for(const x of [0,1,2])cub(x,.36,z,.104,.45,.105,steel);
    }yard(2.9,-1.55);break;
   case "hydrogen":
    hall(-2.61,-.63,2.83,2.08,1.08);
    for(let i=0;i<4;i++){
     const z=-1.9+i*.88;
     for(const x of [.70,2.68])cub(x,.233,z,.31,.24,.57,steel);
     tube([.28,.57,z],[3.34,.57,z],.32,.32,silver,24);
     tube([.10,.57,z],[.28,.57,z],.14,.32,white,24);tube([3.34,.57,z],[3.53,.57,z],.32,.14,white,24);
     beam([3.5,.57,z],[3.95,.57,z],.044,hazard);
    }beam([3.96,.57,-1.91],[3.96,.57,2.0],.054,hazard);yard(-2.66,1.78);break;
   case "grid":
    tower(-3.35,-1.42,3.58);tower(3.35,-1.42,3.58);
    for(const [k,w] of [[.66,.85],[.82,1.1],[.96,.74]])for(const s of [-1,1]){
     for(let j=0;j<16;j++){const v=(t)=>[-3.35+s*w+6.7*t,3.58*k-.24-.40*Math.sin(Math.PI*t),-1.42];
      beam(v(j/16),v((j+1)/16),.017,dark);}
    }
    yard(-2.31,1.02);yard(.0,1.02);yard(2.31,1.02);
    for(const x of [-1.47,.0,1.47]){cyl(x,-.49,.11,1.02,.071,.071,steel,12);cyl(x,-.49,.76,1.02,.112,.095,dark,12);}
    beam([-2.22,1.08,-.49],[2.24,1.08,-.49],.052,silver);break;
   case "mining":
    for(const z of [-1.42,1.15]){
     hall(-.85,z,5.4,1.91,1.17);
     for(let i=0;i<6;i++){
      const x=-2.85+i*.80;
      cub(x,1.49,z,.53,.27,.63,steel);cyl(x,z,1.62,1.66,.209,.209,dark,18);
      for(let k=0;k<4;k++)cub(x,1.666,z-.132+.086*k,.32,.012,.020,silver);
     }
    }yard(3.46,.56);break;
  }
  return new Float32Array(out);
 }
 return {catalog,mesh};
})();
