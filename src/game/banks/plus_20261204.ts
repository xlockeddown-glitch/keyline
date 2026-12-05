import { q } from "../quiz";
import type { TriviaQ } from "../types";

/**
 * Weekly batch (job trivia-weekly-20261204, Fri Dec 4 2026, America/Chicago).
 * Why: grow the thinnest topics (games, celebrity) and the other non-local topics, keeping an honest
 * share of diff-3 deep cuts, plus settled current events from 4 Nov to 4 Dec 2026, mostly news since
 * 27 Nov (time-anchored in the prompt). Geography and arts are near saturation and kept small.
 * Quota state at the start: 17,798 cards, flags none; math is capped.
 * Claude Fable 5.2 candidates written only from public Wikipedia text (fetched 4 Dec 2026). The free
 * cross-check cannot run (no keys), so every candidate was source-checked with Claude and then
 * re-read against the article text in a second pass (distractors and overstatement included).
 * Fact-deduped against all of main. No math (capped).
 * Evidence: /workspace/kl-trivia-20261204-logs/.
 */

type PlusCat = "sports" | "political" | "food" | "arts" | "science" | "history" | "nature" | "games" | "celebrity" | "music" | "books" | "geography" | "math";

export const PLUS_20261204: Partial<Record<PlusCat, TriviaQ[]>> = {
	sports: [
		// https://en.wikipedia.org/wiki/Indianapolis_500
		q("What drink is traditionally presented in a bottle to the Indianapolis 500 winner in victory lane?", ["Champagne", "Milk", "Orange juice", "Lemonade"], "Milk", 1),
		// https://en.wikipedia.org/wiki/Jim_Thorpe
		q("In which present-day U.S. state did Jim Thorpe grow up?", ["Oklahoma", "Nebraska", "Kansas", "Montana"], "Oklahoma", 1),
		// https://en.wikipedia.org/wiki/Billie_Jean_King
		q("Which women's team tennis competition was renamed in Billie Jean King's honor in 2020?", ["Wightman Cup", "Hopman Cup", "Federation Cup", "Davis Cup"], "Federation Cup", 2),
		// https://en.wikipedia.org/wiki/Indianapolis_500
		q("Who won the inaugural Indianapolis 500 in 1911?", ["Bob Burman", "Ralph DePalma", "Ray Harroun", "Louis Chevrolet"], "Ray Harroun", 2),
		// https://en.wikipedia.org/wiki/Jim_Thorpe
		q("Which actor portrayed Jim Thorpe in the 1951 film Jim Thorpe – All-American?", ["Kirk Douglas", "Gregory Peck", "Burt Lancaster", "Charlton Heston"], "Burt Lancaster", 2),
		// https://en.wikipedia.org/wiki/Kabaddi
		q("Kabaddi is the national sport of which country?", ["Bangladesh", "Pakistan", "Sri Lanka", "Thailand"], "Bangladesh", 2),
		// https://en.wikipedia.org/wiki/Billie_Jean_King
		q("Who shared the 1972 Sports Illustrated Sportsman of the Year award with Billie Jean King?", ["Mark Spitz", "Arthur Ashe", "John Wooden", "Muhammad Ali"], "John Wooden", 3),
		// https://en.wikipedia.org/wiki/Indianapolis_500
		q("Which now-standard car feature did Ray Harroun fit to his Marmon Wasp for the 1911 Indianapolis 500?", ["Seat belt", "Windshield wiper", "Rear-view mirror", "Disc brake"], "Rear-view mirror", 3),
		// https://en.wikipedia.org/wiki/Jim_Thorpe
		q("Which football team did Jim Thorpe join in 1915 and help win three professional championships?", ["Canton Bulldogs", "Massillon Tigers", "Akron Pros", "Decatur Staleys"], "Canton Bulldogs", 3),
		// https://en.wikipedia.org/wiki/2026_NHK_Trophy
		q("Who won the women's singles title at the 2026 NHK Trophy in November 2026?", ["Mone Chiba", "You Young", "Yuna Aoki", "Shin Ji-a"], "Shin Ji-a", 2),
		// https://en.wikipedia.org/wiki/2026_NHK_Trophy
		q("Which city hosted the 2026 NHK Trophy figure skating event in November 2026?", ["Osaka", "Nagoya", "Sapporo", "Tokyo"], "Tokyo", 2),
		// https://en.wikipedia.org/wiki/Ilia_Malinin
		q("At the 2026 NHK Trophy in November 2026, whose world record did Ilia Malinin break?", ["Nathan Chen", "Yuzuru Hanyu", "Shoma Uno", "Yuma Kagiyama"], "Nathan Chen", 2),
		// https://en.wikipedia.org/wiki/Ilia_Malinin
		q("In November 2026, Ilia Malinin set a world record in which segment at the NHK Trophy?", ["Free skate", "Combined total", "Short program", "Rhythm dance"], "Short program", 1),
		// https://en.wikipedia.org/wiki/Ilia_Malinin
		q("Which relative of Ilia Malinin, the November 2026 NHK Trophy winner, had won that event before?", ["His father", "His sister", "His uncle", "His mother"], "His mother", 3),
		// https://en.wikipedia.org/wiki/2026_Copa_Libertadores_final
		q("Which club won the 2026 Copa Libertadores final in November 2026?", ["Estudiantes", "Palmeiras", "Flamengo", "Cerro Porteño"], "Palmeiras", 1),
		// https://en.wikipedia.org/wiki/2026_Copa_Libertadores_final
		q("Which city hosted the 2026 Copa Libertadores final in November 2026?", ["Buenos Aires", "Lima", "Montevideo", "Asunción"], "Montevideo", 1),
		// https://en.wikipedia.org/wiki/2026_Copa_Libertadores_final
		q("After their November 2026 final win, how many Copa Libertadores titles did Palmeiras have?", ["Three", "Four", "Five", "Two"], "Four", 2),
		// https://en.wikipedia.org/wiki/World_Athletics_Awards
		q("Who won the inaugural Moment of the Year award at the 2026 World Athletics Awards?", ["Sabastian Sawe", "Eliud Kipchoge", "Armand Duplantis", "Kenenisa Bekele"], "Sabastian Sawe", 1),
		// https://en.wikipedia.org/wiki/World_Athletics_Awards
		q("Sabastian Sawe's 2026 World Athletics Moment of the Year award honored a sub-two-hour run in what event?", ["Half marathon", "35 km race walk", "Marathon", "30 km road race"], "Marathon", 2),
		// https://en.wikipedia.org/wiki/Alison_dos_Santos
		q("Who was named men's World Athlete of the Year at the 2026 World Athletics Awards?", ["Alison dos Santos", "Karsten Warholm", "Armand Duplantis", "Rai Benjamin"], "Alison dos Santos", 1),
		// https://en.wikipedia.org/wiki/Alison_dos_Santos
		q("Men's 2026 World Athlete of the Year Alison dos Santos broke the world record in which event that season?", ["110 m hurdles", "400 m hurdles", "400 m dash", "800 m run"], "400 m hurdles", 2),
		// https://en.wikipedia.org/wiki/Masai_Russell
		q("Who was named women's World Athlete of the Year at the 2026 World Athletics Awards?", ["Tobi Amusan", "Faith Kipyegon", "Masai Russell", "Sifan Hassan"], "Masai Russell", 1),
		// https://en.wikipedia.org/wiki/Masai_Russell
		q("Women's 2026 World Athlete of the Year Masai Russell set a world record that season in which event?", ["100 m hurdles", "400 m hurdles", "60 m hurdles", "100 m dash"], "100 m hurdles", 2),
		// https://en.wikipedia.org/wiki/2026_Major_League_Baseball_lockout
		q("In December 2026, which sports league's owners voted unanimously to lock out their players?", ["Major League Baseball", "National Hockey League", "National Football League", "Major League Soccer"], "Major League Baseball", 1),
		// https://en.wikipedia.org/wiki/2026_Major_League_Baseball_lockout
		q("What owners' proposal was the main issue in the MLB lockout that began in December 2026?", ["Pitch clock", "Salary cap", "Robot umpires", "Draft lottery"], "Salary cap", 1),
		// https://en.wikipedia.org/wiki/2026_Qatar_Grand_Prix
		q("Which driver started from pole position at the 2026 Qatar Grand Prix in November 2026?", ["George Russell", "Lando Norris", "Charles Leclerc", "Max Verstappen"], "George Russell", 2),
		// https://en.wikipedia.org/wiki/2026_Qatar_Grand_Prix
		q("Which team secured second in the Constructors' Championship at the 2026 Qatar Grand Prix?", ["McLaren", "Ferrari", "Red Bull", "Williams"], "Ferrari", 2),
		// https://en.wikipedia.org/wiki/Marc_M%C3%A1rquez https://en.wikipedia.org/wiki/2026_MotoGP_World_Championship
		q("In November 2026, which MotoGP rider announced his retirement five days after clinching the title?", ["Francesco Bagnaia", "Jorge Martín", "Marc Márquez", "Fabio Quartararo"], "Marc Márquez", 1),
		// https://en.wikipedia.org/wiki/Marc_M%C3%A1rquez
		q("With his 2026 MotoGP title, Marc Márquez matched whose record of eight premier-class crowns?", ["Valentino Rossi", "Giacomo Agostini", "Mick Doohan", "Ángel Nieto"], "Giacomo Agostini", 2),
		// https://en.wikipedia.org/wiki/Marc_M%C3%A1rquez
		q("In 2026, Marc Márquez became the first reigning premier-class champion to retire since whom?", ["Mike Hailwood", "Phil Read", "John Surtees", "Geoff Duke"], "John Surtees", 3),
		// https://en.wikipedia.org/wiki/2026_Nations_Championship
		q("Which country won rugby union's inaugural Nations Championship in November 2026?", ["South Africa", "France", "New Zealand", "Ireland"], "France", 1),
		// https://en.wikipedia.org/wiki/2026_Nations_Championship
		q("In which city was the final of rugby's 2026 Nations Championship played in November 2026?", ["London", "Paris", "Cardiff", "Dublin"], "London", 2),
		// https://en.wikipedia.org/wiki/2026_MotoGP_World_Championship
		q("At which 2026 Grand Prix did Marc Márquez clinch the MotoGP riders' title?", ["Portuguese Grand Prix", "Valencia Grand Prix", "Qatar Grand Prix", "Malaysian Grand Prix"], "Portuguese Grand Prix", 2),
		// https://en.wikipedia.org/wiki/2026_MotoGP_World_Championship
		q("Which manufacturer won its first MotoGP constructors' title in the 2026 season, which ended in November?", ["Ducati", "KTM", "Aprilia", "Honda"], "Aprilia", 2),
		// https://en.wikipedia.org/wiki/2026_Players_Championship_Finals
		q("Who won darts' Players Championship Finals in Minehead in November 2026?", ["Kevin Doets", "Martin Schindler", "Michael van Gerwen", "Luke Humphries"], "Martin Schindler", 1),
		// https://en.wikipedia.org/wiki/2026_Players_Championship_Finals
		q("Which reigning champion failed to qualify for darts' Players Championship Finals in November 2026?", ["Luke Littler", "Luke Humphries", "Michael van Gerwen", "Gerwyn Price"], "Luke Littler", 1),
		// https://en.wikipedia.org/wiki/2026_Players_Championship_Finals
		q("In November 2026, Martin Schindler became the first player from which country to win a major PDC title?", ["Belgium", "Germany", "Austria", "Netherlands"], "Germany", 2),
		// https://en.wikipedia.org/wiki/2026_Grand_Slam_of_Darts
		q("Who won the 2026 Grand Slam of Darts in Wolverhampton in November 2026?", ["Luke Littler", "Luke Humphries", "Gerwyn Price", "Nathan Aspinall"], "Gerwyn Price", 1),
		// https://en.wikipedia.org/wiki/2026_Grand_Slam_of_Darts
		q("Who knocked defending champion Luke Littler out of the Grand Slam of Darts in November 2026?", ["Michael van Gerwen", "Nathan Aspinall", "Joe Hunt", "Jermaine Wattimena"], "Jermaine Wattimena", 3),
		// https://en.wikipedia.org/wiki/2026_Macau_Grand_Prix
		q("Which driver won the 2026 Macau Grand Prix in November 2026?", ["Rashid Al Dhaheri", "Mattia Colnaghi", "Alex Ninovic", "Kean Nakamura-Berta"], "Kean Nakamura-Berta", 3),
		// https://en.wikipedia.org/wiki/2026_Macau_Grand_Prix
		q("What category of cars contested the headline race of the Macau Grand Prix held in November 2026?", ["Formula Three", "Formula Regional", "Formula Two", "Formula E"], "Formula Regional", 2),
	],
	political: [
		// https://en.wikipedia.org/wiki/Antarctic_Treaty_System
		q("The Antarctic Treaty was the first arms control agreement established during which global standoff?", ["Cold War", "World War II", "Korean War", "World War I"], "Cold War", 1),
		// https://en.wikipedia.org/wiki/Good_Friday_Agreement
		q("The Good Friday Agreement ended most of the violence of which Northern Ireland conflict?", ["The Troubles", "The Emergency", "The Rising", "The Clearances"], "The Troubles", 1),
		// https://en.wikipedia.org/wiki/Instant-runoff_voting
		q("In instant-runoff voting, which candidate is eliminated in each round?", ["The one with fewest votes", "The one with most votes", "The oldest one running", "The last one to register"], "The one with fewest votes", 1),
		// https://en.wikipedia.org/wiki/Antarctic_Treaty_System
		q("In which city is the Antarctic Treaty Secretariat headquartered?", ["Santiago", "Canberra", "Buenos Aires", "Cape Town"], "Buenos Aires", 2),
		// https://en.wikipedia.org/wiki/Camp_David_Accords
		q("Which Israeli prime minister signed the Camp David Accords?", ["Yitzhak Rabin", "Golda Meir", "Shimon Peres", "Menachem Begin"], "Menachem Begin", 2),
		// https://en.wikipedia.org/wiki/Good_Friday_Agreement
		q("Which US special envoy chaired the talks that led to the Good Friday Agreement?", ["George J. Mitchell", "Richard Holbrooke", "Jimmy Carter", "Ted Kennedy"], "George J. Mitchell", 2),
		// https://en.wikipedia.org/wiki/Instant-runoff_voting
		q("What is instant-runoff voting called in Australia?", ["Cumulative voting", "Approval voting", "Preferential voting", "Limited voting"], "Preferential voting", 2),
		// https://en.wikipedia.org/wiki/Monroe_Doctrine
		q("In what year was the Monroe Doctrine first articulated?", ["1798", "1845", "1823", "1861"], "1823", 2),
		// https://en.wikipedia.org/wiki/Pocket_veto
		q("Excluding Sundays, after how many days does an unsigned US bill normally become law?", ["Seven", "Fourteen", "Thirty", "Ten"], "Ten", 2),
		// https://en.wikipedia.org/wiki/Antarctic_Treaty_System
		q("What was the name of the large US military expedition sent to Antarctica in 1946–47?", ["Operation Deep Freeze", "Operation Highjump", "Operation Tabarin", "Operation Crossroads"], "Operation Highjump", 3),
		// https://en.wikipedia.org/wiki/Good_Friday_Agreement
		q("Who was Secretary of State for Northern Ireland when the Good Friday Agreement was reached?", ["Peter Mandelson", "Patrick Mayhew", "Robin Cook", "Mo Mowlam"], "Mo Mowlam", 3),
		// https://en.wikipedia.org/wiki/Instant-runoff_voting
		q("Which thinker first discussed the instant-runoff voting system?", ["Marquis de Condorcet", "Jean-Charles de Borda", "Baron de Montesquieu", "Marquis de Lafayette"], "Marquis de Condorcet", 3),
		// https://en.wikipedia.org/wiki/2026_Victorian_state_election
		q("Which political grouping won the November 2026 Victorian state election in Australia?", ["The Labor Party", "The Greens", "The Coalition", "One Nation"], "The Coalition", 1),
		// https://en.wikipedia.org/wiki/2026_Victorian_state_election
		q("Which outgoing Victorian premier lost his own seat at the November 2026 state election?", ["Daniel Andrews", "Brad Battin", "John Pesutto", "Ben Carroll"], "Ben Carroll", 2),
		// https://en.wikipedia.org/wiki/Jess_Wilson
		q("Who took office as Premier of Victoria in November 2026?", ["Jess Wilson", "Ellen Sandell", "Jacinta Allan", "Bridget Vallence"], "Jess Wilson", 1),
		// https://en.wikipedia.org/wiki/2026_Taiwanese_local_elections
		q("Which party gained five mayor and magistrate seats in Taiwan's November 2026 local elections?", ["Kuomintang", "Taiwan People's Party", "Democratic Progressive Party", "Non-Partisan Solidarity Union"], "Democratic Progressive Party", 1),
		// https://en.wikipedia.org/wiki/2026_Spanish_general_election
		q("Which party won the most seats in Spain's November 2026 general election?", ["PSOE", "Vox", "PP", "ERC"], "PP", 1),
		// https://en.wikipedia.org/wiki/2026_Spanish_general_election
		q("Which prime minister called the snap election held in Spain in November 2026?", ["Mariano Rajoy", "Santiago Abascal", "Pedro Sánchez", "José María Aznar"], "Pedro Sánchez", 1),
		// https://en.wikipedia.org/wiki/2026_Spanish_general_election
		q("Which party placed third with 52 seats in Spain's November 2026 general election?", ["ERC", "Junts", "EH Bildu", "Vox"], "Vox", 2),
		// https://en.wikipedia.org/wiki/2026_Spanish_general_election
		q("Who led the Broad Front (FA) alliance in Spain's November 2026 general election?", ["Yolanda Díaz", "Gabriel Rufián", "Oskar Matute", "Ada Colau"], "Ada Colau", 3),
		// https://en.wikipedia.org/wiki/2026_Swiss_referendums
		q("In November 2026, Swiss voters approved an initiative restricting which noisy products?", ["Leaf blowers", "Motorcycles", "Church bells", "Fireworks"], "Fireworks", 1),
		// https://en.wikipedia.org/wiki/2026_Swiss_referendums
		q("In November 2026, Swiss voters agreed to ease export restrictions on what kind of goods?", ["War material", "Gold bullion", "Luxury watches", "Pharmaceuticals"], "War material", 1),
		// https://en.wikipedia.org/wiki/International_Criminal_Court_investigation_in_the_Philippines
		q("Which former Philippine president's trial opened at the International Criminal Court in November 2026?", ["Joseph Estrada", "Rodrigo Duterte", "Gloria Arroyo", "Benigno Aquino III"], "Rodrigo Duterte", 1),
		// https://en.wikipedia.org/wiki/International_Criminal_Court_investigation_in_the_Philippines
		q("Rodrigo Duterte's ICC trial, opened in November 2026, covers three counts of what category of crime?", ["War crimes", "Crimes against humanity", "Genocide", "Crimes of aggression"], "Crimes against humanity", 2),
		// https://en.wikipedia.org/wiki/2026_Swedish_general_election
		q("Which party said it would abstain in the November 2026 vote re-electing Sweden's Ulf Kristersson?", ["Centre Party", "Christian Democrats", "Liberals", "Sweden Democrats"], "Sweden Democrats", 2),
		// https://en.wikipedia.org/wiki/United_Fidelity_Bank
		q("Which bank acquired United Fidelity Bank's assets and deposits after its November 2026 failure?", ["Fifth Third Bank", "Huntington Bank", "First Citizens Bank", "JPMorgan Chase"], "First Citizens Bank", 2),
		// https://en.wikipedia.org/wiki/United_Fidelity_Bank
		q("In which Indiana city was United Fidelity Bank, which failed in November 2026, headquartered?", ["Indianapolis", "Evansville", "Fort Wayne", "South Bend"], "Evansville", 3),
		// https://en.wikipedia.org/wiki/2026_New_Zealand_general_election
		q("Which party won the party-list popular vote in New Zealand's November 2026 general election?", ["Labour Party", "National Party", "Green Party", "ACT Party"], "Labour Party", 1),
		// https://en.wikipedia.org/wiki/2026_New_Zealand_general_election
		q("Which new party entered New Zealand's Parliament with seven seats at the November 2026 election?", ["Opportunity Party", "NZ Loyal", "New Conservatives", "Democracy NZ"], "Opportunity Party", 2),
		// https://en.wikipedia.org/wiki/2026_New_Zealand_general_election
		q("Which New Zealand finance minister lost her seat in Parliament at the November 2026 election?", ["Erica Stanford", "Judith Collins", "Nicola Willis", "Louise Upston"], "Nicola Willis", 2),
		// https://en.wikipedia.org/wiki/Kim_Keon_Hee
		q("In December 2026, how long a prison term did South Korea's Supreme Court uphold for Kim Keon Hee?", ["Three years", "Seven years", "Five years", "Ten years"], "Five years", 1),
		// https://en.wikipedia.org/wiki/Nicolas_Sarkozy
		q("In November 2026, a Paris appeals court upheld Nicolas Sarkozy's conviction over funding from which country?", ["Libya", "Qatar", "Russia", "Syria"], "Libya", 1),
		// https://en.wikipedia.org/wiki/Nicolas_Sarkozy
		q("After losing his appeal in November 2026, Nicolas Sarkozy pursued a final appeal to which court?", ["Constitutional Council", "Council of State", "Court of Cassation", "Court of Audit"], "Court of Cassation", 3),
		// https://en.wikipedia.org/wiki/Kim_Jong_Un
		q("In December 2026, Kim Jong Un made a state visit to which country?", ["China", "Russia", "Vietnam", "Mongolia"], "China", 1),
		// https://en.wikipedia.org/wiki/Kim_Jong_Un
		q("Kim Jong Un's December 2026 China trip was the first North Korean state visit there since what year?", ["1975", "1991", "2000", "1982"], "1982", 2),
	],
	food: [
		// https://en.wikipedia.org/wiki/Cheesecake
		q("In which ancient civilization is cheesecake reputed to have originated?", ["Ancient Greece", "Ancient Egypt", "Ancient Persia", "Ancient China"], "Ancient Greece", 1),
		// https://en.wikipedia.org/wiki/Chicken_tikka_masala
		q("In which Scottish city is chicken tikka masala said to have originated in a restaurant?", ["Edinburgh", "Aberdeen", "Dundee", "Glasgow"], "Glasgow", 1),
		// https://en.wikipedia.org/wiki/Mozzarella
		q("Which salad serves mozzarella with sliced tomatoes and basil?", ["Caesar salad", "Waldorf salad", "Niçoise salad", "Caprese salad"], "Caprese salad", 1),
		// https://en.wikipedia.org/wiki/Nutella
		q("Which Italian company manufactures Nutella?", ["Barilla", "Perugina", "Lavazza", "Ferrero"], "Ferrero", 1),
		// https://en.wikipedia.org/wiki/Pasteurization
		q("Which drink was the focus of Louis Pasteur's 1860s research into heat treatment?", ["Milk", "Wine", "Cider", "Orange juice"], "Wine", 1),
		// https://en.wikipedia.org/wiki/Cheesecake
		q("Which English chef argues that cheesecake is an English invention?", ["Heston Blumenthal", "Jamie Oliver", "Gordon Ramsay", "Marco Pierre White"], "Heston Blumenthal", 2),
		// https://en.wikipedia.org/wiki/Chicken_tikka_masala
		q("Which British Foreign Secretary called chicken tikka masala \"a true British national dish\" in 2001?", ["Jack Straw", "Douglas Hurd", "Robin Cook", "David Miliband"], "Robin Cook", 2),
		// https://en.wikipedia.org/wiki/Mozzarella
		q("What is the Italian name of the stretched-curd method used to make mozzarella?", ["Pasta filata", "Pasta sfoglia", "Pasta dura", "Pasta erborinata"], "Pasta filata", 2),
		// https://en.wikipedia.org/wiki/Nutella
		q("In which Italian town did Pietro Ferrero own the bakery where Nutella's story began?", ["Asti", "Parma", "Siena", "Alba"], "Alba", 2),
		// https://en.wikipedia.org/wiki/Pasteurization
		q("Which Parisian chef won a French military prize in 1810 for preserving food in sealed glass jars?", ["Auguste Escoffier", "Nicolas Appert", "Marie-Antoine Carême", "François Vatel"], "Nicolas Appert", 2),
		// https://en.wikipedia.org/wiki/Quinoa
		q("From which language does the word quinoa come?", ["Quechua", "Guarani", "Nahuatl", "Aymara"], "Quechua", 2),
		// https://en.wikipedia.org/wiki/Sauerkraut
		q("Which sea captain took sauerkraut on his voyages to prevent scurvy?", ["James Cook", "Francis Drake", "Vasco da Gama", "Henry Hudson"], "James Cook", 2),
		// https://en.wikipedia.org/wiki/Sriracha
		q("Which chili pepper is the base of the Huy Fong Foods sriracha sauce?", ["Habanero", "Cayenne", "Jalapeño", "Bird's eye"], "Jalapeño", 2),
		// https://en.wikipedia.org/wiki/Cheesecake
		q("Which Roman writer left a surviving recipe for the layered cheese cake called placenta?", ["Pliny the Elder", "Apicius", "Columella", "Cato the Elder"], "Cato the Elder", 3),
		// https://en.wikipedia.org/wiki/Chicken_tikka_masala
		q("During which Mughal emperor's reign was sauceless chicken tikka created?", ["Babur", "Akbar", "Aurangzeb", "Shah Jahan"], "Babur", 3),
		// https://en.wikipedia.org/wiki/Mozzarella
		q("Whose 1570 cookbook contains the first known mention of the term mozzarella?", ["Pellegrino Artusi", "Maestro Martino", "Bartolomeo Platina", "Bartolomeo Scappi"], "Bartolomeo Scappi", 3),
		// https://en.wikipedia.org/wiki/Nutella
		q("Under what name did Ferrero sell its creamy spread from 1951 before renaming it Nutella?", ["Supercrema gianduja", "Crema Nocciolata", "Dolcecrema Alba", "Nocciolina Ferrero"], "Supercrema gianduja", 3),
		// https://en.wikipedia.org/wiki/Pasteurization
		q("Which Italian priest showed in 1768 that boiled, sealed broth stayed free of microorganisms?", ["Francesco Redi", "Lazzaro Spallanzani", "Alessandro Volta", "Luigi Galvani"], "Lazzaro Spallanzani", 3),
	],
	arts: [
		// https://en.wikipedia.org/wiki/Batik
		q("What substance is applied to cloth as the resist in batik dyeing?", ["Salt", "Vinegar", "Wax", "Alum"], "Wax", 1),
		// https://en.wikipedia.org/wiki/Faberg%C3%A9_egg
		q("In which country were Fabergé eggs first created?", ["France", "Austria", "Russia", "Germany"], "Russia", 1),
		// https://en.wikipedia.org/wiki/Batik
		q("Who described the batik process in the 1817 book The History of Java?", ["Alfred Russel Wallace", "William Marsden", "John Crawfurd", "Thomas Stamford Raffles"], "Thomas Stamford Raffles", 2),
		// https://en.wikipedia.org/wiki/Faberg%C3%A9_egg
		q("Who founded the House of Fabergé in Saint Petersburg in 1842?", ["Peter Carl Fabergé", "Theo Fabergé", "Gustav Fabergé", "Agathon Fabergé"], "Gustav Fabergé", 2),
		// https://en.wikipedia.org/wiki/Kabuki
		q("In which city did kabuki begin in 1603 on a makeshift stage in a dry riverbed?", ["Kyoto", "Osaka", "Nara", "Edo"], "Kyoto", 2),
		// https://en.wikipedia.org/wiki/Batik
		q("The oldest surviving Javanese batik piece dates to the early period of which kingdom?", ["Srivijaya", "Tarumanagara", "Mataram", "Majapahit"], "Majapahit", 3),
		// https://en.wikipedia.org/wiki/Faberg%C3%A9_egg
		q("Which industrialist commissioned twelve Fabergé eggs, of which only seven appear to have been finished?", ["Savva Morozov", "Pavel Tretyakov", "Nikolai von Meck", "Alexander Kelch"], "Alexander Kelch", 3),
		// https://en.wikipedia.org/wiki/Gotham_Independent_Film_Awards_2026
		q("In November 2026, which film won Best Feature at the Gotham Film Awards?", ["Clarissa", "Paper Tiger", "Club Kid", "The Invite"], "The Invite", 1),
		// https://en.wikipedia.org/wiki/Gotham_Independent_Film_Awards_2026
		q("At the November 2026 Gotham Film Awards, which South Korean drama won two awards?", ["All of a Sudden", "La Gradiva", "Minotaur", "Possible Love"], "Possible Love", 2),
		// https://en.wikipedia.org/wiki/Gotham_Independent_Film_Awards_2026
		q("At the 2026 Gotham Film Awards, which award returned after being discontinued in 2021?", ["Audience Award", "Jury Award", "Critics Award", "Newcomer Award"], "Audience Award", 2),
		// https://en.wikipedia.org/wiki/National_Board_of_Review_Awards_2026
		q("In December 2026, which film did the National Board of Review name Best Film?", ["Project Hail Mary", "Wild Horse Nine", "The Odyssey", "Paper Tiger"], "Project Hail Mary", 1),
		// https://en.wikipedia.org/wiki/National_Board_of_Review_Awards_2026
		q("In December 2026, who won Best Actor from the National Board of Review for Wild Horse Nine?", ["John Malkovich", "Steve Buscemi", "Anthony Ippolito", "Tom Courtenay"], "John Malkovich", 2),
		// https://en.wikipedia.org/wiki/National_Board_of_Review_Awards_2026
		q("In December 2026, which Martin McDonagh film won three National Board of Review awards?", ["Tender Loving Care", "Paper Tiger", "Wild Horse Nine", "Club Kid"], "Wild Horse Nine", 2),
	],
	science: [
		// https://en.wikipedia.org/wiki/ARPANET
		q("The ARPANET's key technologies became the technical foundation of what worldwide network?", ["The Internet", "The GPS system", "The telephone grid", "Cable television"], "The Internet", 1),
		// https://en.wikipedia.org/wiki/Dark_matter
		q("What is the only force through which dark matter is known to interact with ordinary matter?", ["Magnetism", "Electromagnetism", "Gravity", "Strong nuclear force"], "Gravity", 1),
		// https://en.wikipedia.org/wiki/Doppler_effect
		q("How does the pitch an observer hears compare with the emitted pitch as a sounding vehicle approaches?", ["It is lower", "It is identical", "It is higher", "It is inaudible"], "It is higher", 1),
		// https://en.wikipedia.org/wiki/Europa_(moon)
		q("Europa is one of the four Galilean moons of which planet?", ["Saturn", "Neptune", "Uranus", "Jupiter"], "Jupiter", 1),
		// https://en.wikipedia.org/wiki/Global_Positioning_System
		q("Which country's government created and controls the Global Positioning System?", ["Soviet Union", "United Kingdom", "France", "United States"], "United States", 1),
		// https://en.wikipedia.org/wiki/ARPANET
		q("In what year were the first computers connected to the ARPANET?", ["1957", "1975", "1983", "1969"], "1969", 2),
		// https://en.wikipedia.org/wiki/Dark_matter
		q("Which Swiss astrophysicist at Caltech inferred unseen mass in galaxy clusters in 1933?", ["Edwin Hubble", "Fritz Zwicky", "Albert Einstein", "Georges Lemaître"], "Fritz Zwicky", 2),
		// https://en.wikipedia.org/wiki/Doppler_effect
		q("In what year did Christian Doppler first propose the Doppler effect?", ["1842", "1805", "1871", "1899"], "1842", 2),
		// https://en.wikipedia.org/wiki/Europa_(moon)
		q("Europa's water vapor plumes resemble those seen on which moon of Saturn?", ["Titan", "Enceladus", "Mimas", "Iapetus"], "Enceladus", 2),
		// https://en.wikipedia.org/wiki/Global_Positioning_System
		q("The shooting down of which airliner over Soviet airspace led to GPS being opened to civilians?", ["Pan Am Flight 103", "Iran Air Flight 655", "Air India Flight 182", "Korean Air Lines Flight 007"], "Korean Air Lines Flight 007", 2),
		// https://en.wikipedia.org/wiki/Kelvin
		q("What number is added to a temperature in degrees Celsius to convert it to the Kelvin scale?", ["459.67", "273.15", "373.15", "212.00"], "273.15", 2),
		// https://en.wikipedia.org/wiki/Kuiper_belt
		q("What was the nationality of astronomer Gerard Kuiper, namesake of the Kuiper belt?", ["Dutch", "German", "Danish", "Belgian"], "Dutch", 2),
		// https://en.wikipedia.org/wiki/Ozone_layer
		q("Which category of ultraviolet radiation is the main cause of sunburn?", ["UV-B", "UV-A", "UV-C", "Vacuum UV"], "UV-B", 2),
		// https://en.wikipedia.org/wiki/ARPANET
		q("What name did J. C. R. Licklider give the network concept in his 1963 memoranda that inspired ARPANET?", ["Planetary Information Utility", "Universal Thinking Exchange", "Intergalactic Computer Network", "Worldwide Machine Collective"], "Intergalactic Computer Network", 3),
		// https://en.wikipedia.org/wiki/Dark_matter
		q("Which French scientist used the term \"matière obscure\" in 1906?", ["Henri Poincaré", "Pierre Curie", "Henri Becquerel", "Paul Langevin"], "Henri Poincaré", 3),
		// https://en.wikipedia.org/wiki/Doppler_effect
		q("Who tested the Doppler effect hypothesis for sound waves in 1845?", ["Georg Ohm", "Heinrich Hertz", "Buys Ballot", "Hermann Helmholtz"], "Buys Ballot", 3),
		// https://en.wikipedia.org/wiki/Europa_(moon)
		q("Simon Marius credited which astronomer with proposing the naming scheme for Jupiter's large moons?", ["Johannes Kepler", "Tycho Brahe", "Christiaan Huygens", "Giovanni Cassini"], "Johannes Kepler", 3),
		// https://en.wikipedia.org/wiki/Global_Positioning_System
		q("Whose geodetic Earth model work at Dahlgren Naval Proving Ground was instrumental to GPS?", ["Gladys West", "Katherine Johnson", "Grace Hopper", "Dorothy Vaughan"], "Gladys West", 3),
		// https://en.wikipedia.org/wiki/2026_FAA_nationwide_ground_stop
		q("Which U.S. agency issued a nationwide ground stop on flights in November 2026?", ["Federal Aviation Administration", "Transportation Security Administration", "National Transportation Safety Board", "Federal Communications Commission"], "Federal Aviation Administration", 1),
		// https://en.wikipedia.org/wiki/2026_FAA_nationwide_ground_stop
		q("Roughly how long did the FAA's nationwide ground stop of November 2026 last?", ["About 1 hour", "About 12 hours", "About 4.5 hours", "About 26 hours"], "About 4.5 hours", 2),
		// https://en.wikipedia.org/wiki/2026_FAA_nationwide_ground_stop
		q("What kind of newly installed device was blamed for the FAA's nationwide ground stop in November 2026?", ["A router", "A radar antenna", "A backup generator", "A weather satellite"], "A router", 2),
	],
	history: [
		// https://en.wikipedia.org/wiki/Antikythera_mechanism
		q("Off the coast of which country was the Antikythera mechanism found in a shipwreck?", ["Italy", "Turkey", "Egypt", "Greece"], "Greece", 1),
		// https://en.wikipedia.org/wiki/Dead_Sea_Scrolls
		q("In which language are most of the Dead Sea Scrolls written?", ["Hebrew", "Syriac", "Coptic", "Phoenician"], "Hebrew", 1),
		// https://en.wikipedia.org/wiki/G%C3%B6bekli_Tepe
		q("In which modern-day country is Göbekli Tepe located?", ["Turkey", "Iraq", "Syria", "Iran"], "Turkey", 1),
		// https://en.wikipedia.org/wiki/Library_of_Alexandria
		q("Which Roman leader burned the Library of Alexandria, or part of it, during his civil war in 48 BC?", ["Mark Antony", "Nero", "Hadrian", "Julius Caesar"], "Julius Caesar", 1),
		// https://en.wikipedia.org/wiki/Luddites
		q("What kind of workers were the Luddites of 19th-century England?", ["Coal miners", "Dock workers", "Farm laborers", "Textile workers"], "Textile workers", 1),
		// https://en.wikipedia.org/wiki/Antikythera_mechanism
		q("What kind of divers discovered the Antikythera wreck in 1900?", ["Pearl divers", "Coral divers", "Sponge divers", "Oyster divers"], "Sponge divers", 2),
		// https://en.wikipedia.org/wiki/Dead_Sea_Scrolls
		q("At which caves near Ein Feshkha were the Dead Sea Scrolls discovered?", ["Qumran Caves", "Megiddo Caves", "Lachish Caves", "Hazor Caves"], "Qumran Caves", 2),
		// https://en.wikipedia.org/wiki/G%C3%B6bekli_Tepe
		q("What does the name Göbekli Tepe mean in English?", ["Eagle Mountain", "Serpent Ridge", "Hollow Mound", "Potbelly Hill"], "Potbelly Hill", 2),
		// https://en.wikipedia.org/wiki/Lewis_and_Clark_Expedition
		q("Which river did the Lewis and Clark Expedition travel up after meeting at St. Charles?", ["Missouri River", "Arkansas River", "Ohio River", "Red River"], "Missouri River", 2),
		// https://en.wikipedia.org/wiki/Library_of_Alexandria
		q("Which scholar at the Library of Alexandria calculated the circumference of the earth?", ["Zenodotus", "Callimachus", "Eratosthenes", "Aristarchus"], "Eratosthenes", 2),
		// https://en.wikipedia.org/wiki/Luddites
		q("In which English city did the Luddite movement begin?", ["Manchester", "Birmingham", "Leeds", "Nottingham"], "Nottingham", 2),
		// https://en.wikipedia.org/wiki/Salem_witch_trials
		q("Which man died under torture for refusing to enter a plea during the Salem witch trials?", ["John Proctor", "Samuel Parris", "George Burroughs", "Giles Corey"], "Giles Corey", 2),
		// https://en.wikipedia.org/wiki/Sutton_Hoo
		q("Which king of the East Angles do scholars think was most likely buried in the Sutton Hoo ship?", ["Rædwald", "Offa", "Penda", "Cerdic"], "Rædwald", 2),
		// https://en.wikipedia.org/wiki/Antikythera_mechanism
		q("Which astronomer of Rhodes may have been consulted in building the Antikythera mechanism?", ["Ptolemy", "Hipparchus", "Eudoxus", "Meton"], "Hipparchus", 3),
		// https://en.wikipedia.org/wiki/Dead_Sea_Scrolls
		q("On which metal was one of the Dead Sea Scrolls texts written?", ["Copper", "Silver", "Lead", "Gold"], "Copper", 3),
		// https://en.wikipedia.org/wiki/G%C3%B6bekli_Tepe
		q("Which German archaeologist recognized Göbekli Tepe's significance in 1994 and later excavated it?", ["Robert Koldewey", "Ludwig Borchardt", "Klaus Schmidt", "Heinrich Schliemann"], "Klaus Schmidt", 3),
		// https://en.wikipedia.org/wiki/Lewis_and_Clark_Expedition
		q("Near which pass did the Lewis and Clark Expedition cross the Continental Divide?", ["South Pass", "Marias Pass", "Lemhi Pass", "Donner Pass"], "Lemhi Pass", 3),
		// https://en.wikipedia.org/wiki/Library_of_Alexandria
		q("Which work by Callimachus is sometimes considered the world's first library catalog?", ["Argonautica", "Almagest", "Pinakes", "Geographica"], "Pinakes", 3),
		// https://en.wikipedia.org/wiki/Luddites
		q("Which historian called the Luddites' machine wrecking \"collective bargaining by riot\"?", ["E. P. Thompson", "Asa Briggs", "Eric Hobsbawm", "Christopher Hill"], "Eric Hobsbawm", 3),
	],
	nature: [
		// https://en.wikipedia.org/wiki/Anglerfish
		q("What does the anglerfish's modified dorsal fin ray act as?", ["A defensive spine", "A lure for prey", "A steering rudder", "A breathing organ"], "A lure for prey", 1),
		// https://en.wikipedia.org/wiki/Dragonfly
		q("Dragonflies live on every continent except which one?", ["Australia", "Europe", "South America", "Antarctica"], "Antarctica", 1),
		// https://en.wikipedia.org/wiki/Electric_eel
		q("Studies of electric eels contributed to which invention of 1800?", ["The telegraph", "The light bulb", "The dynamo", "The battery"], "The battery", 1),
		// https://en.wikipedia.org/wiki/Ginkgo_biloba
		q("What distinctive shape are the leaves of Ginkgo biloba?", ["Needle-shaped", "Heart-shaped", "Star-shaped", "Fan-shaped"], "Fan-shaped", 1),
		// https://en.wikipedia.org/wiki/Anglerfish
		q("What is the reproductive method called in which a male anglerfish fuses to a female?", ["Sexual cannibalism", "Brood parasitism", "Kleptoparasitism", "Sexual parasitism"], "Sexual parasitism", 2),
		// https://en.wikipedia.org/wiki/Dragonfly
		q("To which insect order do dragonflies belong?", ["Diptera", "Hemiptera", "Odonata", "Neuroptera"], "Odonata", 2),
		// https://en.wikipedia.org/wiki/Dung_beetle
		q("Which Egyptian god was linked to the dung beetle rolling the sun across the sky?", ["Khepri", "Anubis", "Sobek", "Thoth"], "Khepri", 2),
		// https://en.wikipedia.org/wiki/Electric_eel
		q("Which naturalist first described the electric eel in 1766?", ["Charles Darwin", "Georges Cuvier", "Carl Linnaeus", "Joseph Banks"], "Carl Linnaeus", 2),
		// https://en.wikipedia.org/wiki/Ginkgo_biloba
		q("What is the old common name for Ginkgo biloba, taken from a fern its leaves resemble?", ["Monkey puzzle tree", "Handkerchief tree", "Dragon's blood tree", "Maidenhair tree"], "Maidenhair tree", 2),
		// https://en.wikipedia.org/wiki/Leafcutter_ant
		q("Besides leafcutter ants and termites, which insects practice fungus-based agriculture?", ["Dung beetles", "Paper wasps", "Ambrosia beetles", "Carpenter bees"], "Ambrosia beetles", 2),
		// https://en.wikipedia.org/wiki/Naked_mole-rat
		q("What is the naked mole-rat's other common name?", ["Desert piglet", "Dune weasel", "Dirt kitten", "Sand puppy"], "Sand puppy", 2),
		// https://en.wikipedia.org/wiki/Permafrost
		q("What is the soil above permafrost that freezes and thaws with the seasons called?", ["Frost mantle", "Melt horizon", "Tundra crust", "Active layer"], "Active layer", 2),
		// https://en.wikipedia.org/wiki/Anglerfish
		q("What is the very tip of an anglerfish's luring fin ray called?", ["Esca", "Barbel", "Papilla", "Operculum"], "Esca", 3),
		// https://en.wikipedia.org/wiki/Dragonfly
		q("What does the dragonfly suborder name Anisoptera mean in Ancient Greek?", ["Ancient wing", "Unequal wing", "Glass wing", "Toothed jaw"], "Unequal wing", 3),
		// https://en.wikipedia.org/wiki/Dung_beetle
		q("Whose late 19th-century studies first clarified dung beetle behavior?", ["Charles Darwin", "Karl von Frisch", "Alfred Russel Wallace", "Jean Henri Fabre"], "Jean Henri Fabre", 3),
		// https://en.wikipedia.org/wiki/Electric_eel
		q("The Greek root of the electric eel's genus name Electrophorus refers to which substance?", ["Copper", "Sulfur", "Amber", "Quartz"], "Amber", 3),
		// https://en.wikipedia.org/wiki/Ginkgo_biloba
		q("To which group of plants is Ginkgo biloba closely related?", ["Ferns", "Palms", "Cycads", "Mosses"], "Cycads", 3),
		// https://en.wikipedia.org/wiki/Wallis_Annenberg_Wildlife_Crossing
		q("The Wallis Annenberg Wildlife Crossing, officially opened in December 2026, spans which California freeway?", ["Santa Monica Freeway", "San Diego Freeway", "Ventura Freeway", "Golden State Freeway"], "Ventura Freeway", 2),
	],
	games: [
		// https://en.wikipedia.org/wiki/Asteroids_(video_game)
		q("Which company developed and published the 1979 arcade game Asteroids?", ["Namco", "Nintendo", "Williams", "Atari"], "Atari", 1),
		// https://en.wikipedia.org/wiki/Bingo_(American_version)
		q("How many squares are on the most common American bingo card?", ["25", "16", "36", "49"], "25", 1),
		// https://en.wikipedia.org/wiki/Craps
		q("How many dice are rolled in a game of craps?", ["One", "Three", "Five", "Two"], "Two", 1),
		// https://en.wikipedia.org/wiki/Final_Fantasy_VII
		q("For which console was Final Fantasy VII released in 1997?", ["PlayStation", "Nintendo 64", "Sega Saturn", "Dreamcast"], "PlayStation", 1),
		// https://en.wikipedia.org/wiki/Foosball
		q("How many rows of foos men does a foosball table usually contain in total?", ["Eight", "Four", "Six", "Ten"], "Eight", 1),
		// https://en.wikipedia.org/wiki/Galaga
		q("Galaga is the sequel to which 1979 arcade game?", ["Asteroids", "Galaxian", "Defender", "Space Invaders"], "Galaxian", 1),
		// https://en.wikipedia.org/wiki/Game_%26_Watch
		q("What did each Game & Watch device pair with its single game?", ["A calculator", "An FM radio", "A thermometer", "A digital clock"], "A digital clock", 1),
		// https://en.wikipedia.org/wiki/Half-Life_(video_game)
		q("Who is the silent, never-seen player character of Half-Life (1998)?", ["Duke Nukem", "Max Payne", "Gordon Freeman", "Eli Vance"], "Gordon Freeman", 1),
		// https://en.wikipedia.org/wiki/Asteroids_(video_game)
		q("What type of display is the arcade game Asteroids rendered on?", ["Raster", "Vector", "Plasma", "LED matrix"], "Vector", 2),
		// https://en.wikipedia.org/wiki/Bingo_(American_version)
		q("What was the carnival game that Edwin S. Lowe saw near Atlanta in 1929 called?", ["Beano", "Keno", "Bunco", "Jingo"], "Beano", 2),
		// https://en.wikipedia.org/wiki/Craps
		q("Craps developed as a simplification of which western European dice game?", ["Hazard", "Passe-dix", "Chuck-a-luck", "Liar's dice"], "Hazard", 2),
		// https://en.wikipedia.org/wiki/Foosball
		q("Imports from which country made the name foosball common in the United States?", ["Germany", "Netherlands", "Sweden", "Italy"], "Germany", 2),
		// https://en.wikipedia.org/wiki/Galaga
		q("What do Boss Galaga enemies use to capture the player's ship in Galaga?", ["Magnetic net", "Grappling hook", "Tractor beam", "Gravity mine"], "Tractor beam", 2),
		// https://en.wikipedia.org/wiki/Game_%26_Watch
		q("What was the title of the first Game & Watch game, released in 1980?", ["Ball", "Fire", "Vermin", "Flagman"], "Ball", 2),
		// https://en.wikipedia.org/wiki/Half-Life_(video_game)
		q("From which research facility must the player escape in Half-Life (1998)?", ["Black Mesa", "Aperture Science", "Los Alamos", "Area 51"], "Black Mesa", 2),
		// https://en.wikipedia.org/wiki/Hearts_(card_game)
		q("Which card is nicknamed the \"Black Lady\" in the Hearts family of card games?", ["Queen of clubs", "Ace of spades", "Jack of spades", "Queen of spades"], "Queen of spades", 2),
		// https://en.wikipedia.org/wiki/Magic_8_Ball
		q("What geometric shape is the answer die floating inside a Magic 8 Ball?", ["Dodecahedron", "Octahedron", "Icosahedron", "Tetrahedron"], "Icosahedron", 2),
		// https://en.wikipedia.org/wiki/Nim
		q("Which company displayed the Nim-playing Nimatron machine at the 1939 New York World's Fair?", ["General Electric", "Westinghouse", "IBM", "Bell Labs"], "Westinghouse", 2),
		// https://en.wikipedia.org/wiki/Old_maid_(card_game)
		q("What was Old Maid called when played by boys in the earliest recorded rules?", ["Old Widower", "Old Bachelor", "Old Hermit", "Old Miser"], "Old Bachelor", 2),
		// https://en.wikipedia.org/wiki/Play-Doh
		q("In which Ohio city was Kutol Products, the soap maker behind Play-Doh, based?", ["Cleveland", "Columbus", "Toledo", "Cincinnati"], "Cincinnati", 2),
		// https://en.wikipedia.org/wiki/Pok%C3%A9mon_Red,_Blue,_and_Yellow
		q("Which studio developed Pokémon Red and Blue?", ["HAL Laboratory", "Game Freak", "Intelligent Systems", "Square"], "Game Freak", 2),
		// https://en.wikipedia.org/wiki/Asteroids_(video_game)
		q("Who programmed the arcade game Asteroids?", ["Nolan Bushnell", "Eugene Jarvis", "Ed Logg", "Dave Theurer"], "Ed Logg", 3),
		// https://en.wikipedia.org/wiki/Bingo_(American_version)
		q("Who standardized bingo at carnivals around Pittsburgh in the early 1920s?", ["Hugh J. Ward", "Edwin S. Lowe", "Milton Bradley", "George S. Parker"], "Hugh J. Ward", 3),
		// https://en.wikipedia.org/wiki/Final_Fantasy_VII
		q("Who directed the 1997 game Final Fantasy VII?", ["Hideo Kojima", "Yoshinori Kitase", "Shigeru Miyamoto", "Yuji Horii"], "Yoshinori Kitase", 3),
		// https://en.wikipedia.org/wiki/Foosball
		q("Who patented a table football game in the United Kingdom in 1921?", ["Lucien Rosengart", "Harold Searles Thornton", "Alejandro Finisterre", "Lawrence Patterson"], "Harold Searles Thornton", 3),
		// https://en.wikipedia.org/wiki/Galaga
		q("Who led the development of Galaga?", ["Toru Iwatani", "Shigeru Yokoyama", "Tomohiro Nishikado", "Shigeru Miyamoto"], "Shigeru Yokoyama", 3),
		// https://en.wikipedia.org/wiki/Game_%26_Watch
		q("Which company first launched Game & Watch games in North America as the Time-Out series?", ["Mego Corporation", "Coleco Industries", "Tiger Electronics", "Milton Bradley"], "Mego Corporation", 3),
		// https://en.wikipedia.org/wiki/Half-Life_(video_game)
		q("Which science fiction novelist was hired to craft the plot of Half-Life (1998)?", ["Neal Stephenson", "William Gibson", "Greg Bear", "Marc Laidlaw"], "Marc Laidlaw", 3),
		// https://en.wikipedia.org/wiki/Hearts_(card_game)
		q("From which game, popular in Spain around 1750, did the card game Hearts probably originate?", ["Ombre", "Reversis", "Quadrille", "Piquet"], "Reversis", 3),
		// https://en.wikipedia.org/wiki/The_Game_Awards_2026
		q("Which Zelda remake became the fifth remake nominated for The Game Awards' Game of the Year in November 2026?", ["Majora's Mask", "Twilight Princess", "Ocarina of Time", "The Wind Waker"], "Ocarina of Time", 2),
	],
	celebrity: [
		// https://en.wikipedia.org/wiki/Andy_Kaufman
		q("On which television sitcom did Andy Kaufman play Latka Gravas?", ["Cheers", "Barney Miller", "Taxi", "WKRP in Cincinnati"], "Taxi", 1),
		// https://en.wikipedia.org/wiki/Angelina_Jolie
		q("Which actor is Angelina Jolie's father?", ["Warren Beatty", "Ryan O'Neal", "James Caan", "Jon Voight"], "Jon Voight", 1),
		// https://en.wikipedia.org/wiki/Bela_Lugosi
		q("Which vampire did Bela Lugosi portray in a classic 1931 horror film?", ["Count Orlok", "Count Dracula", "Count Yorga", "Lord Ruthven"], "Count Dracula", 1),
		// https://en.wikipedia.org/wiki/Conan_O%27Brien
		q("Which university did Conan O'Brien enter in 1981 after high school?", ["Yale University", "Harvard University", "Boston College", "Brown University"], "Harvard University", 1),
		// https://en.wikipedia.org/wiki/Emma_Stone
		q("For which 2016 romantic musical did Emma Stone win a Best Actress Oscar?", ["Into the Woods", "La La Land", "Mamma Mia!", "Les Misérables"], "La La Land", 1),
		// https://en.wikipedia.org/wiki/George_Carlin
		q("Which NBC sketch show's very first episode did George Carlin host in 1975?", ["The Carol Burnett Show", "Second City Television", "Saturday Night Live", "The Muppet Show"], "Saturday Night Live", 1),
		// https://en.wikipedia.org/wiki/George_Clooney
		q("In which NBC medical drama did George Clooney play Dr. Doug Ross?", ["Scrubs", "ER", "House", "Chicago Hope"], "ER", 1),
		// https://en.wikipedia.org/wiki/Andy_Kaufman
		q("What was the name of Andy Kaufman's obnoxiously rude lounge singer persona?", ["Nick Winters", "Tony Clifton", "Johnny Fontane", "Bobby Bittman"], "Tony Clifton", 2),
		// https://en.wikipedia.org/wiki/Angelina_Jolie
		q("For which 1999 drama did Angelina Jolie win the Oscar for Best Supporting Actress?", ["Changeling", "A Mighty Heart", "The Bone Collector", "Girl, Interrupted"], "Girl, Interrupted", 2),
		// https://en.wikipedia.org/wiki/Bela_Lugosi
		q("Who directed Bela Lugosi in the 1931 film version of Dracula?", ["James Whale", "Tod Browning", "F. W. Murnau", "Fritz Lang"], "Tod Browning", 2),
		// https://en.wikipedia.org/wiki/Conan_O%27Brien
		q("Whose position as host of Late Night did Conan O'Brien take over in 1993?", ["Jay Leno", "Johnny Carson", "Arsenio Hall", "David Letterman"], "David Letterman", 2),
		// https://en.wikipedia.org/wiki/Emma_Stone
		q("Which tennis player did Emma Stone portray in Battle of the Sexes?", ["Chris Evert", "Billie Jean King", "Martina Navratilova", "Steffi Graf"], "Billie Jean King", 2),
		// https://en.wikipedia.org/wiki/Gene_Kelly
		q("Which actress starred with Gene Kelly in his film debut, For Me and My Gal?", ["Cyd Charisse", "Debbie Reynolds", "Rita Hayworth", "Judy Garland"], "Judy Garland", 2),
		// https://en.wikipedia.org/wiki/Gene_Wilder
		q("Which comedian starred with Gene Wilder in Silver Streak and Stir Crazy?", ["Eddie Murphy", "Richard Pryor", "Chevy Chase", "Bill Cosby"], "Richard Pryor", 2),
		// https://en.wikipedia.org/wiki/George_Carlin
		q("Which humor prize was George Carlin awarded posthumously in 2008?", ["Mark Twain Prize", "James Thurber Prize", "Bob Hope Award", "Will Rogers Prize"], "Mark Twain Prize", 2),
		// https://en.wikipedia.org/wiki/George_Clooney
		q("For which 2005 film did George Clooney win the Oscar for Best Supporting Actor?", ["Michael Clayton", "Up in the Air", "The Descendants", "Syriana"], "Syriana", 2),
		// https://en.wikipedia.org/wiki/Helen_Mirren
		q("Which novelist did Helen Mirren portray in a 1999 Showtime television film?", ["Ayn Rand", "Sylvia Plath", "Virginia Woolf", "Dorothy Parker"], "Ayn Rand", 2),
		// https://en.wikipedia.org/wiki/Ingrid_Bergman
		q("For which 1944 film did Ingrid Bergman win the Best Actress Oscar?", ["Laura", "Gaslight", "Double Indemnity", "Mildred Pierce"], "Gaslight", 2),
		// https://en.wikipedia.org/wiki/Joan_Crawford
		q("Joan Crawford's fourth husband, Alfred Steele, was president of which company?", ["Coca-Cola Company", "Pepsi-Cola Company", "General Foods", "Procter & Gamble"], "Pepsi-Cola Company", 2),
		// https://en.wikipedia.org/wiki/Joan_Rivers
		q("Which reality competition did Joan Rivers win in 2009 after competing alongside her daughter Melissa?", ["Dancing with the Stars", "The Celebrity Apprentice", "Celebrity Big Brother", "The Surreal Life"], "The Celebrity Apprentice", 2),
		// https://en.wikipedia.org/wiki/John_Wayne
		q("Which 1939 John Ford film made John Wayne a mainstream star?", ["Stagecoach", "Fort Apache", "Rio Grande", "The Quiet Man"], "Stagecoach", 2),
		// https://en.wikipedia.org/wiki/Andy_Kaufman
		q("Which fictional island did Andy Kaufman's Foreign Man character claim as his home?", ["Orsinia", "Caspiar", "Zembla", "Balkistan"], "Caspiar", 3),
		// https://en.wikipedia.org/wiki/Angelina_Jolie
		q("In which 1982 film did Angelina Jolie make her screen debut as a child?", ["Lookin' to Get Out", "Coming Home", "The Champ", "Runaway Train"], "Lookin' to Get Out", 3),
		// https://en.wikipedia.org/wiki/Bela_Lugosi
		q("What did Bela Lugosi honor when he adopted the surname Lugosi in 1902?", ["His mother's family", "A Hungarian poet", "His birthplace", "His acting teacher"], "His birthplace", 3),
		// https://en.wikipedia.org/wiki/Conan_O%27Brien
		q("Which fellow comedian is a third cousin once removed of Conan O'Brien?", ["Denis Leary", "Bill Burr", "Dane Cook", "Colin Quinn"], "Denis Leary", 3),
		// https://en.wikipedia.org/wiki/Emma_Stone
		q("Which production company did Emma Stone found with her husband Dave McCary in 2020?", ["Fruit Tree", "Hello Sunshine", "LuckyChap", "Sunday Night"], "Fruit Tree", 3),
		// https://en.wikipedia.org/wiki/Gene_Kelly
		q("Which 1949 film, co-directed with Stanley Donen, was Gene Kelly's debut as a director?", ["On the Town", "Cover Girl", "The Pirate", "Summer Stock"], "On the Town", 3),
		// https://en.wikipedia.org/wiki/Gene_Wilder
		q("What is the title of Gene Wilder's 2005 memoir?", ["Nothing Up My Sleeve", "Make Her Laugh Again", "A World of Imagination", "Kiss Me Like a Stranger"], "Kiss Me Like a Stranger", 3),
		// https://en.wikipedia.org/wiki/George_Carlin
		q("Which 1978 Supreme Court case centered on George Carlin's \"seven dirty words\" routine?", ["Cohen v. California", "Miller v. California", "Hustler Magazine v. Falwell", "FCC v. Pacifica Foundation"], "FCC v. Pacifica Foundation", 3),
		// https://en.wikipedia.org/wiki/George_Clooney
		q("What condition partially paralyzed George Clooney's face when he was in middle school?", ["Lyme disease", "Moebius syndrome", "Bell's palsy", "Ramsay Hunt syndrome"], "Bell's palsy", 3),
		// https://en.wikipedia.org/wiki/Helen_Mirren
		q("What was Helen Mirren's surname at birth?", ["Mironoff", "Romanoff", "Mirovich", "Morozoff"], "Mironoff", 3),
		// https://en.wikipedia.org/wiki/Rockefeller_Center_Christmas_Tree
		q("Which New York community supplied the 2026 Rockefeller Center Christmas Tree?", ["East Greenbush", "Queensbury", "West Edmeston", "Vestal"], "West Edmeston", 3),
		// https://en.wikipedia.org/wiki/Focker_In-Law
		q("Focker In-Law, released in November 2026, is the fourth film in which comedy series?", ["Father of the Bride", "Cheaper by the Dozen", "Daddy's Home", "Meet the Parents"], "Meet the Parents", 1),
		// https://en.wikipedia.org/wiki/Focker_In-Law
		q("Which newcomer to the cast of Focker In-Law, released in November 2026, was praised for her performance?", ["Sabrina Carpenter", "Ariana Grande", "Selena Gomez", "Dua Lipa"], "Ariana Grande", 1),
		// https://en.wikipedia.org/wiki/Focker_In-Law
		q("Who wrote and directed Focker In-Law, released in theaters in November 2026?", ["Jay Roach", "Paul Weitz", "Adam McKay", "John Hamburg"], "John Hamburg", 3),
		// https://en.wikipedia.org/wiki/The_Hunger_Games%3A_Sunrise_on_the_Reaping
		q("Who directed The Hunger Games: Sunrise on the Reaping, released in US theaters in November 2026?", ["Francis Lawrence", "Gary Ross", "Matt Reeves", "Denis Villeneuve"], "Francis Lawrence", 2),
		// https://en.wikipedia.org/wiki/Dancing_with_the_Stars_%28American_TV_series%29_season_35
		q("Dancing with the Stars season 35 winner Ezra Frech, crowned in late 2026, is a Paralympian in which sport?", ["Track and field", "Swimming", "Alpine skiing", "Wheelchair rugby"], "Track and field", 2),
		// https://en.wikipedia.org/wiki/Michael_Caine
		q("Which English actor, star of Zulu and The Italian Job, died on 1 December 2026?", ["Michael Caine", "Anthony Hopkins", "Ian McKellen", "Derek Jacobi"], "Michael Caine", 1),
	],
	music: [
		// https://en.wikipedia.org/wiki/Barbershop_music
		q("How many voice parts make up the chords in barbershop music?", ["Three", "Four", "Five", "Six"], "Four", 1),
		// https://en.wikipedia.org/wiki/French_horn
		q("The French horn's name comes from French-made horns used for which pursuit?", ["Fishing", "Sailing", "Hunting", "Farming"], "Hunting", 1),
		// https://en.wikipedia.org/wiki/Gospel_music
		q("Which religion's teachings and values do the lyrics of gospel music reflect?", ["Buddhist", "Hindu", "Christian", "Jewish"], "Christian", 1),
		// https://en.wikipedia.org/wiki/Joni_Mitchell
		q("Joni Mitchell described herself as what kind of artist \"derailed by circumstance\"?", ["Painter", "Poet", "Dancer", "Sculptor"], "Painter", 1),
		// https://en.wikipedia.org/wiki/Lute
		q("In which era was the lute the most important instrument for secular music?", ["Romantic", "Classical", "Modernist", "Renaissance"], "Renaissance", 1),
		// https://en.wikipedia.org/wiki/Barbershop_music
		q("Which barbershop voice part generally sings the melody?", ["Lead", "Tenor", "Bass", "Baritone"], "Lead", 2),
		// https://en.wikipedia.org/wiki/French_horn
		q("What detachable lengths of tubing change the key of a natural horn?", ["Reeds", "Mutes", "Slides", "Crooks"], "Crooks", 2),
		// https://en.wikipedia.org/wiki/Gospel_music
		q("Which English writer composed the hymn \"Amazing Grace\"?", ["Augustus Toplady", "Charles Wesley", "John Newton", "Isaac Watts"], "John Newton", 2),
		// https://en.wikipedia.org/wiki/Joni_Mitchell
		q("Which jazz musician asked Joni Mitchell to collaborate on his final recordings?", ["Miles Davis", "Thelonious Monk", "Duke Ellington", "Charles Mingus"], "Charles Mingus", 2),
		// https://en.wikipedia.org/wiki/Lute
		q("What does the Arabic term al-ʿoud, a possible source of the word lute, literally mean?", ["The shell", "The wood", "The song", "The voice"], "The wood", 2),
		// https://en.wikipedia.org/wiki/Mandolin
		q("What rapid picking technique do mandolin players use to create sustained notes?", ["Vibrato", "Glissando", "Pizzicato", "Tremolo"], "Tremolo", 2),
		// https://en.wikipedia.org/wiki/Moog_synthesizer
		q("Which electronic instrument did Robert Moog design and sell before creating the Moog synthesizer?", ["Theremin", "Mellotron", "Vocoder", "Ondes Martenot"], "Theremin", 2),
		// https://en.wikipedia.org/wiki/Nina_Simone
		q("Which Philadelphia music school denied Nina Simone admission?", ["Peabody Institute", "Eastman School of Music", "Curtis Institute of Music", "Berklee College of Music"], "Curtis Institute of Music", 2),
		// https://en.wikipedia.org/wiki/Barbershop_music
		q("What overtone-rich chord is the defining characteristic of the barbershop style?", ["Power chord", "Suspended chord", "Diminished chord", "Ringing chord"], "Ringing chord", 3),
		// https://en.wikipedia.org/wiki/French_horn
		q("Which type of horn uses double-piston valves known as pumpenventil?", ["Descant horn", "Triple horn", "Vienna horn", "Natural horn"], "Vienna horn", 3),
		// https://en.wikipedia.org/wiki/Joni_Mitchell
		q("In which Alberta town was Joni Mitchell born?", ["Fort Macleod", "Medicine Hat", "Lethbridge", "Red Deer"], "Fort Macleod", 3),
		// https://en.wikipedia.org/wiki/Mandolin
		q("What does the Italian word \"mandolino\" literally mean?", ["Little lute", "Sweet string", "Small guitar", "Small mandola"], "Small mandola", 3),
		// https://en.wikipedia.org/wiki/Spotify_Wrapped
		q("What new feature did Spotify Wrapped introduce in December 2026 that pairs up similar listeners?", ["Sound Match", "Audio Twin", "Music Mirror", "Taste Double"], "Audio Twin", 1),
		// https://en.wikipedia.org/wiki/69th_Annual_Grammy_Awards
		q("In the November 2026 Grammy nominations, which composer features on Raye's \"Click Clack Symphony\"?", ["Hans Zimmer", "John Williams", "Danny Elfman", "Max Richter"], "Hans Zimmer", 2),
	],
	books: [
		// https://en.wikipedia.org/wiki/A_Wrinkle_in_Time
		q("Which company produced both the 2003 and 2018 film versions of A Wrinkle in Time?", ["The Walt Disney Company", "Warner Bros. Pictures", "Universal Pictures", "Paramount Pictures"], "The Walt Disney Company", 1),
		// https://en.wikipedia.org/wiki/Dewey_Decimal_Classification
		q("What kind of institution uses the Dewey Decimal Classification to organize its collection?", ["Museums", "Hospitals", "Banks", "Libraries"], "Libraries", 1),
		// https://en.wikipedia.org/wiki/Epic_of_Gilgamesh
		q("What secret does Gilgamesh seek on his long journey after his friend's death?", ["Eternal life", "Hidden gold", "Perfect wisdom", "Endless strength"], "Eternal life", 1),
		// https://en.wikipedia.org/wiki/Gutenberg_Bible
		q("In which language was the Gutenberg Bible printed?", ["Latin", "German", "Greek", "Hebrew"], "Latin", 1),
		// https://en.wikipedia.org/wiki/Heart_of_Darkness
		q("Which 1979 Francis Ford Coppola film was inspired by Heart of Darkness?", ["The Deer Hunter", "Apocalypse Now", "Full Metal Jacket", "Platoon"], "Apocalypse Now", 1),
		// https://en.wikipedia.org/wiki/A_Wrinkle_in_Time
		q("Who directed the 2018 theatrical film of A Wrinkle in Time?", ["Patty Jenkins", "Greta Gerwig", "Ava DuVernay", "Kathryn Bigelow"], "Ava DuVernay", 2),
		// https://en.wikipedia.org/wiki/Dewey_Decimal_Classification
		q("In which year did Melvil Dewey first publish the Dewey Decimal Classification?", ["1876", "1846", "1901", "1926"], "1876", 2),
		// https://en.wikipedia.org/wiki/Epic_of_Gilgamesh
		q("Which wild man do the gods create to stop Gilgamesh from oppressing his people?", ["Enlil", "Enkidu", "Marduk", "Sargon"], "Enkidu", 2),
		// https://en.wikipedia.org/wiki/Gutenberg_Bible
		q("Which saint made the Vulgate translation used for the Gutenberg Bible?", ["St Augustine", "St Jerome", "St Ambrose", "St Benedict"], "St Jerome", 2),
		// https://en.wikipedia.org/wiki/Haiku
		q("What is the Japanese term for the seasonal reference in a traditional haiku?", ["Kireji", "Haijin", "Haiga", "Kigo"], "Kigo", 2),
		// https://en.wikipedia.org/wiki/Heart_of_Darkness
		q("In Heart of Darkness, which ivory trader is Marlow sent up the river to find?", ["Brandt", "Stein", "Kurtz", "Hoffmann"], "Kurtz", 2),
		// https://en.wikipedia.org/wiki/Invisible_Man
		q("Which company published Ralph Ellison's Invisible Man in 1952?", ["Viking Press", "Random House", "Alfred A. Knopf", "Harper & Brothers"], "Random House", 2),
		// https://en.wikipedia.org/wiki/Oxford_English_Dictionary
		q("Which brothers began the Deutsches Wörterbuch, the 33-volume dictionary of the German language?", ["Humboldt", "Schlegel", "Mann", "Grimm"], "Grimm", 2),
		// https://en.wikipedia.org/wiki/A_Wrinkle_in_Time
		q("Which publishing house finally took A Wrinkle in Time after at least 26 rejections?", ["Harcourt, Brace & World", "Little, Brown and Company", "Farrar, Straus and Giroux", "Holt, Rinehart and Winston"], "Farrar, Straus and Giroux", 3),
		// https://en.wikipedia.org/wiki/Dewey_Decimal_Classification
		q("At which college's library was Melvil Dewey working when he developed his classification system?", ["Williams College", "Amherst College", "Dartmouth College", "Oberlin College"], "Amherst College", 3),
		// https://en.wikipedia.org/wiki/Epic_of_Gilgamesh
		q("Who is the guardian of the Cedar Forest slain in the Epic of Gilgamesh?", ["Tiamat", "Pazuzu", "Humbaba", "Anzu"], "Humbaba", 3),
		// https://en.wikipedia.org/wiki/Gutenberg_Bible
		q("Which future pope wrote in 1455 of seeing pages of the Gutenberg Bible on display?", ["Pius II", "Sixtus IV", "Julius II", "Alexander VI"], "Pius II", 3),
		// https://en.wikipedia.org/wiki/Haiku
		q("Which Japanese writer gave haiku its name at the end of the 19th century?", ["Matsuo Bashō", "Kobayashi Issa", "Masaoka Shiki", "Yosa Buson"], "Masaoka Shiki", 3),
		// https://en.wikipedia.org/wiki/Word_of_the_year
		q("Which word was named the Oxford Word of the Year for 2026?", ["Slopaganda", "Rage bait", "Mogging", "Parasocial"], "Slopaganda", 1),
	],
	geography: [
		// https://en.wikipedia.org/wiki/Dari%C3%A9n_Gap
		q("The Darién Gap lies on the border between Colombia and which other country?", ["Venezuela", "Ecuador", "Panama", "Costa Rica"], "Panama", 1),
		// https://en.wikipedia.org/wiki/Dari%C3%A9n_Gap
		q("In which Panamanian town does the road end at the northern edge of the Darién Gap?", ["Yaviza", "David", "Colón", "Santiago"], "Yaviza", 2),
		// https://en.wikipedia.org/wiki/Four_Corners_Monument
		q("Which Native American government maintains the Four Corners Monument as a tourist attraction?", ["Hopi Tribe", "Navajo Nation", "Zuni Tribe", "Cherokee Nation"], "Navajo Nation", 2),
		// https://en.wikipedia.org/wiki/International_Date_Line
		q("Which Pacific nation does the International Date Line go around by swinging east almost to the 150°W meridian?", ["Kiribati", "Fiji", "Tonga", "Tuvalu"], "Kiribati", 2),
		// https://en.wikipedia.org/wiki/Dari%C3%A9n_Gap
		q("Which river's delta dominates the Colombian side of the Darién Gap?", ["Atrato River", "Magdalena River", "Cauca River", "Sinú River"], "Atrato River", 3),
	],
};
