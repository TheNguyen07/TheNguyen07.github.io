import { events, histories } from './subjects.js'
// Illustrative years within each chapter, not claims about when a people or state originated.
const anchors = {
  Japan: [500, 710, 794, 1603, 1868, 1905, 1947],
  China: [-221, -202, 1368, 1644, 1911, 1912, 1949],
  India: [-2500, -250, 1526, 1858, 1947, 1950],
  'United Kingdom': [927, 1000, 1707, 1750, 1800, 1922],
  'United States': [1400, 1750, 1776, 1781, 1787, 1803, 1861],
  France: [-52, 500, 843, 987, 1789, 1792, 1958],
  Italy: [-100, 1720, 1861, 1870, 1946],
  Germany: [962, 1815, 1871, 1910, 1919, 1933, 1945, 1949, 1949, 1990],
  Turkey: [1000, 1453, 1918, 1919, 1923],
  Russia: [1000, 1400, 1547, 1721, 1917, 1922, 1991],
  Brazil: [1400, 1500, 1822, 1840, 1889],
  Egypt: [-2500, -250, 100, 1517, 1867, 1922, 1952],
  Mexico: [500, 1428, 1521, 1535, 1810, 1910],
  Australia: [1600, 1788, 1901, 1986],
  Vietnam: [1054, 1802, 1887, 1946, 1955, 1976],
  'South Korea': [1392, 1897, 1910, 1945, 1948, 1950],
  'North Korea': [1392, 1897, 1910, 1945, 1950],
  Poland: [1569, 1772, 1918, 1952, 1989],
  Canada: [1400, 1608, 1763, 1867, 1982],
  'South Sudan': [1899, 1983, 2011],
  'Czech Republic': [1300, 1867, 1918, 1989, 1993],
  Slovakia: [1100, 1867, 1918, 1989, 1993],
  Ukraine: [1000, 1648, 1917, 1922, 1991],
  Pakistan: [-2500, 1526, 1858, 1947, 1948, 1971],
  Haiti: [1492, 1700, 1791, 1804],
}
// Each row accompanies the matching event and article in subjects.js.
const notes =
  `Egypt|Rulers brought Upper and Lower Egypt together along the Nile. Their double crown represented both lands.|Which two regions did the double crown represent?|Upper and Lower Egypt.|People: Narmer|Geography: Nile
China|The king of Qin conquered the other warring states and took a new title. A shared writing system helped officials govern the empire.|Who became the first emperor of a unified China?|Qin Shi Huang.|People: Qin Shi Huang|Wars: Warring States period
Italy|Octavian received the title Augustus. Rome kept its Senate, but power concentrated in the hands of one ruler.|What title did Octavian receive?|Augustus.|People: Augustus|Politics: Roman Republic
Italy|Odoacer deposed Romulus Augustulus in Italy. The eastern empire continued to govern from Constantinople.|Which imperial capital survived the fall of the West?|Constantinople.|People: Odoacer|Politics: Byzantine Empire
Japan|The court established its capital at Heijō-kyō, now Nara. It modeled the city on the capital of Tang China.|Which Chinese dynasty influenced Nara’s design?|The Tang dynasty.|Culture: Tōdai-ji|Politics: Tang dynasty
Japan|The imperial court moved to the city now called Kyoto. Court writers later produced classics such as The Tale of Genji.|Which modern city was Heian-kyō?|Kyoto.|People: Murasaki Shikibu|Literature: The Tale of Genji
Mongolia|Temüjin united Mongol groups under his leadership. His successors would rule an empire stretching across much of Eurasia.|What name did Temüjin take as ruler?|Genghis Khan.|People: Genghis Khan|Wars: Mongol invasions and conquests
Turkey|Mehmed II captured the Byzantine capital. The city became the center of Ottoman government.|Which empire lost its capital?|The Byzantine Empire.|People: Mehmed II|Politics: Ottoman Empire
The Bahamas|Columbus reached the Caribbean while seeking a western route to Asia. Sustained transatlantic contact spread crops and diseases and accelerated colonization.|Which region did the expedition reach?|The Caribbean.|People: Christopher Columbus|Trade: Columbian exchange
Mexico|Spanish forces and their Indigenous allies defeated the Mexica at their capital. Mexico City grew on its ruins.|What city grew on the site of Tenochtitlan?|Mexico City.|People: Hernán Cortés|Politics: Aztec Empire
Japan|Tokugawa Ieyasu became shogun. His family governed from Edo while the emperor remained in Kyoto.|What is Edo called today?|Tokyo.|People: Tokugawa Ieyasu|Wars: Battle of Sekigahara
United Kingdom|The two kingdoms already shared a monarch. The union created a single parliament for Great Britain.|Which kingdoms joined in 1707?|England and Scotland.|Politics: Parliament of Great Britain|People: Anne, Queen of Great Britain
United States|Colonial delegates declared their separation from Britain. Fighting had already begun and continued for years.|Was the war already underway when the declaration was adopted?|Yes. Fighting began in 1775.|Wars: American Revolutionary War|People: Thomas Jefferson
France|A financial crisis brought representatives of the three estates together. A new National Assembly challenged the king’s authority.|Which political body claimed to represent the nation?|The National Assembly.|People: Louis XVI|Politics: Declaration of the Rights of Man and of the Citizen
Haiti|An uprising by enslaved people in the French colony of Saint-Domingue led to an independent Haiti.|What was the French colony called?|Saint-Domingue.|People: Toussaint Louverture|Politics: Haitian Declaration of Independence
Brazil|Pedro led Brazil’s break with Portugal and became its emperor. Independence preserved a monarchy in Brazil.|Which European country ruled Brazil before independence?|Portugal.|People: Pedro I of Brazil|Politics: Empire of Brazil
Italy|Victor Emmanuel II became king of a united Italy. Rome joined the kingdom later, in 1870.|Which future capital joined in 1870?|Rome.|People: Giuseppe Garibaldi|Wars: Expedition of the Thousand
Japan|The new government replaced shogunal rule with rule in the emperor’s name. It later replaced feudal domains with prefectures.|Which shogunate lost power?|The Tokugawa shogunate.|People: Emperor Meiji|Wars: Boshin War
Germany|Prussia led the formation of a German empire during the war with France. German princes proclaimed Wilhelm I emperor at Versailles.|Which state led unification?|Prussia.|People: Otto von Bismarck|Wars: Franco-Prussian War
Democratic Republic of the Congo|Delegates set rules for colonial claims and trade in Africa. African societies had no representatives at the negotiations.|Who was excluded from the negotiations?|Representatives of African societies.|Politics: Scramble for Africa|People: Leopold II of Belgium
Bosnia and Herzegovina|An assassination in Sarajevo triggered a diplomatic crisis. Mobilizations and declarations of war widened the conflict across Europe.|In which city did the assassination take place?|Sarajevo.|People: Archduke Franz Ferdinand of Austria|Politics: July Crisis
Turkey|The assembly in Ankara abolished the sultanate. The Republic of Turkey followed in 1923.|Which office ended in 1922?|The Ottoman sultanate.|People: Mustafa Kemal Atatürk|Wars: Turkish War of Independence
Poland|Germany invaded Poland. Britain and France declared war on Germany two days later. Fighting in East Asia had already begun.|Which invasion brought Britain and France into the war?|Germany’s invasion of Poland.|Wars: Invasion of Poland|Politics: Molotov–Ribbentrop Pact
United States|The UN Charter came into force after the war. It gave the Security Council primary responsibility for international peace and security.|Which UN body has primary responsibility for peace and security?|The Security Council.|Politics: United Nations Security Council|Treaty: Charter of the United Nations
India|British India was divided into two independent dominions. Millions crossed the new borders amid widespread violence.|Which two dominions emerged?|India and Pakistan.|People: Muhammad Ali Jinnah|Geography: Radcliffe Line
Japan|Japan’s constitution placed sovereignty with the people. The emperor became a symbol of the state.|Who holds sovereignty under the constitution?|The people.|Politics: Article 9 of the Constitution of Japan|People: Hirohito
Ghana|The Gold Coast became independent as Ghana under Kwame Nkrumah. Its independence encouraged other African liberation movements.|What was Ghana’s colonial name?|The Gold Coast.|People: Kwame Nkrumah|Politics: Decolonisation of Africa
Democratic Republic of the Congo|Seventeen African countries gained independence in one year. They included Nigeria and the former Belgian Congo.|How many countries gave this year its nickname?|Seventeen.|People: Patrice Lumumba|Politics: Decolonisation of Africa
Tanzania|Mainland Tanganyika and the islands of Zanzibar formed a union. Its new name combined elements of both names.|What country did the union create?|Tanzania.|People: Julius Nyerere|Geography: Zanzibar
Germany|The Berlin Wall opened in 1989. East Germany formally joined the Federal Republic the following year.|How long after the wall opened did reunification take place?|Less than a year, in October 1990.|Politics: East Germany|People: Helmut Kohl
Russia|The Soviet Union ceased to exist. Its fifteen constituent republics became independent states.|How many republics made up the USSR at dissolution?|Fifteen.|People: Mikhail Gorbachev|Politics: Soviet Union
Czech Republic|A negotiated separation created two independent states. The peaceful split became known as the Velvet Divorce.|Which two countries emerged?|The Czech Republic and Slovakia.|Politics: Velvet Revolution|Geography: Slovakia
Timor-Leste|After Indonesian occupation and a UN transition, Timor-Leste regained independence. Voters had rejected autonomy within Indonesia in 1999.|What is another name for East Timor?|Timor-Leste.|People: Xanana Gusmão|Politics: 1999 East Timorese independence referendum
South Sudan|Voters chose secession in a referendum after a long civil war. Juba became the new country’s capital.|What is South Sudan’s capital?|Juba.|Wars: Second Sudanese Civil War|Politics: 2011 South Sudanese independence referendum
United Kingdom|The UK left the European Union four years after its referendum. A transition period continued through the end of 2020.|In which year did the referendum take place?|2016.|Politics: European Union|People: Boris Johnson
Sweden|Sweden joined the alliance one year after neighboring Finland. It became NATO’s 32nd member.|Which Nordic neighbor joined first?|Finland.|Politics: NATO|Geography: Finland`.split(
    '\n',
  )
export const paths = {
  World: events.map(([year, title, heading, approx], i) => {
    const [place, body, question, answer, ...links] = notes[i].split('|')
    return { i, year, title, heading, approx, place, body, question, answer, links }
  }),
}
for (const [country, titles] of Object.entries(histories)) {
  paths[country] = titles.map((title, i) => {
    const year = anchors[country][i]
    const shared = paths.World.find((x) => x.title === title && x.year === year)
    return { ...shared, title, year, i, heading: shared?.heading || title }
  })
}
