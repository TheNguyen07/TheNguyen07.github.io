// Dates mark individual events. Never extrapolate the reign or the conflict to another year.
// Each row has a source article and a person to follow, who may be on either side.
function track(name, topic, first, last, anchor, place, source, rows) {
  return {
    name,
    topic,
    first,
    last,
    anchor,
    place,
    source,
    stops: rows
      .trim()
      .split('\n')
      .map((line) => {
        const [date, heading, person, event, body, borders] = line.split('|')
        return { year: Number(date), heading, person, event, body, borders }
      }),
  }
}
export const germany = track(
  'Germany',
  'Germany',
  1871,
  1945,
  1942,
  'Germany',
  'https://encyclopedia.ushmm.org/content/en/article/world-war-ii-key-dates',
  `
1871|A German empire under Prussia|Otto von Bismarck|Unification of Germany|During the Franco-Prussian War, the German princes proclaimed Wilhelm I emperor at Versailles.|The new empire excluded Austria. France ceded most of Alsace and part of Lorraine.
1914|World War I begins|Wilhelm II|German invasion of Belgium (1914)|Germany backed Austria-Hungary in the July crisis. German armies crossed neutral Belgium to attack France, bringing Britain into the war.|The invasion route crossed an international border. Belgium remained a separate state under occupation.
1916|World War I · Verdun|Erich von Falkenhayn|Battle of Verdun|Germany attacked the French fortress region in February. After months of fighting, France recaptured much of the ground it had lost.|The lines around Verdun shifted repeatedly. A political map cannot show individual trench positions.
1918|The monarchy falls|Friedrich Ebert|German Revolution of 1918–1919|Military defeat and a spreading revolution brought down the monarchy. Germany signed an armistice on November 11.|The ceasefire ended fighting on the Western Front. The peace settlement came later.
1919|The Treaty of Versailles|Philipp Scheidemann|Treaty of Versailles|Germany signed the treaty on June 28. It took effect in January 1920.|Alsace-Lorraine returned to France. Territory ceded to Poland separated East Prussia from the rest of Germany.
1933|Hitler becomes chancellor|Adolf Hitler|Nazi Germany|President Paul von Hindenburg appointed Hitler chancellor. The Nazis dismantled democratic checks and suppressed political opposition.|A change of regime preceded Germany’s territorial expansion.
1935|The Saar returns to Germany|Adolf Hitler|1935 Saar status referendum|After fifteen years of League of Nations administration, most voters chose union with Germany.|Germany took over the Saar in March. This map series omits some smaller territorial changes.
1936|Troops enter the Rhineland|Adolf Hitler|Remilitarization of the Rhineland|Hitler sent troops into the demilitarized Rhineland in violation of existing treaties.|The Rhineland was already German territory. Military restrictions changed without a border shift.
1938|Austria and the Sudetenland|Adolf Hitler|Anschluss|Germany annexed Austria in March. The Munich Agreement in September forced Czechoslovakia to surrender the Sudetenland.|Austria and the Sudetenland were separate annexations. The map records the Sudetenland change but retains a separate outline for Austria.
1939|World War II · Poland invaded|Adolf Hitler|Invasion of Poland|Germany invaded Poland on September 1. Britain and France declared war two days later. The Soviet Union invaded from the east on September 17.|Germany annexed some Polish territory and occupied other areas. The invaders partitioned Poland.
1940|World War II · France falls|Erich von Manstein|Battle of France|German forces attacked through the Low Countries and the Ardennes. France signed an armistice in June. Britain continued fighting.|German forces occupied northern and western France. A separate administration based in Vichy governed the unoccupied zone.
1941|World War II · The Eastern Front|Adolf Hitler|Operation Barbarossa|On June 22, Germany and its allies invaded the Soviet Union. The German advance stalled outside Moscow. Mobile killing units murdered Jewish civilians behind the front.|The military front moved far beyond Germany’s state borders into Soviet territory.
1942|World War II · The drive to Stalingrad|Adolf Hitler|Battle of Stalingrad|Hitler directed a summer offensive toward the Caucasus oil fields and the Volga. In November, Soviet forces encircled the German Sixth Army at Stalingrad. Its surrender came in 1943.|Germany occupied much of Europe. Occupied land did not automatically become German territory. These lines show political units, not the front at Stalingrad.
1943|World War II · The initiative shifts|Friedrich Paulus|Battle of Kursk|The last German troops trapped at Stalingrad surrendered in February. In July, Germany’s offensive at Kursk failed and Soviet forces counterattacked.|The front moved west across Soviet territory, even where political boundaries stayed fixed.
1944|World War II · Two fronts close in|Dwight D. Eisenhower|Normandy landings|Allied troops landed in Normandy on June 6. Later that month the Soviet Union launched Operation Bagration against Germany’s Army Group Centre.|The Allies liberated Paris in August. Soviet forces advanced through Belarus into Poland.
1945|World War II · Germany surrenders|Karl Dönitz|German Instrument of Surrender|Soviet forces captured Berlin. Hitler died on April 30. German surrender took effect in Europe on May 8.|The Allies divided Germany and Berlin into occupation zones. East and West Germany were established in 1949.
`,
)
export const rome = track(
  'Ancient Rome',
  'Ancient Rome',
  -509,
  476,
  -218,
  'Italy',
  'https://www.worldhistory.org/Roman_Empire/',
  `
-390|The Gallic sack of Rome|Brennus (4th century BC)|Battle of the Allia|After a defeat near the Allia, Rome was sacked by a Gallic force. The traditional date is 390 BCE, though some chronologies place it in 387 or 386 BCE.|A temporary occupation of Rome did not mean permanent Gallic rule in central Italy.
-295|The battle of Sentinum|Quintus Fabius Maximus Rullianus|Battle of Sentinum|Roman armies defeated the Samnites and their Gallic allies during the Third Samnite War.|The victory helped Rome consolidate its power across central Italy.
-280|Pyrrhus arrives in Italy|Pyrrhus of Epirus|Pyrrhic War|Tarentum appealed to Pyrrhus for help against Rome. His forces defeated the Romans at Heraclea.|The fighting concerned control of Greek cities in southern Italy. Tarentum fell to Rome in 272 BCE.
-264|Rome and Carthage fight for Sicily|Gaius Duilius|First Punic War|A dispute at Messana drew Rome and Carthage into a war that lasted until 241 BCE. Rome built a fleet to challenge Carthaginian sea power.|The peace forced Carthage to leave Sicily. Rome gained its first overseas province after the war.
-218|Hannibal crosses the Alps|Hannibal|Second Punic War|Hannibal marched from Iberia through Gaul into Italy. His army defeated the Romans at the Trebia.|The invasion brought fighting into Italy without transferring sovereignty over the peninsula.
-216|Cannae · Rome surrounded|Hannibal|Battle of Cannae|Hannibal’s center gave ground while his wings and cavalry enveloped the Roman army. Rome continued the war despite devastating losses.|Some Italian allies defected, but Rome itself was never taken.
-202|Zama ends Hannibal’s campaign|Scipio Africanus|Battle of Zama|Scipio defeated Hannibal in North Africa. Numidian cavalry under Masinissa helped turn the battle.|The peace of 201 BCE left Carthage without its overseas possessions.
-146|Carthage destroyed|Scipio Aemilianus|Third Punic War|After a long siege, Roman forces captured and destroyed Carthage.|Rome turned former Carthaginian territory into the province of Africa.
-58|Caesar campaigns in Gaul|Julius Caesar|Gallic Wars|Caesar’s campaigns began with fighting against the Helvetii and Ariovistus. Victory gave him wealth, prestige and a loyal army.|Over the following years Rome extended its rule across much of Gaul toward the Rhine.
-52|The siege of Alesia|Vercingetorix|Battle of Alesia|Caesar built one line of fortifications around the defenders and a second facing the relief army. Vercingetorix surrendered.|The defeat broke the main coalition opposing Roman expansion in Gaul.
-49|Caesar crosses the Rubicon|Julius Caesar|Caesar's civil war|Bringing his army into Italy challenged the Senate and ignited civil war with Pompey’s faction.|The Rubicon marked the limit between Caesar’s provincial command and Italy.
-31|Actium · Octavian defeats Antony|Augustus|Battle of Actium|Octavian’s fleet under Agrippa defeated Antony and Cleopatra. The victory left Octavian close to sole control.|Rome annexed Egypt the following year.
-27|Augustus and the principate|Augustus|Principate|Octavian received the title Augustus. Republican offices survived while he held decisive military power.|This political transition did not create a new external frontier.
9|Disaster in the Teutoburg Forest|Arminius|Battle of the Teutoburg Forest|A coalition led by Arminius destroyed three Roman legions under Varus.|Rome later campaigned east of the Rhine again, but the Rhine remained a major frontier.
43|Claudius invades Britain|Claudius|Roman conquest of Britain|Aulus Plautius led the invasion ordered by Claudius. Roman forces took Camulodunum, now Colchester.|Rome gradually extended control over much of Britain, never the entire island.
106|Trajan conquers Dacia|Trajan|Trajan's Dacian Wars|The second war against Decebalus ended with the fall of the Dacian capital.|Rome established a province north of the lower Danube.
117|The eastern frontier under Trajan|Trajan|Trajan's Parthian campaign|Trajan’s armies had advanced into Mesopotamia. After his death, Hadrian abandoned much of the new eastern territory.|Rome’s greatest territorial extent was brief. The nearest atlas snapshot may predate the conquests.
122|Hadrian’s frontier in Britain|Hadrian|Hadrian's Wall|Construction of the wall began during Hadrian’s reign. Forts and gates helped the army monitor movement.|The wall ran across northern England, south of much of today’s Scottish border.
284|Diocletian reorganizes command|Diocletian|Tetrarchy|Diocletian became emperor. In 293 he organized rule under two senior and two junior emperors.|Separate commands divided responsibility within the empire.
312|Constantine wins at Rome|Constantine the Great|Battle of the Milvian Bridge|Constantine defeated Maxentius outside Rome. He became sole emperor only in 324.|The victory secured control of the western part of the empire.
378|Gothic victory at Adrianople|Valens|Battle of Adrianople|Gothic forces defeated the eastern Roman army and killed Emperor Valens.|The battle took place inside the empire, after groups of Goths crossed the Danube.
395|Two imperial courts|Theodosius I|Theodosius I|After Theodosius died, Arcadius governed in the east and Honorius in the west.|The division separated administrations. Both courts claimed Roman political identity.
410|Alaric sacks Rome|Alaric I|Sack of Rome (410)|Alaric’s Visigoths entered and looted Rome. Imperial government in the west survived the attack.|The western court was based at Ravenna. Taking Rome did not end the empire.
476|The western throne falls|Odoacer|Fall of the Western Roman Empire|Odoacer deposed Romulus Augustulus in Italy. Historians often use this as a dividing point for western Roman history.|The eastern Roman Empire continued from Constantinople. The later Holy Roman Empire was a different polity.
`,
)
export const empire = track(
  'Holy Roman Empire',
  'Holy Roman Empire',
  962,
  1806,
  1618,
  'Germany',
  'https://www.worldhistory.org/timeline/Holy_Roman_Empire/',
  `
962|Otto I crowned emperor|Otto I, Holy Roman Emperor|Holy Roman Empire|Pope John XII crowned Otto I in Rome. Historians commonly date the medieval empire from this coronation.|The empire linked a German kingdom with territories in Italy. It was distinct from ancient Rome.
1077|Henry IV at Canossa|Henry IV, Holy Roman Emperor|Investiture Controversy|Henry IV sought absolution from Pope Gregory VII during a struggle over who could appoint bishops.|Bishops also governed territories. Control of appointments meant influence over land and resources.
1122|A compromise at Worms|Henry V, Holy Roman Emperor|Concordat of Worms|Henry V and Pope Callixtus II settled a major stage of the dispute over bishops.|Spiritual office and authority over secular holdings were treated separately.
1176|The Lombard League resists|Frederick Barbarossa|Battle of Legnano|Northern Italian cities defeated Frederick Barbarossa. The Peace of Constance followed in 1183.|Cities retained considerable self-government while recognizing imperial authority.
1214|Otto IV defeated at Bouvines|Otto IV, Holy Roman Emperor|Battle of Bouvines|Philip II of France defeated a coalition including Otto IV. The defeat strengthened Frederick II’s position in the empire.|A battle in present-day France helped decide a contest for imperial power.
1356|The Golden Bull|Charles IV, Holy Roman Emperor|Golden Bull of 1356|Charles IV formalized the role of seven electors in choosing the king who could become emperor.|The electors ruled their own territories. The empire had many centers of authority.
1521|Luther before Charles V|Charles V, Holy Roman Emperor|Diet of Worms|Martin Luther refused to recant his writings. The Edict of Worms declared him an outlaw.|Protection from the elector of Saxony illustrated the limits of imperial enforcement.
1547|Imperial victory at Mühlberg|Charles V, Holy Roman Emperor|Schmalkaldic War|Charles V defeated the Protestant Schmalkaldic League at Mühlberg. The victory did not restore lasting religious unity.|The war pitted the emperor against an alliance of territories inside the empire.
1555|Peace of Augsburg|Ferdinand I, Holy Roman Emperor|Peace of Augsburg|The settlement recognized Catholicism and Lutheranism within the empire. It excluded Calvinism.|Territorial rulers could choose between the recognized confessions for their lands.
1618|Thirty Years’ War · Revolt in Bohemia|Ferdinand II, Holy Roman Emperor|Bohemian Revolt|Protestant nobles threw royal officials from a window in Prague. Resistance to Habsburg rule grew into a wider war.|Bohemia was a kingdom within the empire. Ferdinand was king of Bohemia and became emperor in 1619.
1620|Thirty Years’ War · White Mountain|Frederick V of the Palatinate|Battle of White Mountain|Habsburg and Catholic League forces defeated the Bohemian rebels outside Prague.|The victory restored Habsburg control over Bohemia.
1631|Thirty Years’ War · Sweden intervenes|Gustavus Adolphus|Battle of Breitenfeld (1631)|Swedish and Saxon forces defeated the Catholic League army led by Tilly.|The victory opened much of central Germany to Swedish armies. Military control shifted repeatedly.
1632|Thirty Years’ War · Lützen|Gustavus Adolphus|Battle of Lützen (1632)|Swedish forces held the field against Wallenstein, but their king was killed.|The Swedish intervention continued under new leadership.
1635|Thirty Years’ War · France enters openly|Cardinal Richelieu|Franco-Spanish War (1635–1659)|Catholic France declared war on Habsburg Spain. Rivalry between dynasties cut across religious alliances.|Warfare linked the empire to campaigns in the Spanish Netherlands and along the Rhine.
1648|Thirty Years’ War · Peace of Westphalia|Ferdinand III, Holy Roman Emperor|Peace of Westphalia|Treaties at Münster and Osnabrück ended the war in the empire. France and Spain continued fighting.|Sweden acquired western Pomerania and other holdings. Imperial estates retained extensive powers within the empire.
1683|The siege of Vienna|John III Sobieski|Battle of Vienna|A relief army led by the Polish king broke the Ottoman siege of Vienna.|The Habsburgs and their allies later pushed Ottoman forces back across much of Hungary.
1740|War of the Austrian Succession|Maria Theresa|War of the Austrian Succession|Frederick II of Prussia invaded Silesia after Charles VI died. Maria Theresa defended her Habsburg inheritance.|Prussia gained most of Silesia, shifting power within the empire.
1756|The Seven Years’ War|Frederick the Great|Seven Years' War|Prussia invaded Saxony. Austria sought to regain Silesia in a conflict involving several European powers.|Prussia retained Silesia when the central European war ended in 1763.
1803|Imperial territories reorganized|Francis II, Holy Roman Emperor|German mediatisation|A major settlement transferred many church lands and free cities to larger territorial rulers.|The consolidation dramatically reduced the number of independent imperial estates.
1806|The empire dissolves|Francis II, Holy Roman Emperor|Confederation of the Rhine|Several German rulers joined Napoleon’s Confederation of the Rhine. Francis II laid down the imperial crown on August 6.|The Holy Roman Empire ended. The German Empire proclaimed in 1871 was a separate state.
`,
)

