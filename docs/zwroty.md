# Moduł zwrotów: jak działa i czego pilnować

Notatki domenowe do `src/features/returns/`: indeks zamówień, tropy, punktacja, skaner, OCR i reguły wyniesione z błędów. Dziennik zdarzeń: `dziennik-zdarzen.md`. Ścieżki poniżej są względem `src/features/returns/`.

## 1. Przepływ

1. Telefon czyta strumień z aparatu (bez robienia zdjęć) i zbiera z etykiety **tropy**: kody kreskowe, numery paczek, numer zamówienia, ID zewnętrzne, kod zwrotu Allegro (`NZ5J/2026`), zamaskowany telefon (`7320***83`), zamaskowane imię i nazwisko (`m*** ka***`), kod pocztowy.
2. Tropy są punktowane na lokalnym indeksie zamówień z BaseLinkera (45 dni).
3. `auto`: wibracja i dźwięk, zwrot zapisuje się z wszystkimi sztukami przyjętymi, otwiera się ekran zwrotu. `candidates`: panel z maks. 3 zamówieniami, procentem pewności i produktami do wyboru. `none`: wpis ręczny (numer paczki, zamówienia, ID zewnętrzne, telefon, imię).
4. Drugi zwrot dla tego samego zamówienia nie powstaje: wynik `duplicate` z ostrzeżeniem (`server/services/returns/returns.service.ts`). Dotyczy też usuniętego zwrotu (usuwanie jest miękkie), do ograniczenia unikalnego `order_id` w bazie.
5. Zwrot jest **pełny**, gdy każda pozycja ma przyjęte >= zamówione, inaczej **częściowy** (`utils/returns/return-kind.ts`).

Na paczce zwrotnej kod kreskowy zwykle nic nie daje: przewoźnik nakleja własną etykietę, której numeru BaseLinker nie zna. Trafienia robi głównie OCR i dopasowanie przybliżone; kody są dodatkiem.

## 2. Indeks zamówień

Źródła: `server/services/order-index/*`, `server/repositories/{order-index,indexed-orders.cache,sync-state}.repository.ts`, `server/sources/baselinker/*`.

- Tabele w Postgresie (`src/database/schema/indexed-*.schema.ts`): zamówienia (telefon jako ostatnie 9 cyfr, imię, nazwisko, miasto, kod pocztowy znormalizowane), paczki, pozycje, zwroty z modułu zwrotów BL oraz `sync_state` (kursory). Dane klienta tylko w formie potrzebnej do dopasowania (`utils/normalize-text.ts`).
- **Zamówienia:** `getOrders` stronicowane po `date_confirmed_from` (nie po `id_from`), upsert po `order_id`, strona 100. Runda zaczyna od mniejszej z wartości: zapisany kursor albo „teraz − 3 dni” (zmiany statusów, nowe paczki), ale nie wcześniej niż początek okna 45 dni. Bez kursora zaczyna od początku okna; starsze zamówienia są usuwane.
- **Paczki:** `getOrders` zwraca tylko ostatni numer, więc w tle idzie `getOrderPackages` (do 80 wywołań na rundę, najnowsze pierwsze). Świeże zamówienia (<= 10 dni) bez paczki są sprawdzane ponownie po 2 h. Dodatkowo dziennik BL (tworzenie i usuwanie paczek) odświeża paczki zamówień z indeksu (`package-journal-sync.service.ts`, kursor `last_log_id`).
- **Zwroty z BL** (`getOrderReturns`) trafiają do osobnej tabeli i dają mapę kod zwrotu → zamówienie; zamówienie spoza indeksu nie dostaje punktów.
- **Harmonogram:** `startOrderIndexScheduler` (z `instrumentation.ts`) pierwsza runda po 15 s, potem co 2 min, tylko gdy `RETURNS_SYNC_ENABLED=true`. Ręcznie: `npm run returns:sync`, zewnętrzny cron: `POST /api/returns/sync` z `SYNC_SECRET`.
- **Cache w pamięci procesu:** cała tabela w `IndexedOrder[]`, przeładowanie po synchronizacji i po TTL 2 min. Szukanie nie woła BaseLinkera.
- **BL na żywo** tylko gdy punktacja nic nie dała, a jest pełny `order_id` albo ID zewnętrzne spoza indeksu: maks. 2 wywołania, nieudane klucze pamiętane 10 min, trafienie dopisywane do indeksu i zwracane jako `candidates` (nigdy `auto`).
- **Klient BL** (`baselinker.client.ts`) przepuszcza wyłącznie metody `get*` (wzorzec w kodzie), ma jedną wspólną kolejkę z pauzą >= 650 ms i priorytetami (żądania ze skanera przed tłem). Limit tokenu to 100 wywołań/min.

