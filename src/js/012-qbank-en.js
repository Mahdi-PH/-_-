// ---- English question bank (Dec 2026) ----
// With the game in English, questions come from here: the Arabic bank translated question by question
// (assets/qmerged/questions_en.json, built by tools/make_en_bank.py: Arabic text → English row, so each question keeps its
// category and difficulty), plus English versions of the generated questions (capitals, currencies, elements, planets, math).
// The «Arabic language» category becomes «English language» (antonyms and synonyms). Categories that have no English
// questions yet are skipped in English.
const QEN=__QDATA_EN__;
const BANK_EN=[];{const seen=new Set(),add=r=>{const k=r[2].toLowerCase();if(!seen.has(k)){seen.add(k);BANK_EN.push(r);}};
BANK.forEach(r=>{const e=QEN[r[2]];if(e)add([r[0],r[1]].concat(e));});   // two Arabic wordings of one question become one English question
(QEN.__extra__||[]).forEach(add);}   // questions written for English players (English language, English-speaking world)
const BY_EN={};BANK_EN.forEach(r=>{(BY_EN[r[0]]=BY_EN[r[0]]||{1:[],2:[],3:[]})[r[1]].push(r);});
const CAPS_EN=[['Iraq','Baghdad',1],['Egypt','Cairo',1],['Saudi Arabia','Riyadh',1],['Jordan','Amman',1],['Syria','Damascus',1],['Lebanon','Beirut',1],['Qatar','Doha',1],['UAE','Abu Dhabi',1],['Tunisia','Tunis',1],['Algeria','Algiers',1],['Morocco','Rabat',1],['Turkey','Ankara',1],['Iran','Tehran',1],['France','Paris',1],['Germany','Berlin',1],['Italy','Rome',1],['Spain','Madrid',1],['United Kingdom','London',1],['Russia','Moscow',1],['China','Beijing',1],['Japan','Tokyo',1],['Greece','Athens',1],
 ['Kuwait','Kuwait City',2],['Oman','Muscat',2],['Yemen','Sanaa',2],['Bahrain','Manama',2],['Libya','Tripoli',2],['Sudan','Khartoum',2],['India','New Delhi',2],['Pakistan','Islamabad',2],['Afghanistan','Kabul',2],['Canada','Ottawa',2],['Brazil','Brasília',2],['Argentina','Buenos Aires',2],['Mexico','Mexico City',2],['Australia','Canberra',2],['Kenya','Nairobi',2],['Ethiopia','Addis Ababa',2],['Portugal','Lisbon',2],['Netherlands','Amsterdam',2],['Belgium','Brussels',2],['Austria','Vienna',2],['Sweden','Stockholm',2],['Norway','Oslo',2],['Denmark','Copenhagen',2],['Poland','Warsaw',2],['Ukraine','Kyiv',2],['Hungary','Budapest',2],['South Korea','Seoul',2],['Malaysia','Kuala Lumpur',2],['Thailand','Bangkok',2],['Vietnam','Hanoi',2],['Philippines','Manila',2],
 ['Mauritania','Nouakchott',3],['Somalia','Mogadishu',3],['Djibouti','Djibouti',3],['Comoros','Moroni',3],['New Zealand','Wellington',3],['Nigeria','Abuja',3],['Ghana','Accra',3],['Senegal','Dakar',3],['Switzerland','Bern',3],['Finland','Helsinki',3],['Romania','Bucharest',3],['Cuba','Havana',3],['Chile','Santiago',3],['Colombia','Bogotá',3],['Peru','Lima',3],['Venezuela','Caracas',3],['Ireland','Dublin',3],['Kazakhstan','Astana',3],['Azerbaijan','Baku',3],['Georgia','Tbilisi',3],['Armenia','Yerevan',3],['Bangladesh','Dhaka',3],['Nepal','Kathmandu',3],['Czech Republic','Prague',3]];
