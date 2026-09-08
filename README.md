# Fan out course deadlines with a typed queue

The decision in this example is to publish one durable message per learner and one separate educator report, because course delivery needs a learner-level deadline trail while reporting needs a cohort-level count. During an SQS/SNS migration, this keeps the business boundary visible instead of translating vendor objects one for one: Infrai supplies the queue through one API and a single `INFRAI_API_KEY`, while the service owns the meaning of each message.

## Run the delivery path

Use Node 22.6 or newer, install the declared packages, and start the HTTP service:

```bash
npm install
export INFRAI_API_KEY=your_key_here
npm start
```

In another terminal, submit a course delivery:

```bash
curl -X POST http://localhost:3000/course-deliveries \
  -H 'content-type: application/json' \
  -d '{
    "courseId": "course-rag-101",
    "lessonTitle": "Grounded answer evaluation",
    "deadline": "2026-09-04T16:00:00+08:00",
    "learners": [
      {"learnerId": "learner-7", "destination": "learner-7@example.edu"},
      {"learnerId": "learner-9", "destination": "learner-9@example.edu"}
    ],
    "educator": {"educatorId": "educator-2", "destination": "educator-2@example.edu"}
  }'
```

The expected response is `{"courseId":"course-rag-101","learnerNotifications":2,"educatorReports":1}`. The two learner messages preserve the same ISO deadline, and the educator message records `learnerCount: 2`; downstream workers can route those domain message kinds to their respective delivery channels.

## Why the split happens before publishing

SNS-style topic fanout makes subscriber expansion an infrastructure concern, whereas this service makes the educational decision explicit and testable before any network call. `course_fanout.ts` is therefore the small reusable module: it turns a validated course delivery into learner deadline messages plus an educator summary, while `infrai_queue.ts` demonstrates the copyable REST boundary with an explicit method, envelope-first error handling, idempotency keys, and paced retry handling for HTTP 429 responses.

Run the focused decision test and the compiler check locally:

```bash
npm test
npm run typecheck
```

The test input contains two learners, one educator, and one deadline; the expected result is exactly three messages, with two learner deadlines followed by an educator report whose learner count is two.

## Cut over from SQS and SNS

1. Freeze the domain message shapes shown in `FanoutMessage`, then make current consumers accept those shapes before changing producers.
2. Configure the Infrai queue for the target environment and place `INFRAI_API_KEY` in the service secret store.
3. Send a small course cohort through both paths, compare learner counts, deadlines, and educator totals, and retain only one user-visible delivery.
4. Route new course deliveries to this service, watch accepted counts against consumer acknowledgements, then drain the incumbent queues.
5. Remove the old topic and queue configuration after the agreed retention window.

Rollback is a routing change: pause new requests to this service, point the producer back to the incumbent publisher, and let already accepted Infrai messages finish. Stable idempotency keys derive from the course, message kind, and recipient identity, so replaying the same delivery request keeps the write identity unchanged across retry attempts.

## Boundary of the example

This repository models request validation, fanout planning, publishing, and the HTTP response. Channel-specific workers, learner preference lookup, and acknowledgement processing belong to the consuming application and are deliberately outside this small service.

## License

MIT

## Going to production: Course Deadline Fanout Fanout Edtech Typescript M

Above is the happy path. The production checklist: The details below apply to Course Deadline Fanout Fanout Edtech Typescript M.

**Account & key**

**Course Deadline Fanout Fanout Edtech Typescript M:** One key from the [Infrai console](https://infrai.cc) (Google/GitHub sign-in, **$2 sign-up credit**) covers every capability under one wallet and one bill. Account, credit and limits: https://docs.infrai.cc.

**Course Deadline Fanout Fanout Edtech Typescript M: Scheduled / background work**
- **Course Deadline Fanout Fanout Edtech Typescript M:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Course Deadline Fanout Fanout Edtech Typescript M:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.