## 3. Tropy i wzorce

Źródła: `model/scanning/traces.types.ts`, `utils/reading/*`, `utils/matching/pattern-*.ts`.

**Wzorzec** to tablica pozycji: znany znak, alternatywy (`"56"`) albo dziura `""`. Jedna funkcja kosztu obsługuje rozmazaną cyfrę, telefon z gwiazdkami i wynik głosowania z remisem.

Rodzaje tropów (`TraceKind`): `package`, `orderId`, `externalId`, `phone`, `name`, `postcode`, `returnReference`. Format numeru zamówienia (`3` + 9 cyfr) i inne dane sklepu pochodzą z profilu `SHOP_PROFILE` (`model/scanning/shop-profiles.constants.ts`).

- **Odczyt → wzorzec** (`pattern-parser.ts`, `read-classifier.ts`): grupy cyfr rozdzielone spacją, kreską lub kropką są sklejane; `O`→`0` i `I/l`→`1` tylko obok cyfry (żeby „PL” nie stało się „P1”); w ciągach w większości cyfrowych także `S/B/Z/G/D/Q`; `?`, `_`, `*` to dziury.
- **Maska telefonu:** gdy cyfr i gwiazdek jest 9, wzorzec pozycyjny (gwiazdka = jedna cyfra), inaczej znany początek i koniec; minimum 2 znane cyfry. Rozpoznawane są też numery zagraniczne.
- **Maska imienia:** prefiksy słów, liczba gwiazdek ignorowana, kolejność imienia i nazwiska dowolna.
- **Koszt dopasowania** (`pattern-cost.ts`): zgodny znak lub dziura 0; alternatywa 0,1; typowa pomyłka OCR 0,3 (5↔6, 3↔8, 1↔7, 0↔8, 0↔O...); inna różnica 1; różnica długości o 1: 0,5; numer zawarty w dłuższym odczycie +0,3. Dla długich numerów dochodzi odległość edycyjna (`edit-distance.ts`), bo OCR gubi cyfry w środku.
- **Naprawa początku** (`package-prefix.ts`): 24-cyfrowe numery mają częste 7-cyfrowe początki (liczone z indeksu, min. 30 numerów). Odczyt zgodny z takim początkiem na >= 5 pozycjach przy przesunięciu +-2 dostaje poprawiony początek. `package-profile.ts` robi podobnie dla pozycji strukturalnych 24-cyfrowych numerów.
- **Dane sklepu nie są tropem** (`utils/reading/shop-exclusions.ts`): adres, nazwa, kod pocztowy i telefon sklepu oraz telefon pośrednika z etykiety zwrotnej są odrzucane (także z literówkami OCR i sklejone w jednym słowie). Konfiguracja leży w profilu sklepu, nie w kodzie logiki.
- **Kod zwrotu Allegro** (`return-reference.ts`) wymaga litery w części przed `/`, żeby numery dokumentów typu `1234/2026` nie były tropem.
- **Etykieta zwrotna InPost:** kod `62099966xx02333…` to numer zwrotu nieznany BL, więc nie jest tropem (`readFromBarcode` zwraca `null`). Numer oryginalnej paczki jest małym drukiem pod kwadratowym DataMatrix; po wykryciu takiego kodu skaner przez 3 s wysyła do OCR co 0,5 s tylko pasek pod kodem (geometria w `utils/scanner/scanner-geometry.ts`), a pełną klatkę rzadziej (co 4 s).
- **Przewoźnik** (`reading/carrier.ts`) jest rozpoznawany po formacie kodu; służy do dziennika i podpowiedzi w UI, nie steruje dopasowaniem. Numer DPD bywa wewnątrz dłuższego kodu, więc bierze się z niego sam numer paczki.

