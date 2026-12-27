function origin(value) {
  const u = new URL(value.trim());
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname);
  if (
    (u.protocol !== "https:" && !(local && u.protocol === "http:")) ||
    u.href !== u.origin + "/"
  )
    throw Error(
      "Inserisci solo l’origine HTTPS, senza credenziali, percorso o parametri.",
    );
  return u.origin;
}
module.exports = origin;
