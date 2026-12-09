"""Independent answer and content checks for the EGE topic 10 lesson «Поиск в текстовом процессоре».

The bank's solution programs parse ``.docx``/``.odt`` with ``xml.etree.ElementTree`` and split words
with ``re.findall``. Here every answer is recomputed independently with ``xml.dom.minidom`` and a
character-by-character scanner (no regex word tokenizers), and every bank solution program is also
executed next to ``content/lesson-files/topic-10/`` to verify it prints the exact same answer.
"""

import re
import subprocess
import sys
import zipfile
from pathlib import Path
from xml.dom import minidom

import pytest

from app.modules.practice.schemas import Bank, TaskData
from app.shared.checker import is_correct
from tests.bank_fixture import canonical_bank

pytestmark = pytest.mark.pure

ROOT = Path(__file__).resolve().parents[3]
LESSON_FILES = ROOT / "content/lesson-files/topic-10"
MATERIAL = "text-search"

CYRILLIC = set("АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя")
WORD_CHARS = CYRILLIC | set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789")


def _bank() -> Bank:
    return canonical_bank()


def _lesson_entries() -> dict[str, TaskData]:
    return {
        entry.task.id: entry.task
        for entry in _bank().tasks
        if any(link.material_id == MATERIAL for link in entry.task.lessons)
    }


def _catalog_entries() -> dict[str, TaskData]:
    return {
        entry.task.id: entry.task
        for entry in _bank().tasks
        if entry.task.id.startswith("task-10-pub-")
    }


def _all_entries() -> dict[str, TaskData]:
    return {**_lesson_entries(), **_catalog_entries()}


def _dom_text(node: minidom.Node, *, skip_notes: bool = False) -> str:
    if isinstance(node, minidom.Text):
        return node.data
    if isinstance(node, minidom.Element):
        local = node.tagName.split(":")[-1]
        if skip_notes and local == "note":
            return ""
        return "".join(_dom_text(child, skip_notes=skip_notes) for child in node.childNodes)
    return ""


def _read_lines(
    filename: str, *, include_footnotes: bool = False, only_footnotes: bool = False
) -> list[str]:
    path = LESSON_FILES / filename
    if filename.endswith(".txt"):
        return path.read_text(encoding="utf-8").splitlines()
    if filename.endswith(".docx"):
        lines: list[str] = []
        with zipfile.ZipFile(path) as archive:
            if not only_footnotes:
                doc = minidom.parseString(archive.read("word/document.xml"))
                for para in doc.getElementsByTagNameNS("*", "p"):
                    lines.append(_dom_text(para))
            if (include_footnotes or only_footnotes) and "word/footnotes.xml" in archive.namelist():
                fn_doc = minidom.parseString(archive.read("word/footnotes.xml"))
                for para in fn_doc.getElementsByTagNameNS("*", "p"):
                    lines.append(_dom_text(para))
        return lines
    if filename.endswith(".odt"):
        with zipfile.ZipFile(path) as archive:
            doc = minidom.parseString(archive.read("content.xml"))
        if only_footnotes:
            note_lines: list[str] = []
            for note in doc.getElementsByTagNameNS("*", "note"):
                for body in note.getElementsByTagNameNS("*", "note-body"):
                    note_lines.append(_dom_text(body))
            return note_lines
        lines = []
        body_nodes = doc.getElementsByTagNameNS("*", "text")
        root = body_nodes[0] if body_nodes else doc.documentElement
        assert root is not None
        for child in root.childNodes:
            if not isinstance(child, minidom.Element):
                continue
            local = child.tagName.split(":")[-1]
            if local in ("p", "h"):
                lines.append(_dom_text(child, skip_notes=not include_footnotes))
        return lines
    raise ValueError(f"Unsupported format: {filename}")


def _chapter_body(
    lines: list[str], heading_prefix: str, next_heading_prefix: str | None = None
) -> str:
    start_idx = next(i for i, line in enumerate(lines) if line.startswith(heading_prefix))
    if next_heading_prefix is None:
        end_idx = len(lines)
    else:
        end_idx = next(
            i
            for i in range(start_idx + 1, len(lines))
            if line_starts(lines[i], next_heading_prefix)
        )
    return "\n".join(lines[start_idx + 1 : end_idx])


def line_starts(line: str, prefix: str) -> bool:
    return line.startswith(prefix)


def _scan_words(text: str, *, hyphen_inside: bool = True) -> list[str]:
    """Character-by-character word tokenizer independent of ``re``."""
    words: list[str] = []
    buf: list[str] = []
    n = len(text)
    for i, ch in enumerate(text):
        if ch in WORD_CHARS:
            buf.append(ch)
        elif hyphen_inside and ch == "-" and buf and i + 1 < n and text[i + 1] in WORD_CHARS:
            buf.append(ch)
        else:
            if buf:
                words.append("".join(buf))
                buf.clear()
    if buf:
        words.append("".join(buf))
    return words


def _count_substr(text: str, needle: str) -> int:
    low = text.lower()
    sub = needle.lower()
    total = 0
    pos = 0
    while True:
        idx = low.find(sub, pos)
        if idx == -1:
            return total
        total += 1
        pos = idx + 1


