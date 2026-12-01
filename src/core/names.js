// Procedural names. Each culture has its own sound so a reader can tell realms apart.
import { PARTS, HOUSE_STYLE } from './namepools.js';

const STYLES = {
  human: {
    a: ['Al', 'Bel', 'Cor', 'Dun', 'Ed', 'Fair', 'Gar', 'Hal', 'Is', 'Kings', 'Lan', 'Mer', 'Nor', 'Os', 'Pel', 'Ravens', 'Stan', 'Thorn', 'Val', 'Wyn', 'Ash', 'Bright', 'Crest', 'Ever'],
    m: ['', '', '', 'a', 'e', 'en', 'ing', 'or'],
    b: ['ford', 'mont', 'bury', 'wick', 'stead', 'haven', 'dale', 'bridge', 'march', 'holm', 'gate', 'ton', 'field', 'moor', 'ridge', 'port', 'mere', 'crest'],
    male: ['Aldric', 'Beren', 'Cedric', 'Doran', 'Edric', 'Faramond', 'Gareth', 'Hadrian', 'Ivar', 'Joren', 'Kaelan', 'Lucan', 'Matthias', 'Nolan', 'Osric', 'Percival', 'Roland', 'Stefan', 'Theron', 'Ulric', 'Valen', 'Willem', 'Corvin', 'Darius', 'Emeric', 'Garrick', 'Leofric', 'Marcus', 'Renard', 'Tobias'],
    female: ['Adela', 'Brienne', 'Cassia', 'Daria', 'Elinor', 'Freya', 'Gwen', 'Helena', 'Isolde', 'Johanna', 'Katrin', 'Liora', 'Mirelle', 'Nadia', 'Odette', 'Petra', 'Rosalind', 'Sabine', 'Theodora', 'Ysolde', 'Vivienne', 'Amara', 'Celeste', 'Eleanor', 'Maren', 'Seraphine'],
    house: ['Ashford', 'Blackwood', 'Corvane', 'Drakemont', 'Evermere', 'Fellhart', 'Greywater', 'Hollin', 'Ironvale', 'Kestrel', 'Lionmarch', 'Montclair', 'Ravenel', 'Stormont', 'Thorne', 'Vantreu', 'Wyndham', 'Caradine'],
  },
  elf: {
    a: ['Ae', 'Cel', 'Eli', 'Fae', 'Gala', 'Ilu', 'Lae', 'Loth', 'Mel', 'Nim', 'Sil', 'Tha', 'Ama', 'Quel', 'Yv', 'Elen'],
    m: ['', 'a', 'an', 'ri', 'la', 'the', 'na', 'ion'],
    b: ['dril', 'lorn', 'wyn', 'thas', 'riel', 'dor', 'mir', 'nor', 'anor', 'lith', 'vyr', 'siel', 'ean', 'loth'],
    male: ['Aelar', 'Caelum', 'Erevan', 'Faelar', 'Galinndan', 'Ithil', 'Laucian', 'Mindartis', 'Soveliss', 'Thamior', 'Varis', 'Elrohir', 'Quarion', 'Aramil'],
    female: ['Adrie', 'Birel', 'Caelynn', 'Enna', 'Lia', 'Meriele', 'Naivara', 'Quelenna', 'Sariel', 'Shanairra', 'Thia', 'Valanthe', 'Ilyana', 'Nimue'],
    house: ['Moonwhisper', 'Silverbough', 'Starfall', 'Dawnleaf', 'Evensong', 'Mistwillow', 'Sunthread', 'Greenmantle'],
  },
  dwarf: {
    a: ['Kar', 'Dur', 'Bal', 'Khaz', 'Gor', 'Thrain', 'Mor', 'Bar', 'Grim', 'Kul', 'Nar', 'Zir', 'Ulf', 'Dwar'],
    m: ['', '', 'a', 'ak', 'ad', 'u'],
    b: ['dum', 'gard', 'hold', 'delve', 'barak', 'zul', 'forge', 'heim', 'deep', 'grim', 'rok', 'bund'],
    male: ['Balin', 'Durgan', 'Thorin', 'Brokk', 'Eberk', 'Gimrak', 'Harbek', 'Kildrak', 'Morgran', 'Orsik', 'Rurik', 'Taklinn', 'Vondal', 'Dolgrin'],
    female: ['Amber', 'Bardryn', 'Dagnal', 'Eldeth', 'Gunnloda', 'Helja', 'Kathra', 'Mardred', 'Riswynn', 'Torbera', 'Vistra', 'Hlin', 'Sannl'],
    house: ['Ironfist', 'Stonebrow', 'Deepdelver', 'Anvilborn', 'Goldvein', 'Hammerfall', 'Coalbeard', 'Runeshield'],
  },
  orc: {
    a: ['Gru', 'Urk', 'Mok', 'Zag', 'Skar', 'Gash', 'Rok', 'Naz', 'Dur', 'Bolg', 'Krag', 'Ug', 'Vor', 'Ghor'],
    m: ['', '', 'a', 'u', 'ga', 'ra'],
    b: ['mash', 'gut', 'nak', 'thok', 'zul', 'gor', 'rash', 'dush', 'grod', 'tooth', 'fang', 'maw'],
    male: ['Grommak', 'Urzog', 'Thrak', 'Mogul', 'Durz', 'Ghazrok', 'Karguk', 'Lurtz', 'Shagrat', 'Vrograg', 'Zugor', 'Brugg', 'Nazgrel'],
    female: ['Baggi', 'Emen', 'Shautha', 'Volen', 'Yevelda', 'Ovak', 'Kansif', 'Myev', 'Sutha', 'Garona', 'Ruzga'],
    house: ['Skullsplitter', 'Redtusk', 'Bloodfang', 'Ironjaw', 'Blackscar', 'Bonecrusher', 'Ashmaw', 'Goreaxe', 'Wolfbiter', 'Stormhowl', 'Doomhide', 'Spinebreaker'],
  },
  fae: {
    a: ['Tyl', 'Bryn', 'Elo', 'Fen', 'Ivy', 'Lil', 'Mab', 'Nyx', 'Per', 'Ros', 'Wil', 'Aer', 'Glim', 'Thistle'],
    m: ['', 'a', 'i', 'ew', 'el', 'is'],
    b: ['glade', 'shimmer', 'bloom', 'mist', 'wink', 'dell', 'veil', 'song', 'gleam', 'petal', 'hollow', 'wisp'],
    male: ['Oberic', 'Puck', 'Alberon', 'Thistlewick', 'Fennel', 'Corrin', 'Ashling', 'Larkin', 'Bramble'],
    female: ['Titaine', 'Maeve', 'Sylphine', 'Lunette', 'Nixie', 'Aisling', 'Primrose', 'Vespera', 'Ondine'],
    house: ['of the Dew', 'of Thorns', 'of the Pale Moon', 'of Mirrors', 'of the Long Dusk', 'of Foxfire'],
  },
  beastman: {
    a: ['Rah', 'Khar', 'Ulu', 'Zan', 'Tho', 'Mbe', 'Sek', 'Fen', 'Har', 'Ngo', 'Ashk', 'Yor'],
    m: ['', 'a', 'o', 'ra', 'ha', 'u'],
    b: ['kara', 'mane', 'run', 'claw', 'den', 'tor', 'zi', 'gar', 'horn', 'pelt', 'wild'],
    male: ['Rakhar', 'Fenrath', 'Ushko', 'Baruun', 'Tarkun', 'Zhoran', 'Maugrim', 'Kesh', 'Orrun', 'Hakkai'],
    female: ['Sefra', 'Nyala', 'Khessa', 'Ravi', 'Umara', 'Ishka', 'Tala', 'Vashti', 'Mirra'],
    house: ['Longclaw', 'Nighthunt', 'Thunderhoof', 'Greymane', 'Redfang', 'Swiftpaw', 'Ironhorn'],
  },
  birdman: {
    a: ['Aer', 'Kee', 'Sky', 'Zeph', 'Ro', 'Ti', 'Qua', 'Hawk', 'Ila', 'Vee', 'Cir', 'Pere'],
    m: ['', 'ri', 'a', 'ee', 'ka'],
    b: ['crag', 'roost', 'spire', 'wing', 'aerie', 'peak', 'cry', 'gale', 'soar', 'talon', 'rise'],
    male: ['Aarak', 'Kriel', 'Zephis', 'Ruukh', 'Talonar', 'Vireo', 'Corax', 'Haliar', 'Strix'],
    female: ['Kirra', 'Aeliss', 'Peri', 'Sorrel', 'Iriska', 'Merlin', 'Oriole', 'Tiercel'],
    house: ['Windborn', 'Highroost', 'Cloudfeather', 'Stormwing', 'Suncrest', 'Farflight'],
  },
  lizardfolk: {
    a: ['Ssa', 'Ix', 'Zhaa', 'Teku', 'Moss', 'Sli', 'Xi', 'Haz', 'Kro', 'Nah', 'Ush'],
    m: ['', 'ss', 'ta', 'za', 'ko', 'li'],
    b: ['lek', 'mire', 'thiss', 'qua', 'fen', 'tzal', 'ix', 'marsh', 'sith', 'rak'],
    male: ['Sszar', 'Ikthul', 'Zekk', 'Hassik', 'Xotli', 'Krex', 'Vashss', 'Tlaloc'],
    female: ['Issara', 'Nessk', 'Zhiri', 'Ssela', 'Ixchi', 'Tessik', 'Sahhra'],
    house: ['Deepscale', 'Mudstalker', 'Reedback', 'Stilltongue', 'Greenspine', 'Eggwarden'],
  },
  gnome: {
    a: ['Fizz', 'Bim', 'Tink', 'Cog', 'Nim', 'Pip', 'Wob', 'Quill', 'Dab', 'Glim', 'Sprock', 'Widdle'],
    m: ['', 'le', 'er', 'a', 'in', 'y'],
    b: ['wick', 'burrow', 'hill', 'whistle', 'spring', 'knoll', 'gear', 'nook', 'bottom', 'works', 'lamp'],
    male: ['Boddynock', 'Dimble', 'Eldon', 'Fonkin', 'Gimble', 'Jebeddo', 'Namfoodle', 'Roondar', 'Warryn', 'Zook'],
    female: ['Bimpnottin', 'Carlin', 'Donella', 'Ellywick', 'Lilli', 'Loopmottin', 'Nissa', 'Roywyn', 'Tana', 'Waywocket'],
    house: ['Cogwright', 'Brightspark', 'Underbough', 'Tumblepot', 'Quickfingers', 'Lanternby'],
  },
  merfolk: {
    a: ['Thal', 'Cor', 'Pel', 'Nere', 'Mar', 'Aqu', 'Ondi', 'Syl', 'Ama', 'Tide', 'Lir', 'Oce'],
    m: ['', 'a', 'as', 'ia', 'o', 'e'],
    b: ['ssa', 'ron', 'reef', 'deep', 'mara', 'thys', 'lune', 'pearl', 'coral', 'wave', 'dene'],
    male: ['Triton', 'Nereus', 'Kaimana', 'Delmar', 'Murdoch', 'Pelagius', 'Caspian', 'Llyr'],
    female: ['Marina', 'Thalassa', 'Nerissa', 'Coralie', 'Undine', 'Pearl', 'Amphira', 'Maris'],
    house: ['of the Pearl Throne', 'of the Deep Current', 'of the Singing Reef', 'of the Ninth Tide', 'of Abalone'],
  },
  undead: {
    a: ['Mor', 'Vex', 'Nul', 'Gha', 'Ske', 'Cairn', 'Ossi', 'Dre', 'Vhal', 'Nec', 'Umbr'],
    m: ['', 'a', 'o', 'u', 'ath'],
    b: ['grave', 'mourn', 'rot', 'bane', 'crypt', 'shade', 'barrow', 'bone', 'gloom', 'rest'],
    male: ['Vhalzar', 'Morgrath', 'Ossirian', 'Kelthas', 'Nagash', 'Draugmor', 'Sevrin', 'Azrakan'],
    female: ['Ysera', 'Nhilistra', 'Morrigane', 'Velka', 'Isra', 'Quelthis', 'Hexabel'],
    house: ['the Hollow', 'the Unburied', 'the Patient', 'the Ashen', 'the Thrice-Dead', 'the Whispering'],
  },
};

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function squash(s) {
  return s.replace(/(.)\1\1+/g, '$1$1').replace(/([aeiou])\1/gi, '$1');
}

