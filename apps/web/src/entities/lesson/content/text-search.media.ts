// Lesson media: a figure is rebuilt from the builder call above it, a run is
// recorded again from its code — scripts/lesson_design/site_media.py.
import type { LessonMediaTypes } from "~/shared/components/learning-content";

export const lessonMedia = {
  // %%doc_zones()%%
  docZones: {
    kind: "diagram",
    svg: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 660 262"><rect x="16" y="14" width="528" height="46" rx="4" fill="#f3f3f1" stroke="#17191e" stroke-width="1.25"/><text x="28.0" y="32.0" font-family="inherit" font-size="13" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Название повести</text><text x="28.0" y="50.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">Повесть «Старый дом»</text><text x="602.0" y="42.0" font-family="inherit" font-size="15" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">1</text><rect x="16" y="70" width="528" height="46" rx="4" fill="#f3f3f1" stroke="#17191e" stroke-width="1.25"/><text x="28.0" y="88.0" font-family="inherit" font-size="13" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Заголовок и глава I</text><text x="28.0" y="106.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">Глава I. Старый дом — Дом стоял у реки...</text><text x="602.0" y="98.0" font-family="inherit" font-size="15" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">1 + 6</text><rect x="16" y="126" width="528" height="46" rx="4" fill="#ffffff" stroke="#ff6a00" stroke-width="2.0"/><text x="28.0" y="144.0" font-family="inherit" font-size="13" font-weight="600" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">Основной текст главы II</text><text x="28.0" y="162.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">Дом казался тихим... дом-музей... старый дом... «ДОМ»</text><text x="602.0" y="154.0" font-family="inherit" font-size="15" font-weight="600" fill="#ff6a00" text-anchor="middle" style="font-variant-numeric:tabular-nums">8</text><rect x="16" y="182" width="528" height="46" rx="4" fill="#f3f3f1" stroke="#17191e" stroke-width="1.25"/><text x="28.0" y="200.0" font-family="inherit" font-size="13" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Сноска внизу страницы</text><text x="28.0" y="218.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">Сноска ¹: В XIX веке дом-музей перестраивали...</text><text x="602.0" y="210.0" font-family="inherit" font-size="15" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">1</text><line x1="556" y1="18" x2="556" y2="224" stroke="#d9d9d4" stroke-width="1.25"/><text x="602.0" y="248.0" font-family="inherit" font-size="13" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">всего: 17</text><text x="16.0" y="248.0" font-family="inherit" font-size="13" font-weight="600" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">Выделенная область (глава II без сносок): 8 вхождений «дом»</text></svg>',
    width: 660,
    height: 262,
    alt: "Четыре зоны документа: название (1), глава I (7), глава II (8), сноска (1); всего 17",
  },
  // %%word_bounds()%%
  wordBounds: {
    kind: "diagram",
    svg: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 660 176"><text x="16.0" y="26.0" font-family="inherit" font-size="13.5" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Word, LibreOffice Writer и \\b в Python (дефис = граница слова):</text><rect x="16" y="38" width="72" height="34" rx="4" fill="#ffffff" stroke="#ff6a00" stroke-width="2.0"/><text x="52.0" y="60.0" font-family="inherit" font-size="15" font-weight="600" fill="#ff6a00" text-anchor="middle" style="font-variant-numeric:tabular-nums">дом</text><rect x="98" y="38" width="28" height="34" rx="4" fill="#f3f3f1" stroke="#17191e" stroke-width="1.25"/><text x="112.0" y="60.0" font-family="inherit" font-size="15" font-weight="400" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">-</text><rect x="136" y="38" width="92" height="34" rx="4" fill="#f3f3f1" stroke="#17191e" stroke-width="1.25"/><text x="182.0" y="60.0" font-family="inherit" font-size="15" font-weight="400" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">музей</text><rect x="270" y="38" width="66" height="34" rx="4" fill="#f3f3f1" stroke="#17191e" stroke-width="1.25"/><text x="303.0" y="60.0" font-family="inherit" font-size="15" font-weight="400" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">кто</text><rect x="346" y="38" width="28" height="34" rx="4" fill="#f3f3f1" stroke="#17191e" stroke-width="1.25"/><text x="360.0" y="60.0" font-family="inherit" font-size="15" font-weight="400" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">-</text><rect x="384" y="38" width="56" height="34" rx="4" fill="#ffffff" stroke="#ff6a00" stroke-width="2.0"/><text x="412.0" y="60.0" font-family="inherit" font-size="15" font-weight="600" fill="#ff6a00" text-anchor="middle" style="font-variant-numeric:tabular-nums">то</text><text x="460.0" y="60.0" font-family="inherit" font-size="13" font-weight="600" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">ложное «целое слово»</text><text x="16.0" y="112.0" font-family="inherit" font-size="13.5" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Слова через дефис как одно слово — [А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*:</text><rect x="16" y="124" width="174" height="34" rx="4" fill="#ffffff" stroke="#17191e" stroke-width="1.5"/><text x="103.0" y="146.0" font-family="inherit" font-size="15" font-weight="600" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">дом-музей</text><rect x="270" y="124" width="130" height="34" rx="4" fill="#ffffff" stroke="#17191e" stroke-width="1.5"/><text x="335.0" y="146.0" font-family="inherit" font-size="15" font-weight="600" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">кто-то</text><text x="460.0" y="146.0" font-family="inherit" font-size="13" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">часть другого слова</text></svg>',
    width: 660,
    height: 176,
    alt: "Word, Writer и \\b делят дом-музей и кто-то по дефису; шаблон с дефисом сохраняет их одним словом",
  },
  // %%occ_vs_words()%%
  occVsWords: {
    kind: "diagram",
    svg: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 660 156"><rect x="16" y="16" width="164" height="74" rx="4" fill="#ffffff" stroke="#17191e" stroke-width="1.25"/><rect x="32" y="28" width="42" height="28" rx="3" fill="#ffffff" stroke="#ff6a00" stroke-width="2.0"/><text x="53.0" y="47.0" font-family="inherit" font-size="14.5" font-weight="600" fill="#ff6a00" text-anchor="middle" style="font-variant-numeric:tabular-nums">по</text><rect x="80" y="28" width="56" height="28" rx="3" fill="#f3f3f1" stroke="#d9d9d4" stroke-width="1.0"/><text x="108.0" y="47.0" font-family="inherit" font-size="14.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">шёл</text><text x="32.0" y="77.0" font-family="inherit" font-size="12.5" font-weight="600" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">1 раз · 1 слово</text><rect x="198" y="16" width="198" height="74" rx="4" fill="#f3f3f1" stroke="#d9d9d4" stroke-width="1.25"/><rect x="214" y="28" width="42" height="28" rx="3" fill="#f3f3f1" stroke="#d9d9d4" stroke-width="1.0"/><text x="235.0" y="47.0" font-family="inherit" font-size="14.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">по</text><text x="214.0" y="77.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">отдельное (исключаем)</text><rect x="414" y="16" width="230" height="74" rx="4" fill="#ffffff" stroke="#17191e" stroke-width="1.25"/><rect x="430" y="28" width="42" height="28" rx="3" fill="#ffffff" stroke="#ff6a00" stroke-width="2.0"/><text x="451.0" y="47.0" font-family="inherit" font-size="14.5" font-weight="600" fill="#ff6a00" text-anchor="middle" style="font-variant-numeric:tabular-nums">по</text><rect x="478" y="28" width="42" height="28" rx="3" fill="#ffffff" stroke="#ff6a00" stroke-width="2.0"/><text x="499.0" y="47.0" font-family="inherit" font-size="14.5" font-weight="600" fill="#ff6a00" text-anchor="middle" style="font-variant-numeric:tabular-nums">по</text><rect x="526" y="28" width="56" height="28" rx="3" fill="#f3f3f1" stroke="#d9d9d4" stroke-width="1.0"/><text x="554.0" y="47.0" font-family="inherit" font-size="14.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">лам</text><text x="430.0" y="77.0" font-family="inherit" font-size="12.5" font-weight="600" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">2 раза · 1 слово</text><text x="16.0" y="118.0" font-family="inherit" font-size="14" font-weight="600" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">Сколько раз встречается «по» в составе других слов: 1 + 2 = 3</text><text x="16.0" y="140.0" font-family="inherit" font-size="14" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Сколько слов (кроме отдельного «по») содержат «по»: 1 + 1 = 2</text></svg>',
    width: 660,
    height: 156,
    alt: "Слова пошёл, по и пополам: в составе других слов 3 вхождения по, но 2 слова",
  },
  // %%final_task_stepper("text-search")%%
  finalTaskSteppertextsearch: {
    kind: "stepper",
    width: 660,
    height: 184,
    frames: [
      {
        svg: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 660 184"><circle cx="24.0" cy="16" r="6" fill="#ff6a00" stroke="#ff6a00" stroke-width="1.5"/><text x="24.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="600" fill="#17191e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">1</text><circle cx="92.0" cy="16" r="4" fill="#fff" stroke="#d9d9d4" stroke-width="1.5"/><path d="M 30.0 16 H 84.0" stroke="#d9d9d4" stroke-width="1.5"/><text x="92.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">2</text><circle cx="160.0" cy="16" r="4" fill="#fff" stroke="#d9d9d4" stroke-width="1.5"/><path d="M 98.0 16 H 152.0" stroke="#d9d9d4" stroke-width="1.5"/><text x="160.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">3</text><circle cx="228.0" cy="16" r="4" fill="#fff" stroke="#d9d9d4" stroke-width="1.5"/><path d="M 166.0 16 H 220.0" stroke="#d9d9d4" stroke-width="1.5"/><text x="228.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">4</text><circle cx="20" cy="72" r="3" fill="#ff6a00"/><text x="32.0" y="76.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="337.5" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">берём только 4 абзаца главы II «Старого дома»</text><circle cx="20" cy="91" r="3" fill="#ff6a00"/><text x="32.0" y="95.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="367.5" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">название, заголовок I, глава I и сноска исключены</text><circle cx="20" cy="110" r="3" fill="#ff6a00"/><text x="32.0" y="114.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="352.5" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">подстрок «дом»: 17 во всём файле → 8 в главе II</text><path d="M 452 58 V 176" stroke="#d9d9d4"/><text x="468.0" y="72.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">подтема 1</text><text x="468.0" y="94.0" font-family="inherit" font-size="15" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Область и сноски</text><text x="468.0" y="126.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">новое:</text><text x="468.0" y="146.0" font-family="inherit" font-size="13.5" font-weight="400" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">сначала выделяем</text><text x="468.0" y="165.0" font-family="inherit" font-size="13.5" font-weight="400" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">точную область</text></svg>',
        caption:
          "Подтема 1, «Область и сноски»: сначала выделяем точную область. Точками отмечены новые строки.",
      },
      {
        svg: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 660 184"><circle cx="24.0" cy="16" r="4" fill="#fff" stroke="#ff6a00" stroke-width="1.5"/><text x="24.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">1</text><circle cx="92.0" cy="16" r="6" fill="#ff6a00" stroke="#ff6a00" stroke-width="1.5"/><path d="M 30.0 16 H 84.0" stroke="#ff6a00" stroke-width="1.5"/><text x="92.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="600" fill="#17191e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">2</text><circle cx="160.0" cy="16" r="4" fill="#fff" stroke="#d9d9d4" stroke-width="1.5"/><path d="M 98.0 16 H 152.0" stroke="#d9d9d4" stroke-width="1.5"/><text x="160.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">3</text><circle cx="228.0" cy="16" r="4" fill="#fff" stroke="#d9d9d4" stroke-width="1.5"/><path d="M 166.0 16 H 220.0" stroke="#d9d9d4" stroke-width="1.5"/><text x="228.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">4</text><circle cx="20" cy="72" r="3" fill="#ff6a00"/><text x="32.0" y="76.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="397.5" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">включаем «Только слово целиком» и «Учитывать регистр»</text><circle cx="20" cy="91" r="3" fill="#ff6a00"/><text x="32.0" y="95.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="322.5" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">ищем «дом» → 2 («дом-музей» и «старый дом»)</text><circle cx="20" cy="110" r="3" fill="#ff6a00"/><text x="32.0" y="114.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="390.0" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">ищем «Дом» → 1 («Дом казался тихим»); «ДОМ» не попал</text><path d="M 452 58 V 176" stroke="#d9d9d4"/><text x="468.0" y="72.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">подтема 2</text><text x="468.0" y="94.0" font-family="inherit" font-size="15" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Слово и регистр</text><text x="468.0" y="126.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">новое:</text><text x="468.0" y="146.0" font-family="inherit" font-size="13.5" font-weight="400" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">два поиска с регистром</text><text x="468.0" y="165.0" font-family="inherit" font-size="13.5" font-weight="400" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">исключают «ДОМ»</text></svg>',
        caption:
          "Подтема 2, «Слово и регистр»: два поиска с регистром исключают «ДОМ».",
      },
      {
        svg: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 660 184"><circle cx="24.0" cy="16" r="4" fill="#fff" stroke="#ff6a00" stroke-width="1.5"/><text x="24.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">1</text><circle cx="92.0" cy="16" r="4" fill="#fff" stroke="#ff6a00" stroke-width="1.5"/><path d="M 30.0 16 H 84.0" stroke="#ff6a00" stroke-width="1.5"/><text x="92.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">2</text><circle cx="160.0" cy="16" r="6" fill="#ff6a00" stroke="#ff6a00" stroke-width="1.5"/><path d="M 98.0 16 H 152.0" stroke="#ff6a00" stroke-width="1.5"/><text x="160.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="600" fill="#17191e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">3</text><circle cx="228.0" cy="16" r="4" fill="#fff" stroke="#d9d9d4" stroke-width="1.5"/><path d="M 166.0 16 H 220.0" stroke="#d9d9d4" stroke-width="1.5"/><text x="228.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">4</text><circle cx="20" cy="72" r="3" fill="#ff6a00"/><text x="32.0" y="76.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="382.5" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">контрольный поиск «-дом» и «дом-» → «дом-музей» (1)</text><circle cx="20" cy="91" r="3" fill="#ff6a00"/><text x="32.0" y="95.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="360.0" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">отдельное слово «дом» или «Дом»: (2 − 1) + 1 = 2</text><circle cx="20" cy="110" r="3" fill="#ff6a00"/><text x="32.0" y="114.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="382.5" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">для «то» в других словах: 9 − (4 − 2) = 7 вхождений</text><path d="M 452 58 V 176" stroke="#d9d9d4"/><text x="468.0" y="72.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">подтема 3</text><text x="468.0" y="94.0" font-family="inherit" font-size="15" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Дефис и подстроки</text><text x="468.0" y="126.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">новое:</text><text x="468.0" y="146.0" font-family="inherit" font-size="13.5" font-weight="400" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">вычитаем ложные</text><text x="468.0" y="165.0" font-family="inherit" font-size="13.5" font-weight="400" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">дефисные совпадения</text></svg>',
        caption:
          "Подтема 3, «Дефис и подстроки»: вычитаем ложные дефисные совпадения.",
      },
      {
        svg: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 660 184"><circle cx="24.0" cy="16" r="4" fill="#fff" stroke="#ff6a00" stroke-width="1.5"/><text x="24.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">1</text><circle cx="92.0" cy="16" r="4" fill="#fff" stroke="#ff6a00" stroke-width="1.5"/><path d="M 30.0 16 H 84.0" stroke="#ff6a00" stroke-width="1.5"/><text x="92.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">2</text><circle cx="160.0" cy="16" r="4" fill="#fff" stroke="#ff6a00" stroke-width="1.5"/><path d="M 98.0 16 H 152.0" stroke="#ff6a00" stroke-width="1.5"/><text x="160.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="500" fill="#4d535e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">3</text><circle cx="228.0" cy="16" r="6" fill="#ff6a00" stroke="#ff6a00" stroke-width="1.5"/><path d="M 166.0 16 H 220.0" stroke="#ff6a00" stroke-width="1.5"/><text x="228.0" y="38.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11.5" font-weight="600" fill="#17191e" text-anchor="middle" style="white-space:pre;font-variant-ligatures:none">4</text><circle cx="20" cy="72" r="3" fill="#ff6a00"/><text x="32.0" y="76.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="375.0" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">w = re.findall(r&#x27;[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*&#x27;, t)</text><circle cx="20" cy="91" r="3" fill="#ff6a00"/><text x="32.0" y="95.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="360.0" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">dom = [x for x in w if x in (&#x27;дом&#x27;, &#x27;Дом&#x27;)]  # 2</text><circle cx="20" cy="110" r="3" fill="#ff6a00"/><text x="32.0" y="114.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="292.5" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">to = [x for x in w if &#x27;то&#x27; in x.lower()</text><circle cx="20" cy="129" r="3" fill="#ff6a00"/><text x="32.0" y="133.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="397.5" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">      and x.lower() != &#x27;то&#x27;]                 # 5 слов</text><circle cx="20" cy="148" r="3" fill="#ff6a00"/><text x="32.0" y="152.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="12.5" font-weight="500" fill="#17191e" text-anchor="start" textLength="390.0" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">sum(x.lower().count(&#x27;то&#x27;) for x in to)       # 7 раз</text><path d="M 452 58 V 176" stroke="#d9d9d4"/><text x="468.0" y="72.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">подтема 4</text><text x="468.0" y="94.0" font-family="inherit" font-size="15" font-weight="600" fill="#17191e" text-anchor="start" style="font-variant-numeric:tabular-nums">Сверка на Python</text><text x="468.0" y="126.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="start" style="font-variant-numeric:tabular-nums">новое:</text><text x="468.0" y="146.0" font-family="inherit" font-size="13.5" font-weight="400" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">редактор и Python</text><text x="468.0" y="165.0" font-family="inherit" font-size="13.5" font-weight="400" fill="#ff6a00" text-anchor="start" style="font-variant-numeric:tabular-nums">дали одно число</text></svg>',
        caption:
          "Подтема 4, «Сверка на Python»: редактор и Python дали одно число. Ответы задачи темы: «дом»/«Дом» — 2, «то» в других словах — 7.",
      },
    ],
  },
  // %%final_cycle("text-search")%%
  finalCycletextsearch: {
    kind: "diagram",
    svg: '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 660 184"><rect x="11.0" y="16.0" width="114.8" height="104.0" rx="8" fill="#fff" stroke="#17191e" stroke-width="1.5"/><text x="68.4" y="44.0" font-family="inherit" font-size="13.5" font-weight="600" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">Область</text><text x="68.4" y="68.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">глава, без</text><text x="68.4" y="86.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">сносок</text><text x="68.4" y="110.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="500" fill="#4d535e" text-anchor="middle" textLength="59.4" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">подтема 1</text><rect x="141.8" y="16.0" width="114.8" height="104.0" rx="8" fill="#fff" stroke="#17191e" stroke-width="1.5"/><text x="199.2" y="44.0" font-family="inherit" font-size="13.5" font-weight="600" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">Режим</text><text x="199.2" y="68.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">целое слово</text><text x="199.2" y="86.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">или подстрока</text><text x="199.2" y="110.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="500" fill="#4d535e" text-anchor="middle" textLength="79.2" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">подтемы 2, 3</text><line x1="127.8" y1="68.0" x2="130.8" y2="68.0" stroke="#4d535e" stroke-width="1.5"/><path d="M 139.8 68.0 L 130.8 72.5 L 130.8 63.5 Z" fill="#4d535e"/><rect x="272.6" y="16.0" width="114.8" height="104.0" rx="8" fill="#fff" stroke="#17191e" stroke-width="1.5"/><text x="330.0" y="44.0" font-family="inherit" font-size="13.5" font-weight="600" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">Регистр</text><text x="330.0" y="68.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">строчная/«или»</text><text x="330.0" y="86.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">и буква ё</text><text x="330.0" y="110.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="500" fill="#4d535e" text-anchor="middle" textLength="59.4" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">подтема 2</text><line x1="258.6" y1="68.0" x2="261.6" y2="68.0" stroke="#4d535e" stroke-width="1.5"/><path d="M 270.6 68.0 L 261.6 72.5 L 261.6 63.5 Z" fill="#4d535e"/><rect x="403.4" y="16.0" width="114.8" height="104.0" rx="8" fill="#fff" stroke="#ff6a00" stroke-width="2"/><text x="460.8" y="44.0" font-family="inherit" font-size="13.5" font-weight="600" fill="#ff6a00" text-anchor="middle" style="font-variant-numeric:tabular-nums">Дефис</text><text x="460.8" y="68.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">«-слово»,</text><text x="460.8" y="86.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">раз vs слов</text><text x="460.8" y="110.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="500" fill="#4d535e" text-anchor="middle" textLength="59.4" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">подтема 3</text><line x1="389.4" y1="68.0" x2="392.4" y2="68.0" stroke="#4d535e" stroke-width="1.5"/><path d="M 401.4 68.0 L 392.4 72.5 L 392.4 63.5 Z" fill="#4d535e"/><rect x="534.2" y="16.0" width="114.8" height="104.0" rx="8" fill="#fff" stroke="#17191e" stroke-width="1.5"/><text x="591.6" y="44.0" font-family="inherit" font-size="13.5" font-weight="600" fill="#17191e" text-anchor="middle" style="font-variant-numeric:tabular-nums">Сверка</text><text x="591.6" y="68.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">список words</text><text x="591.6" y="86.0" font-family="inherit" font-size="12.5" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">на Python</text><text x="591.6" y="110.0" font-family="JetBrains Mono, ui-monospace, monospace" font-size="11" font-weight="500" fill="#4d535e" text-anchor="middle" textLength="59.4" lengthAdjust="spacing" style="white-space:pre;font-variant-ligatures:none">подтема 4</text><line x1="520.2" y1="68.0" x2="523.2" y2="68.0" stroke="#4d535e" stroke-width="1.5"/><path d="M 532.2 68.0 L 523.2 72.5 L 523.2 63.5 Z" fill="#4d535e"/><path d="M 591.6 122.0 V 150 H 460.8 V 134.0" fill="none" stroke="#4d535e" stroke-width="1.5"/><line x1="460.8" y1="136.0" x2="460.8" y2="131.0" stroke="#4d535e" stroke-width="1.5"/><path d="M 460.8 122.0 L 465.3 131.0 L 456.3 131.0 Z" fill="#4d535e"/><text x="526.2" y="174.0" font-family="inherit" font-size="13" font-weight="400" fill="#4d535e" text-anchor="middle" style="font-variant-numeric:tabular-nums">числа разошлись — проверь дефис и сноски</text></svg>',
    width: 660,
    height: 184,
    alt: "Порядок решения: Область, Режим, Регистр, Дефис, Сверка",
  },
  // run notes: "3: сохраняем дефис внутри слова"
  runCountWords: {
    kind: "run",
    code: 'import re\ntext = "Дом тихий, дом-музей, старый дом, «ДОМ»."\nwords = re.findall(r"[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*", text)\nfound = [w for w in words if w in ("дом", "Дом")]\nprint(len(found), found)',
    fileName: "count_words.py",
    output: "2 ['Дом', 'дом']",
    steps: [
      {
        line: null,
        text: "Программа ещё не запущена.",
        kind: "start",
        frames: [{ title: "программа", names: [] }],
        objs: {},
        out: "",
      },
      {
        line: 1,
        text: "Строка выполнена.",
        kind: "line",
        frames: [{ title: "программа", names: [] }],
        objs: {},
        out: "",
      },
      {
        line: 2,
        text: "`text` получает значение `'Дом тихий, дом-музей, старый дом, «ДОМ».'`.",
        kind: "line",
        frames: [
          {
            title: "программа",
            names: [
              {
                n: "text",
                v: "'Дом тихий, дом-музей, старый дом, «ДОМ».'",
                ref: null,
                ch: true,
              },
            ],
          },
        ],
        objs: {},
        out: "",
      },
      {
        line: 3,
        text: "сохраняем дефис внутри слова",
        kind: "line",
        frames: [
          {
            title: "программа",
            names: [
              {
                n: "text",
                v: "'Дом тихий, дом-музей, старый дом, «ДОМ».'",
                ref: null,
                ch: false,
              },
              {
                n: "words",
                v: "['Дом', 'тихий', 'дом-музей', 'старый', 'дом', …",
                ref: 0,
                ch: true,
              },
            ],
          },
        ],
        objs: {
          "0": {
            v: "['Дом', 'тихий', 'дом-музей', 'старый', 'дом', …",
            ch: true,
          },
        },
        out: "",
      },
      {
        line: 4,
        text: "Python вычисляет `[w for w in words if w in ('дом', 'Дом')]` → `None`, и `found` получает это значение. Python вычисляет `[w for w in words if w in ('дом', 'Дом')]` → `None`, и `found` получает это значение. Python вычисляет `[w for w in words if w in ('дом', 'Дом')]` → `None`, и `found` получает это значение. Python вычисляет `[w for w in words if w in ('дом', 'Дом')]` → `None`, и `found` получает это значение. Python вычисляет `[w for w in words if w in ('дом', 'Дом')]` → `None`, и `found` получает это значение. Python вычисляет `[w for w in words if w in ('дом', 'Дом')]` → `None`, и `found` получает это значение.",
        kind: "line",
        frames: [
          {
            title: "программа",
            names: [
              {
                n: "text",
                v: "'Дом тихий, дом-музей, старый дом, «ДОМ».'",
                ref: null,
                ch: false,
              },
              {
                n: "words",
                v: "['Дом', 'тихий', 'дом-музей', 'старый', 'дом', …",
                ref: 0,
                ch: false,
              },
            ],
          },
        ],
        objs: {
          "0": {
            v: "['Дом', 'тихий', 'дом-музей', 'старый', 'дом', …",
            ch: false,
          },
        },
        out: "",
      },
      {
        line: 4,
        text: "Python вычисляет `[w for w in words if w in ('дом', 'Дом')]` → `['Дом', 'дом']`, и `found` получает это значение.",
        kind: "line",
        frames: [
          {
            title: "программа",
            names: [
              {
                n: "text",
                v: "'Дом тихий, дом-музей, старый дом, «ДОМ».'",
                ref: null,
                ch: false,
              },
              {
                n: "words",
                v: "['Дом', 'тихий', 'дом-музей', 'старый', 'дом', …",
                ref: 0,
                ch: false,
              },
              { n: "found", v: "['Дом', 'дом']", ref: 1, ch: true },
            ],
          },
        ],
        objs: {
          "0": {
            v: "['Дом', 'тихий', 'дом-музей', 'старый', 'дом', …",
            ch: false,
          },
          "1": { v: "['Дом', 'дом']", ch: true },
        },
        out: "",
      },
      {
        line: 5,
        text: "На экран выводится «2 ['Дом', 'дом']».",
        kind: "line",
        frames: [
          {
            title: "программа",
            names: [
              {
                n: "text",
                v: "'Дом тихий, дом-музей, старый дом, «ДОМ».'",
                ref: null,
                ch: false,
              },
              {
                n: "words",
                v: "['Дом', 'тихий', 'дом-музей', 'старый', 'дом', …",
                ref: 0,
                ch: false,
              },
              { n: "found", v: "['Дом', 'дом']", ref: 1, ch: false },
            ],
          },
        ],
        objs: {
          "0": {
            v: "['Дом', 'тихий', 'дом-музей', 'старый', 'дом', …",
            ch: false,
          },
          "1": { v: "['Дом', 'дом']", ch: false },
        },
        out: "2 ['Дом', 'дом']\n",
      },
    ],
  },
} as const satisfies Record<string, LessonMediaTypes.Generated>;