def _count_inside_occurrences(text: str, needle: str) -> int:
    sub = needle.lower()
    total = 0
    for word in _scan_words(text, hyphen_inside=True):
        low = word.lower()
        if low != sub:
            total += _count_substr(low, sub)
    return total


def _count_words_with_substr_not_whole(text: str, needle: str) -> int:
    sub = needle.lower()
    return sum(
        1
        for word in _scan_words(text, hyphen_inside=True)
        if sub in word.lower() and word.lower() != sub
    )


@pytest.fixture(scope="module")
def answers() -> dict[str, str]:
    story_lines = _read_lines("10-story.txt")
    story_all = "\n".join(story_lines)
    story_ch1 = _chapter_body(story_lines, "Глава I.", "Глава II.")
    story_ch2 = _chapter_body(story_lines, "Глава II.")

    lh_main_lines = _read_lines("10-lighthouse.docx")
    lh_main = "\n".join(lh_main_lines)
    lh_with_fn = "\n".join(_read_lines("10-lighthouse.docx", include_footnotes=True))
    lh_ch1 = _chapter_body(lh_main_lines, "Глава I.", "Глава II.")
    lh_ch2 = _chapter_body(lh_main_lines, "Глава II.", "Глава III.")

    st_main_lines = _read_lines("10-station.odt")
    st_main = "\n".join(st_main_lines)
    st_ch2 = _chapter_body(st_main_lines, "Глава II.", "Глава III.")
    st_ch3 = _chapter_body(st_main_lines, "Глава III.")

    ch_main_lines = _read_lines("10-chronicle.docx")
    ch_main = "\n".join(ch_main_lines)
    ch_with_fn = "\n".join(_read_lines("10-chronicle.docx", include_footnotes=True))
    ch_ch2 = _chapter_body(ch_main_lines, "Глава II.", "Глава III.")
    ch_ch3 = _chapter_body(ch_main_lines, "Глава III.")

    ob_main_lines = _read_lines("10-observatory.odt")
    ob_main = "\n".join(ob_main_lines)
    ob_fn = "\n".join(_read_lines("10-observatory.odt", only_footnotes=True))
    ob_ch2 = _chapter_body(ob_main_lines, "Глава II.", "Глава III.")

    a: dict[str, str] = {}
    # Subtopic 1: oblast-i-snoski
    a["task-10-ts1-01"] = str(_count_substr(story_ch1, "дом"))
    a["task-10-ts1-02"] = str(_count_substr(story_all, "дом"))
    a["task-10-ts1-03"] = str(_count_substr(lh_ch2, "свет"))
    a["task-10-ts1-04"] = str(_count_substr(lh_main, "свет"))
    a["task-10-ts1-05"] = str(_count_substr(lh_with_fn, "свет") - _count_substr(lh_main, "свет"))
    a["task-10-ts1-06"] = str(_count_substr(st_ch2, "лес"))

    # Subtopic 2: slovo-i-registr
    a["task-10-ts2-01"] = str(sum(w == "дом" for w in _scan_words(story_ch1)))
    a["task-10-ts2-02"] = str(sum(w in ("дом", "Дом") for w in _scan_words(story_ch1)))
    a["task-10-ts2-03"] = str(sum(w in ("и", "И") for w in _scan_words(story_ch2)))
    a["task-10-ts2-04"] = str(sum(w.lower() == "всё" for w in _scan_words(st_main)))
    a["task-10-ts2-05"] = str(sum(w in ("свет", "Свет") for w in _scan_words(lh_ch1)))
    a["task-10-ts2-06"] = str(sum(w in ("и", "И") for w in _scan_words(st_main)))

    # Subtopic 3: defis-i-podstroki
    a["task-10-ts3-01"] = str(sum(w in ("дом", "Дом") for w in _scan_words(story_ch2)))
    a["task-10-ts3-02"] = str(_count_inside_occurrences(story_ch2, "то"))
    a["task-10-ts3-03"] = str(_count_words_with_substr_not_whole(story_ch2, "по"))
    a["task-10-ts3-04"] = str(sum(w in ("свет", "Свет") for w in _scan_words(lh_ch2)))
    a["task-10-ts3-05"] = str(_count_inside_occurrences(lh_ch2, "по"))
    a["task-10-ts3-06"] = str(_count_inside_occurrences(st_main, "лес"))

    # Subtopic 4: proverka-na-python
    naive_to = len(re.findall(r"\bто\b", story_ch2, re.I))
    exact_to = sum(w.lower() == "то" for w in _scan_words(story_ch2))
    a["task-10-ts4-01"] = str(naive_to - exact_to)
    a["task-10-ts4-02"] = str(sum("-" in w for w in _scan_words(story_all)))
    a["task-10-ts4-03"] = str(sum(w.startswith(("п", "П")) for w in _scan_words(story_ch2)))
    a["task-10-ts4-04"] = str(sum(w in ("из", "Из") for w in _scan_words(ch_main)))
    a["task-10-ts4-05"] = str(_count_words_with_substr_not_whole(st_ch2 + "\n" + st_ch3, "то"))
    a["task-10-ts4-06"] = str(sum(len(w) == 3 for w in _scan_words(lh_ch2)))

    # Subtopic 5: shablony-i-formaty (advanced)
    a["task-10-ts5-01"] = str(sum(w in ("день", "День") for w in _scan_words(ch_main)))
    a["task-10-ts5-02"] = str(sum(w in ("день", "День") for w in _scan_words(ch_with_fn)))
    a["task-10-ts5-03"] = str(sum(w in ("ночь", "Ночь") for w in _scan_words(ob_main)))
    a["task-10-ts5-04"] = str(_count_substr(ob_fn, "ночь"))
    a["task-10-ts5-05"] = str(
        sum(
            w.lower().startswith("дорог") and len(w) == 6 and w[-1] in CYRILLIC
            for w in _scan_words(ch_main)
        )
    )
    a["task-10-ts5-06"] = str(
        sum(
            "-" not in w
            and w.lower().startswith("ноч")
            and len(w) in (5, 6)
            and all(ch in CYRILLIC for ch in w)
            for w in _scan_words(ob_main)
        )
    )

    # Subtopic 6: praktika (final)
    a["task-10-ts6-01"] = str(sum(w in ("море", "Море") for w in _scan_words(lh_main)))
    a["task-10-ts6-02"] = str(_count_inside_occurrences(st_ch2, "то"))
    a["task-10-ts6-03"] = str(sum(w in ("и", "И") for w in _scan_words(ch_ch3)))
    a["task-10-ts6-04"] = str(_count_words_with_substr_not_whole(ch_ch2, "по"))
    a["task-10-ts6-05"] = str(sum(w.lower() == "все" for w in _scan_words(ob_main)))
    a["task-10-ts6-06"] = str(_count_inside_occurrences(ob_main, "ночь"))

    # Standalone public catalog tasks (/practice?topic=ege-10)
    a["task-10-pub-01"] = str(sum(w in ("и", "И") for w in _scan_words(st_ch2)))
    a["task-10-pub-02"] = str(sum(w in ("свет", "Свет") for w in _scan_words(lh_main)))
    a["task-10-pub-03"] = str(sum(w in ("лес", "Лес") for w in _scan_words(st_ch2)))
    a["task-10-pub-04"] = str(_count_inside_occurrences(lh_ch2, "то"))
    a["task-10-pub-05"] = str(_count_words_with_substr_not_whole(ob_ch2, "по"))
    a["task-10-pub-06"] = str(sum(w in ("день", "День") for w in _scan_words(ch_ch2)))
    a["task-10-pub-07"] = str(sum(w.lower() == "всё" for w in _scan_words(ch_main)))
    a["task-10-pub-08"] = str(sum(w in ("ночь", "Ночь") for w in _scan_words(ob_ch2)))
    return a