// join the hand-written names of each culture with those built from its parts
const combine = ([heads, tails], join) => heads.flatMap((a) => tails.map((b) => join(a, b)));
// no pile-ups of three vowels
const smooth = (list) => list.filter((n) => !/[aeiou]{3}/i.test(n));
export const joinPlace = (a, m, b) => squash(a + m + b).replace(/([aeiou]{2})[aeiou]+/gi, '$1');
export const POOLS = {};
for (const [race, s] of Object.entries(STYLES)) {
  const p = PARTS[race];
  const male = [...new Set([...s.male, ...smooth(combine(p.male, (a, b) => squash(a + b)))])];
  const men = new Set(male);
  // a name belongs to men or to women within a culture, never both
  const female = [...new Set([...s.female, ...smooth(combine(p.female, (a, b) => squash(a + b)))])].filter((n) => !men.has(n));
  const house = [...new Set([...s.house, ...combine(p.house, HOUSE_STYLE[race] || ((a, b) => squash(a + b.toLowerCase())))])];
  POOLS[race] = { male, female, house, a: [...new Set([...s.a, ...p.a])], m: s.m, b: [...new Set([...s.b, ...p.b])] };
}

export class Namer {
  constructor(rng) { this.rng = rng; this.used = new Set(); }
  unique(fn) {
    for (let i = 0; i < 40; i++) {
      const n = fn();
      if (!this.used.has(n)) { this.used.add(n); return n; }
    }
    const base = fn();
    for (const p of ['New ', 'Old ', 'High ', 'Far ', 'Lower ', 'Upper ']) {
      if (!this.used.has(p + base)) { this.used.add(p + base); return p + base; }
    }
    let k = 2;
    while (this.used.has(`${base} ${roman(k)}`)) k++;
    const n = `${base} ${roman(k)}`;
    this.used.add(n);
    return n;
  }
  word(race) {
    const s = POOLS[race] || POOLS.human;
    const r = this.rng;
    return cap(joinPlace(r.pick(s.a), r.pick(s.m), r.pick(s.b)));
  }
  place(race) { return this.unique(() => this.word(race)); }
  personal(race, female) {
    const s = POOLS[race] || POOLS.human;
    return this.rng.pick(female ? s.female : s.male);
  }
  house(race) { return this.rng.pick((POOLS[race] || POOLS.human).house); }
  region() { return this.word(this.rng.pick(['human', 'elf', 'dwarf', 'human', 'merfolk', 'beastman'])); }
}

