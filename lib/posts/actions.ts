"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { trackAfterRedirect } from "@/lib/analytics/server";
import { canPublish } from "@/lib/billing/status";
import { redirectWithNotice } from "@/lib/notice";
import { openProject, requireOwnWorkspace } from "@/lib/workspace/server";
import { parsePostForm, type PostFormState } from "./form";
import { requirePost } from "./server";

// The only place a post becomes public; savePost checks the subscription first (#16).
// A published post always has a date: the one given, or today.
function publish(publishedOn: string | null, today: string) {
  return { status: "published" as const, publishedOn: publishedOn ?? today };
}

// Creates a post in the given project (then back to the list), or updates the given post.
// Both come bound from the page, never from the cookie: another tab may have switched
// projects meanwhile (#65), and a post is always saved in its own project.
// The buttons send `intent`: save keeps the status, publish and unpublish change it.
export async function savePost(
  target: { postId: string } | { workspaceId: string },
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const { post: existing, workspace } =
    "postId" in target
      ? await requirePost(target.postId)
      : { post: null, workspace: await requireOwnWorkspace(target.workspaceId) };
  const { intent, today, ...state } = parsePostForm(formData);
  if (state.errors) return state;

  const { publishedOn: dateField, ...fields } = state.values;
  // The date field is the source of truth: emptying it clears a draft's date.
  const publishedOn = dateField || null;
  const status = intent === "publish" ? "published" : intent === "unpublish" ? "draft" : (existing?.status ?? "draft");
  const next =
    status === "published"
      ? publish(publishedOn ?? existing?.publishedOn ?? null, today)
      : { status, publishedOn };

  // Going public needs a project that publishes under the account's plan (#16, #65). Nothing
  // is saved, the form keeps what was typed. Drafts, edits to a published post and unpublishing work in every state.
  if (next.status === "published" && existing?.status !== "published" && !canPublish(workspace)) {
    return { values: state.values, blocked: workspace.subscriptionStatus };
  }

  // Back on /app, show the post's own project, even if another tab switched away from it.
  await openProject(workspace.id);
  // The header preview (in the layout) only shows published posts.
  const touchesPublic = next.status === "published" || existing?.status === "published";
  const revalidate = () => revalidatePath("/app", touchesPublic ? "layout" : "page");

  // PostHog (#97): sent by the browser on /app. Tags only, never the post's text.
  const tags = { category: fields.category, type: fields.type };
  const published = next.status === "published" && existing?.status !== "published";
  const publishedEvent = published ? [{ event: "post_published" as const, properties: tags }] : [];

  const db = getDb();
  if (!existing) {
    await db.insert(posts).values({ workspaceId: workspace.id, ...fields, ...next });
    revalidate();
    await trackAfterRedirect({ event: "post_created", properties: { status: next.status, ...tags } }, ...publishedEvent);
    redirectWithNotice(next.status === "published" ? "published" : "drafted");
  }

  await db
    .update(posts)
    .set({ ...fields, ...next })
    .where(and(eq(posts.id, existing.id), eq(posts.workspaceId, workspace.id)));
  revalidate();
  // Publishing is done with the post: back to the list, like creating one.
  if (intent === "publish") {
    await trackAfterRedirect(...publishedEvent);
    redirectWithNotice("published");
  }
  const notice = { publish: "Published.", unpublish: "Moved back to draft.", save: status === "published" ? "Changes saved." : "Draft saved." }[intent];
  return { values: { ...state.values, publishedOn: next.publishedOn ?? "" }, notice };
}

// Scoped to the post's own project, which requirePost checks is the user's: else 404.
export async function deletePost(id: string) {
  const { post, workspace } = await requirePost(id);
  await getDb().delete(posts).where(and(eq(posts.id, post.id), eq(posts.workspaceId, workspace.id)));
  await openProject(workspace.id);
  revalidatePath("/app", post.status === "published" ? "layout" : "page");
  redirectWithNotice("deleted");
}