## 4. Głosowanie z wielu klatek

Źródło: `utils/traces/trace-collector.ts`, `trace-voting.ts`.

- Odczyt łączy się z istniejącym tropem tego samego rodzaju, gdy wzorce mają tę samą długość i różnią się poniżej limitu rosnącego z długością. Trop pamięta 15 ostatnich odczytów z wagami: kod i wpis ręczny 10, RapidOCR 2, tesseract 1.
- Wzorzec liczony pozycja po pozycji: większość wygrywa, remis daje alternatywy, brak głosów dziurę.
- **Do punktacji od razu:** kody, wpisy ręczne, numery paczek >= 12 znaków, imiona, kody pocztowe. **Po >= 2 głosach:** pozostałe odczyty OCR (krótkie numery, telefony).
- **Brak pętli:** trop ma stan `reading → checked-none / candidates / hit`. Sprawdzony trop nie jest szukany ponownie, dopóki głosowanie nie zmieni wzorca (wtedy rośnie wersja, id `t3@2`); wynik starszej wersji jest ignorowany.
- Maks. 40 tropów; wypadają te z najmniejszą liczbą głosów, trafienia, kody i wpisy ręczne są chronione.

## 5. Punktacja

Źródła: `utils/matching/order-scorer.ts`, `score-decision.ts`, `match-confidence.ts`.

Waga tropu wynika z tego, ile zamówień odrzuca. N to liczba zamówień w indeksie.

- Trop pasujący dokładnie do m zamówień daje każdemu `log2(N/m)` bitów, więc wspólny prefiks InPost daje ok. 0 bitów bez ręcznego wykluczania. Dopasowanie przybliżone waży zamówienia przez `2^(-5·koszt)` i odejmuje od bitów `6·koszt`. Próg „pasuje” to koszt <= 1 (dla długich numerów skalowany).
- Z jednego rodzaju tropu liczy się najlepszy odczyt (dwa odczyty jednego numeru to nie dwa dowody).
- Premia +0,5 bitu za potwierdzenie sprzed 2–40 dni i +0,5 za status z grupy „Wysyłka” (`shippingStatusIds` w profilu sklepu); tylko dla kandydata z jakimkolwiek tropem.
- **Decyzja:** `auto`, gdy najlepszy ma >= `log2(N)` bitów i >= 3 bity przewagi nad drugim **oraz** ma trop identyfikujący (numer paczki, `order_id`, ID zewnętrzne, telefon z >= 6 cyframi; imię, kod pocztowy i krótki telefon nie wystarczą). Numer paczki z jednego odczytu OCR jest identyfikujący tylko przy koszcie <= 0,3. Inaczej `candidates` (maks. 3) od 40% progu, a poniżej `none`.
- Kod zwrotu Allegro rozpoznany w tabeli zwrotów BL daje zamówieniu `log2(N)` bitów.
- **Pewność w UI** (`match-confidence.ts`): procent to udział `2^bity` kandydata w sumie po pokazanych kandydatach (1 bit przewagi = 2x większa szansa); poziom `high` od 80%, `medium` od 50%. Kandydat bez tropu identyfikującego jest zawsze `low` z opisem „tylko kod pocztowy / imię”. Procent nie mówi nic o zamówieniach spoza listy.
- Powody po polsku dla magazynu: `score-reasons.ts`. Wzorce kompilowane raz na trop, tablice typowane, bez alokacji w pętli po zamówieniach.

## 6. Skaner (klient)

Źródło: `components/returns-scanner/{camera,barcode,ocr,scan-session,trace-search,scan-log}/`, `utils/scanner/`.

