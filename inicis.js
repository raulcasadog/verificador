/* Inicis de llibres per al joc de l'Ai: «Saps quin llibre soc si et dic…».
   Per afegir-ne un, copia una línia: l'inici (sense cometes), com es presenta l'Ai i un emoji.
   Si l'inici porta apòstrofs, escriu-los així: ’
   La web és pública. Obres estrangeres: només de domini públic i amb traducció pròpia (les d'aquí ho són); no copiïs traduccions publicades.
   Obres catalanes: en l'original. Si encara tenen drets (Rodoreda, Pla, Català, Moncada), només la primera frase o un tros. */
var INICIS=[
  ['Digueu-me Ismael.','Moby Dick, de Herman Melville','🐋'],
  ['En un lloc de la Manxa, del nom del qual no vull recordar-me…','el Quixot, de Miguel de Cervantes','🐴'],
  ['Totes les famílies felices s’assemblen; cada família infeliç ho és a la seva manera.','Anna Karènina, de Lev Tolstoi','🚂'],
  ['És una veritat universalment reconeguda que un home solter amb una bona fortuna ha de necessitar una esposa.','Orgull i prejudici, de Jane Austen','💍'],
  ['Era el millor dels temps, era el pitjor dels temps…','Història de dues ciutats, de Charles Dickens','🏙️'],
  ['Un matí, en despertar-se d’uns somnis inquiets, Gregor Samsa es va trobar al llit convertit en un insecte monstruós.','La metamorfosi, de Franz Kafka','🪲'],
  ['Algú devia haver calumniat Josef K., perquè un matí, sense haver fet res de dolent, el van detenir.','El procés, de Franz Kafka','⚖️'],
  ['Hi havia una vegada… un tros de fusta.','Pinotxo, de Carlo Collodi','🤥'],
  ['Tots els nens creixen, menys un.','Peter Pan, de J. M. Barrie','🧚'],
  ['Per començar, Marley era mort.','Cançó de Nadal, de Charles Dickens','👻'],
  ['Nadal no serà Nadal sense regals.','Donetes, de Louisa May Alcott','🎁'],
  ['Aquell dia era impossible sortir a passejar.','Jane Eyre, de Charlotte Brontë','🌧️'],
  ['1801. Acabo de tornar d’una visita al meu propietari, l’únic veí que m’haurà d’amoïnar.','Cims borrascosos, d’Emily Brontë','🌬️'],
  ['Durant molt de temps me’n vaig anar a dormir d’hora.','A la recerca del temps perdut, de Marcel Proust','🛏️'],
  ['A la meitat del camí de la nostra vida em vaig trobar en una selva fosca…','la Divina Comèdia, de Dante Alighieri','🔥'],
  ['Canta, deessa, la còlera d’Aquil·les, fill de Peleu…','la Ilíada, d’Homer','🛡️'],
  ['En tan alt grau excel·leix lo militar estament, que deuria ésser molt reverit…','Tirant lo Blanc, de Joanot Martorell','⚔️'],
  ['La Julieta va venir expressament a la pastisseria a dir-me que, abans de rifar la toia, rifarien cafeteres…','La plaça del Diamant, de Mercè Rodoreda','🕊️'],
  ['Com que hi ha tanta grip, han hagut de clausurar la Universitat.','El quadern gris, de Josep Pla','📓'],
  ['Passat Ridorta havien atrapat un carro que feia la mateixa via que ells…','Solitud, de Víctor Català','⛰️'],
  ['Pilans i parets mestres van esberlar-se bruscament…','Camí de sirga, de Jesús Moncada','🛶'],
  ['Amb son germà, lo comte de Cerdanya, com àliga que a l’àliga acompanya…','Canigó, de Jacint Verdaguer','🏔️'],
  ['Soc un home malalt… Soc un home rancuniós.','Memòries del subsol, de Fiódor Dostoievski','🕳️'],
  ['L’any 1866 va quedar marcat per un fet estrany…','Vint mil llegües de viatge submarí, de Jules Verne','🐙'],
  ['L’estudi era ple d’una intensa olor de roses…','El retrat de Dorian Gray, d’Oscar Wilde','🖼️'],
  ['Ningú no hauria cregut, els últims anys del segle dinou…','La guerra dels mons, de H. G. Wells','👽'],
  ['Quan era més jove i més vulnerable, el meu pare em va donar un consell que encara em volta pel cap.','El gran Gatsby, de F. Scott Fitzgerald','🥂']
];
