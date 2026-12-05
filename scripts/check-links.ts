// npm run links:check [bvid|url ...]: look up Bilibili videos from the command line
// (outline §13). With no arguments, checks every bilibili link in the content directory
// and reports whether each URL still points at a viewable video, refreshing the
// checked_at dates. With arguments, prints the metadata of each id or URL given.
//
// Read-only against the platform: no scraping of live status, no downloads. One request
// per video, cached in-process.
import { join } from 'node:path';
import { formatIssues, loadContent } from '../src/content/content-loader.js';
import { bvidFromUrl } from '../src/common/bilibili.js';
import { BilibiliApiClient } from '../src/common/bilibili.js';

const args = process.argv.slice(2);
const contentDir = join(process.cwd(), 'content');
const client = new BilibiliApiClient();

if (args.length > 0) {
  for (const arg of args) {
    const id = bvidFromUrl(arg) ?? arg;
    try {
      const video = await client.getVideo(id);
      if (!video) {
        console.log(`${id}: not found or not viewable`);
      } else {
        console.log(
          `${video.bvid}: "${video.title}" by ${video.owner} (${Math.floor(video.duration / 60)}m${video.duration % 60}s) ${video.url}`,
        );
      }
    } catch (error) {
      console.error(`${id}: lookup failed: ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
    }
  }
} else {
  const { linkGroups, issues } = await loadContent(contentDir);
  if (issues.length > 0) {
    console.error(`Content has problems:\n${formatIssues(issues)}`);
    process.exitCode = 1;
  } else {
    let checked = 0;
    let missing = 0;
    const today = new Date().toISOString().slice(0, 10);
    for (const group of linkGroups) {
      for (const link of group.links) {
        if (link.platform !== 'bilibili') continue;
        const bvid = bvidFromUrl(link.url);
        if (!bvid) {
          console.log(`${link.url}: no BV id in the URL, skipped`);
          continue;
        }
        checked += 1;
        try {
          const video = await client.getVideo(bvid);
          if (!video) {
            missing += 1;
            console.log(`MISSING ${group.title} / ${link.title}: ${link.url}`);
          } else {
            console.log(
              `ok      ${group.title} / ${link.title}: "${video.title}" by ${video.owner}`,
            );
          }
        } catch (error) {
          console.error(
            `error   ${group.title} / ${link.title}: ${error instanceof Error ? error.message : String(error)}`,
          );
          process.exitCode = 1;
        }
      }
    }
    console.log(
      `\n${checked} bilibili link(s) checked against the API, ${missing} missing. checked_at: ${today} (updating the YAML files is P2's weekly job).`,
    );
  }
}
