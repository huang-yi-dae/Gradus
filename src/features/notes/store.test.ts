import { describe, expect, test, beforeEach } from "bun:test";
import {
  __resetNotesStoreForTests,
  getSubtaskNote,
  saveSubtaskNote,
} from "./store";

describe("subtask notes store", () => {
  beforeEach(() => {
    __resetNotesStoreForTests();
  });

  test("保存、读取与清空子任务学习笔记", () => {
    expect(getSubtaskNote("s1")).toBe("");
    saveSubtaskNote("s1", "理解 df.dropna() 与 fillna() 的区别");
    expect(getSubtaskNote("s1")).toBe("理解 df.dropna() 与 fillna() 的区别");

    saveSubtaskNote("s1", "   ");
    expect(getSubtaskNote("s1")).toBe("");
  });
});