export function roman(n) {
  const t = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, c] of t) while (n >= v) { s += c; n -= v; }
  return s;
}

export const ADJ = ['Ashen', 'Verdant', 'Broken', 'Silent', 'Golden', 'Sunless', 'Weeping', 'Howling', 'Crimson', 'Pale', 'Forgotten', 'Burning', 'Frozen', 'Elder', 'Shattered', 'Whispering', 'Sleeping', 'Iron', 'Silver', 'Thousand', 'Hollow', 'Dread', 'Amber', 'Misty', 'Storm', 'Raven', 'Wyrm', 'Moonlit', 'Sorrowful', 'Endless',
  ...('Azure Barren Bitter Black Blessed Blighted Bleak Bloodied Bright Bronze Buried Cerulean Cloven Cold Copper Coral Crooked Crowned Crystal Cursed Darkling Dawnlit Deathless Deep Dim Drowned Dusken Ebon Echoing Emerald Everburning Fabled Fallen Far Feral Fireborn First Gilded Glass Gleaming Gloaming Grey Grim Hallowed Haunted Hidden Hoary Hungry Indigo Ivory Jade Jagged Last Leaden Lonely Long Lost Luminous Marble Mirrored Mourning Nameless Obsidian Ochre Opal Pearly Perilous Primeval Quiet Radiant Rainless Red Restless Riven Roaring Rusted Sable Sacred Saffron Salt Sapphire Scarlet Searing Serpent Shadowed Shining Shrouded Singing Smouldering Solemn Spectral Starlit Stony Sunken Tangled Tempest Thorned Thunder Twilight Umber Untamed Veiled Violet Wandering Watchful White Wild Windswept Winter Withered Woven Yellow').split(' ')];