def _solution(task: TaskData) -> str:
    (code,) = [
        block.data.code
        for block in task.explanation
        if block.type == "code_example" and block.data.language == "python"
    ]
    return code


def test_every_answer_matches_independent_recomputation(answers: dict[str, str]) -> None:
    lesson_tasks = _lesson_entries()
    catalog_tasks = _catalog_entries()
    all_tasks = {**lesson_tasks, **catalog_tasks}

    assert len(lesson_tasks) == 36
    assert len(catalog_tasks) == 8
    assert sorted(all_tasks) == sorted(answers)
    assert sorted(t.lessons[0].position for t in lesson_tasks.values()) == list(range(36))

    for task_id, task in lesson_tasks.items():
        assert task.checker.answer_variants[0] == answers[task_id], task_id
        assert task.exam_numbers == [10] and not task.catalog_visible and not task.archived
        on_final_page = task_id.startswith("task-10-ts6-")
        assert bool(task.theory_links) != on_final_page, task_id
        advanced = task_id.startswith("task-10-ts5-")
        assert task.lessons[0].counts_toward_mastery == (not advanced), task_id

    for task_id, task in catalog_tasks.items():
        assert task.checker.answer_variants[0] == answers[task_id], task_id
        assert task.exam_numbers == [10] and task.catalog_visible and not task.archived
        assert not task.lessons and bool(task.theory_links), task_id


def test_checker_accepts_the_answer_and_rejects_a_neighbour(answers: dict[str, str]) -> None:
    for task_id, task in _all_entries().items():
        expected = answers[task_id]
        assert is_correct(task.checker, expected), task_id
        neighbour = str(int(expected) + 1)
        assert not is_correct(task.checker, neighbour), task_id


def test_solution_programs_print_the_answer(answers: dict[str, str]) -> None:
    for task_id, task in _all_entries().items():
        code = _solution(task)
        result = subprocess.run(
            [sys.executable, "-I", "-c", code],
            cwd=LESSON_FILES,
            capture_output=True,
            text=True,
            check=True,
            timeout=60,
        )
        assert " ".join(result.stdout.split()) == answers[task_id], task_id
        assert all(len(line) <= 64 for line in code.splitlines()), task_id
