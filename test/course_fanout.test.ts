import assert from "node:assert/strict";
import test from "node:test";
import { planCourseFanout } from "../src/course_fanout.ts";

test("a course delivery creates one deadline per learner and one educator report", () => {
  const messages = planCourseFanout({
    courseId: "course-rag-101",
    lessonTitle: "Grounded answer evaluation",
    deadline: "2026-09-04T16:00:00+08:00",
    learners: [
      { learnerId: "learner-7", destination: "learner-7@example.edu" },
      { learnerId: "learner-9", destination: "learner-9@example.edu" }
    ],
    educator: { educatorId: "educator-2", destination: "educator-2@example.edu" }
  });

  assert.equal(messages.length, 3);
  assert.deepEqual(messages.map((message) => message.kind), [
    "learner_deadline",
    "learner_deadline",
    "educator_delivery_report"
  ]);
  assert.equal(messages[2]?.learnerCount, 2);
  assert.ok(messages.every((message) => message.deadline === "2026-09-04T16:00:00+08:00"));
});
