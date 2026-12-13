import { courses } from "../src/lib/resources/course-catalog";
import { courseCandidate } from "../src/lib/resources/course-search";
import { validateResources } from "../src/lib/resource-validator";
import { verifiedForLibrary } from "../src/lib/resources/library-candidates";

// 只检查公开目录，无需数据库、会话或模型密钥。失败时不改变任何保存的验证状态。
const results = [];
for (let i = 0; i < courses.length; i += 4) {
  console.error(`正在检查第 ${i + 1} 至 ${Math.min(i + 4, courses.length)} 个入口`);
  const batch = await validateResources(courses.slice(i, i + 4).map(courseCandidate));
  for (const initial of batch) {
    const retry = initial.url_status === "timeout";
    const row = retry ? (await validateResources([{ ...initial }]))[0] : initial;
    const ok = row.study_material && verifiedForLibrary(row);
    results.push({ title: row.title, url: row.url, checkedAt: row.last_checked_at,
      attempts: retry ? 2 : 1, http: row.http_status, status: row.url_status, material: !!ok });
  }
}
console.log(JSON.stringify(results, null, 2));
const good = results.filter((row) => row.material).length;
console.error(`课程目录核验通过 ${good}/${results.length}`);
if (good !== results.length) process.exitCode = 1;
