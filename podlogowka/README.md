# Kalkulator rury do ogrzewania podłogowego

Jednoplikowy kalkulator (`index.html` – czysty HTML, CSS i JS, bez bibliotek i zasobów zewnętrznych).
Liczy długość rury dla wodnego ogrzewania podłogowego w prostokątnym pomieszczeniu, dzieli je na pętle
o długości do 90 m (rura 16×2) i rysuje schemat z rozdzielaczem.

## Jak liczy

- długość pętli: `L = A / s + 2 · d` (A – m² pętli, s – rozstaw w m, d – dojazd od rozdzielacza w jedną stronę),
- maks. powierzchnia pętli: `A_max = (90 − 2 · d) · s`,
- pokój dzielony jest na `n` pasków o równej powierzchni; sprawdzane są cięcia pionowe i poziome,
  wybierane jest najmniejsze `n` mieszczące się w limicie, a przy remisie – wariant z mniejszą ilością rury,
- rozdzielacz R stoi po lewej, na wysokości środka pokoju, `d` od ściany; dojazd każdej pętli to odległość
  w osiach X i Y (Manhattan) od R do najbliższego punktu pętli.

Przykład: 5 × 4 m, rozstaw 15 cm, dojazd 3 m → 145,3 mb w 2 pętlach (152,6 mb z 5% zapasem).

Wynik jest orientacyjny – nie uwzględnia mocy grzewczej, strat ciepła ani okładziny.

## Testy

Wymagany Node.js 18+. Testy wycinają kod liczący z `index.html`, więc sprawdzają dokładnie to, co działa w przeglądarce.

```bash
cd podlogowka
npm test        # albo: node --test test/calc.test.js
```

## Wdrożenie na GitHub Pages

1. Wypchnij zmiany do gałęzi, z której ma działać strona (np. `main`).
2. W repozytorium na GitHubie wejdź w **Settings → Pages**.
3. W sekcji **Build and deployment** wybierz **Source: Deploy from a branch**.
4. Wybierz gałąź (np. `main`) i folder **/ (root)**, kliknij **Save**.
5. Po 1–2 minutach strona będzie dostępna pod adresem:
   `https://<użytkownik>.github.io/<repozytorium>/podlogowka/`
   (status wdrożenia widać w zakładce **Actions**).

Uwaga: Pages dla repozytoriów prywatnych wymaga płatnego planu GitHub (Pro/Team). Na darmowym koncie repozytorium musi być publiczne.