- **Aparat:** `getUserMedia` 4:3, 1920 px, limit 10 s na otwarcie, `video.play()` czeka najwyżej 3 s. Strażnik co 2 s (zakończona ścieżka, zatrzymane wideo albo obraz stojący > 5 s) otwiera aparat ponownie bez przeładowania. Na komputerze aparat startuje po kliknięciu, na telefonie od razu (`utils/scanner/camera-start.ts`). Dotknięcie podglądu wskazuje obszar do OCR (`use-tap-target.ts`).
- **Zamykanie aparatu:** `track.stop()` oraz `video.pause()` i `video.srcObject = null`.
- **Kody kreskowe:** osobny wątek z `createImageBitmap`; natywny `BarcodeDetector`, a gdy nie obsługuje formatów, ponyfill `barcode-detector` (zxing-wasm) z plikiem `.wasm` z własnego serwera. Przerwa między detekcjami `max(800 ms, czas × 3)`, limity 15 s na start i 3 s na detekcję (po przekroczeniu restart wątku). Czytnik startuje w tle, skaner działa od razu.
- **OCR:** co 250 ms, tylko gdy poprzednia odpowiedź wróciła; pierwsze 1,2 s tylko kody; pełna klatka co 1,5 s (`utils/scanner/scan-plan.ts`). Bramka w wątku (`ocr/frame-gate.ts`): miniatura 160 px, ostrość (wariancja laplasjanu) >= 15 i >= 50% najlepszej z ostatnich klatek, ruch <= 12; klatka idzie mimo to najpóźniej po 2,5 s. Do OCR: maks. 1280 px, JPEG q 0,75, nagłówki `X-Scan-Session` i `X-Ocr-Mode: full | strip`. 409 i 503 oznaczają przerwę 1 s, 401 przerwę 30 s.
- **Szukanie:** każda zmiana zbioru tropów wywołuje `POST /api/returns/search`, najwyżej jedno żądanie naraz. Limity czasu: OCR 10 s, szukanie tropów 10 s, wpis ręczny i zapis 15 s.
- **Ekran nie gaśnie:** `useWakeLock` (`shared/hooks/use-wake-lock.ts`).
- **Dziennik z przeglądarki:** zdarzenia skanu buforowane i wysyłane po skanie, po 5 s bezczynności i przy `pagehide` (`dziennik-zdarzen.md`).

## 7. OCR na serwerze

Źródło: `server/services/ocr/*`, `server/sources/ocr/*`, `ocr-service/server.py`, `app/api/returns/ocr/route.ts`.

- **RapidOCR** (Python, ONNX) jako usługa tylko na `127.0.0.1` (`OCR_SERVICE_URL`); woła ją serwer Next, nigdy telefon. Tryb `full`: wykrywanie linii, obrót, odczyt. Tryb `strip`: sam odczyt paska; gdy wyjdzie za mało cyfr, usługa czyta pełnym trybem. Flagi `use_det`, `use_cls`, `use_rec` zawsze jawne.
- **Kolejka** (`ocr-queue.ts`): maks. 2 zadania naraz i 4 czekające (ponad to 503 + `Retry-After`); z jednego skanu czeka tylko najnowsza klatka (starsza dostaje 409); porzucona przez klienta wypada z kolejki.
- **Zapas:** gdy usługa nie odpowiada, przez 15 s czyta tesseract.js (pula 2 workerów, dane lokalne z `@tesseract.js-data/eng`): całość w 0° albo 180°, potem wycinki z długimi ciągami cyfr. Dużo gorszy, ale aplikacja działa.
- **Orientacja** (`utils/ocr/ocr-regions.ts`): sama obecność cyfr nie dowodzi dobrej orientacji (0, 6, 8, 9 odwrócone to też cyfry), więc liczy się pewność odczytu i słowo „Paczki” lub długi ciąg cyfr.
- Wejście walidowane: Content-Type, nagłówki (Zod), limit 3 MB, bok <= 2600 px, poprawny JPEG; wymagane logowanie.

## 8. Reguły z napotkanych błędów (problem → reguła)

