/* ====== CONFIGURACIÓ: omple-ho amb les dades del teu projecte de Google Cloud (vegeu LLEGEIX-ME.md) ====== */
var CONFIG={
  CLIENT_ID:'390576655007-ud8rsgnsm6clpdivvi7b19o1biv3jbgc.apps.googleusercontent.com',   // ID de client OAuth (acaba en .apps.googleusercontent.com)
  API_KEY:'AIzaSyAkiH8meWdNo3EwgJpwXoAxe2EkN0DglHo',     // Clau d'API (restringida al teu domini i a docs.google.com)
  APP_ID:'390576655007',      // Número del projecte (IAM i administració → Configuració)
  ARRIBADES:true, // true: la web pot marcar al full els llibres que han arribat (pinta la cel·la de l'ISBN). false: no hi escriu res
  ESCRIURE:false  // true: torna a activar «El compro», que afegeix files al full (vegeu LLEGEIX-ME.md)
};
/* Sense CLIENT_ID, o amb #demo a l'adreça, la web funciona en mode de prova amb dades d'exemple. */