export const tracks = [germany, rome, empire]
export const canonical = (t, y) =>
  t === 'Russia (Soviet Union)' && y >= 1922 && y <= 1990
    ? 'Soviet Union'
    : t === 'Turkey (Ottoman Empire)' && y <= 1922
      ? 'Ottoman Empire'
      : t === 'Germany (Prussia)'
        ? 'Germany'
        : t === 'Italy/Sardinia'
          ? 'Italy'
          : t
export function trackFor(t, y) {
  t = canonical(t)
  if (t === 'Holy Roman Empire') return empire
  if (
    ['Ancient Rome', 'Roman Republic', 'Roman Empire', 'Western Roman Empire'].includes(t) ||
    t.startsWith('Rome (') ||
    (['Rome', 'Italy'].includes(t) && y >= rome.first && y <= 476)
  )
    return rome
  if (t === 'Germany' && y >= 962 && y <= 1806) return empire
  if (['Germany', 'Nazi Germany', 'German Empire', 'Weimar Republic'].includes(t)) return germany
}
export const milestone = (track, year) =>
  track && year >= track.first && year <= track.last
    ? track.stops.findLast((s) => s.year <= year)
    : undefined

export function datedQuery(text) {
  const match = text.trim().match(/^(.+?)(?:\s+in)?[,\s]+(\d{1,4})\s*(BC(?:E)?|CE|AD)?$/i)
  if (!match) return
  const year = Number(match[2]) * (/^BC/i.test(match[3] || '') ? -1 : 1)
  const name = match[1].trim().toLowerCase()
  const alias = {
    rome: rome,
    'roman empire': rome,
    'roman republic': rome,
    hre: empire,
    'nazi germany': germany,
  }
  const track =
    name === 'germany' && year >= 962 && year <= 1806
      ? empire
      : tracks.find((t) => t.name.toLowerCase() === name) || alias[name]
  if (year && track && year >= track.first && year <= track.last) return { track, year }
}

export function activeWar(track, y) {
  if (track === germany) {
    if (y >= 1939 && y <= 1945) return 'World War II'
    if (y >= 1914 && y <= 1918) return 'World War I'
  }
  if (track === empire) {
    if (y >= 1618 && y <= 1648) return "Thirty Years' War"
    if (y >= 1756 && y <= 1763) return "Seven Years' War"
    if (y >= 1740 && y <= 1748) return 'War of the Austrian Succession'
  }
  if (track === rome) {
    if (y >= -264 && y <= -241) return 'First Punic War'
    if (y >= -218 && y <= -201) return 'Second Punic War'
    if (y >= -149 && y <= -146) return 'Third Punic War'
    if (y >= -58 && y <= -50) return 'Gallic Wars'
  }
}
