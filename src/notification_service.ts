import { createServer, type ServerResponse } from "node:http";
import { ZodError } from "zod";
import { courseDeliverySchema, planCourseFanout } from "./course_fanout.ts";
import { InfraiError, publishQueueMessage } from "./infrai_queue.ts";

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

const server = createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== "/course-deliveries") {
    sendJson(response, 404, { error: "Route not found" });
    return;
  }

  try {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    const delivery = courseDeliverySchema.parse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
    const messages = planCourseFanout(delivery);

    await Promise.all(messages.map((message) =>
      publishQueueMessage(
        message,
        `course-delivery:${delivery.courseId}:${message.kind}:${message.subjectId}`
      )
    ));

    sendJson(response, 202, {
      courseId: delivery.courseId,
      learnerNotifications: delivery.learners.length,
      educatorReports: 1
    });
  } catch (error) {
    if (error instanceof ZodError || error instanceof SyntaxError) {
      sendJson(response, 400, { error: "Request body is invalid" });
      return;
    }
    if (error instanceof InfraiError) {
      const status = error.status >= 400 && error.status < 500 ? error.status : 502;
      sendJson(response, status, { error: error.code, message: error.message });
      return;
    }
    console.error(error);
    sendJson(response, 500, { error: "Notification dispatch failed" });
  }
});

const port = Number(process.env.PORT ?? 3000);
server.listen(port, () => console.log(`Course notification service listening on http://localhost:${port}`));