function genCapitalEN(d){const c=pick(lvlPool(CAPS_EN,d,2));
 return Math.random()<.65?mk('geo',d,'What is the capital of '+c[0]+'?',c[1],CAPS_EN.map(x=>x[1])):mk('geo',d,c[1]+' is the capital of which country?',c[0],CAPS_EN.map(x=>x[0]));}
const CURR_EN=[['Iraq','Dinar',1],['Saudi Arabia','Riyal',1],['Egypt','Pound',1],['UAE','Dirham',1],['Turkey','Lira',1],['Japan','Yen',1],['United Kingdom','Pound sterling',1],['United States','Dollar',1],['Germany','Euro',1],['China','Yuan',2],['India','Rupee',2],['Russia','Ruble',2],['Switzerland','Franc',2],['South Korea','Won',3],['Brazil','Real',3],['Mexico','Peso',3],['South Africa','Rand',3],['Sweden','Krona',3],['Thailand','Baht',3],['Malaysia','Ringgit',3],['Poland','Złoty',3]];
const CURR_SHARED_EN=['Dinar','Riyal','Dollar','Euro','Dirham','Pound'];   // used by several countries: asked one way only
function genCurrencyEN(d){const c=pick(lvlPool(CURR_EN,d,2)),ask='What is the official currency of '+c[0]+'?';
 if(CURR_SHARED_EN.includes(c[1]))return mk('gen',d,ask,c[1],CURR_EN.map(x=>x[1]).filter(x=>!CURR_SHARED_EN.includes(x)||x===c[1]));
 return Math.random()<.5?mk('gen',d,ask,c[1],CURR_EN.map(x=>x[1])):mk('gen',d,'Which country uses the '+c[1]+'?',c[0],CURR_EN.map(x=>x[0]));}
const ELS_EN=[['H','Hydrogen',1,1],['He','Helium',2,2],['C','Carbon',6,1],['N','Nitrogen',7,1],['O','Oxygen',8,1],['Na','Sodium',11,2],['Mg','Magnesium',12,3],['Al','Aluminium',13,2],['Si','Silicon',14,3],['P','Phosphorus',15,3],['S','Sulfur',16,2],['Cl','Chlorine',17,2],['K','Potassium',19,3],['Ca','Calcium',20,2],['Fe','Iron',26,1],['Cu','Copper',29,2],['Zn','Zinc',30,3],['Ag','Silver',47,2],['Sn','Tin',50,3],['Au','Gold',79,1],['Hg','Mercury',80,2],['Pb','Lead',82,3],['U','Uranium',92,3]];
function genElementEN(d){const e=pick(lvlPool(ELS_EN,d,3)),t=ri(0,2),sym=()=>mk('sci',d,'What is the chemical symbol for '+e[1]+'?',e[0],ELS_EN.map(x=>x[0]));
 if(t===0)return sym();
 if(t===1)return mk('sci',d,'Which element has the chemical symbol '+e[0]+'?',e[1],ELS_EN.map(x=>x[1]));
 if(d<3&&Math.random()<.6)return sym();
 return mk('sci',3,'What is the atomic number of '+e[1]+'?',String(e[2]),[1,2,6,7,8,11,12,13,17,19,20,26,29,30,47,79,80,82].map(String),{});}
const PL_EN=['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune'],ORD_EN=['1st','2nd','3rd','4th','5th','6th','7th','8th'];
function genPlanetEN(d){const i=ri(0,7);return Math.random()<.5?mk('sci',Math.max(d,2),'What is '+PL_EN[i]+"'s position in order from the Sun?",ORD_EN[i],ORD_EN):mk('sci',Math.max(d,2),'Which planet is '+ORD_EN[i]+' from the Sun?',PL_EN[i],PL_EN);}
// English language: antonyms and synonyms (level 1 everyday words, 3 rarer ones)
const OPP_EN=[['big','small',1],['tall','short',1],['fast','slow',1],['strong','weak',1],['hot','cold',1],['new','old',1],['rich','poor',1],['day','night',1],['easy','hard',1],['heavy','light',1],['open','closed',1],['early','late',1],['full','empty',1],['happy','sad',1],['war','peace',1],
 ['brave','cowardly',2],['generous','stingy',2],['honest','dishonest',2],['wide','narrow',2],['present','absent',2],['cheap','expensive',2],['sunrise','sunset',2],['ascend','descend',2],['victory','defeat',2],['accept','refuse',2],['ancient','modern',2],
 ['optimism','pessimism',3],['scarce','plentiful',3],['humble','arrogant',3],['transparent','opaque',3],['temporary','permanent',3],['expand','contract',3],['benevolent','malevolent',3],['frugal','extravagant',3]];
