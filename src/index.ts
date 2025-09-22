import { renderHtml } from "./renderHtml";
import { CommentsService } from "./comments";

export default {
  async fetch(request, env) {
    const commentsService = new CommentsService(env.DB);
    const comments = await commentsService.getComments(3);

    return new Response(renderHtml(JSON.stringify(comments, null, 2)), {
      headers: {
        "content-type": "text/html",
      },
    });
  },
} satisfies ExportedHandler<Env>;
