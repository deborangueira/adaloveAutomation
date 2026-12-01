from dataclasses import dataclass
from html.parser import HTMLParser


class _HTMLStripper(HTMLParser):
    def __init__(self):
        super().__init__()
        self._parts: list[str] = []

    def handle_data(self, data: str) -> None:
        self._parts.append(data)

    def get_text(self) -> str:
        return " ".join(" ".join(self._parts).split())


def strip_html(html: str | None) -> str:
    if not html:
        return ""
    stripper = _HTMLStripper()
    stripper.feed(html)
    return stripper.get_text()


class _MarkdownStripper(HTMLParser):
    """Unlike _HTMLStripper, keeps paragraph/line breaks and turns <strong>/<b>
    into markdown bold, since project artifact cards rely on that structure
    (headers, bullet-style lines) to stay readable — not every card follows
    the same section layout, so flattening to one line would lose it."""

    def __init__(self):
        super().__init__()
        self._parts: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        if tag in ("strong", "b"):
            self._parts.append("**")
        elif tag == "br":
            self._parts.append("\n")
        elif tag == "li":
            self._parts.append("\n- ")

    def handle_endtag(self, tag: str) -> None:
        if tag in ("strong", "b"):
            self._parts.append("**")
        elif tag == "p":
            self._parts.append("\n\n")

    def handle_data(self, data: str) -> None:
        self._parts.append(data)

    def get_text(self) -> str:
        raw = "".join(self._parts)
        lines = [" ".join(line.split()) for line in raw.split("\n")]
        text = "\n".join(lines)
        while "\n\n\n" in text:
            text = text.replace("\n\n\n", "\n\n")
        return text.strip()


def html_to_markdown(html: str | None) -> str:
    if not html:
        return ""
    stripper = _MarkdownStripper()
    stripper.feed(html)
    return stripper.get_text()


def _parse_folder_number(folder_caption: str) -> int:
    for part in reversed(folder_caption.strip().split()):
        try:
            return int(part)
        except ValueError:
            continue
    return 0


def _attendance(value) -> int:
    """Anything that isn't a recognisable number counts as "não lançado"."""
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return -1


def flag(value) -> bool:
    """The API mixes 0/1 ints and "0"/"1" strings for its booleans
    (isMakeupExamGrade comes as "0") — bool("0") would read as True."""
    if isinstance(value, str):
        value = value.strip().lower()
        if value in ("true", "false"):
            return value == "true"
        try:
            return float(value) != 0
        except ValueError:
            return False
    return bool(value)


def _text(value) -> str:
    """Abono fields come back as null today; when filled, their exact type
    (string, number) isn't confirmed — normalise to a stripped string."""
    if value is None:
        return ""
    return str(value).strip()


def _grade(value) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return -1.0


@dataclass
class Activity:
    uuid: str
    caption: str
    description: str
    url: str
    professor_name: str
    folder_caption: str
    folder_number: int
    study_type: str
    status: int
    tags: list[str]
    type: int = 0
    grade_weight: int = 0
    grade_result: float = -1.0
    axis_caption: str = ""
    description_markdown: str = ""
    avaliacao_markdown: str = ""
    date: str = ""
    sort: int = 0
    evaluated: bool = False
    is_makeup_exam_grade: bool = False
    # One entry per period of an encontro (types 1 and 2): 10 = presente,
    # 0 = falta, -1 = não lançado (or still in the future). Other card types
    # come back as -1 too.
    attendance: tuple[int, int, int] = (-1, -1, -1)
    absence_allowance_type: str = ""
    absence_allowance_type_name: str = ""
    absence_period: str = ""
    absence_allowance_reason: str = ""
    ticket_number: str = ""

    @property
    def has_grade(self) -> bool:
        """gradeResult "-1.0" is the API's "sem nota ainda"."""
        return self.grade_result >= 0

    @property
    def has_absence_allowance(self) -> bool:
        return bool(
            self.absence_allowance_type or self.absence_allowance_type_name
            or self.absence_allowance_reason or self.ticket_number
        )

    @classmethod
    def from_api(cls, data: dict) -> "Activity":
        folder_caption = data.get("folderCaption") or ""
        return cls(
            uuid=data.get("studentActivityUuid") or "",
            caption=data.get("caption") or "",
            description=strip_html(data.get("description")),
            url=data.get("basicActivityURL") or "",
            professor_name=data.get("professorName") or "",
            folder_caption=folder_caption,
            folder_number=_parse_folder_number(folder_caption),
            study_type=data.get("study_type") or "",
            status=data.get("status") or 0,
            tags=data.get("tags") or [],
            type=data.get("type") or 0,
            grade_weight=data.get("gradeWeight") or 0,
            grade_result=_grade(data.get("gradeResult")),
            axis_caption=data.get("axisCaption") or "",
            description_markdown=html_to_markdown(data.get("description")),
            avaliacao_markdown=html_to_markdown(data.get("studyQuestion")),
            date=data.get("date") or "",
            sort=data.get("sort") or 0,
            evaluated=flag(data.get("evaluated")),
            is_makeup_exam_grade=flag(data.get("isMakeupExamGrade")),
            attendance=tuple(_attendance(data.get(f"attendance{i}")) for i in (1, 2, 3)),
            absence_allowance_type=_text(data.get("absenceAllowanceType")),
            absence_allowance_type_name=_text(data.get("absenceAllowanceTypeName")),
            absence_period=_text(data.get("absencePeriod")),
            absence_allowance_reason=_text(data.get("absenceAllowanceReason")),
            ticket_number=_text(data.get("ticketNumber")),
        )
