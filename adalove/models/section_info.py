from dataclasses import dataclass

from adalove.models.activity import flag


def _hours(value) -> float:
    try:
        return max(0.0, float(value))
    except (TypeError, ValueError):
        return 0.0


@dataclass
class SectionInfo:
    section_caption: str
    project_caption: str
    project_description: str
    advisor_name: str
    group_caption: str
    section_date: str
    # Hours of each of an encontro's three periods (sectionHoursOne/Two/Three).
    period_hours: tuple[float, float, float] = (0.0, 0.0, 0.0)
    hide_attendance: bool = False
    hide_grades: bool = False

    @classmethod
    def from_api(cls, data: dict) -> "SectionInfo":
        section = data.get("section") or {}
        group = data.get("group") or {}
        return cls(
            section_caption=section.get("sectionCaption") or "",
            project_caption=section.get("projectCaption") or "",
            project_description=section.get("projectDescription") or "",
            advisor_name=section.get("advisorName") or "",
            group_caption=group.get("groupCaption") or "",
            section_date=section.get("sectionDate") or "",
            period_hours=tuple(
                _hours(section.get(key)) for key in ("sectionHoursOne", "sectionHoursTwo", "sectionHoursThree")
            ),
            hide_attendance=flag(section.get("sectionHideAttendance")),
            hide_grades=flag(section.get("sectionHideGrades")),
        )
