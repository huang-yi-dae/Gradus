import { afterEach, expect, mock, spyOn, test } from "bun:test";

import { db } from "@/lib/db/client";
import { subtasks, tasks, users, type User } from "@/lib/db/schema";
import { setPlanArchived } from "./task-archive";

afterEach(() => mock.restore());

interface CapacityFixture {
  archivedAt: Date | null;
  total?: number;
  incomplete?: number;
  current?: number;
}

function mockCapacityDb(fixture: CapacityFixture) {
  const user = {
    id: "user-1",
    email: "archive@local.test",
    emailLower: "archive@local.test",
    passwordHash: "fixture",
    membershipTier: "free",
    membershipExpiresAt: null,
  } as User;
  const update = mock(() => ({
    set: () => ({ where: async () => undefined }),
  }));
  const tx = {
    select: (selection?: Record<string, unknown>) => ({
      from: (table: unknown) => ({
        where: () => {
          let rows: unknown[];
          if (table === users) rows = [user];
          else if (table === tasks) {
            rows = selection && "archivedAt" in selection
              ? [{ archivedAt: fixture.archivedAt }]
              : [{ total: fixture.current ?? 0 }];
          } else if (table === subtasks) {
            rows = [{ total: fixture.total ?? 0, incomplete: fixture.incomplete ?? 0 }];
          } else rows = [];
          return Object.assign(Promise.resolve(rows), { for: async () => rows });
        },
      }),
    }),
    update,
  };
  spyOn(db, "transaction").mockImplementation(
    (async (callback: (transaction: never) => Promise<unknown>) => callback(tx as never)) as typeof db.transaction,
  );
  return { update };
}

test("仍有未完成步骤时不能归档", async () => {
  const { update } = mockCapacityDb({ archivedAt: null, total: 2, incomplete: 1 });

  expect(await setPlanArchived("user-1", "task-1", true)).toEqual({ kind: "incomplete" });
  expect(update).not.toHaveBeenCalled();
});

test("全部步骤完成后归档并释放名额", async () => {
  const { update } = mockCapacityDb({ archivedAt: null, total: 2, incomplete: 0 });

  const result = await setPlanArchived("user-1", "task-1", true);

  expect(result.kind).toBe("ok");
  expect(result.kind === "ok" && result.archivedAt instanceof Date).toBe(true);
  expect(update).toHaveBeenCalledTimes(1);
});

test("免费档恢复时与新建共用容量，满额则拒绝且不写回", async () => {
  const { update } = mockCapacityDb({ archivedAt: new Date("2026-12-01T00:00:00.000Z"), current: 2 });

  expect(await setPlanArchived("user-1", "task-1", false)).toEqual({
    kind: "limit",
    current: 2,
    limit: 2,
  });
  expect(update).not.toHaveBeenCalled();
});

test("容量可用时恢复计划并清空归档时间", async () => {
  const { update } = mockCapacityDb({ archivedAt: new Date("2026-12-01T00:00:00.000Z"), current: 1 });

  expect(await setPlanArchived("user-1", "task-1", false)).toEqual({ kind: "ok", archivedAt: null });
  expect(update).toHaveBeenCalledTimes(1);
});
