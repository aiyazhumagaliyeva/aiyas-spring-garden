// THE LOGIC: a name goes in, a recipe for a flower comes out. The same name always gives the same recipe.
// Change the rules here; nothing else needs to change.
// color by first letter. The groups are balanced on 160 Kazakh and international names, so each color gets about a fifth.
const LETTER_COLOR={};for(const[c,l]of Object.entries({pink:'acfpq',yellow:'ghmvz',blue:'enos',red:'bdjkuwx',purple:'ilrty'}))for(const x of l)LETTER_COLOR[x]=c;
const VOWEL_COLOR={a:'pink',e:'yellow',i:'blue',o:'red',u:'purple'};
// colors that never share a flower or stand close together
const CLASH={red:['blue','purple'],blue:['red'],purple:['red']};
const SOFT='blmn',SHARP='kptcqx';
const CYRILLIC={а:'a',ә:'a',б:'b',в:'v',г:'g',ғ:'g',д:'d',е:'e',ё:'o',ж:'j',з:'z',и:'i',й:'y',к:'k',қ:'k',л:'l',м:'m',н:'n',ң:'n',о:'o',ө:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ұ:'u',ү:'u',ф:'f',х:'h',һ:'h',ц:'c',ч:'s',ш:'s',щ:'s',ы:'i',і:'i',э:'e',ю:'u',я:'a',ь:'',ъ:''};
const OTHER=['ma','ne','li','ko','tu','ra']; // letters from any other alphabet borrow a sound

function readName(name){
  const letters=[...name.toLowerCase().replace(/й/g,'й').normalize('NFC')].filter(c=>/\p{L}/u.test(c));
  let s=letters.map(c=>{const p=c.normalize('NFD')[0];return CYRILLIC[c]??(/[a-z]/.test(p)?p:c==='ı'?'i':c==='ø'?'o':c==='ł'?'l':c==='ß'||c==='þ'||c==='ð'?'s':c==='æ'?'e':OTHER[c.codePointAt(0)%6])}).join('');
  // y is a vowel only when it stands alone between consonants (Lynn), not in Aiya
  s=s.replace(/y/g,(m,i)=>i>0&&!/[aeiou]/.test(s[i-1])&&!/[aeiou]/.test(s[i+1]||'')?'i':'y');
  return{count:letters.length,sound:s};
}
function nameFlower(name){
  const{count,sound}=readName(name),vowels=sound.match(/[aeiou]/g)||['a'],beats=(sound.match(/[aeiou]+/g)||['a']).length;
  let feel=0;for(const c of sound)feel+=SOFT.includes(c)?1:SHARP.includes(c)?-1:0;
  // center: the next vowel whose color is different and fits; yellow (or pink) fits everything
  const first=sound.replace(/^[^a-z]+/,'')[0]||'m',color=LETTER_COLOR[first],second=vowels.map(v=>VOWEL_COLOR[v]).find(c=>c!==color&&!CLASH[color]?.includes(c))||(color==='yellow'?'pink':'yellow');
  let h=2166136261;for(const c of sound)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0; // small personal variation: stem, lean, height
  const ends=/[aeiou]$/.test(sound)?0:1; // last letter: vowel or consonant
  const form=[['tulip','open'],['fan','double'],['bells','umbel'],['spike','cluster']][Math.min(beats,4)-1][ends];
  // sound: very soft, soft, in between, sharp, very sharp
  let shape=feel>1?'round':feel===1?'frill':feel===0?'heart':feel===-1?'tear':'slim',petals=Math.max(3,Math.min(24,count));
  // combinations that look bad are not allowed
  if(['bells','spike','umbel','cluster'].includes(form)){if(shape==='slim')shape='round';if(shape==='tear')shape='heart'}
  if(form==='tulip'&&shape==='slim')shape='tear';
  if(shape==='slim')petals=Math.max(12,Math.min(24,count*3)); // thin petals only in a full daisy: three for every letter
  if(shape==='tear'&&form!=='tulip')petals=Math.max(5,petals);
  if(form==='cluster')petals=Math.max(8,petals);
  // the first vowel makes it light (e, i), classic (a) or deep (o, u)
  const shade={e:'1',i:'1',a:'',o:'2',u:'2'}[vowels[0]];
  return{
    petals,
    color,second,
    shape,form,hue:color+shade,
    leaves:/[aeiou]$/.test(sound)?2:1,
    seed:h%9973,stem:h%7,flip:(h>>>4)%2?-1:1,size:.84+((h>>>7)%29)/100
  };
}
