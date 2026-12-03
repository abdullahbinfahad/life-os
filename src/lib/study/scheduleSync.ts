import { coursesOf, type CourseInfo, type ScheduleCalendar } from '../schedule';
import type { StudyData, StudyNoteBlock } from './types';

const uid = () => crypto.randomUUID();
const stamp = () => new Date().toISOString();

/** Stable key for a schedule course title: trimmed, single-spaced, lowercased. */
export const scheduleCourseKey = (title: string) =>
  title.replace(/\s+/g, ' ').trim().toLowerCase();

export interface ScheduleCourseRef {
  key: string;
  title: string;
  info: CourseInfo;
}

const hasInfo = (info: CourseInfo) =>
  Boolean(info.teacher || info.code || info.note || info.credits !== undefined || info.color);

/** Every course across every timetable, de-duplicated by normalized title. */
export function scheduleCoursesOf(schedules: ScheduleCalendar[]): ScheduleCourseRef[] {
  const map = new Map<string, ScheduleCourseRef>();
  for (const calendar of schedules) {
    for (const course of coursesOf(calendar)) {
      const key = scheduleCourseKey(course.title);
      const prev = map.get(key);
      if (!prev) {
        map.set(key, { key, title: course.title, info: course.info });
        continue;
      }
      // Keep the fuller record when the same course appears in several timetables.
      if (!hasInfo(prev.info) && hasInfo(course.info)) map.set(key, { ...prev, info: course.info });
    }
  }
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title));
}

function seedBlocks(course: ScheduleCourseRef): StudyNoteBlock[] {
  const blocks: StudyNoteBlock[] = [
    { id: uid(), type: 'heading', level: 1, text: course.title },
  ];
  const infoLine = [
    course.info.teacher ? `Teacher: ${course.info.teacher}` : '',
    course.info.code ? `Code: ${course.info.code}` : '',
    course.info.credits !== undefined ? `Credits: ${course.info.credits}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  if (infoLine) blocks.push({ id: uid(), type: 'paragraph', text: infoLine });
  if (course.info.note) blocks.push({ id: uid(), type: 'callout', text: course.info.note });
  return blocks;
}

/**
 * Make sure every Schedule course exists in Study Studio as a subject + course
 * with a notebook for its notes. Pure and idempotent: running it again changes
 * nothing, and it never deletes a record or overwrites anything the user wrote.
 * A subject, course or notebook the user already made under the same name is
 * adopted and linked instead of duplicated. Removing a course from the
 * timetable leaves its Study Studio records in place, so notes are never lost.
 * Returns the same StudyData object when nothing had to be added.
 */
export function syncScheduleCoursesToStudy(
  schedules: ScheduleCalendar[],
  study: StudyData,
): StudyData {
  const courses = scheduleCoursesOf(schedules);
  if (!courses.length) return study;
  let subjects = study.subjects;
  let studyCourses = study.courses;
  let notebooks = study.notebooks;
  let changed = false;
  const now = stamp();
  for (const course of courses) {
    let subject =
      subjects.find((s) => s.source === 'schedule' && s.scheduleKey === course.key) ??
      subjects.find((s) => scheduleCourseKey(s.name) === course.key);
    if (!subject) {
      subject = {
        id: uid(),
        name: course.title,
        createdAt: now,
        ...(course.info.color ? { color: course.info.color } : {}),
        sortOrder: subjects.reduce((m, s) => Math.max(m, s.sortOrder ?? 0), -1) + 1,
        source: 'schedule',
        scheduleKey: course.key,
      };
      subjects = [...subjects, subject];
      changed = true;
    } else if (subject.source !== 'schedule' || subject.scheduleKey !== course.key) {
      const adopted = subject;
      subjects = subjects.map((s) =>
        s.id === adopted.id ? { ...s, source: 'schedule' as const, scheduleKey: course.key } : s,
      );
      changed = true;
    }
    const subjectId = subject.id;
    let studyCourse =
      studyCourses.find((c) => c.source === 'schedule' && c.scheduleKey === course.key) ??
      studyCourses.find((c) => c.subjectId === subjectId && scheduleCourseKey(c.name) === course.key);
    if (!studyCourse) {
      studyCourse = {
        id: uid(),
        name: course.title,
        kind: 'course',
        subjectId,
        createdAt: now,
        sortOrder: studyCourses.filter((c) => c.subjectId === subjectId).length,
        source: 'schedule',
        scheduleKey: course.key,
      };
      studyCourses = [...studyCourses, studyCourse];
      changed = true;
    } else if (studyCourse.source !== 'schedule' || studyCourse.scheduleKey !== course.key) {
      const adopted = studyCourse;
      studyCourses = studyCourses.map((c) =>
        c.id === adopted.id ? { ...c, source: 'schedule' as const, scheduleKey: course.key } : c,
      );
      changed = true;
    }
    const notebook =
      notebooks.find((n) => n.source === 'schedule' && n.scheduleKey === course.key) ??
      notebooks.find(
        (n) => n.subjectId === subjectId && scheduleCourseKey(n.title) === `${course.key} notes`,
      );
    if (!notebook) {
      notebooks = [
        {
          id: uid(),
          title: `${course.title} Notes`,
          subjectId,
          createdAt: now,
          pages: [
            {
              id: uid(),
              title: course.title,
              blocks: seedBlocks(course),
              sortOrder: 0,
              createdAt: now,
            },
          ],
          source: 'schedule',
          scheduleKey: course.key,
        },
        ...notebooks,
      ];
      changed = true;
    } else if (notebook.source !== 'schedule' || notebook.scheduleKey !== course.key) {
      const adopted = notebook;
      notebooks = notebooks.map((n) =>
        n.id === adopted.id ? { ...n, source: 'schedule' as const, scheduleKey: course.key } : n,
      );
      changed = true;
    }
  }
  return changed ? { ...study, subjects, courses: studyCourses, notebooks } : study;
}
