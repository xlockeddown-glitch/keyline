import { q } from "../quiz";
import type { TriviaQ } from "../types";

/**
 * Weekly batch (job trivia-weekly-20261218, Fri Dec 18 2026, America/Chicago).
 * Why: grow the thinnest topics (games, celebrity) and the other non-local topics, keeping an honest
 * share of diff-3 deep cuts, plus settled current events from 18 Nov to 18 Dec 2026, mostly news since
 * 11 Dec (time-anchored in the prompt). Geography and arts are near saturation and kept small.
 * Quota state at the start: see balance-start.log in the evidence dir; math is capped.
 * Claude Fable 5.2 (via the ai-router, Ryan's PC route) wrote the drafts and source-checked
 * every candidate from public Wikipedia text (current and evergreen pages fetched 18 Dec 2026; evergreen drafts
 * written fresh this week; all source-checked this week). No free cross-check (no keys); re-read in a second pass.
 * Fact-deduped against all of main. No math (capped).
 * Evidence: /workspace/kl-trivia-20261218-logs/.
 */

type PlusCat = "sports" | "political" | "food" | "arts" | "science" | "history" | "nature" | "games" | "celebrity" | "music" | "books" | "geography" | "math";

export const PLUS_20261218: Partial<Record<PlusCat, TriviaQ[]>> = {
	sports: [
		// https://en.wikipedia.org/wiki/America%27s_Cup
		q("Which reigning British monarch watched the first America's Cup race in 1851?", ["King William IV", "King George IV", "King George V", "Queen Victoria"], "Queen Victoria", 1),
		// https://en.wikipedia.org/wiki/America%27s_Cup
		q("Which yacht ended the New York Yacht Club's long hold on the America's Cup in 1983?", ["Australia II", "Gretel II", "Southern Cross", "Kookaburra III"], "Australia II", 2),
		// https://en.wikipedia.org/wiki/Boston_Marathon
		q("What was the Boston Marathon winner's only prize for most of the race's history?", ["Silver cup", "Gold medal", "Olive wreath", "Bronze plaque"], "Olive wreath", 2),
		// https://en.wikipedia.org/wiki/America%27s_Cup
		q("What 1857 document sets the requirements for challenging for the America's Cup?", ["Cowes Charter", "Articles of Race", "Solent Covenant", "Deed of Gift"], "Deed of Gift", 3),
		// https://en.wikipedia.org/wiki/Boston_Marathon
		q("Who won the inaugural Boston Marathon in 1897?", ["Clarence DeMar", "Tom Longboat", "Johnny Kelley", "John J. McDermott"], "John J. McDermott", 3),
		// https://en.wikipedia.org/wiki/2026%E2%80%9327_Grand_Prix_of_Figure_Skating_Final
		q("At the December 2026 Grand Prix of Figure Skating Final, who won the senior men's singles title?", ["Kao Miura", "Ilia Malinin", "Kévin Aymoz", "Adam Siao Him Fa"], "Ilia Malinin", 1),
		// https://en.wikipedia.org/wiki/2026%E2%80%9327_Grand_Prix_of_Figure_Skating_Final
		q("In which Chinese city was the Grand Prix of Figure Skating Final held in December 2026?", ["Shenzhen", "Beijing", "Chongqing", "Shanghai"], "Chongqing", 2),
		// https://en.wikipedia.org/wiki/2026%E2%80%9327_Grand_Prix_of_Figure_Skating_Final
		q("Laurence Fournier Beaudry won ice dance at the December 2026 Grand Prix Final with which partner?", ["Vadym Kolesnik", "Geoffrey Brissaud", "Anthony Ponomarenko", "Guillaume Cizeron"], "Guillaume Cizeron", 2),
		// https://en.wikipedia.org/wiki/Jeremiah_Smith_%28American_football%29
		q("Who won the Heisman Trophy in December 2026?", ["Arch Manning", "Jeremiah Smith", "Julian Sayin", "CJ Carr"], "Jeremiah Smith", 1),
		// https://en.wikipedia.org/wiki/Jeremiah_Smith_%28American_football%29
		q("What position does Jeremiah Smith, winner of the 2026 Heisman Trophy, play?", ["Quarterback", "Wide receiver", "Running back", "Tight end"], "Wide receiver", 1),
		// https://en.wikipedia.org/wiki/Jeremiah_Smith_%28American_football%29
		q("Jeremiah Smith won the 2026 Heisman Trophy while playing for which college team?", ["Alabama Crimson Tide", "Georgia Bulldogs", "Miami Hurricanes", "Ohio State Buckeyes"], "Ohio State Buckeyes", 1),
		// https://en.wikipedia.org/wiki/Jeremiah_Smith_%28American_football%29
		q("Alongside the Heisman Trophy, which award did Jeremiah Smith also win in 2026?", ["Doak Walker Award", "Davey O'Brien Award", "Outland Trophy", "Maxwell Award"], "Maxwell Award", 2),
		// https://en.wikipedia.org/wiki/2026_BWF_World_Tour_Finals
		q("Who won the men's singles title at the 2026 BWF World Tour Finals in December 2026?", ["Christo Popov", "Anders Antonsen", "Kunlavut Vitidsarn", "Alwi Farhan"], "Anders Antonsen", 1),
		// https://en.wikipedia.org/wiki/2026_BWF_World_Tour_Finals
		q("Who won the women's singles title at the 2026 BWF World Tour Finals in December 2026?", ["An Se-young", "Akane Yamaguchi", "Wang Zhiyi", "Chen Yufei"], "Wang Zhiyi", 2),
		// https://en.wikipedia.org/wiki/2026_BWF_World_Tour_Finals
		q("Which pair won the men's doubles at the 2026 BWF World Tour Finals in December 2026?", ["Aaron Chia and Soh Wooi Yik", "Liang Weikeng and Wang Chang", "Kim Won-ho and Seo Seung-jae", "Fajar Alfian and Shohibul Fikri"], "Kim Won-ho and Seo Seung-jae", 2),
		// https://en.wikipedia.org/wiki/2026_BWF_World_Tour_Finals
		q("In which Chinese city were the 2026 BWF World Tour Finals held in December 2026?", ["Hangzhou", "Guangzhou", "Shenzhen", "Chengdu"], "Hangzhou", 2),
		// https://en.wikipedia.org/wiki/2026_FIFA_Intercontinental_Cup
		q("In December 2026, which club won the 2026 FIFA Intercontinental Cup?", ["Borussia Dortmund", "Manchester City", "Paris Saint-Germain", "Atlético Madrid"], "Paris Saint-Germain", 1),
		// https://en.wikipedia.org/wiki/2026_FIFA_Intercontinental_Cup
		q("In December 2026, which club lost the FIFA Intercontinental Cup final to Paris Saint-Germain?", ["Palmeiras", "Auckland FC", "Orlando Pirates", "Mamelodi Sundowns"], "Mamelodi Sundowns", 2),
		// https://en.wikipedia.org/wiki/2026_FIFA_Intercontinental_Cup
		q("At the 2026 FIFA Intercontinental Cup, which Paris Saint-Germain player was named best player?", ["Vitinha", "Marquinhos", "João Neves", "Achraf Hakimi"], "Vitinha", 2),
		// https://en.wikipedia.org/wiki/2026_FIFA_Intercontinental_Cup
		q("In December 2026, which country hosted the final stages of the FIFA Intercontinental Cup?", ["Morocco", "Japan", "Bahrain", "Qatar"], "Qatar", 1),
		// https://en.wikipedia.org/wiki/2027_PDC_World_Darts_Championship
		q("At the 2027 PDC World Darts Championship in December 2026, who beat eighth seed James Wade 3–0?", ["Lisa Ashton", "Fallon Sherrock", "Beau Greaves", "Deta Hedman"], "Beau Greaves", 1),
		// https://en.wikipedia.org/wiki/2027_PDC_World_Darts_Championship
		q("In December 2026, Beau Greaves became the second woman to win a PDC World Championship match after whom?", ["Lisa Ashton", "Fallon Sherrock", "Deta Hedman", "Mikuru Suzuki"], "Fallon Sherrock", 2),
		// https://en.wikipedia.org/wiki/2027_PDC_World_Darts_Championship
		q("In December 2026, the PDC World Darts Championship was held in which Alexandra Palace hall for the first time?", ["Great Hall", "West Hall", "Palm Court", "Panorama Room"], "Great Hall", 2),
	],
	political: [
		// https://en.wikipedia.org/wiki/Federal_Reserve
		q("The Federal Reserve was designed to prevent which crisis of mass withdrawals by depositors?", ["Credit crunches", "Margin calls", "Currency pegs", "Bank runs"], "Bank runs", 1),
		// https://en.wikipedia.org/wiki/Peace_Corps
		q("After training, what is the minimum term Peace Corps members are expected to serve in their host country?", ["Two years", "Six months", "One year", "Four years"], "Two years", 1),
		// https://en.wikipedia.org/wiki/Federal_Reserve
		q("Which Federal Reserve body sets monetary policy by targeting the federal funds rate?", ["Federal Advisory Council", "Financial Stability Oversight Council", "Federal Open Market Committee", "Consumer Advisory Council"], "Federal Open Market Committee", 2),
		// https://en.wikipedia.org/wiki/Peace_Corps
		q("Which senator introduced the first bill to create the Peace Corps in 1957?", ["Lyndon B. Johnson", "J. William Fulbright", "Hubert H. Humphrey", "Estes Kefauver"], "Hubert H. Humphrey", 2),
		// https://en.wikipedia.org/wiki/World_Bank_Group
		q("At which 1944 gathering was the World Bank established alongside the IMF?", ["Bretton Woods Conference", "Yalta Conference", "Tehran Conference", "Dumbarton Oaks Conference"], "Bretton Woods Conference", 2),
		// https://en.wikipedia.org/wiki/Federal_Reserve
		q("Which Federal Reserve publication is named after a pale color?", ["Beige Book", "Ivory Book", "Amber Book", "Slate Book"], "Beige Book", 3),
		// https://en.wikipedia.org/wiki/Peace_Corps
		q("Which labor leader proposed a Peace Corps-style agency in his 1950 article on a \"Total Peace Offensive\"?", ["Walter Reuther", "George Meany", "Jimmy Hoffa", "John L. Lewis"], "Walter Reuther", 3),
		// https://en.wikipedia.org/wiki/Federal_Reserve
		q("Which Nobel laureate argued the Fed's refusal to lend to small banks fed the Great Depression?", ["Paul Samuelson", "Milton Friedman", "Friedrich Hayek", "Robert Solow"], "Milton Friedman", 2),
		// https://en.wikipedia.org/wiki/2026_Indonesian_vice-presidential_election
		q("In December 2026, who was elected Vice President of Indonesia by the People's Consultative Assembly?", ["Sufmi Dasco Ahmad", "Yusril Mahendra", "Sultan Hamengkubuwono X", "Andi Amran Sulaiman"], "Andi Amran Sulaiman", 1),
		// https://en.wikipedia.org/wiki/2026_Indonesian_vice-presidential_election
		q("Whose resignation as Indonesia's vice president led to the special election held in December 2026?", ["Sultan Bachtiar Najamudin", "Sufmi Dasco Ahmad", "Gibran Rakabuming Raka", "Sultan Hamengkubuwono X"], "Gibran Rakabuming Raka", 1),
		// https://en.wikipedia.org/wiki/2026_Indonesian_vice-presidential_election
		q("Before his December 2026 election as Indonesia's vice president, Amran Sulaiman led which ministry?", ["Finance", "Agriculture", "Defense", "Home Affairs"], "Agriculture", 2),
		// https://en.wikipedia.org/wiki/2026_Indonesian_vice-presidential_election
		q("Which Indonesian president nominated the candidates for the December 2026 vice-presidential election?", ["Joko Widodo", "Megawati Sukarnoputri", "Susilo Bambang Yudhoyono", "Prabowo Subianto"], "Prabowo Subianto", 1),
		// https://en.wikipedia.org/wiki/Bart_De_Wever
		q("Which Belgian prime minister resigned in December 2026?", ["Bart De Wever", "Alexander De Croo", "Jan Jambon", "Maxime Prévot"], "Bart De Wever", 1),
		// https://en.wikipedia.org/wiki/Bart_De_Wever
		q("Failed talks on what issue led Bart De Wever to resign as Belgian PM in December 2026?", ["State reform", "Migration policy", "Nuclear energy", "The budget"], "The budget", 2),
		// https://en.wikipedia.org/wiki/Bart_De_Wever
		q("In what capacity did Bart De Wever stay on after resigning as Belgian PM in December 2026?", ["Royal mediator", "Caretaker", "Acting mayor", "Party chairman"], "Caretaker", 2),
		// https://en.wikipedia.org/wiki/2026_Transnistrian_presidential_election
		q("Who won the presidential election held in Transnistria in December 2026?", ["Vitali Neagu", "Vadim Kravchuk", "Vadim Krasnoselsky", "Aleksandr Rozenberg"], "Vitali Neagu", 1),
		// https://en.wikipedia.org/wiki/2026_Transnistrian_presidential_election
		q("Which term-limited president could not run in Transnistria's December 2026 election?", ["Igor Smirnov", "Yevgeny Shevchuk", "Vadim Krasnoselsky", "Aleksandr Rozenberg"], "Vadim Krasnoselsky", 2),
		// https://en.wikipedia.org/wiki/2026_Transnistrian_presidential_election
		q("What post did Vitali Neagu hold when elected Transnistria's president in December 2026?", ["Supreme Council speaker", "Deputy prime minister", "Foreign affairs minister", "Central bank chairman"], "Deputy prime minister", 2),
		// https://en.wikipedia.org/wiki/2026_Transnistrian_presidential_election
		q("Which conglomerate backed Vitali Neagu in Transnistria's December 2026 presidential race?", ["Sheriff", "Lukoil", "Rosneft", "Privat"], "Sheriff", 2),
		// https://en.wikipedia.org/wiki/2026_G20_Miami_summit
		q("Which G20 member was not invited to the 2026 G20 Miami summit, held in December 2026?", ["South Africa", "South Korea", "Saudi Arabia", "Argentina"], "South Africa", 1),
		// https://en.wikipedia.org/wiki/2026_G20_Miami_summit
		q("Which country did not endorse the Doral Declaration at the December 2026 G20 summit?", ["Mexico", "Canada", "China", "Brazil"], "Brazil", 2),
		// https://en.wikipedia.org/wiki/2026_G20_Miami_summit
		q("Which U.K. prime minister attended his first G20 summit in Miami in December 2026?", ["Keir Starmer", "Rishi Sunak", "Andy Burnham", "Wes Streeting"], "Andy Burnham", 1),
		// https://en.wikipedia.org/wiki/2026_G20_Miami_summit
		q("At the December 2026 G20 summit, where did Donald Trump host a dinner for participants?", ["Camp David", "Mar-a-Lago", "Trump Tower", "White House"], "Mar-a-Lago", 2),
		// https://en.wikipedia.org/wiki/Israel%E2%80%93Morocco_relations
		q("In December 2026, who was appointed as Morocco's first ambassador to Israel?", ["Nasser Bourita", "Karima Benyaich", "Omar Hilale", "Zineb Bentahila"], "Zineb Bentahila", 2),
		// https://en.wikipedia.org/wiki/Israel%E2%80%93Morocco_relations
		q("In December 2026, King Mohammed VI appointed Morocco's first ambassador to which country?", ["Iran", "Israel", "Syria", "Algeria"], "Israel", 1),
		// https://en.wikipedia.org/wiki/2026_Dominican_general_election
		q("In December 2026, who won a seventh term as prime minister of Dominica?", ["Thomson Fontaine", "Gregor Nassief", "Roland Royer", "Roosevelt Skerrit"], "Roosevelt Skerrit", 1),
		// https://en.wikipedia.org/wiki/2026_Dominican_general_election
		q("With its December 2026 win, how many consecutive elections had Dominica's ruling Labour Party won?", ["Four", "Six", "Five", "Eight"], "Six", 2),
		// https://en.wikipedia.org/wiki/2026_Dominican_general_election
		q("Which opposition party won four seats in Dominica's December 2026 general election?", ["United Progressive Party", "Team Unity Dominica", "Dominica Freedom Party", "United Workers' Party"], "United Workers' Party", 2),
		// https://en.wikipedia.org/wiki/Impeachment_trial_of_Sara_Duterte
		q("In December 2026, which Philippine vice president was convicted by the Senate in an impeachment trial?", ["Sara Duterte", "Leni Robredo", "Jejomar Binay", "Noli de Castro"], "Sara Duterte", 1),
		// https://en.wikipedia.org/wiki/Impeachment_trial_of_Sara_Duterte
		q("Who presided over Sara Duterte's impeachment trial that ended in December 2026?", ["Francis Escudero", "Gerville Luistro", "Martin Romualdez", "Chel Diokno"], "Francis Escudero", 2),
		// https://en.wikipedia.org/wiki/Impeachment_trial_of_Sara_Duterte
		q("Besides removal, what penalty did the Philippine Senate impose on Sara Duterte in December 2026?", ["Ten-year ban from public office", "Five-year suspended prison term", "Perpetual ban from public office", "Forfeiture of her state pension"], "Perpetual ban from public office", 2),
		// https://en.wikipedia.org/wiki/Gemma_Arias-Vasquez
		q("In December 2026, who became the first woman to serve as Chief Minister of Gibraltar?", ["Gemma Arias-Vasquez", "Samantha Sacramento", "Marlene Hassan Nahon", "Joelle Ladislaus"], "Gemma Arias-Vasquez", 1),
		// https://en.wikipedia.org/wiki/Gemma_Arias-Vasquez
		q("Whom did Gemma Arias-Vasquez succeed as Chief Minister of Gibraltar in December 2026?", ["Joe Bossano", "Fabian Picardo", "Peter Caruana", "Nigel Feetham"], "Fabian Picardo", 2),
		// https://en.wikipedia.org/wiki/Gemma_Arias-Vasquez
		q("In December 2026, Gemma Arias-Vasquez was elected unopposed as leader of which political party?", ["Gibraltar Social Democrats", "Liberal Party of Gibraltar", "Progressive Democratic Party", "Gibraltar Socialist Labour Party"], "Gibraltar Socialist Labour Party", 2),
		// https://en.wikipedia.org/wiki/Gemma_Arias-Vasquez
		q("Before becoming Gibraltar's Chief Minister in December 2026, Gemma Arias-Vasquez was minister for what?", ["Health, Care and Business", "Education, Youth and Sport", "Justice, Trade and Industry", "Housing, Tourism and Transport"], "Health, Care and Business", 2),
		// https://en.wikipedia.org/wiki/Reform_of_the_House_of_Lords
		q("In December 2026, which UK prime minister announced plans to replace the House of Lords?", ["Andy Burnham", "Keir Starmer", "Wes Streeting", "Angela Rayner"], "Andy Burnham", 1),
	],
	food: [
		// https://en.wikipedia.org/wiki/Espresso
		q("In which country did espresso originate?", ["France", "Turkey", "Austria", "Italy"], "Italy", 1),
		// https://en.wikipedia.org/wiki/Fondue
		q("What does the French word fondue literally mean?", ["Dipped", "Shared", "Warmed", "Melted"], "Melted", 1),
		// https://en.wikipedia.org/wiki/Peanut_butter
		q("Who is often wrongly credited as the inventor of peanut butter?", ["George Washington Carver", "Booker T. Washington", "Alexander Graham Bell", "Thomas Alva Edison"], "George Washington Carver", 1),
		// https://en.wikipedia.org/wiki/Scoville_scale
		q("Which compound is the predominant heat component behind the Scoville scale?", ["Piperine", "Allicin", "Menthol", "Capsaicin"], "Capsaicin", 1),
		// https://en.wikipedia.org/wiki/Espresso
		q("What term describes packing and leveling coffee grounds for an espresso?", ["Dosing", "Tamping", "Blooming", "Purging"], "Tamping", 2),
		// https://en.wikipedia.org/wiki/Fondue
		q("What is the traditional name for the communal pot fondue is served in?", ["Cocotte", "Caquelon", "Marmite", "Ramekin"], "Caquelon", 2),
		// https://en.wikipedia.org/wiki/Peanut_butter
		q("Which peanut butter brand did Procter & Gamble introduce in the 1950s?", ["Skippy", "Peter Pan", "Jif", "Black Cat"], "Jif", 2),
		// https://en.wikipedia.org/wiki/Scoville_scale
		q("What was the profession of Wilbur Scoville, creator of the Scoville scale?", ["Botanist", "Physician", "Pharmacist", "Farmer"], "Pharmacist", 2),
		// https://en.wikipedia.org/wiki/Espresso
		q("Who pioneered modern espresso, made with hot water under pressure, in the 1940s?", ["Bialetti", "Gaggia", "Lavazza", "De'Longhi"], "Gaggia", 2),
		// https://en.wikipedia.org/wiki/Fondue
		q("Which organization promoted fondue as a national dish in the 1930s?", ["Swiss Dairy Federation", "Swiss Hoteliers' Guild", "Swiss Tourism Office", "Swiss Cheese Union"], "Swiss Cheese Union", 2),
		// https://en.wikipedia.org/wiki/Espresso
		q("Which Italian verb's past participle gives espresso its name?", ["Spremere", "Esprimere", "Espellere", "Esporre"], "Esprimere", 3),
		// https://en.wikipedia.org/wiki/Fondue
		q("The earliest known recipe for modern cheese fondue comes from a book published in which city?", ["Zürich", "Geneva", "Bern", "Lausanne"], "Zürich", 3),
		// https://en.wikipedia.org/wiki/Peanut_butter
		q("Who obtained the first patent for making peanut butter from roasted peanuts, in 1884?", ["John Landis Mason", "Clarence Birdseye", "Marcellus Gilmore Edson", "Sylvester Graham"], "Marcellus Gilmore Edson", 3),
	],
	arts: [
		// https://en.wikipedia.org/wiki/Mosaic
		q("In which empire did mosaic art flourish from the 6th to the 15th centuries?", ["Mongol Empire", "Inca Empire", "Byzantine Empire", "Carolingian Empire"], "Byzantine Empire", 1),
		// https://en.wikipedia.org/wiki/Mosaic
		q("What name is given to the small cubes of stone or glass used in traditional mosaics?", ["Tesserae", "Voussoirs", "Cabochons", "Intaglios"], "Tesserae", 2),
		// https://en.wikipedia.org/wiki/The_Last_Supper_(Leonardo)
		q("Which duke and patron commissioned Leonardo's The Last Supper?", ["Lorenzo de' Medici", "Cesare Borgia", "Ludovico Sforza", "Federico da Montefeltro"], "Ludovico Sforza", 2),
		// https://en.wikipedia.org/wiki/Ukiyo-e
		q("What does the Japanese art term ukiyo-e translate as in English?", ["Pictures of the rising sun", "Pictures of the fleeting dream", "Pictures of the eastern capital", "Pictures of the floating world"], "Pictures of the floating world", 2),
		// https://en.wikipedia.org/wiki/Mosaic
		q("Which mosaic artist did Pliny the Elder name for his image of doves drinking from a bowl?", ["Apelles of Kos", "Sosus of Pergamon", "Zeuxis of Heraclea", "Myron of Eleutherae"], "Sosus of Pergamon", 3),
		// https://en.wikipedia.org/wiki/The_Last_Supper_(Leonardo)
		q("Which 14th-century writer had described the wall-painting method Leonardo used for The Last Supper?", ["Giorgio Vasari", "Leon Battista Alberti", "Lorenzo Ghiberti", "Cennino Cennini"], "Cennino Cennini", 3),
		// https://en.wikipedia.org/wiki/Mosaic
		q("What Greco-Roman mosaic technique used tiny cubes of 4 millimeters or less for very fine detail?", ["Opus tessellatum", "Opus vermiculatum", "Opus sectile", "Opus reticulatum"], "Opus vermiculatum", 3),
		// https://en.wikipedia.org/wiki/List_of_2026_box_office_number-one_films_in_the_United_States
		q("Which film was No. 1 at the US box office for the weekend ending December 13, 2026?", ["The Hunger Games: Sunrise on the Reaping", "The Super Mario Galaxy Movie", "Zero A.D.: The Birth of Christ", "Avatar: Fire and Ash"], "Zero A.D.: The Birth of Christ", 1),
	],
	science: [
		// https://en.wikipedia.org/wiki/Quantum_mechanics
		q("Whose 1905 paper explained the photoelectric effect, an early step toward quantum mechanics?", ["Niels Bohr", "Isaac Newton", "Albert Einstein", "Marie Curie"], "Albert Einstein", 1),
		// https://en.wikipedia.org/wiki/Richard_Feynman
		q("Which World War II project did physicist Richard Feynman work on?", ["Operation Overlord", "Manhattan Project", "Operation Paperclip", "Operation Torch"], "Manhattan Project", 1),
		// https://en.wikipedia.org/wiki/Schr%C3%B6dinger%27s_cat
		q("Schrödinger's cat is a thought experiment in which branch of physics?", ["General relativity", "Thermodynamics", "Classical mechanics", "Quantum mechanics"], "Quantum mechanics", 1),
		// https://en.wikipedia.org/wiki/Theory_of_relativity
		q("Whose 200-year-old theory of mechanics did the theory of relativity supersede?", ["James Clerk Maxwell", "Michael Faraday", "Niels Bohr", "Isaac Newton"], "Isaac Newton", 1),
		// https://en.wikipedia.org/wiki/Quantum_mechanics
		q("Who solved the black-body radiation problem in 1900 by proposing discrete energy packets?", ["Niels Bohr", "Max Planck", "Ernest Rutherford", "Ludwig Boltzmann"], "Max Planck", 2),
		// https://en.wikipedia.org/wiki/Richard_Feynman
		q("For work in which theory did Richard Feynman share the 1965 Nobel Prize in Physics?", ["Quantum electrodynamics", "Quantum chromodynamics", "Electroweak unification", "Statistical mechanics"], "Quantum electrodynamics", 2),
		// https://en.wikipedia.org/wiki/Schr%C3%B6dinger%27s_cat
		q("What device detects radioactive decay in Schrödinger's cat thought experiment?", ["Cloud chamber", "Bubble chamber", "Photographic plate", "Geiger counter"], "Geiger counter", 2),
		// https://en.wikipedia.org/wiki/Theory_of_relativity
		q("What experiment's results are explained by special relativity's constant light-speed postulate?", ["Davisson–Germer experiment", "Michelson–Morley experiment", "Geiger–Marsden experiment", "Stern–Gerlach experiment"], "Michelson–Morley experiment", 2),
		// https://en.wikipedia.org/wiki/Quantum_mechanics
		q("Who published the 1924 hypothesis that matter particles can have wave properties?", ["Wolfgang Pauli", "Louis de Broglie", "Enrico Fermi", "Arnold Sommerfeld"], "Louis de Broglie", 2),
		// https://en.wikipedia.org/wiki/Richard_Feynman
		q("What household items did young Richard Feynman repair in what was probably his first job?", ["Clocks", "Radios", "Bicycles", "Typewriters"], "Radios", 2),
		// https://en.wikipedia.org/wiki/Quantum_mechanics
		q("What rule finds a probability by squaring the absolute value of a probability amplitude?", ["Hund's rule", "Cramer's rule", "Born rule", "Simpson's rule"], "Born rule", 3),
		// https://en.wikipedia.org/wiki/Richard_Feynman
		q("Which remote land did Richard Feynman dream of traveling to, a quest recounted by Ralph Leighton?", ["Kamchatka", "Tannu Tuva", "Sikkim", "Patagonia"], "Tannu Tuva", 3),
		// https://en.wikipedia.org/wiki/Schr%C3%B6dinger%27s_cat
		q("What explosive did Einstein use to illustrate superposition in letters preceding Schrödinger's cat?", ["Dynamite", "Gunpowder", "Nitroglycerin", "TNT"], "Gunpowder", 3),
		// https://en.wikipedia.org/wiki/Mining_industry_of_Malawi
		q("In December 2026, which Australian company opened the Kangankunde mine in Malawi's Balaka District?", ["Lindian Resources", "Paladin Energy", "Iluka Resources", "Pilbara Minerals"], "Lindian Resources", 2),
		// https://en.wikipedia.org/wiki/Mining_industry_of_Malawi
		q("In December 2026, a mine for which resource opened at Kangankunde in Malawi's Balaka District?", ["Uranium ore", "Rare earths", "Coking coal", "Lithium ore"], "Rare earths", 2),
	],
	history: [
		// https://en.wikipedia.org/wiki/Cold_War
		q("Who became leader of the USSR in 1985 and expanded political freedoms?", ["Leonid Brezhnev", "Yuri Andropov", "Konstantin Chernenko", "Mikhail Gorbachev"], "Mikhail Gorbachev", 1),
		// https://en.wikipedia.org/wiki/Roanoke_Colony
		q("Who made two attempts to found the Roanoke Colony in the 1580s?", ["Sir John Hawkins", "Sir Walter Raleigh", "Sir Martin Frobisher", "Sir Philip Sidney"], "Sir Walter Raleigh", 1),
		// https://en.wikipedia.org/wiki/World_War_I
		q("What organization was established by the 1919 Treaty of Versailles to maintain world peace?", ["United Nations", "Council of Europe", "League of Nations", "Commonwealth of Nations"], "League of Nations", 1),
		// https://en.wikipedia.org/wiki/American_Civil_War
		q("Which city's 1863 siege split the Confederacy in two at the Mississippi River?", ["Memphis", "Natchez", "Baton Rouge", "Vicksburg"], "Vicksburg", 2),
		// https://en.wikipedia.org/wiki/Cold_War
		q("What US program launched in 1948 assisted Western Europe's economic recovery?", ["Dawes Plan", "Marshall Plan", "Lend-Lease", "New Deal"], "Marshall Plan", 2),
		// https://en.wikipedia.org/wiki/Roanoke_Colony
		q("What word did John White find carved into the palisade at Roanoke in 1590?", ["POWHATAN", "SECOTAN", "CHESAPEAKE", "CROATOAN"], "CROATOAN", 2),
		// https://en.wikipedia.org/wiki/World_War_I
		q("Germany's invasion of which country brought the United Kingdom into World War I?", ["Belgium", "Netherlands", "Denmark", "Switzerland"], "Belgium", 2),
		// https://en.wikipedia.org/wiki/Cold_War
		q("What term names the 1970s Cold War period when the US and USSR signed treaties limiting nuclear arsenals?", ["Glasnost", "Perestroika", "Ostpolitik", "Détente"], "Détente", 2),
		// https://en.wikipedia.org/wiki/Roanoke_Colony
		q("What was the name of John White's infant granddaughter in the Roanoke Colony?", ["Priscilla Alden", "Virginia Dare", "Anne Bradstreet", "Mary Chilton"], "Virginia Dare", 2),
		// https://en.wikipedia.org/wiki/American_Civil_War
		q("Which city did William Tecumseh Sherman take at the end of his March to the Sea?", ["Charleston", "Savannah", "Wilmington", "Mobile"], "Savannah", 3),
		// https://en.wikipedia.org/wiki/Cold_War
		q("Which writer used the term cold war in his 1945 essay You and the Atomic Bomb?", ["George Orwell", "Aldous Huxley", "Arthur Koestler", "H. G. Wells"], "George Orwell", 3),
		// https://en.wikipedia.org/wiki/Roanoke_Colony
		q("Which explorer of the Outer Banks mistook Pamlico Sound for the Pacific Ocean in 1524?", ["Juan Ponce de León", "Lucas Vázquez de Ayllón", "Pánfilo de Narváez", "Giovanni da Verrazzano"], "Giovanni da Verrazzano", 3),
		// https://en.wikipedia.org/wiki/Ethel_Caterham
		q("In December 2026, who became the world's oldest person after Ethel Caterham's death?", ["Maria Branyas", "Charlotte Hughes", "Inah Canabarro Lucas", "Naomi Whitehead"], "Naomi Whitehead", 1),
		// https://en.wikipedia.org/wiki/Ethel_Caterham
		q("How old was supercentenarian Ethel Caterham when she died in December 2026?", ["115", "116", "118", "117"], "117", 1),
		// https://en.wikipedia.org/wiki/Ethel_Caterham
		q("Ethel Caterham, the world's oldest person until her death in December 2026, was from which country?", ["England", "Japan", "Brazil", "France"], "England", 1),
		// https://en.wikipedia.org/wiki/Ethel_Caterham
		q("Ethel Caterham, who died in December 2026, was the last surviving subject of which British monarch?", ["George V", "Edward VII", "Victoria", "Edward VIII"], "Edward VII", 2),
		// https://en.wikipedia.org/wiki/Poundland
		q("In December 2026, which businessman bought the UK discount retailer Poundland?", ["Mike Ashley", "Philip Day", "Salim Patel", "Simon Arora"], "Salim Patel", 2),
		// https://en.wikipedia.org/wiki/Poundland
		q("In November 2026, what happened to British variety store chain Poundland?", ["Floated on stock market", "Merged with rival B&M", "Rebranded as Dealz", "Entered administration"], "Entered administration", 1),
		// https://en.wikipedia.org/wiki/Poundland
		q("In December 2026, Poundland was bought by businessman Salim Patel, co-founder of which property group?", ["Adhan", "Landsec", "Hammerson", "Grosvenor"], "Adhan", 2),
	],
	nature: [
		// https://en.wikipedia.org/wiki/Chimpanzee
		q("What do chimpanzees primarily eat?", ["Fruit", "Fish", "Bamboo", "Seaweed"], "Fruit", 1),
		// https://en.wikipedia.org/wiki/Dodo
		q("Which children's story gave the dodo widespread recognition?", ["Alice's Adventures in Wonderland", "The Lion, the Witch and the Wardrobe", "The Wonderful Wizard of Oz", "The Wind in the Willows"], "Alice's Adventures in Wonderland", 1),
		// https://en.wikipedia.org/wiki/Gorilla
		q("What is the leader of a gorilla troop called?", ["Blackback", "Greymane", "Whitecrest", "Silverback"], "Silverback", 1),
		// https://en.wikipedia.org/wiki/Horseshoe_crab
		q("Horseshoe crabs are more closely related to which animal group than to true crabs?", ["Mollusks", "Echinoderms", "Arachnids", "Jellyfish"], "Arachnids", 1),
		// https://en.wikipedia.org/wiki/Chimpanzee
		q("The chimpanzee's species name troglodytes refers to a mythical race of what?", ["Cave-dwellers", "Tree-climbers", "Giant-slayers", "Night-hunters"], "Cave-dwellers", 2),
		// https://en.wikipedia.org/wiki/Dodo
		q("Sailors of which nationality made the first recorded mention of the dodo in 1598?", ["Portuguese", "French", "Dutch", "British"], "Dutch", 2),
		// https://en.wikipedia.org/wiki/Gorilla
		q("Which ancient explorer's account is the source of the word gorilla?", ["Himilco the Navigator", "Pytheas of Massalia", "Scylax of Caryanda", "Hanno the Navigator"], "Hanno the Navigator", 2),
		// https://en.wikipedia.org/wiki/Horseshoe_crab
		q("A chemical in horseshoe crab blood is used to detect what contaminants?", ["Heavy metal ions", "Pesticide residues", "Radioactive isotopes", "Bacterial endotoxins"], "Bacterial endotoxins", 2),
		// https://en.wikipedia.org/wiki/Seahorse
		q("What is the genus name of the seahorses?", ["Syngnathus", "Hippocampus", "Phycodurus", "Phyllopteryx"], "Hippocampus", 2),
		// https://en.wikipedia.org/wiki/Chimpanzee
		q("Chimpanzees belong to which taxonomic family, known as the great apes?", ["Hylobatidae", "Hominidae", "Cercopithecidae", "Lemuridae"], "Hominidae", 2),
		// https://en.wikipedia.org/wiki/Chimpanzee
		q("Which Dutch anatomist used the name 'orang-outang' for a chimpanzee or bonobo in 1641?", ["Frederik Ruysch", "Jan Swammerdam", "Nicolaes Tulp", "Herman Boerhaave"], "Nicolaes Tulp", 3),
		// https://en.wikipedia.org/wiki/Dodo
		q("Which extinct flightless bird was the dodo's closest relative?", ["Réunion ibis", "Rodrigues solitaire", "Great auk", "Passenger pigeon"], "Rodrigues solitaire", 3),
		// https://en.wikipedia.org/wiki/Gorilla
		q("Under what name did Andrew Battel mention the gorilla in 1625?", ["Pongo", "Jocko", "Mandrill", "Simia"], "Pongo", 3),
	],
	games: [
		// https://en.wikipedia.org/wiki/Angry_Birds
		q("What do the birds defend from their enemies in the Angry Birds games?", ["Their gold", "Their seeds", "Their eggs", "Their crown"], "Their eggs", 1),
		// https://en.wikipedia.org/wiki/Commodore_64
		q("What does the 64 in the Commodore 64's name refer to?", ["Its number of colors", "Its processor bit width", "Its number of keys", "Its amount of RAM"], "Its amount of RAM", 1),
		// https://en.wikipedia.org/wiki/Frogger
		q("In Frogger, what must the frogs dodge before they reach the river?", ["Road traffic", "Falling rocks", "Rolling barrels", "Swooping birds"], "Road traffic", 1),
		// https://en.wikipedia.org/wiki/Guitar_Hero
		q("Which music game series did Guitar Hero developer Harmonix create after MTV Games bought it?", ["Rocksmith", "SingStar", "Just Dance", "Rock Band"], "Rock Band", 1),
		// https://en.wikipedia.org/wiki/Lego
		q("In which country is the Lego Group based?", ["Sweden", "Norway", "Germany", "Denmark"], "Denmark", 1),
		// https://en.wikipedia.org/wiki/Nintendo_64
		q("What console did Nintendo release in 2001 as the successor to the Nintendo 64?", ["GameCube", "Wii", "Wii U", "Virtual Boy"], "GameCube", 1),
		// https://en.wikipedia.org/wiki/Angry_Birds
		q("Angry Birds owner Rovio Entertainment is a subsidiary of which company?", ["Sega", "Nintendo", "Capcom", "Konami"], "Sega", 2),
		// https://en.wikipedia.org/wiki/Commodore_64
		q("Which computer beat the Commodore 64 to be the most popular in the UK?", ["BBC Micro", "ZX Spectrum", "Amstrad CPC 464", "Acorn Electron"], "ZX Spectrum", 2),
		// https://en.wikipedia.org/wiki/Frogger
		q("Which company developed the 1981 arcade game Frogger?", ["Namco", "Taito", "Nintendo", "Konami"], "Konami", 2),
		// https://en.wikipedia.org/wiki/Guitar_Hero
		q("Which studio known for Tony Hawk games took over development of the Guitar Hero series?", ["Neversoft", "Treyarch", "Infinity Ward", "Raven Software"], "Neversoft", 2),
		// https://en.wikipedia.org/wiki/Lego
		q("What does the Danish phrase \"leg godt\", the source of the name Lego, mean?", ["Build high", "Good toy", "Play well", "Little brick"], "Play well", 2),
		// https://en.wikipedia.org/wiki/Nintendo_64
		q("Which American magazine named the Nintendo 64 1996's Machine of the Year?", ["Newsweek", "Wired", "Forbes", "Time"], "Time", 2),
		// https://en.wikipedia.org/wiki/PlayStation_(console)
		q("Who conceived the PlayStation and was dubbed its \"Father\"?", ["Hiroshi Yamauchi", "Gunpei Yokoi", "Ken Kutaragi", "Hideo Kojima"], "Ken Kutaragi", 2),
		// https://en.wikipedia.org/wiki/Sonic_the_Hedgehog_(1991_video_game)
		q("What powerful objects does Doctor Robotnik seek in Sonic the Hedgehog (1991)?", ["Power Stars", "Chaos Emeralds", "Time Crystals", "Dream Stones"], "Chaos Emeralds", 2),
		// https://en.wikipedia.org/wiki/Street_Fighter_II
		q("What is the subtitle of the original 1991 Street Fighter II?", ["The Final Challenge", "The Global Brawl", "The World Warrior", "The Iron Fist"], "The World Warrior", 2),
		// https://en.wikipedia.org/wiki/Super_Mario_Bros.
		q("Who directed and produced the 1985 video game Super Mario Bros.?", ["Hideo Kojima", "Shigeru Miyamoto", "Gunpei Yokoi", "Yuji Naka"], "Shigeru Miyamoto", 2),
		// https://en.wikipedia.org/wiki/Angry_Birds
		q("Which Adobe Flash game inspired the physics-based gameplay of Angry Birds?", ["Line Rider", "Crush the Castle", "Bloons Tower Defense", "Desktop Tower Defense"], "Crush the Castle", 3),
		// https://en.wikipedia.org/wiki/Commodore_64
		q("What was the name of the custom audio chip designed for the Commodore 64?", ["POKEY", "Paula", "SID", "TIA"], "SID", 3),
		// https://en.wikipedia.org/wiki/Frogger
		q("Frogger's opening tune comes from which Japanese children's song?", ["Inu no Omawarisan", "Kaeru no Gasshou", "Donguri Korokoro", "Momotaro-san no Uta"], "Inu no Omawarisan", 3),
		// https://en.wikipedia.org/wiki/Guitar_Hero
		q("Which Konami arcade game inspired RedOctane to create Guitar Hero?", ["GuitarFreaks", "DrumMania", "Beatmania", "Pop'n Music"], "GuitarFreaks", 3),
		// https://en.wikipedia.org/wiki/Lego
		q("Which English toymaker invented the self-locking bricks that inspired Lego?", ["Frank Hornby", "William Britain", "Jack Odell", "Hilary Page"], "Hilary Page", 3),
		// https://en.wikipedia.org/wiki/Nintendo_64
		q("Which Japan-only Nintendo 64 peripheral added internet connectivity and magnetic disk storage?", ["64DD", "Satellaview", "e-Reader", "Transfer Pak"], "64DD", 3),
		// https://en.wikipedia.org/wiki/2026_in_video_games
		q("In December 2026, plans were announced to merge Electronic Arts with which gaming company?", ["Savvy Games Group", "Embracer Group", "Tencent Games", "Take-Two Interactive"], "Savvy Games Group", 1),
		// https://en.wikipedia.org/wiki/2026_in_video_games
		q("In December 2026, who was named to lead the company formed by Electronic Arts' announced merger?", ["Strauss Zelnick", "Andrew Wilson", "Bobby Kotick", "Phil Spencer"], "Andrew Wilson", 2),
		// https://en.wikipedia.org/wiki/2026_in_video_games
		q("In November 2026, which long-awaited game earned US$3.79 billion in day-one sales?", ["The Elder Scrolls VI", "Red Dead Redemption 3", "Grand Theft Auto VI", "Half-Life 3"], "Grand Theft Auto VI", 1),
		// https://en.wikipedia.org/wiki/2026_in_video_games
		q("When Grand Theft Auto VI launched in November 2026, how long had it been since the previous entry?", ["Eight years", "Ten years", "Sixteen years", "Thirteen years"], "Thirteen years", 1),
	],
	celebrity: [
		// https://en.wikipedia.org/wiki/Al_Pacino
		q("Which character did Al Pacino play in The Godfather and its two sequels?", ["Sonny Corleone", "Fredo Corleone", "Michael Corleone", "Vito Corleone"], "Michael Corleone", 1),
		// https://en.wikipedia.org/wiki/Bette_Davis
		q("In which 1950 film did Bette Davis play a fading Broadway star?", ["Sunset Boulevard", "Born Yesterday", "All About Eve", "A Star Is Born"], "All About Eve", 1),
		// https://en.wikipedia.org/wiki/Halle_Berry
		q("Which mutant superhero did Halle Berry play in the X-Men film series?", ["Storm", "Rogue", "Mystique", "Jean Grey"], "Storm", 1),
		// https://en.wikipedia.org/wiki/James_Stewart
		q("Which 1946 Frank Capra film starring James Stewart became a beloved classic?", ["Miracle on 34th Street", "The Best Years of Our Lives", "Meet Me in St. Louis", "It's a Wonderful Life"], "It's a Wonderful Life", 1),
		// https://en.wikipedia.org/wiki/Marlon_Brando
		q("In which 1978 superhero film did Marlon Brando star?", ["Superman", "Batman", "Flash Gordon", "Spider-Man"], "Superman", 1),
		// https://en.wikipedia.org/wiki/Bette_Davis
		q("Bette Davis won her second Academy Award playing an 1850s Southern belle in which 1938 film?", ["Gone with the Wind", "Jezebel", "Bringing Up Baby", "Pygmalion"], "Jezebel", 2),
		// https://en.wikipedia.org/wiki/Clark_Gable
		q("Which 1934 Frank Capra film won Clark Gable the Academy Award for Best Actor?", ["It Happened One Night", "Mr. Deeds Goes to Town", "Manhattan Melodrama", "Twentieth Century"], "It Happened One Night", 2),
		// https://en.wikipedia.org/wiki/Halle_Berry
		q("In which James Bond film did Halle Berry play Jinx?", ["Tomorrow Never Dies", "The World Is Not Enough", "Die Another Day", "GoldenEye"], "Die Another Day", 2),
		// https://en.wikipedia.org/wiki/James_Stewart
		q("For which 1940 film did James Stewart win the Academy Award for Best Actor?", ["The Philadelphia Story", "The Shop Around the Corner", "The Grapes of Wrath", "His Girl Friday"], "The Philadelphia Story", 2),
		// https://en.wikipedia.org/wiki/Marlon_Brando
		q("Marlon Brando won an Oscar for playing dockworker Terry Malloy in which 1954 film?", ["On the Waterfront", "Rebel Without a Cause", "From Here to Eternity", "East of Eden"], "On the Waterfront", 2),
		// https://en.wikipedia.org/wiki/Matt_Damon
		q("Which character did Matt Damon play in the Ocean's film series?", ["Danny Ocean", "Rusty Ryan", "Linus Caldwell", "Basher Tarr"], "Linus Caldwell", 2),
		// https://en.wikipedia.org/wiki/Robert_Downey_Jr.
		q("Whom did Robert Downey Jr. portray in a 1992 biopic that earned him a BAFTA Award?", ["Charlie Chaplin", "Buster Keaton", "Harold Lloyd", "Groucho Marx"], "Charlie Chaplin", 2),
		// https://en.wikipedia.org/wiki/Scarlett_Johansson
		q("For which 2003 film did Scarlett Johansson win the BAFTA Award for Best Actress?", ["Something's Gotta Give", "House of Sand and Fog", "Lost in Translation", "Cold Mountain"], "Lost in Translation", 2),
		// https://en.wikipedia.org/wiki/Sophia_Loren
		q("For which 1960 film did Sophia Loren win the Academy Award for Best Actress?", ["La Dolce Vita", "Two Women", "L'Avventura", "La Strada"], "Two Women", 2),
		// https://en.wikipedia.org/wiki/Al_Pacino
		q("Which Sicilian town did Al Pacino's maternal grandparents emigrate from?", ["Taormina", "Corleone", "Cefalù", "Marsala"], "Corleone", 3),
		// https://en.wikipedia.org/wiki/Bette_Davis
		q("In which 1934 film did Bette Davis have her critical breakthrough playing a vulgar waitress?", ["It Happened One Night", "The Thin Man", "Of Human Bondage", "Imitation of Life"], "Of Human Bondage", 3),
		// https://en.wikipedia.org/wiki/Clark_Gable
		q("Which play inspired Clark Gable to become an actor when he saw it at age 17?", ["The Garden of Allah", "Peg o' My Heart", "The Bird of Paradise", "East Is West"], "The Bird of Paradise", 3),
		// https://en.wikipedia.org/wiki/Halle_Berry
		q("What kind of Ohio landmark was Halle Berry named after?", ["Concert hall", "Movie theater", "Department store", "Railway station"], "Department store", 3),
		// https://en.wikipedia.org/wiki/James_Stewart
		q("What kind of business did James Stewart's father run in Indiana, Pennsylvania?", ["Funeral home", "Drug store", "Hardware store", "Print shop"], "Hardware store", 3),
		// https://en.wikipedia.org/wiki/Marlon_Brando
		q("Which acting teacher's influence did Marlon Brando come under in the 1940s?", ["Stella Adler", "Uta Hagen", "Sanford Meisner", "Viola Spolin"], "Stella Adler", 3),
	],
	music: [
		// https://en.wikipedia.org/wiki/Ray_Charles
		q("Which sense did Ray Charles lose as a child?", ["Hearing", "Smell", "Taste", "Vision"], "Vision", 1),
		// https://en.wikipedia.org/wiki/Rumours_(album)
		q("Which single from Rumours reached number one on the US Billboard Hot 100?", ["Go Your Own Way", "Dreams", "Don't Stop", "You Make Loving Fun"], "Dreams", 1),
		// https://en.wikipedia.org/wiki/Ray_Charles
		q("Which US state is named in the title of Ray Charles's first Billboard Hot 100 No. 1 hit?", ["Alabama", "Tennessee", "Georgia", "Louisiana"], "Georgia", 1),
		// https://en.wikipedia.org/wiki/Kind_of_Blue
		q("Which record label released Kind of Blue in 1959?", ["Columbia Records", "Blue Note Records", "Prestige Records", "Verve Records"], "Columbia Records", 2),
		// https://en.wikipedia.org/wiki/Ray_Charles
		q("What nickname did Ray Charles's contemporaries often use for him?", ["The Maestro", "The Genius", "The Professor", "The Wizard"], "The Genius", 2),
		// https://en.wikipedia.org/wiki/Rumours_(album)
		q("Which award did Rumours win at the 1978 Grammy Awards?", ["Album of the Year", "Record of the Year", "Song of the Year", "Best New Artist"], "Album of the Year", 2),
		// https://en.wikipedia.org/wiki/Thriller_(album)
		q("Which producer of Off the Wall reunited with Michael Jackson to make Thriller?", ["Giorgio Moroder", "Nile Rodgers", "Arif Mardin", "Quincy Jones"], "Quincy Jones", 2),
		// https://en.wikipedia.org/wiki/Kind_of_Blue
		q("Which Kind of Blue saxophonist later expanded its modal approach in his own solo career?", ["Sonny Rollins", "Wayne Shorter", "Stan Getz", "John Coltrane"], "John Coltrane", 2),
		// https://en.wikipedia.org/wiki/Ray_Charles
		q("With which record label did Ray Charles pioneer soul music during the 1950s?", ["Atlantic Records", "Motown Records", "Stax Records", "Chess Records"], "Atlantic Records", 2),
		// https://en.wikipedia.org/wiki/Kind_of_Blue
		q("Which pianist replaced Bill Evans on the Kind of Blue track \"Freddie Freeloader\"?", ["Wynton Kelly", "Red Garland", "Horace Silver", "Tommy Flanagan"], "Wynton Kelly", 3),
		// https://en.wikipedia.org/wiki/Ray_Charles
		q("Who taught Ray Charles to play the piano at the Red Wing Cafe?", ["Pinetop Perkins", "Professor Longhair", "Wylie Pitman", "Meade Lux Lewis"], "Wylie Pitman", 3),
		// https://en.wikipedia.org/wiki/Rumours_(album)
		q("Which guitarist left Fleetwood Mac in 1974, before Buckingham and Nicks joined?", ["Peter Green", "Bob Welch", "Danny Kirwan", "Jeremy Spencer"], "Bob Welch", 3),
		// https://en.wikipedia.org/wiki/Thriller_(album)
		q("Whom did Michael Jackson hire to handle his business affairs on turning 21, three years before Thriller?", ["David Geffen", "Irving Azoff", "Allen Klein", "John Branca"], "John Branca", 3),
		// https://en.wikipedia.org/wiki/List_of_Billboard_200_number-one_albums_of_2026
		q("In December 2026, which artist's album Nitrous reached No. 1 on the Billboard 200?", ["Travis Scott", "Playboi Carti", "Lil Baby", "Don Toliver"], "Don Toliver", 2),
		// https://en.wikipedia.org/wiki/Harvey_Goldsmith
		q("Harvey Goldsmith, who died in December 2026, promoted which band's 2007 reunion at London's O2 Arena?", ["The Kinks", "Dire Straits", "Led Zeppelin", "The Smiths"], "Led Zeppelin", 2),
		// https://en.wikipedia.org/wiki/Pat_Vegas
		q("Which Redbone co-founder died in December 2026 at age 85?", ["Lolly Vegas", "Tony Bellamy", "Pat Vegas", "Pete DePoe"], "Pat Vegas", 2),
		// https://en.wikipedia.org/wiki/Pat_Vegas
		q("Pat Vegas, who died in December 2026, was in Redbone, known for which 1974 single?", ["Hooked on a Feeling", "Come and Get Your Love", "Spirit in the Sky", "Play That Funky Music"], "Come and Get Your Love", 1),
	],
	books: [
		// https://en.wikipedia.org/wiki/Paradise_Lost
		q("In Paradise Lost, Satan tempts Eve while disguised in the body of what creature?", ["A raven", "A goat", "A spider", "A serpent"], "A serpent", 1),
		// https://en.wikipedia.org/wiki/The_Canterbury_Tales
		q("Whose shrine are the pilgrims traveling to visit in The Canterbury Tales?", ["Edmund the Martyr", "Thomas Becket", "Edward the Confessor", "Swithun of Winchester"], "Thomas Becket", 1),
		// https://en.wikipedia.org/wiki/The_Picture_of_Dorian_Gray
		q("What does Dorian Gray sell so that his portrait ages instead of him?", ["His estate", "His soul", "His title", "His shadow"], "His soul", 1),
		// https://en.wikipedia.org/wiki/The_Wizard_of_Oz
		q("In The Wizard of Oz, what does the Scarecrow hope the Wizard will give him?", ["A heart", "Courage", "A brain", "A home"], "A brain", 1),
		// https://en.wikipedia.org/wiki/Paradise_Lost
		q("What is the name of Satan's palace in Paradise Lost?", ["Pandemonium", "Tartarus", "Malebolge", "Gehenna"], "Pandemonium", 2),
		// https://en.wikipedia.org/wiki/The_Canterbury_Tales
		q("Who published the first printed edition of The Canterbury Tales in 1476?", ["Johannes Gutenberg", "Wynkyn de Worde", "Richard Pynson", "William Caxton"], "William Caxton", 2),
		// https://en.wikipedia.org/wiki/The_Picture_of_Dorian_Gray
		q("Which character paints the portrait in The Picture of Dorian Gray?", ["Basil Hallward", "Lord Henry Wotton", "Alan Campbell", "James Vane"], "Basil Hallward", 2),
		// https://en.wikipedia.org/wiki/The_Wizard_of_Oz
		q("Victor Fleming left The Wizard of Oz to take over which troubled production?", ["Wuthering Heights", "Stagecoach", "Ninotchka", "Gone with the Wind"], "Gone with the Wind", 2),
		// https://en.wikipedia.org/wiki/Paradise_Lost
		q("Which poet's epic was the model for arranging Paradise Lost's second edition into twelve books?", ["Virgil", "Homer", "Dante", "Ovid"], "Virgil", 2),
		// https://en.wikipedia.org/wiki/The_Canterbury_Tales
		q("In what language was The Canterbury Tales written?", ["Old English", "Middle English", "Anglo-Norman", "Latin"], "Middle English", 2),
		// https://en.wikipedia.org/wiki/Paradise_Lost
		q("In Paradise Lost, which angel governing the sun is deceived by the disguised Satan?", ["Uriel", "Gabriel", "Raphael", "Michael"], "Uriel", 3),
		// https://en.wikipedia.org/wiki/The_Canterbury_Tales
		q("What is the name of the deluxe, illustrated early manuscript of The Canterbury Tales?", ["Auchinleck", "Vernon", "Ellesmere", "Winchester"], "Ellesmere", 3),
		// https://en.wikipedia.org/wiki/The_Picture_of_Dorian_Gray
		q("Which Arthur Conan Doyle work did J. M. Stoddart commission alongside The Picture of Dorian Gray?", ["A Study in Scarlet", "The Sign of the Four", "The Valley of Fear", "The Lost World"], "The Sign of the Four", 3),
		// https://en.wikipedia.org/wiki/Anna%27s_Archive
		q("In December 2026, which shadow library search engine ceased operations after legal pressure?", ["Z-Library", "Sci-Hub", "Anna's Archive", "Library Genesis"], "Anna's Archive", 1),
		// https://en.wikipedia.org/wiki/Anna%27s_Archive
		q("In December 2026, what assumed event did Anna's Archive blame for losing access to its servers?", ["A ransomware attack", "A data center fire", "An enforcement action", "A hosting bill dispute"], "An enforcement action", 2),
	],
	geography: [
		// https://en.wikipedia.org/wiki/Amazon_rainforest
		q("Francisco de Orellana took the name Amazonas from women warriors of which mythology?", ["Norse", "Egyptian", "Greek", "Aztec"], "Greek", 1),
		// https://en.wikipedia.org/wiki/Amazon_rainforest
		q("Who was the first European to travel the length of the Amazon River?", ["Francisco de Orellana", "Francisco Pizarro", "Pedro Álvares Cabral", "Vasco Núñez de Balboa"], "Francisco de Orellana", 2),
		// https://en.wikipedia.org/wiki/Amazon_rainforest
		q("Which archaeologist wrote Amazonia: Man and Culture in a Counterfeit Paradise?", ["Betty Meggers", "Anna Roosevelt", "Margaret Mead", "Mary Leakey"], "Betty Meggers", 3),
		// https://en.wikipedia.org/wiki/Mojave_Desert
		q("What does Hamakhaave, the endonym shortened to Mojave, mean?", ["People of the sand", "Land of the sun", "Beside the water", "Valley of the wind"], "Beside the water", 3),
	],
};