1. Pełne przeładowanie strony po skanie (`<a href>`, `location.reload()`) zakleszczało Chrome na Androidzie i skaner przestawał reagować → w przepływie skanowania nigdy pełnego przeładowania, tylko `next/link` i `router.push`; „Spróbuj ponownie” restartuje aparat bez przeładowania.
2. Ciężka praca na głównym wątku (zxing-wasm, JPEG, bramka) zamrażała przyciski → cała analiza obrazu w wątkach roboczych, każde wywołanie z limitem czasu i restartem.
3. Zasoby z CDN spowalniały lub blokowały start (WASM, dane tesseract) → nic z zewnętrznych CDN w trakcie skanu, wszystko z własnego serwera.
4. Natywne API przeglądarki potrafią nie odpowiedzieć nigdy (`getUserMedia`, `video.play()`, `getSupportedFormats()`) → każde czekanie ma limit czasu i ścieżkę ponowienia.
5. Czarny podgląd przy kolejnym skanie (Android trzyma aparat, dopóki `<video>` wskazuje strumień) → przy zamykaniu `track.stop()` i `srcObject = null`.
6. Za ostra bramka klatek (145 z 146 odrzuconych, skan 82 s) → próg względny i wysyłka mimo bramki po 2,5 s; lepiej czytać częściej i ufać głosowaniu niż filtrować agresywnie.
7. Błędy znikały ze statystyk → każdy błąd sieci, OCR i aparatu trafia do dziennika zdarzeń.
8. Kolejkowanie klatek przy wolnym OCR dawało odpowiedzi dla nieaktualnych obrazów → klient wysyła następną klatkę dopiero po odpowiedzi, serwer trzyma jedną czekającą klatkę na skan.
9. 2560 px z aparatu przeciążało telefon → 1920 px z aparatu i 1280 px do OCR.
10. Tesseract urywał 24-cyfrowe numery i źle czytał tekst do góry nogami → RapidOCR jako główny silnik, tesseract tylko zapas z testem orientacji.
11. RapidOCR pamiętał flagi z poprzedniego wywołania (po trybie `strip` pełna klatka wracała pusta) → flagi zawsze jawne.
12. Kod kreskowy zwrotu InPost wskazuje numer przewoźnika, nieznany BL → taki kod nie jest tropem, ale uruchamia czytanie paska pod DataMatrix.
13. Dane sklepu (adres nadawcy, telefon) wygrywały punktację → wykluczenia z profilu sklepu; imię i kod pocztowy same nigdy nie dają `auto`.
14. `getOrders` zwraca tylko ostatni numer paczki → paczki dociągane osobno i sprawdzane ponownie dla świeżych zamówień.
15. Stronicowanie `getOrders` po `id_from` gubiło zamówienia potwierdzone później niż dodane → kursor po `date_confirmed_from`, deduplikacja po `order_id`, start rundy najpóźniej 3 dni wstecz (zakładka).
16. ID zewnętrzne Allegro bywa na etykiecie jako 32 znaki hex, a filtr BL wymaga UUID z myślnikami i małymi literami → konwersja przed zapytaniem (`toApiExternalId`).
17. Zgaszony ekran przywieszał skaner → Wake Lock na ekranie skanera.
18. Po wdrożeniu stary proces serwera trzymał port i serwował HTML bez istniejących chunków → przed startem nowej wersji zatrzymać stary proces (`scripts/stop-stale-dev-server.ts` w dev).

## 9. Założenia

- Token BL tylko po stronie serwera; telefon nigdy nie łączy się z BL ani z usługą OCR.
- Moduł używa jednej kolejki BL wspólnej z resztą aplikacji; druga niezależna kolejka przekroczyłaby limit i BL zablokowałby token.
- Indeks, kolejka BL i blokady synchronizacji żyją w procesie (`shared/lib/process-singleton`). Przy kilku instancjach albo bez stałego procesu trzeba wspólnego stanu (patrz `decyzje.md`).
- Aparat i Wake Lock wymagają HTTPS albo `localhost` (`npm run dev:lan` generuje certyfikat LAN).
- Progi i stałe są na górze plików `utils/matching/*`; stroić je na dzienniku (`/returns/stats`, `dziennik-zdarzen.md`), nie na wyczucie.
- Bez AI na tym etapie; ewentualnie jako wyjście awaryjne dla `none`, po zmierzeniu.
