import { z } from "zod";

export const courseDeliverySchema = z.object({
  courseId: z.string().min(1),
  lessonTitle: z.string().min(1),
  deadline: z.string().datetime({ offset: true }),
  learners: z.array(z.object({
    learnerId: z.string().min(1),
    destination: z.string().min(1)
  })).min(1),
  educator: z.object({
    educatorId: z.string().min(1),
    destination: z.string().min(1)
  })
});

export type CourseDelivery = z.infer<typeof courseDeliverySchema>;

export type FanoutMessage = {
  kind: "learner_deadline" | "educator_delivery_report";
  courseId: string;
  destination: string;
  subjectId: string;
  deadline: string;
  lessonTitle: string;
  learnerCount?: number;
};

export function planCourseFanout(delivery: CourseDelivery): FanoutMessage[] {
  const learnerMessages: FanoutMessage[] = delivery.learners.map((learner) => ({
    kind: "learner_deadline",
    courseId: delivery.courseId,
    destination: learner.destination,
    subjectId: learner.learnerId,
    deadline: delivery.deadline,
    lessonTitle: delivery.lessonTitle
  }));

  return [
    ...learnerMessages,
    {
      kind: "educator_delivery_report",
      courseId: delivery.courseId,
      destination: delivery.educator.destination,
      subjectId: delivery.educator.educatorId,
      deadline: delivery.deadline,
      lessonTitle: delivery.lessonTitle,
      learnerCount: delivery.learners.length
    }
  ];
}
