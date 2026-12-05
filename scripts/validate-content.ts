// npm run content:validate: checks every file under content/ with the same rules the app
// applies at startup. Safe to run while the dev server is running (nothing is built).
import { join } from 'node:path';
import { formatIssues, loadContent } from '../src/content/content-loader.js';

const contentDir = join(process.cwd(), 'content');
const { courses, glossary, pieces, timeline, issues } = await loadContent(
  contentDir,
);
if (issues.length > 0) {
  console.error(
    `Content has ${issues.length} problem(s) in ${contentDir}:\n${formatIssues(issues)}`,
  );
  process.exitCode = 1;
} else {
  const lessons = courses.reduce(
    (count, course) => count + course.lessons.length,
    0,
  );
  console.log(
    `Content OK: ${courses.length} course(s), ${lessons} lesson(s), ${glossary.length} glossary term(s), ${pieces.length} piece(s), ${timeline.length} timeline entr(y/ies).`,
  );
}
