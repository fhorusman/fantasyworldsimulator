// The shapes a realm's name can take under each government; % is the name of a land, town or clan.
const p = (s) => s.split('|');
export const REALM_NAMES = {
  Kingdom: p('Kingdom of %|Crown of %|Realm of %|% Kingdom|High Kingdom of %'),
  Empire: p('% Empire|Empire of %|Imperium of %|% Imperium|Dominion of %'),
  Duchy: p('Duchy of %|Grand Duchy of %|Archduchy of %|% March|Margraviate of %'),
  Principality: p('Principality of %|% Principate|Princedom of %|Lordship of %'),
  Republic: p('Republic of %|% Commonwealth|Serene Republic of %|% Assembly|Free State of %'),
  Theocracy: p('Holy See of %|Hierocracy of %|Sacred Realm of %|Patriarchate of %|% Temple State'),
  'Merchant League': p('% League|Merchant League of %|% Trading Company|Syndicate of %|% Hansa'),
  'Free City': p('Free City of %|Burgh of %|City-State of %|Free Port of %'),
  'Elven Realm': p('Elven Realm of %|Starlit Realm of %|% Woodrealm|Greenreach of %'),
  'Elder Court': p('Elder Court of %|Council of %|Eldermoot of %|% Conclave'),
  'Hold-Kingdom': p('Hold-Kingdom of %|Underrealm of %|% Holds|Stonecrown of %'),
  Thanedom: p('Thanedom of %|% Thaneship|Hearthlands of %|Jarldom of %'),
  Clan: p('% Clan|Clan of %|% Warband|% Tribe'),
  Horde: p('Horde of %|% Horde|Host of %|Warhost of %'),
  'Fae Court': p('Court of %|Twilight Court of %|Gossamer Court of %|Thorn Court of %|Moonlit Court of %|Mirror Court of %|Dewfall Court of %'),
  'Pack-Clan': p('% Pack|% Prowl|Pack-Lands of %|% Hunt'),
  'Great Tribe': p('Great Tribe of %|% Nation|Hunting Grounds of %|Peoples of %'),
  'Aerie Flight': p('% Flight|Aeries of %|% Skyhold|Windrealm of %'),
  'Mire Confederacy': p('% Mire Confederacy|Fen League of %|Broodlands of %|% Mirehold'),
  'Guild Commonwealth': p('Guilds of %|% Guildmoot|Guildlands of %|% Workshops'),
  'Tidal Kingdom': p('Tidal Kingdom of %|Deep Realm of %|Reefdom of %|% Tidehold'),
  'Blighted Dominion': p('Blight of %|Dread Dominion of %|Gravelands of %|% Necrocracy'),
};

// the land or clan inside a realm's name, for war names and the like
const shapes = Object.values(REALM_NAMES).flat();
const longest = (a, b) => b.length - a.length;
const before = shapes.filter((s) => s.endsWith('%')).map((s) => s.slice(0, -1)).sort(longest);
const after = shapes.filter((s) => s.startsWith('%')).map((s) => s.slice(1)).sort(longest);
export function shortName(realm) {
  let n = realm.name;
  const head = before.find((h) => n.startsWith(h));
  if (head) n = n.slice(head.length);
  else {
    const tail = after.find((t) => n.endsWith(t));
    if (tail) n = n.slice(0, -tail.length);
  }
  return n.replace(/^The /, '');
}