function genOppEN(d){const o=pick(lvlPool(OPP_EN,d,2));return mk('lang',d,'What is the opposite of “'+o[0]+'”?',o[1],OPP_EN.map(x=>x[1]));}
const SYN_EN=[['begin','start',1],['big','large',1],['quick','fast',1],['happy','glad',1],['shut','close',1],['little','small',1],
 ['brave','courageous',2],['angry','furious',2],['smart','intelligent',2],['tired','exhausted',2],['rich','wealthy',2],['answer','reply',2],['hide','conceal',2],['buy','purchase',2],
 ['ancient','antique',3],['brief','concise',3],['eager','keen',3],['vast','immense',3],['honest','sincere',3],['clumsy','awkward',3],['gloomy','dismal',3],['abundant','plentiful',3]];
function genSynEN(d){const s=pick(lvlPool(SYN_EN,d,2));return mk('lang',d,'Which word means the same as “'+s[0]+'”?',s[1],SYN_EN.map(x=>x[1]).filter(x=>x!==s[0]));}
function genMathEN(d){let q,a;
 if(d===1){const t=ri(0,2);if(t===0){const x=ri(5,60),y=ri(5,60);q=x+' + '+y+' = ?';a=x+y;}else if(t===1){const x=ri(30,99),y=ri(5,29);q=x+' − '+y+' = ?';a=x-y;}else{const x=ri(3,12),y=ri(3,10);q=x+' × '+y+' = ?';a=x*y;}}
 else if(d===2){const t=ri(0,3);if(t===0){const x=ri(11,25),y=ri(6,15);q=x+' × '+y+' = ?';a=x*y;}else if(t===1){const p=pick([10,20,25,50,75]),n=pick([40,80,120,200,360]);return numQ('What is '+p+'% of '+n+'?',p*n/100,d,false);}else if(t===2){const x=ri(120,899),y=ri(120,899);q=x+' + '+y+' = ?';a=x+y;}else{const x=ri(3,9),y=ri(3,9),z=ri(2,9);q='('+x+' + '+y+') × '+z+' = ?';a=(x+y)*z;}}
 else{const t=ri(0,3);if(t===0){const x=ri(13,29),y=ri(12,19);q=x+' × '+y+' = ?';a=x*y;}else if(t===1){const x=ri(13,30);return numQ('What is '+x+' squared?',x*x,d,false);}else if(t===2){const x=ri(12,30);return numQ('What is the square root of '+(x*x)+'?',x,d,false);}else{const s=ri(2,4),r=ri(2,3),sq=[0,1,2,3].map(i=>s*Math.pow(r,i));return numQ('What comes next: '+sq.join(', ')+', ?',s*Math.pow(r,4),d,false);}}
 return numQ(q,a,d,true);}
const GEN_EN={geo:[genCapitalEN],sci:[genElementEN,genPlanetEN],gen:[genCurrencyEN],math:[genMathEN],lang:[genOppEN,genSynEN]};
// what the question picker uses: the bank of the language the game is in
const qEn=()=>LANG==='en';
function qBy(){return qEn()?BY_EN:BY;}
function qGen(){return qEn()?GEN_EN:GEN;}
function qMath(d){return qEn()?genMathEN(d):genMath(d);}
function qCats(cats){if(!qEn())return cats;const ok=cats.filter(c=>GEN_EN[c]||BY_EN[c]);return ok.length?ok:['math'];}
