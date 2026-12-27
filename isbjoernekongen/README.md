# Isbjørnekongen

Et spil til tablet, telefon og computer. Man skal overleve istiden, passe på sin lavaovn og slå Isbjørnekongen i level 6.

**Spil det her: https://fbmell.github.io/trommevulkanen/isbjoernekongen/**

## Reglerne

- Tryk på skærmen der, hvor du vil gå hen. På computer virker piletasterne også.
- Fæld træer, og sælg træet for 100 kr. stykket, eller brug det i ovnen og til at bygge med.
- Det første spyd koster 100 kr. Køber man et mere, får man en mand med spyd, og prisen stiger 100 kr. hver gang.
- En isbjørn giver 7 stykker kød. Steg dem i lavaovnen, og spis dem, eller sælg dem for 50 kr. stykket.
- To nye kanoner (500 kr. stykket) giver et nyt level. Hvert level kræver et isbjørneskind mere.
- Man taber, hvis man selv eller ovnen dør.

| Level | Dit liv | Isbjørnens liv | Skade | Angriber hvert |
|---|---|---|---|---|
| 1 | 30 | 60 | 10 | 2. sekund |
| 2 | 60 | 120 | 20 | 2. sekund |
| 3 | 120 | 240 | 40 | 4. sekund |
| 4 | 240 | 480 | 80 | 4. sekund |
| 5 | 480 | 960 | 160 | 8. sekund |
| 6 (kongen) | 960 | 9100 | 320 | 10. sekund |

Et spyd giver 40 skade. En kanon har 550 liv og giver 220 skade hvert 3. sekund. En opgraderet kanon har 750 liv og giver 440 skade hvert 4. sekund. Kanoner giver kun en tiendedel skade på kongen.

## Ret i spillet

Alle tal og priser står øverst i `src/sim.js`. Kør `python3 build.py` bagefter, så bliver `index.html` lavet på ny. `node test/bot.js` lader en robot prøvespille.

Skrifttypen Grandstander er under SIL Open Font License, se `src/FONT-LICENSE.txt`.
