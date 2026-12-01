// The larger name pools: each culture's sounds, combined into many more given names,
// house names and place names. Written as parts so that every pool stays in one voice.
const w = (s) => s.split(' ');

//          given names: [starts, endings] for men and women · house: [heads, tails] · extra place sounds
export const PARTS = {
  human: {
    male: [w('Ald Bert Con Dav Ed Fred God Har Law Mal Od Rad Reg Sig Wal Ger'), w('ric win mund bert ard olf an ius en mar')],
    female: [w('Ad Bel Clar Dor Em Gis Hild Ros Mat Mil Sel Wil Ann Cecil Isab Marg'), w('a ine elle ia eth wyn ora ilde ena aret')],
    house: [w('Ash Black Bright Cold Dun Fair Grey High Long Oak Red Stern White'), w('bourne cliff croft ford hart ley mere stone well wood')],
    a: w('Alder Brack Cald Elm Fen Hart Lind Mar Red Swan Wester Whit'), b: w('combe cross fall hurst keep reach shire vale watch worth'),
  },
  elf: {
    male: [w('Ael Cal Elad Fin Gal Il Lor Mael Nael Rial Sil Thal Ven Aer Cael Lue'), w('ion ar ethil ondir as orn iel uil ael ian')],
    female: [w('Aer Cel Eil Fael Gwen Il Lir Mir Nuin Sael Syl Thir Vael Amar Ises Lael'), w('wen iel aria ith ae ana elle ynn ia othil')],
    house: [w('Autumn Briar Cloud Dew Ever Fern Gold Lark Moon Rain Silver Star Willow'), w('bloom brook glade leaf shade song spire thorn watch whisper')],
    a: w('Anor Ithil Lin Mith Nal Ori Syl Vala'), b: w('ador gloss ost rond tirith vale wood'),
  },
  dwarf: {
    male: [w('Bar Bof Dain Dur Far Gar Glo Gim Kaz Nor Ov Thor Thra Ulf Vor Brom'), w('in ok ur grim li rak dun mir ek gar')],
    female: [w('Bar Dag Dis Gud Hel Ing Kil Mar Ran Sig Thyr Und Vig Bryn Frid Ol'), w('a ra hild dis na wyn run bera gerd eth')],
    house: [w('Anvil Bronze Coal Deep Flint Gold Granite Iron Mithril Oath Rune Steel Stone'), w('beard brow delver fist forge hammer helm mantle shield vein')],
    a: w('Az Bel Fund Gundab Ibin Om Sharb Tum'), b: w('ax dor gat khal mar oth stad'),
  },
  orc: {
    male: [w('Az Bag Bol Dur Gor Grish Krul Lug Muz Nar Og Rag Shak Ug Zog Thok'), w('gash nak ruk bad og zag mak ur dush rim')],
    female: [w('Ash Bat Borg Ghor Grash Lash Mog Mur Oz Rul Sha Urz Yat Zub Grol Kha'), w('a ka ula ga ush ra ghi ota uk ba')],
    house: [w('Bile Black Blood Bone Doom Gore Iron Rot Skull Split Storm War Wolf'), w('axe biter claw crusher eater fang hide jaw maw render')],
    a: w('Ash Bagh Bor Grim Lug Muz Sharg Zog'), b: w('ak bash dur kul ruk skar ungol'),
  },
  fae: {
    male: [w('Al Ash Bram Cor Elf Fen Hawth Lin Ob Row Sor Thist Will Yar Quill Bry'), w('en in ock wyn eric ander ling o ew iel')],
    female: [w('Aly Bri Cele Dew Elow Fio Ily Lir Mell Nev Opal Sel Tans Vio Wist Amar'), w('ssa elle wyn ia een ith ora ine issa a')],
    house: [w('Amber Bitter Falling First Gilded Hidden Hollow Last Silver Sleeping Waking Wild'), w('Acorn Bells Bloom Candle Ferns Mist Moth Rain Thistle Web')],
    a: w('Ambr Dew Fox Haw Moth Sprig Sun Wyld'), b: w('bough briar cup fern lace moss ring thorn'),
  },
  beastman: {
    male: [w('Bar Dra Gar Hur Jak Kor Mak Ngu Rok Sha Tal Ur Vor Zan Khal Obo'), w('ak un osh ar ru ek ath ong ir azu')],
    female: [w('Aya Bas Esh Hana Ira Kal Mba Nia Ruk Sab Tam Uli Yas Zul Kez Ondo'), w('ra ni sha li ka ma eth ya ru wen')],
    house: [w('Amber Black Broken Dusk Ember Grey Iron Long Night Red Swift Thunder White'), w('claw eye hide hoof horn howl mane pelt tail tooth')],
    a: w('Bhar Gnar Kru Mok Oru Shan Tuk Vag'), b: w('bor fang hide mok sarn spoor track'),
  },
  birdman: {
    male: [w('Aqu Cer Cor Fal Har Kest Lan Mil Os Rap Skir Tal Vul Zir Ail Qir'), w('is ar ek on rax ik ael or uk ith')],
    female: [w('Aer Aly Cia Eil Kee Lar Mer Nis Ori Phoe Sky Vel Wren Zel Ier Quil'), w('a ia ee ith elle ara ys en ika wyn')],
    house: [w('Ash Bright Cloud Dawn Far Gale High Rain Sky Snow Storm Sun Wind'), w('beak crest feather flight glide perch quill talon wing wind')],
    a: w('Ar Breez Cir Gyr Kit Mist Ospr Swif'), b: w('cliff down eyrie nest ridge sky watch'),
  },
  lizardfolk: {
    male: [w('Az Chal Is Ket Kuk Mez Oss Quet Sak Sset Tez Tlax Xal Zil Hiss Nok'), w('ek ak thul zan oc ix ass eth uk atl')],
    female: [w('Atz Chi Ish Itz Meh Nahu Ose Sih Ssi Teo Xoch Yss Zih Coa Haa Quil'), w('a ssa itl ani eshi uka ira ez tli ona')],
    house: [w('Bog Cold Dark Deep Fen Green Mire Mud Reed Slow Still Sun Salt'), w('claw crest eye fang maw scale spine tail tongue wader')],
    a: w('Atl Cho Hul Mak Tla Xoc Yax Zot'), b: w('apan chan itz mot pool slough tuk'),
  },
  gnome: {
    male: [w('Alv Bod Bur Dim Erk Fil Gar Ger Kel Mur Nack Orr Seeb Wren Zan Pog'), w('bo kin wick ble dle ner rin pock do ky')],
    female: [w('Bim Break Cara Dun Elly Folk Gren Lini Mard Nyx Orla Pria Sha Tril Winn Zann'), w('a ie bell dee kin lyn mia nab sy wyn')],
    house: [w('Bolt Brass Button Clock Copper Fiddle Fizzle Gear Lamp Nimble Spark Thimble Tinker'), w('bang cog foot glint nook pocket spring twist whistle wright')],
    a: w('Bolt Brass Fidd Gadg Nack Plink Tump Zigg'), b: w('barrow cog dell mound pipe stile top'),
  },
  merfolk: {
    male: [w('Aeg Cal Del Eur Gal Mar Mor Ner Ocean Pal Per Prot Syr Tal Tem Vell'), w('on ius an or as eus ion ar ros ir')],
    female: [w('Aly Cal Cyr Del Gal Halia Ion Leu Meli Nau Per Pro Sedn Thet Xan Ame'), w('a ia ine ora is ella ope ys thea wen')],
    house: [w('Black Bright Coral Deep Drowned Green Hidden Pale Quiet Salt Silver Sunken'), w('Anchor Crown Foam Gate Kelp Lantern Shell Spire Tide Trench')],
    a: w('Abys Brin Kel Nau Sar Shoal Tem Undi'), b: w('anth atoll cove fathom kelp shell trench'),
  },
  undead: {
    male: [w('Az Bal Cad Dra Khar Mal Mor Nef Oss Ra Szar Thal Ul Vel Xar Zeph'), w('ak ar eth ius oth zul mor amon is ax')],
    female: [w('Ach Bel Cal Drus Eres Hek Lil Morv Neph Ossa Sel Thes Ul Vash Xy Zer'), w('a ith ia ura essa yne ora eth ix una')],
    house: [w('Ash Bone Cold Dust Ever Grave Half Long Pale Soul Twice Worm'), w('Born Bound Buried Crowned Eaten Forsaken Risen Silent Sleeping Starved')],
    a: w('Ash Carr Dir Grim Mal Pall Sepul Wight'), b: w('ash cairn dust hush pall tomb wake'),
  },
};

// how a culture writes a house name
export const HOUSE_STYLE = {
  fae: (a, b) => `of the ${a} ${b}`, merfolk: (a, b) => `of the ${a} ${b}`, undead: (a, b) => `the ${a}-${b}`,
};
