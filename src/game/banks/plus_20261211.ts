import { q } from "../quiz";
import type { TriviaQ } from "../types";

/**
 * Weekly batch (job trivia-weekly-20261211, Fri Dec 11 2026, America/Chicago).
 * Why: grow the thinnest topics (games, celebrity) and the other non-local topics, keeping an honest
 * share of diff-3 deep cuts, plus settled current events from 11 Nov to 11 Dec 2026, mostly news since
 * 4 Dec (time-anchored in the prompt). Geography and arts are near saturation and kept small.
 * Quota state at the start: see balance-start.log in the evidence dir; math is capped.
 * Claude Fable 5.2 (via the ai-router, Ryan's PC route) wrote the current-event drafts and source-checked
 * every candidate from public Wikipedia text (current pages fetched 11 Dec 2026; evergreen drafts carried over from the 4 Dec run,
 * written 4 Dec but unused; all source-checked this week). No free cross-check (no keys); re-read in a second pass.
 * Fact-deduped against all of main. No math (capped).
 * Evidence: /workspace/kl-trivia-20261211-logs/.
 */

type PlusCat = "sports" | "political" | "food" | "arts" | "science" | "history" | "nature" | "games" | "celebrity" | "music" | "books" | "geography" | "math";

export const PLUS_20261211: Partial<Record<PlusCat, TriviaQ[]>> = {
	sports: [
		// https://en.wikipedia.org/wiki/Billie_Jean_King
		q("In which US state was Billie Jean King born?", ["Texas", "California", "Florida", "Arizona"], "California", 1),
		// https://en.wikipedia.org/wiki/Billie_Jean_King
		q("Which cigarette brand did Billie Jean King help persuade to sponsor women's tennis in the 1970s?", ["Marlboro", "Lucky Strike", "Benson & Hedges", "Virginia Slims"], "Virginia Slims", 2),
		// https://en.wikipedia.org/wiki/Indianapolis_500
		q("Which race joins the Indianapolis 500 and Monaco Grand Prix in the Triple Crown of Motorsport?", ["24 Hours of Daytona", "Bathurst 1000", "12 Hours of Sebring", "24 Hours of Le Mans"], "24 Hours of Le Mans", 2),
		// https://en.wikipedia.org/wiki/Billie_Jean_King
		q("Billie Jean King's childhood minister Bob Richards was a two-time Olympic champion in which event?", ["Pole vault", "High jump", "Long jump", "Discus throw"], "Pole vault", 3),
		// https://en.wikipedia.org/wiki/Indianapolis_500
		q("Which principal owner paid to repave the Indianapolis Motor Speedway with 3.2 million bricks?", ["Carl G. Fisher", "Barney Oldfield", "Harvey Firestone", "Louis Chevrolet"], "Carl G. Fisher", 3),
		// https://en.wikipedia.org/wiki/2026_Abu_Dhabi_Grand_Prix
		q("At the December 2026 Abu Dhabi Grand Prix, which driver took his maiden Formula One pole position?", ["George Russell", "Isack Hadjar", "Oscar Piastri", "Kimi Antonelli"], "Isack Hadjar", 2),
		// https://en.wikipedia.org/wiki/2026_Abu_Dhabi_Grand_Prix
		q("With his December 2026 victory, how many Abu Dhabi Grand Prix wins had Max Verstappen reached?", ["Four", "Six", "Five", "Seven"], "Six", 2),
		// https://en.wikipedia.org/wiki/2026_Formula_One_World_Championship
		q("Who was Formula One World Drivers' Champion when the 2026 season ended in December 2026?", ["Max Verstappen", "George Russell", "Kimi Antonelli", "Lando Norris"], "Kimi Antonelli", 1),
		// https://en.wikipedia.org/wiki/2026_Formula_One_World_Championship
		q("When the 2026 Formula One season ended in December 2026, which driver was championship runner-up?", ["George Russell", "Oscar Piastri", "Charles Leclerc", "Max Verstappen"], "Max Verstappen", 1),
		// https://en.wikipedia.org/wiki/2026_Formula_One_World_Championship
		q("As of December 2026, Kimi Antonelli was the first Italian F1 champion since which driver?", ["Nino Farina", "Alberto Ascari", "Riccardo Patrese", "Michele Alboreto"], "Alberto Ascari", 2),
		// https://en.wikipedia.org/wiki/Mercedes-Benz_in_Formula_One
		q("As of December 2026, how many Constructors' Championships had the Mercedes F1 team won?", ["Nine", "Seven", "Eight", "Ten"], "Nine", 2),
		// https://en.wikipedia.org/wiki/2026%E2%80%9327_FIS_Alpine_Ski_World_Cup
		q("In December 2026, who won the men's Alpine Ski World Cup giant slalom at Beaver Creek?", ["Lucas Pinheiro Braathen", "Loïc Meillard", "Marco Odermatt", "Stefan Brennsteiner"], "Marco Odermatt", 1),
		// https://en.wikipedia.org/wiki/2026%E2%80%9327_FIS_Alpine_Ski_World_Cup
		q("In December 2026, who won the men's Alpine Ski World Cup super-G at Beaver Creek?", ["Marco Odermatt", "Vincent Kriechmayr", "Stefan Rogentin", "Raphael Haaser"], "Raphael Haaser", 2),
		// https://en.wikipedia.org/wiki/2026%E2%80%9327_FIS_Alpine_Ski_World_Cup
		q("In November 2026, who won the men's Alpine Ski World Cup slalom in Gurgl?", ["Clément Noël", "Tanguy Nef", "Timon Haugan", "Loïc Meillard"], "Timon Haugan", 2),
		// https://en.wikipedia.org/wiki/2026%E2%80%9327_FIS_Alpine_Ski_World_Cup
		q("In December 2026, who finished second in the men's World Cup downhill at Beaver Creek?", ["Stefan Rogentin", "Marco Schwarz", "Vincent Kriechmayr", "Raphael Haaser"], "Marco Schwarz", 2),
		// https://en.wikipedia.org/wiki/2026_World_Aquatics_Swimming_Championships_%2825_m%29
		q("Which city hosted the World Aquatics Swimming Championships (25 m) in December 2026?", ["Budapest", "Singapore", "Melbourne", "Beijing"], "Beijing", 1),
		// https://en.wikipedia.org/wiki/2026_World_Aquatics_Swimming_Championships_%2825_m%29
		q("Who was named Best Male swimmer at the December 2026 short-course World Swimming Championships?", ["Léon Marchand", "Egor Kornev", "Hubert Kós", "Pieter Coetze"], "Léon Marchand", 2),
		// https://en.wikipedia.org/wiki/2026_World_Aquatics_Swimming_Championships_%2825_m%29
		q("Who was named Best Female swimmer at the December 2026 short-course World Swimming Championships?", ["Kate Douglass", "Gretchen Walsh", "Regan Smith", "Summer McIntosh"], "Kate Douglass", 2),
		// https://en.wikipedia.org/wiki/World_Chess_Championship_2026
		q("Which defending champion lost the World Chess Championship match that ended in December 2026?", ["Gukesh Dommaraju", "Ding Liren", "Magnus Carlsen", "Ian Nepomniachtchi"], "Gukesh Dommaraju", 1),
		// https://en.wikipedia.org/wiki/World_Chess_Championship_2026
		q("In December 2026, Javokhir Sindarov became which numbered undisputed World Chess Champion?", ["17th", "18th", "19th", "20th"], "19th", 2),
		// https://en.wikipedia.org/wiki/Lhuan-dre_Pretorius
		q("In December 2026, which South African became the youngest with hundreds in all 3 international formats?", ["Dewald Brevis", "Tristan Stubbs", "Kwena Maphaka", "Lhuan-dre Pretorius"], "Lhuan-dre Pretorius", 1),
		// https://en.wikipedia.org/wiki/Lhuan-dre_Pretorius
		q("In December 2026, Lhuan-dre Pretorius hit his maiden ODI century against which team?", ["Zimbabwe", "Pakistan", "Bangladesh", "Namibia"], "Bangladesh", 2),
		// https://en.wikipedia.org/wiki/2026_SEC_Championship_Game
		q("In December 2026, which team beat Texas to win the SEC Championship Game?", ["Georgia", "Alabama", "Tennessee", "Oklahoma"], "Georgia", 1),
		// https://en.wikipedia.org/wiki/2026_SEC_Championship_Game
		q("In December 2026, which quarterback was named MVP of the SEC Championship Game?", ["Arch Manning", "Gunner Stockton", "Carson Beck", "Ryan Puglisi"], "Gunner Stockton", 2),
		// https://en.wikipedia.org/wiki/2026_SEC_Championship_Game
		q("In December 2026, which stadium hosted the SEC Championship Game?", ["Caesars Superdome", "Mercedes-Benz Stadium", "AT&T Stadium", "Nissan Stadium"], "Mercedes-Benz Stadium", 1),
		// https://en.wikipedia.org/wiki/2026_SEC_Championship_Game
		q("The December 2026 SEC Championship Game was the final one because of the expansion of what?", ["Regular-season schedule", "College Football Playoff", "Big Ten Conference", "NCAA transfer portal"], "College Football Playoff", 2),
		// https://en.wikipedia.org/wiki/2026_ACC_Championship_Game
		q("In December 2026, which team beat Miami 34–31 to win the ACC Championship Game?", ["Wake Forest", "Louisville", "Clemson", "SMU"], "Wake Forest", 1),
	],
	political: [
		// https://en.wikipedia.org/wiki/Antarctic_Treaty_System
		q("What kind of activity does the Antarctic Treaty ban on the continent?", ["Scientific research", "Tourist visits", "Military activity", "Weather observation"], "Military activity", 1),
		// https://en.wikipedia.org/wiki/Good_Friday_Agreement
		q("Who was the UK's leader when the Good Friday Agreement was signed?", ["John Major", "Gordon Brown", "Margaret Thatcher", "Tony Blair"], "Tony Blair", 1),
		// https://en.wikipedia.org/wiki/Antarctic_Treaty_System
		q("South of which latitude does the Antarctic Treaty System define all land and ice shelves as Antarctica?", ["50°S", "60°S", "66°S", "70°S"], "60°S", 2),
		// https://en.wikipedia.org/wiki/Good_Friday_Agreement
		q("Which was the only major Northern Ireland party to oppose the Good Friday Agreement?", ["Ulster Unionist Party", "Democratic Unionist Party", "Sinn Féin", "Alliance Party"], "Democratic Unionist Party", 2),
		// https://en.wikipedia.org/wiki/Monroe_Doctrine
		q("What 1814–1815 European congress left the US fearing a revival of monarchical government?", ["Congress of Berlin", "Congress of Verona", "Congress of Vienna", "Congress of Paris"], "Congress of Vienna", 2),
		// https://en.wikipedia.org/wiki/Antarctic_Treaty_System
		q("On which Antarctic island did marines from HMS Snipe capture two Argentine sailors in 1953?", ["Elephant Island", "Deception Island", "King George Island", "Laurie Island"], "Deception Island", 3),
		// https://en.wikipedia.org/wiki/Camp_David_Accords
		q("Which think tank's report led Carter to seek a comprehensive, multilateral Middle East peace approach?", ["RAND Corporation", "Brookings Institution", "Heritage Foundation", "Hoover Institution"], "Brookings Institution", 3),
		// https://en.wikipedia.org/wiki/Good_Friday_Agreement
		q("Which party to the Good Friday Agreement was linked with the Ulster Volunteer Force?", ["Ulster Democratic Party", "Progressive Unionist Party", "Ulster Unionist Party", "Democratic Unionist Party"], "Progressive Unionist Party", 3),
		// https://en.wikipedia.org/wiki/2026_Gambian_presidential_election
		q("Who won The Gambia's presidential election held in December 2026?", ["Ousainou Darboe", "Talib Ahmed Bensouda", "Adama Barrow", "Almameh Gibba"], "Adama Barrow", 1),
		// https://en.wikipedia.org/wiki/2026_Gambian_presidential_election
		q("Which party's candidate was narrowly beaten by the winner of The Gambia's December 2026 presidential election?", ["National People's Party", "United Democratic Party", "National Reconciliation Party", "People's Progressive Party"], "United Democratic Party", 2),
		// https://en.wikipedia.org/wiki/2026_Gambian_presidential_election
		q("In December 2026, which Gambian ex-interior minister had his Swiss sentence raised to life imprisonment?", ["Ousman Sonko", "Fabakary Jatta", "Yahya Jammeh", "Almameh Gibba"], "Ousman Sonko", 2),
		// https://en.wikipedia.org/wiki/2026_Gambian_presidential_election
		q("Who was the first woman on a Gambian presidential ballot, at the December 2026 election?", ["Fatou Bensouda", "Isatou Touray", "Fatoumata Tambajang", "Isatou Njie-Saidy"], "Isatou Touray", 2),
		// https://en.wikipedia.org/wiki/2026_Northern_Cypriot_parliamentary_election
		q("Which party won the most seats in Northern Cyprus's December 2026 parliamentary election?", ["National Unity Party", "Republican Turkish Party", "Democratic Party", "Rebirth Party"], "Republican Turkish Party", 1),
		// https://en.wikipedia.org/wiki/2026_Northern_Cypriot_parliamentary_election
		q("Who led the CTP to first place in Northern Cyprus's December 2026 parliamentary election?", ["Sıla Usar İncirli", "Ünal Üstel", "Tufan Erhürman", "Erhan Arıklı"], "Sıla Usar İncirli", 2),
		// https://en.wikipedia.org/wiki/2026_Northern_Cypriot_parliamentary_election
		q("Which party returned to Northern Cyprus's parliament with 3 seats in the December 2026 election?", ["People's Party", "Democratic Party", "United Cyprus Party", "Communal Democracy Party"], "Communal Democracy Party", 2),
		// https://en.wikipedia.org/wiki/2026_Israeli_legislative_election
		q("Who became leader of Israel's 38th government when it was formed in December 2026?", ["Naftali Bennett", "Gadi Eisenkot", "Benjamin Netanyahu", "Yair Golan"], "Gadi Eisenkot", 1),
		// https://en.wikipedia.org/wiki/2026_Israeli_legislative_election
		q("Whose government was succeeded when Israel's 38th government was formed in December 2026?", ["Naftali Bennett", "Yair Lapid", "Benjamin Netanyahu", "Benny Gantz"], "Benjamin Netanyahu", 1),
		// https://en.wikipedia.org/wiki/2026_Swiss_Federal_Council_election
		q("In December 2026, who was elected to the Swiss Federal Council to replace Guy Parmelin?", ["Thomas Aeschi", "Michael Graber", "Franz Ruppen", "Marco Chiesa"], "Marco Chiesa", 1),
		// https://en.wikipedia.org/wiki/2026_Swiss_Federal_Council_election
		q("Marco Chiesa, elected to the Swiss Federal Council in December 2026, represented which canton?", ["Zug", "Valais", "Ticino", "Geneva"], "Ticino", 2),
		// https://en.wikipedia.org/wiki/Ignazio_Cassis
		q("As of December 2026, who was President-elect of Switzerland, due to take office on January 1, 2027?", ["Albert Rösti", "Marco Chiesa", "Martin Pfister", "Ignazio Cassis"], "Ignazio Cassis", 1),
		// https://en.wikipedia.org/wiki/Ulrich_Siegmund
		q("In December 2026, who was elected Minister-president of the German state of Saxony-Anhalt?", ["Sven Schulze", "Oliver Kirchner", "Ulrich Siegmund", "Alice Weidel"], "Ulrich Siegmund", 1),
		// https://en.wikipedia.org/wiki/Ulrich_Siegmund
		q("Ulrich Siegmund, who became Saxony-Anhalt's minister-president in December 2026, belongs to which party?", ["CDU", "BSW", "SPD", "AfD"], "AfD", 1),
		// https://en.wikipedia.org/wiki/Ulrich_Siegmund
		q("Whom did Ulrich Siegmund succeed as Minister-president of Saxony-Anhalt in December 2026?", ["Reiner Haseloff", "Oliver Kirchner", "Sven Schulze", "Thomas Staudt"], "Sven Schulze", 2),
		// https://en.wikipedia.org/wiki/Cho_Hee-dae
		q("In December 2026, South Korea's National Assembly impeached which Supreme Court chief justice?", ["Kim Myeong-su", "Yang Sung-tae", "Cho Hee-dae", "Lee Gyun-ryong"], "Cho Hee-dae", 1),
		// https://en.wikipedia.org/wiki/Cho_Hee-dae
		q("Cho Hee-dae's December 2026 impeachment concerned his alleged conduct during which 2024 crisis?", ["Martial law crisis", "Doctors' strike crisis", "Election fraud crisis", "Currency crisis"], "Martial law crisis", 2),
		// https://en.wikipedia.org/wiki/Cho_Hee-dae
		q("After his December 2026 impeachment, Cho Hee-dae was suspended pending a decision by which body?", ["Supreme Court", "National Assembly", "Ministry of Justice", "Constitutional Court"], "Constitutional Court", 2),
		// https://en.wikipedia.org/wiki/New_Uzbekistan_Party
		q("In December 2026, who was elected chair of Uzbekistan's ruling New Uzbekistan Party?", ["Gulnara Karimova", "Saida Mirziyoyeva", "Tanzila Narbayeva", "Lola Karimova"], "Saida Mirziyoyeva", 1),
		// https://en.wikipedia.org/wiki/Constitution_%28132nd_Amendment%29_Bill%2C_2026
		q("In December 2026, India's Parliament passed a bill raising the Lok Sabha's maximum seats from 550 to what?", ["750", "800", "900", "850"], "850", 1),
		// https://en.wikipedia.org/wiki/Constitution_%28132nd_Amendment%29_Bill%2C_2026
		q("Who tabled India's Constitution (132nd Amendment) Bill in the Lok Sabha in November 2026?", ["Amit Shah", "Kiren Rijiju", "Rajnath Singh", "Arjun Ram Meghwal"], "Arjun Ram Meghwal", 2),
		// https://en.wikipedia.org/wiki/Constitution_%28132nd_Amendment%29_Bill%2C_2026
		q("India's 132nd Amendment Bill, passed in December 2026, seeks to reserve what share of seats for women?", ["One-quarter", "One-third", "One-half", "One-fifth"], "One-third", 2),
	],
	food: [
		// https://en.wikipedia.org/wiki/Chicken_tikka_masala
		q("What Indian cheese replaces the chicken in a vegetarian version of tikka masala?", ["Halloumi", "Paneer", "Ricotta", "Feta"], "Paneer", 1),
		// https://en.wikipedia.org/wiki/Mozzarella
		q("Besides cow's milk, mozzarella is traditionally made with the milk of which animal?", ["Bactrian camel", "Lapland reindeer", "Sicilian donkey", "Italian buffalo"], "Italian buffalo", 1),
		// https://en.wikipedia.org/wiki/Quinoa
		q("Which leafy green vegetable is quinoa botanically related to?", ["Lettuce", "Spinach", "Cabbage", "Kale"], "Spinach", 1),
		// https://en.wikipedia.org/wiki/Sauerkraut
		q("From which language did English borrow the word sauerkraut?", ["Dutch", "German", "Danish", "Polish"], "German", 1),
		// https://en.wikipedia.org/wiki/Cheesecake
		q("Which 1390 work, the first English cookbook, holds the earliest known English cheesecake recipe?", ["Forme of Cury", "Boke of Kervynge", "Le Viandier", "Liber Cure Cocorum"], "Forme of Cury", 2),
		// https://en.wikipedia.org/wiki/Mozzarella
		q("What name is given to mozzarella prepared with cow's milk?", ["Fior di panna", "Fior di grano", "Fior di latte", "Fior di campo"], "Fior di latte", 2),
		// https://en.wikipedia.org/wiki/Nutella
		q("Nutella was hailed as the Italian response to which American spread?", ["Peanut butter", "Marshmallow fluff", "Apple butter", "Cream cheese"], "Peanut butter", 2),
		// https://en.wikipedia.org/wiki/Pasteurization
		q("Peter Durand's 1810 patent is credited with introducing which container to food preservation?", ["Wooden cask", "Tin can", "Leather pouch", "Woven basket"], "Tin can", 2),
		// https://en.wikipedia.org/wiki/Quinoa
		q("In which lake's basin was quinoa first grown for human consumption 3,000–4,000 years ago?", ["Lake Maracaibo", "Lake Nicaragua", "Lake Atitlán", "Lake Titicaca"], "Lake Titicaca", 2),
		// https://en.wikipedia.org/wiki/Sriracha
		q("Huy Fong Foods sriracha was first made for American restaurants specializing in what dish?", ["Pad thai", "Ramen", "Phở", "Bánh mì"], "Phở", 2),
		// https://en.wikipedia.org/wiki/Cheesecake
		q("To which Greek goddess was the amphiphon, a cheesecake decorated with lighted candles, offered?", ["Artemis", "Athena", "Demeter", "Hera"], "Artemis", 3),
		// https://en.wikipedia.org/wiki/Chicken_tikka_masala
		q("What was the name of Ali Ahmed Aslam's restaurant, linked to the invention of chicken tikka masala?", ["Moti Mahal", "Shish Mahal", "Koh-i-Noor", "Lal Qila"], "Shish Mahal", 3),
		// https://en.wikipedia.org/wiki/Mozzarella
		q("What is mozzarella called when it is twisted to form a braid?", ["Ciliegine", "Ovolini", "Treccia", "Perlene"], "Treccia", 3),
	],
	arts: [
		// https://en.wikipedia.org/wiki/Batik
		q("Which Indonesian island is especially associated with the sophisticated batik technique?", ["Sumatra", "Sulawesi", "Borneo", "Java"], "Java", 1),
		// https://en.wikipedia.org/wiki/Faberg%C3%A9_egg
		q("For which Christian holiday were the Imperial Fabergé eggs given as gifts?", ["Easter", "Christmas", "Epiphany", "Pentecost"], "Easter", 1),
		// https://en.wikipedia.org/wiki/Faberg%C3%A9_egg
		q("During which war were no Imperial Fabergé eggs made, in 1904 and 1905?", ["Crimean War", "Russo-Japanese War", "Russo-Turkish War", "First World War"], "Russo-Japanese War", 2),
		// https://en.wikipedia.org/wiki/Kabuki
		q("Which former shrine maiden is regarded as the founder of kabuki?", ["Murasaki Shikibu", "Sei Shōnagon", "Izumo no Okuni", "Tomoe Gozen"], "Izumo no Okuni", 2),
		// https://en.wikipedia.org/wiki/Stained_glass
		q("Which metal is added to molten glass to make deep blue stained glass?", ["Cobalt", "Gold", "Iron", "Tin"], "Cobalt", 2),
		// https://en.wikipedia.org/wiki/Batik
		q("Which more established textile type did early Javanese batik compete with?", ["Songket", "Tapa", "Ikat", "Damask"], "Ikat", 3),
		// https://en.wikipedia.org/wiki/Faberg%C3%A9_egg
		q("What name is given to the Imperial Fabergé egg made in 1885?", ["Rosebud Egg", "Swan Egg", "Peacock Egg", "Hen Egg"], "Hen Egg", 3),
		// https://en.wikipedia.org/wiki/Letterboxd
		q("In December 2026, what price was agreed for The New York Times Company to buy Letterboxd?", ["US$330 million", "US$130 million", "US$530 million", "US$930 million"], "US$330 million", 2),
		// https://en.wikipedia.org/wiki/84th_Golden_Globe_Awards
		q("In December 2026, which film led the 84th Golden Globe Awards nominations with nine?", ["Dune: Part Three", "La bola negra", "The Invite", "The Odyssey"], "The Odyssey", 1),
		// https://en.wikipedia.org/wiki/84th_Golden_Globe_Awards
		q("In December 2026, which TV series led the 84th Golden Globe Awards nominations with five?", ["The Pitt", "The Diplomat", "East of Eden", "Beef"], "Beef", 2),
		// https://en.wikipedia.org/wiki/Kennedy_Center_Honors
		q("In December 2026, which venue hosted the Kennedy Center Honors, a first outside the Kennedy Center?", ["Madison Square Garden", "DAR Constitution Hall", "Capital One Arena", "Wolf Trap Filene Center"], "Capital One Arena", 1),
		// https://en.wikipedia.org/wiki/Kennedy_Center_Honors
		q("In December 2026, why was the Kennedy Center Honors ceremony moved to a sports arena?", ["The center's temporary closure", "A stagehands' labor strike", "Fire damage to the stage", "Demand for more seating"], "The center's temporary closure", 2),
		// https://en.wikipedia.org/wiki/Kennedy_Center_Honors
		q("Which actor was among the 2026 Kennedy Center Honors recipients celebrated at the December 2026 ceremony?", ["Andy Garcia", "Dennis Quaid", "Michael Douglas", "Kevin Costner"], "Andy Garcia", 2),
		// https://en.wikipedia.org/wiki/Turner_Prize https://www.tate.org.uk/press/press-releases/turner-prize-2026-shortlist-announced
		q("In December 2026, which artist won the Turner Prize for the spoken-word poem 'The Ruin'?", ["Marguerite Humeau", "Kira Freije", "Tanoa Sasraku", "Simeon Barclay"], "Simeon Barclay", 2),
		// https://en.wikipedia.org/wiki/Turner_Prize https://www.tate.org.uk/press/press-releases/turner-prize-2026-shortlist-announced
		q("The Turner Prize 2026 winner, announced in December 2026, is a spoken-word poem about a journey over which road?", ["M1", "M6", "M25", "M62"], "M62", 3),
		// https://en.wikipedia.org/wiki/Turner_Prize https://www.tate.org.uk/press/press-releases/turner-prize-2026-shortlist-announced
		q("In December 2026, the Turner Prize was won for the first time by what kind of work?", ["A video installation", "A sculpture", "A performance work", "A painting"], "A performance work", 2),
	],
	science: [
		// https://en.wikipedia.org/wiki/Dark_matter
		q("In the Lambda-CDM model, what makes up 68.2% of the universe's mass-energy content?", ["Dark energy", "Ordinary matter", "Dark matter", "Cosmic radiation"], "Dark energy", 1),
		// https://en.wikipedia.org/wiki/Doppler_effect
		q("The Doppler effect is a change in what property of a wave, heard in sound as pitch?", ["Amplitude", "Frequency", "Polarization", "Speed"], "Frequency", 1),
		// https://en.wikipedia.org/wiki/Europa_(moon)
		q("Which astronomer discovered Europa on 8 January 1610?", ["Nicolaus Copernicus", "Christiaan Huygens", "Galileo Galilei", "Tycho Brahe"], "Galileo Galilei", 1),
		// https://en.wikipedia.org/wiki/Kuiper_belt
		q("The Kuiper belt begins at the orbit of which planet?", ["Uranus", "Saturn", "Jupiter", "Neptune"], "Neptune", 1),
		// https://en.wikipedia.org/wiki/ARPANET
		q("Which protocol suite went into production use on the ARPANET on 1 January 1983?", ["X.25", "UUCP", "TCP/IP", "DECnet"], "TCP/IP", 2),
		// https://en.wikipedia.org/wiki/Dark_matter
		q("Whose 1884 Baltimore lectures led to the suggestion that many stars may be dark bodies?", ["Lord Rayleigh", "Lord Rosse", "Lord Lister", "Lord Kelvin"], "Lord Kelvin", 2),
		// https://en.wikipedia.org/wiki/Doppler_effect
		q("Doppler's 1842 treatise proposing his effect concerned the colored light of what objects?", ["Distant comets", "Double stars", "Spiral nebulae", "Outer planets"], "Double stars", 2),
		// https://en.wikipedia.org/wiki/Europa_(moon)
		q("Which European Space Agency mission launched in 2023 will make two flybys of Europa?", ["Rosetta", "Juice", "Gaia", "Euclid"], "Juice", 2),
		// https://en.wikipedia.org/wiki/Kelvin
		q("What was the birth name of the scientist later ennobled as Lord Kelvin?", ["William Rankine", "James Maxwell", "William Thomson", "Michael Faraday"], "William Thomson", 2),
		// https://en.wikipedia.org/wiki/Pluto
		q("In which Arizona city did Percival Lowell found his observatory in 1894?", ["Tucson", "Phoenix", "Flagstaff", "Sedona"], "Flagstaff", 2),
		// https://en.wikipedia.org/wiki/ARPANET
		q("Which French project directed by Louis Pouzin pioneered concepts used in ARPANET's internetworking?", ["Minitel", "Transpac", "RENATER", "CYCLADES"], "CYCLADES", 3),
		// https://en.wikipedia.org/wiki/Dark_matter
		q("Which Dutch astronomer in 1922 was the second person to suggest dark matter from stellar velocities?", ["Willem de Sitter", "Gerard Kuiper", "Jacobus Kapteyn", "Anton Pannekoek"], "Jacobus Kapteyn", 3),
		// https://en.wikipedia.org/wiki/Doppler_effect
		q("Who independently discovered the Doppler effect for electromagnetic waves in 1848?", ["Léon Foucault", "Augustin Fresnel", "Hippolyte Fizeau", "James Clerk Maxwell"], "Hippolyte Fizeau", 3),
		// https://en.wikipedia.org/wiki/Nancy_Grace_Roman_Space_Telescope
		q("In December 2026, NASA released the first raw images from which newly launched space telescope?", ["James Webb", "Nancy Grace Roman", "Chandra X-ray", "Neil Gehrels Swift"], "Nancy Grace Roman", 1),
		// https://en.wikipedia.org/wiki/2026_Ebola_epidemic
		q("As of December 2026, which virus was the cause of the 2026 Ebola epidemic?", ["Zaire virus", "Bundibugyo virus", "Sudan virus", "Taï Forest virus"], "Bundibugyo virus", 2),
		// https://en.wikipedia.org/wiki/2026_Ebola_epidemic
		q("As of early December 2026, which country had by far the most confirmed deaths in the 2026 Ebola epidemic?", ["United Republic of Tanzania", "Federal Republic of Nigeria", "Democratic Republic of the Congo", "Central African Republic"], "Democratic Republic of the Congo", 1),
	],
	history: [
		// https://en.wikipedia.org/wiki/Antikythera_mechanism
		q("The Antikythera mechanism is the oldest known example of what kind of device?", ["Magnetic compass", "Water clock", "Steam engine", "Analog computer"], "Analog computer", 1),
		// https://en.wikipedia.org/wiki/Dead_Sea_Scrolls
		q("In which city are almost all of the Dead Sea Scrolls held?", ["Tel Aviv", "Amman", "Cairo", "Jerusalem"], "Jerusalem", 1),
		// https://en.wikipedia.org/wiki/G%C3%B6bekli_Tepe
		q("Göbekli Tepe is an archaeological site from which prehistoric period?", ["Bronze Age", "Iron Age", "Neolithic", "Paleolithic"], "Neolithic", 1),
		// https://en.wikipedia.org/wiki/Salem_witch_trials
		q("By what method were the nineteen people condemned in the Salem witch trials executed?", ["Burning", "Drowning", "Beheading", "Hanging"], "Hanging", 1),
		// https://en.wikipedia.org/wiki/Antikythera_mechanism
		q("To which city were the items from the Antikythera wreck taken for storage and analysis?", ["Athens", "Thessaloniki", "Heraklion", "Corinth"], "Athens", 2),
		// https://en.wikipedia.org/wiki/Dead_Sea_Scrolls
		q("Which ancient Jewish sect have archaeologists long associated with the Dead Sea Scrolls?", ["Essenes", "Pharisees", "Sadducees", "Zealots"], "Essenes", 2),
		// https://en.wikipedia.org/wiki/G%C3%B6bekli_Tepe
		q("Göbekli Tepe lies in the foothills of which mountain range?", ["Zagros Mountains", "Taurus Mountains", "Caucasus Mountains", "Pontic Mountains"], "Taurus Mountains", 2),
		// https://en.wikipedia.org/wiki/Lewis_and_Clark_Expedition
		q("From which Oregon fort did the Lewis and Clark Expedition begin its return voyage in 1806?", ["Fort Vancouver", "Fort Astoria", "Fort Laramie", "Fort Clatsop"], "Fort Clatsop", 2),
		// https://en.wikipedia.org/wiki/Library_of_Alexandria
		q("What was the larger research institution that included the Library of Alexandria called?", ["Serapeum", "Lyceum", "Stoa", "Mouseion"], "Mouseion", 2),
		// https://en.wikipedia.org/wiki/Luddites
		q("The Luddite movement emerged during the harsh economic climate of which wars?", ["Crimean War", "Seven Years' War", "Napoleonic Wars", "Boer Wars"], "Napoleonic Wars", 2),
		// https://en.wikipedia.org/wiki/Antikythera_mechanism
		q("Which university's team used X-ray tomography to image the Antikythera mechanism in 2005?", ["Durham University", "Cardiff University", "Bristol University", "Glasgow University"], "Cardiff University", 3),
		// https://en.wikipedia.org/wiki/Dead_Sea_Scrolls
		q("Which site contributed Latin texts to the wider Judaean Desert scroll discoveries?", ["Masada", "Herodium", "Machaerus", "Lachish"], "Masada", 3),
		// https://en.wikipedia.org/wiki/G%C3%B6bekli_Tepe
		q("Which nearby contemporary site has architecture and iconography similar to Göbekli Tepe?", ["Karahan Tepe", "Alaca Höyük", "Kültepe", "Hattusa"], "Karahan Tepe", 3),
	],
	nature: [
		// https://en.wikipedia.org/wiki/Anglerfish
		q("What does a male deep-sea anglerfish attach itself to, sometimes fusing with it?", ["A host shark", "A larger female", "A rocky seabed", "A drifting jellyfish"], "A larger female", 1),
		// https://en.wikipedia.org/wiki/Dragonfly
		q("Which close relatives of dragonflies hold their wings folded at rest?", ["Mayflies", "Lacewings", "Damselflies", "Caddisflies"], "Damselflies", 1),
		// https://en.wikipedia.org/wiki/Dung_beetle
		q("Which sense do most dung beetles use to search for dung?", ["Sight", "Hearing", "Touch", "Smell"], "Smell", 1),
		// https://en.wikipedia.org/wiki/Ginkgo_biloba
		q("What color does Ginkgo biloba foliage turn in autumn?", ["Crimson", "Purple", "Yellow", "Brown"], "Yellow", 1),
		// https://en.wikipedia.org/wiki/Anglerfish
		q("Which fins do the pelagic deep-sea anglerfish lack?", ["Dorsal fins", "Pectoral fins", "Pelvic fins", "Caudal fins"], "Pelvic fins", 2),
		// https://en.wikipedia.org/wiki/Dragonfly
		q("By what other name are aquatic dragonfly nymphs known?", ["Dryads", "Nereids", "Naiads", "Sylphs"], "Naiads", 2),
		// https://en.wikipedia.org/wiki/Dung_beetle
		q("What celestial feature does the African dung beetle Scarabaeus satyrus use to navigate?", ["The Milky Way", "The North Star", "Orion's Belt", "The Pleiades"], "The Milky Way", 2),
		// https://en.wikipedia.org/wiki/Ginkgo_biloba
		q("Ginkgo biloba seeds are not true fruits but resemble which fruit?", ["Cherries", "Olives", "Apricots", "Figs"], "Apricots", 2),
		// https://en.wikipedia.org/wiki/Leafcutter_ant
		q("Which leafcutter ant caste contains the smallest workers, which tend the brood and fungus gardens?", ["Minors", "Mediae", "Majors", "Minims"], "Minims", 2),
		// https://en.wikipedia.org/wiki/Naked_mole-rat
		q("What term describes the naked mole-rat's caste-based social structure?", ["Commensalism", "Brood parasitism", "Lekking", "Eusociality"], "Eusociality", 2),
		// https://en.wikipedia.org/wiki/Anglerfish
		q("Which naturalist first grouped the anglerfish together in the 1829 edition of Le Règne Animal?", ["Linnaeus", "Lamarck", "Buffon", "Cuvier"], "Cuvier", 3),
		// https://en.wikipedia.org/wiki/Dragonfly
		q("What common name is given to the giant dragonfly-like Meganisoptera of the Carboniferous?", ["Hawkflies", "Titanflies", "Thunderflies", "Griffenflies"], "Griffenflies", 3),
		// https://en.wikipedia.org/wiki/Dung_beetle
		q("Besides rollers and tunnelers, what is the third functional type of dung beetle?", ["Gliders", "Dwellers", "Hoarders", "Climbers"], "Dwellers", 3),
		// https://en.wikipedia.org/wiki/Shiveluch
		q("In which Russian region did the Shiveluch volcano begin erupting in December 2026?", ["Kamchatka", "Sakhalin", "Chukotka", "Yakutia"], "Kamchatka", 1),
	],
	games: [
		// https://en.wikipedia.org/wiki/Asteroids_(video_game)
		q("What enemy craft periodically cross the screen and fire at the player in Asteroids?", ["Homing missiles", "Flying saucers", "Robot drones", "Space pirates"], "Flying saucers", 1),
		// https://en.wikipedia.org/wiki/Bingo_(American_version)
		q("What is the bingo game host who draws the balls known as?", ["Dealer", "Banker", "Spinner", "Caller"], "Caller", 1),
		// https://en.wikipedia.org/wiki/Craps
		q("During which war did craps explode in popularity among American service members?", ["World War I", "Vietnam War", "World War II", "Korean War"], "World War II", 1),
		// https://en.wikipedia.org/wiki/Hearts_(card_game)
		q("Which operating system bundled the card game Hearts from version 3.1 through version 7?", ["Apple Mac OS", "IBM OS/2", "Commodore AmigaOS", "Microsoft Windows"], "Microsoft Windows", 1),
		// https://en.wikipedia.org/wiki/Magic_8_Ball
		q("In which 1995 film does Woody angrily consult a Magic 8 Ball?", ["Jumanji", "Casper", "Babe", "Toy Story"], "Toy Story", 1),
		// https://en.wikipedia.org/wiki/Asteroids_(video_game)
		q("In Asteroids, what feature makes the ship vanish and reappear at a random spot on screen?", ["Warp jump", "Phase shift", "Blink drive", "Hyperspace"], "Hyperspace", 2),
		// https://en.wikipedia.org/wiki/Bingo_(American_version)
		q("In which country was lotto, a forerunner of bingo, being played by about 1530?", ["Italy", "Spain", "Portugal", "Greece"], "Italy", 2),
		// https://en.wikipedia.org/wiki/Craps
		q("In which city did Bernard de Marigny name a street Rue de Craps?", ["Baton Rouge", "New Orleans", "St. Louis", "Mobile"], "New Orleans", 2),
		// https://en.wikipedia.org/wiki/Final_Fantasy_VII
		q("Which creatures can be caught and ridden on the world map of Final Fantasy VII?", ["Moogles", "Tonberries", "Chocobos", "Cactuars"], "Chocobos", 2),
		// https://en.wikipedia.org/wiki/Foosball
		q("In which country was the International Table Soccer Federation established in 2002?", ["Germany", "France", "Belgium", "Italy"], "France", 2),
		// https://en.wikipedia.org/wiki/Galaga
		q("Which company released Galaga in North America?", ["Williams Electronics", "Atari", "Stern Electronics", "Midway Manufacturing"], "Midway Manufacturing", 2),
		// https://en.wikipedia.org/wiki/Half-Life_(video_game)
		q("Half-Life's GoldSrc engine is a heavily modified version of which game engine?", ["Unreal Engine", "Doom engine", "Quake engine", "Build engine"], "Quake engine", 2),
		// https://en.wikipedia.org/wiki/Hearts_(card_game)
		q("What is the slam called in the Hearts family of card games?", ["Shooting the moon", "Running the table", "Sweeping the deck", "Breaking the bank"], "Shooting the moon", 2),
		// https://en.wikipedia.org/wiki/Magic_8_Ball
		q("As what kind of desk item was the Magic 8 Ball originally sold?", ["Bookend", "Pen holder", "Paperweight", "Desk lamp"], "Paperweight", 2),
		// https://en.wikipedia.org/wiki/Asteroids_(video_game)
		q("Asteroids used hardware that had previously been used for which Atari game?", ["Battlezone", "Lunar Lander", "Tempest", "Missile Command"], "Lunar Lander", 3),
		// https://en.wikipedia.org/wiki/Bingo_(American_version)
		q("What was the 18th-century home version of lotto created in Naples, a bingo forerunner, called?", ["Briscola", "Tombola", "Scopa", "Tarocco"], "Tombola", 3),
		// https://en.wikipedia.org/wiki/Craps
		q("What was craps initially called, after a French word meaning \"pace\" or \"step\"?", ["Chance", "Pass", "Nick", "Bank"], "Pass", 3),
		// https://en.wikipedia.org/wiki/Final_Fantasy_VII
		q("What is the gauge-based combat system used in Final Fantasy VII called?", ["Conditional Turn-Based", "Linear Motion Battle", "Press Turn Combat", "Active Time Battle"], "Active Time Battle", 3),
		// https://en.wikipedia.org/wiki/Foosball
		q("What name did Alejandro Finisterre give the foosball game he patented in Madrid in 1937?", ["babyfoot", "calcetto", "futbolín", "kicker"], "futbolín", 3),
		// https://en.wikipedia.org/wiki/Galaga
		q("Which game followed Galaga in 1984?", ["Gaplus", "Xevious", "Bosconian", "Dig Dug"], "Gaplus", 3),
		// https://en.wikipedia.org/wiki/Game_%26_Watch
		q("Which electronics company made the 4-bit microcontroller that powered Game & Watch devices?", ["Casio", "Toshiba", "Hitachi", "Sharp"], "Sharp", 3),
		// https://en.wikipedia.org/wiki/The_Game_Awards_2026
		q("At The Game Awards 2026, how many awards did Grand Theft Auto VI win?", ["Eight", "Four", "Six", "Ten"], "Eight", 2),
		// https://en.wikipedia.org/wiki/The_Game_Awards_2026
		q("At The Game Awards 2026, who won Best Performance for Grand Theft Auto VI?", ["Manni L. Perez", "Jennifer English", "Melina Juergens", "Troy Baker"], "Manni L. Perez", 2),
		// https://en.wikipedia.org/wiki/The_Game_Awards_2026
		q("In December 2026, which Los Angeles venue hosted The Game Awards 2026?", ["Peacock Theater", "Dolby Theatre", "YouTube Theater", "Crypto.com Arena"], "Peacock Theater", 1),
	],
	celebrity: [
		// https://en.wikipedia.org/wiki/Andy_Kaufman
		q("Which singer did Andy Kaufman hitchhike to Las Vegas to meet in 1969?", ["Frank Sinatra", "Wayne Newton", "Elvis Presley", "Tom Jones"], "Elvis Presley", 1),
		// https://en.wikipedia.org/wiki/Conan_O%27Brien
		q("Which Fox animated sitcom did Conan O'Brien write for from 1991 to 1993?", ["The Simpsons", "Family Guy", "King of the Hill", "Futurama"], "The Simpsons", 1),
		// https://en.wikipedia.org/wiki/Emma_Stone
		q("Which character did Emma Stone play in Marc Webb's Spider-Man films?", ["Mary Jane Watson", "Gwen Stacy", "Felicia Hardy", "Betty Brant"], "Gwen Stacy", 1),
		// https://en.wikipedia.org/wiki/Gene_Kelly
		q("In which American city was Gene Kelly born?", ["Philadelphia", "Boston", "Chicago", "Pittsburgh"], "Pittsburgh", 1),
		// https://en.wikipedia.org/wiki/George_Carlin
		q("George Carlin narrated the American dubs of which children's series about trains?", ["Chuggington", "Dinosaur Train", "Thomas & Friends", "Theodore Tugboat"], "Thomas & Friends", 1),
		// https://en.wikipedia.org/wiki/George_Clooney
		q("In which US state was George Clooney born?", ["Tennessee", "Indiana", "Kentucky", "Virginia"], "Kentucky", 1),
		// https://en.wikipedia.org/wiki/Andy_Kaufman
		q("Which pro wrestler had a staged altercation with Andy Kaufman on David Letterman's show in 1982?", ["Jerry Lawler", "Ric Flair", "Hulk Hogan", "Roddy Piper"], "Jerry Lawler", 2),
		// https://en.wikipedia.org/wiki/Angelina_Jolie
		q("Which Tony Award-winning Best Musical did Angelina Jolie produce in 2024?", ["The Outsiders", "Hadestown", "Kimberly Akimbo", "A Strange Loop"], "The Outsiders", 2),
		// https://en.wikipedia.org/wiki/Bela_Lugosi
		q("Which fellow horror icon co-starred with Bela Lugosi in The Black Cat and The Raven?", ["Lon Chaney Jr.", "Vincent Price", "Peter Lorre", "Boris Karloff"], "Boris Karloff", 2),
		// https://en.wikipedia.org/wiki/Conan_O%27Brien
		q("Which cable channel aired Conan O'Brien's talk show Conan from 2010 to 2021?", ["TNT", "TBS", "FX", "AMC"], "TBS", 2),
		// https://en.wikipedia.org/wiki/Emma_Stone
		q("Which period film was Emma Stone's first collaboration with director Yorgos Lanthimos?", ["Poor Things", "The Lobster", "The Favourite", "Kinds of Kindness"], "The Favourite", 2),
		// https://en.wikipedia.org/wiki/Gene_Wilder
		q("What was Gene Wilder's birth name?", ["Melvin Kaminsky", "Allan Konigsberg", "Jerome Silberman", "Jerome Horwitz"], "Jerome Silberman", 2),
		// https://en.wikipedia.org/wiki/George_Carlin
		q("Which character did George Carlin voice in the 2006 film Cars?", ["Ramone", "Fillmore", "Sarge", "Luigi"], "Fillmore", 2),
		// https://en.wikipedia.org/wiki/George_Clooney
		q("Which political thriller earned George Clooney a Best Picture Oscar as co-producer?", ["Spotlight", "The Artist", "The Hurt Locker", "Argo"], "Argo", 2),
		// https://en.wikipedia.org/wiki/Helen_Mirren
		q("In which Peter Morgan play did Helen Mirren portray Elizabeth II on stage?", ["The Audience", "Frost/Nixon", "The History Boys", "King Charles III"], "The Audience", 2),
		// https://en.wikipedia.org/wiki/Ingrid_Bergman
		q("Which Italian director's affair with Ingrid Bergman caused a scandal in the U.S.?", ["Federico Fellini", "Roberto Rossellini", "Vittorio De Sica", "Luchino Visconti"], "Roberto Rossellini", 2),
		// https://en.wikipedia.org/wiki/Andy_Kaufman
		q("Which Nigerian musician's school visit inspired Andy Kaufman to take up the congas?", ["Babatunde Olatunji", "Fela Kuti", "King Sunny Adé", "Tony Allen"], "Babatunde Olatunji", 3),
		// https://en.wikipedia.org/wiki/Angelina_Jolie
		q("At which acting school did a young Angelina Jolie train for two years?", ["Lee Strasberg Theatre Institute", "Stella Adler Studio of Acting", "Neighborhood Playhouse School", "American Conservatory Theater"], "Lee Strasberg Theatre Institute", 3),
		// https://en.wikipedia.org/wiki/Bela_Lugosi
		q("Under what stage name did Bela Lugosi appear in many Hungarian silent films?", ["Miklós Varga", "Arisztid Olt", "Sándor Kende", "Tibor Halmay"], "Arisztid Olt", 3),
		// https://en.wikipedia.org/wiki/Conan_O%27Brien
		q("What was the profession of Conan O'Brien's mother, Ruth?", ["Pediatrician", "Attorney", "College professor", "Newspaper editor"], "Attorney", 3),
		// https://en.wikipedia.org/wiki/Gene_Kelly
		q("Which 1945 film earned Gene Kelly his Best Actor Oscar nomination?", ["Brigadoon", "Cover Girl", "The Pirate", "Anchors Aweigh"], "Anchors Aweigh", 3),
		// https://en.wikipedia.org/wiki/George_Carlin
		q("What nickname did George Carlin and his friends give their Morningside Heights neighborhood?", ["Little Dublin", "Irish Bronx", "Hell's Annex", "White Harlem"], "White Harlem", 3),
		// https://en.wikipedia.org/wiki/Helen_Mirren
		q("What job did Helen Mirren's exiled Russian grandfather take to support his family in London?", ["Cab driver", "Tailor", "Language tutor", "Hotel porter"], "Cab driver", 3),
		// https://en.wikipedia.org/wiki/Time_Person_of_the_Year
		q("In December 2026, who was named Time's Person of the Year?", ["Sam Altman", "Jensen Huang", "Dario Amodei", "Demis Hassabis"], "Dario Amodei", 1),
		// https://en.wikipedia.org/wiki/Time_Person_of_the_Year
		q("In December 2026, which basketball player was named Time's Athlete of the Year?", ["A'ja Wilson", "Caitlin Clark", "LeBron James", "Jalen Brunson"], "Jalen Brunson", 1),
		// https://en.wikipedia.org/wiki/Time_Person_of_the_Year
		q("In December 2026, who was named Time's Entertainer of the Year?", ["Leonardo DiCaprio", "Nathan Fielder", "Bad Bunny", "Sienna Spiro"], "Nathan Fielder", 2),
		// https://en.wikipedia.org/wiki/Time_Person_of_the_Year
		q("In December 2026, which singer was named Time's Icon of the Year?", ["Bad Bunny", "Elton John", "Taylor Swift", "Dolly Parton"], "Bad Bunny", 2),
	],
	music: [
		// https://en.wikipedia.org/wiki/Barbershop_music
		q("What term describes the unaccompanied singing style in which barbershop music is always performed?", ["A cappella", "Bel canto", "Sotto voce", "Recitative"], "A cappella", 1),
		// https://en.wikipedia.org/wiki/Gospel_music
		q("Which 1920s broadcasting medium greatly increased the audience for gospel music?", ["Television", "Radio", "Jukebox", "Cassette tape"], "Radio", 1),
		// https://en.wikipedia.org/wiki/Lute
		q("Which Near-Eastern instrument descends from the same ancestor as the European lute?", ["Koto", "Ney", "Oud", "Santur"], "Oud", 1),
		// https://en.wikipedia.org/wiki/Mandolin
		q("The mandolin's courses typically share the same tuning as which bowed instrument?", ["Cello", "Violin", "Viola", "Double bass"], "Violin", 1),
		// https://en.wikipedia.org/wiki/Barbershop_music
		q("Which barbershop voice part harmonizes above the melody?", ["Bass", "Tenor", "Baritone", "Lead"], "Tenor", 2),
		// https://en.wikipedia.org/wiki/French_horn
		q("In which century did the name \"French horn\" first come into use?", ["17th century", "15th century", "18th century", "19th century"], "17th century", 2),
		// https://en.wikipedia.org/wiki/Gospel_music
		q("Who spearheaded the gospel choir phenomenon that spread gospel music worldwide?", ["Thomas Dorsey", "Ira D. Sankey", "Dwight L. Moody", "Philip Bliss"], "Thomas Dorsey", 2),
		// https://en.wikipedia.org/wiki/Joni_Mitchell
		q("Which 1974 Joni Mitchell album featured \"Help Me\" and \"Free Man in Paris\"?", ["Ladies of the Canyon", "For the Roses", "Song to a Seagull", "Court and Spark"], "Court and Spark", 2),
		// https://en.wikipedia.org/wiki/Lute
		q("Which accompaniment part did the lute help play during the Baroque music era?", ["Cantus firmus", "Basso continuo", "Solo cadenza", "Descant line"], "Basso continuo", 2),
		// https://en.wikipedia.org/wiki/Moog_synthesizer
		q("At which university was Robert Moog a doctoral student when he began the Moog synthesizer?", ["Columbia University", "Princeton University", "Cornell University", "Syracuse University"], "Cornell University", 2),
		// https://en.wikipedia.org/wiki/Barbershop_music
		q("The barbershop tenor's range and tessitura are similar to which classical voice type?", ["Dramatic baritone", "Bass-baritone", "Countertenor", "Basso profundo"], "Countertenor", 3),
		// https://en.wikipedia.org/wiki/French_horn
		q("What Italian name was used in England for the newer horn fitted with crooks?", ["Corno inglese", "Corno di bassetto", "Corno cromatico", "Corno da tirarsi"], "Corno cromatico", 3),
		// https://en.wikipedia.org/wiki/Gospel_music
		q("Psalm singing in which language did Willie Ruff link to gospel music's call and response?", ["Haitian Creole", "Scottish Gaelic", "Church Latin", "Welsh"], "Scottish Gaelic", 3),
	],
	books: [
		// https://en.wikipedia.org/wiki/Dewey_Decimal_Classification
		q("In which country was the Dewey Decimal Classification first published?", ["United Kingdom", "Canada", "United States", "Germany"], "United States", 1),
		// https://en.wikipedia.org/wiki/Gutenberg_Bible
		q("In which decade was the Gutenberg Bible printed?", ["1350s", "1450s", "1550s", "1650s"], "1450s", 1),
		// https://en.wikipedia.org/wiki/Invisible_Man
		q("Which major American literary prize did Invisible Man win in 1953?", ["Pulitzer Prize for Fiction", "Hugo Award for Best Novel", "National Book Award for Fiction", "O. Henry Award for Fiction"], "National Book Award for Fiction", 1),
		// https://en.wikipedia.org/wiki/Oxford_English_Dictionary
		q("The OED is the principal historical dictionary of which language?", ["German", "English", "French", "Latin"], "English", 1),
		// https://en.wikipedia.org/wiki/A_Wrinkle_in_Time
		q("Which children's literature medal did A Wrinkle in Time win?", ["Caldecott Medal", "Newbery Medal", "Carnegie Medal", "Kate Greenaway Medal"], "Newbery Medal", 2),
		// https://en.wikipedia.org/wiki/Dewey_Decimal_Classification
		q("Melvil Dewey was a founding member of which professional association?", ["American Booksellers Association", "American Library Association", "Modern Language Association", "American Philosophical Society"], "American Library Association", 2),
		// https://en.wikipedia.org/wiki/Epic_of_Gilgamesh
		q("Of which city is Gilgamesh the king in the Epic of Gilgamesh?", ["Babylon", "Lagash", "Uruk", "Eridu"], "Uruk", 2),
		// https://en.wikipedia.org/wiki/Haiku
		q("Haiku began as the opening part of which larger genre of Japanese poetry?", ["Renga", "Kanshi", "Senryū", "Haibun"], "Renga", 2),
		// https://en.wikipedia.org/wiki/Heart_of_Darkness
		q("Heart of Darkness was written when the Congo Free State was which king's private colony?", ["Leopold II", "Albert I", "Wilhelm II", "Victor Emmanuel II"], "Leopold II", 2),
		// https://en.wikipedia.org/wiki/Invisible_Man
		q("Which famous scene from Invisible Man did Ellison publish on its own in 1947?", ["Trial by Fire", "Blood Sport", "Last Stand", "Battle Royal"], "Battle Royal", 2),
		// https://en.wikipedia.org/wiki/A_Wrinkle_in_Time
		q("At which college did A Wrinkle in Time author Madeleine L'Engle earn her degree in English?", ["Vassar College", "Wellesley College", "Smith College", "Barnard College"], "Smith College", 3),
		// https://en.wikipedia.org/wiki/Dewey_Decimal_Classification
		q("Before the Dewey system, US libraries shelved books by acquisition date and which physical trait?", ["Weight", "Height", "Color", "Thickness"], "Height", 3),
		// https://en.wikipedia.org/wiki/Epic_of_Gilgamesh
		q("In which Assyrian king's library ruins were some of the best copies of the Epic of Gilgamesh found?", ["Ashurbanipal", "Sennacherib", "Esarhaddon", "Sargon II"], "Ashurbanipal", 3),
	],
	geography: [
		// https://en.wikipedia.org/wiki/Dari%C3%A9n_Gap
		q("Which long road system through the Americas is interrupted by the Darién Gap?", ["Trans-Amazonian Highway", "Pan-American Highway", "Interoceanic Highway", "Carretera Austral"], "Pan-American Highway", 1),
		// https://en.wikipedia.org/wiki/Dari%C3%A9n_Gap
		q("What cattle disease did the US Department of Agriculture fear a Darién Gap road would spread north?", ["Foot-and-mouth disease", "Bovine tuberculosis", "Mad cow disease", "Rinderpest"], "Foot-and-mouth disease", 2),
		// https://en.wikipedia.org/wiki/Four_Corners_Monument
		q("What legislative package created the New Mexico and Utah Territories near the Four Corners?", ["Missouri Compromise", "Kansas–Nebraska Act", "Gadsden Purchase", "Compromise of 1850"], "Compromise of 1850", 2),
		// https://en.wikipedia.org/wiki/Dari%C3%A9n_Gap
		q("What is the tallest peak in the Darién Gap?", ["Cerro Tacarcuna", "Volcán Barú", "Cerro Chirripó", "Cerro Fábrega"], "Cerro Tacarcuna", 3),
		// https://en.wikipedia.org/wiki/Four_Corners_Monument
		q("The Colorado–Utah border at Four Corners was measured from which reference meridian?", ["Washington meridian", "Greenwich meridian", "Paris meridian", "Philadelphia meridian"], "Washington meridian", 3),
	],
};
