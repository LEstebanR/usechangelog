import { cookies } from "next/headers";
import Link from "next/link";
import { noticeText } from "@/lib/notice";
import { firstSteps, hasPendingSteps, parseStepsCookie, stepsCookieName } from "@/lib/onboarding/first-steps";
import { createExampleDraft } from "@/lib/posts/actions";
import { formatDay, toDay } from "@/lib/posts/form";
import { listPosts } from "@/lib/posts/server";
import { publicUrl } from "@/lib/site";
import { requireWorkspace } from "@/lib/workspace/server";
import { primaryButtonClass } from "../form-styles";
import { FirstSteps } from "./first-steps";
import { PostTags } from "./post-tags";

export default async function AppPage({ searchParams }: PageProps<"/app">) {
  const workspace = await requireWorkspace();
  const { done } = await searchParams;
  const notice = noticeText(done);
  const [posts, url, jar] = await Promise.all([listPosts(), publicUrl(workspace.slug), cookies()]);
  const steps = firstSteps({
    hasPublishedPost: posts.some((post) => post.status === "published"),
    copied: parseStepsCookie(jar.get(stepsCookieName(workspace.id))?.value),
  });
  const showSteps = hasPendingSteps(steps);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight">{workspace.name}</h1>
          <p className="mt-2 text-sm text-graphite">
            <a href={url} className="text-blue underline underline-offset-4">
              {url}
            </a>
          </p>
        </div>
        {posts.length > 0 && (
          <Link href="/app/posts/new" className={primaryButtonClass}>
            New post
          </Link>
        )}
      </div>

      {notice && (
        <p role="status" className="mt-6 border border-green/40 bg-green-wash px-4 py-3 text-sm text-green">
          {notice}
          {done === "published" && (
            <>
              {" "}
              <a href={url} className="underline underline-offset-4">
                View your public page
              </a>
              {" · "}
              <Link href="/app/settings#widget" className="underline underline-offset-4">
                Add the widget
              </Link>
            </>
          )}
        </p>
      )}

      {showSteps && (
        <FirstSteps
          steps={steps}
          url={url}
          workspaceId={workspace.id}
          startFromExample={createExampleDraft.bind(null, workspace.id)}
        />
      )}

      {/* With no posts, step 2 is pending, so the checklist stands in for an empty state. */}
      {posts.length > 0 && (
        <ul className="mt-10 divide-y divide-hairline border border-hairline bg-canvas">
          {posts.map((post) => (
            <li key={post.id}>
              <Link
                href={`/app/posts/${post.id}`}
                className={`flex flex-col gap-2 px-5 py-4 hover:bg-wash sm:flex-row sm:items-center sm:gap-4 ${
                  post.type === "coming" ? "border-l-2 border-dashed border-l-graphite" : ""
                }`}
              >
                <PostTags category={post.category} type={post.type} />
                <span className="flex-1 font-medium">{post.title}</span>
                <span className="flex items-center gap-3 text-sm text-graphite">
                  {post.status === "draft" ? (
                    <span className="border border-hairline px-1.5 py-0.5 text-xs uppercase tracking-wider">Draft</span>
                  ) : null}
                  <span className="tabular-nums">
                    {post.publishedOn ? formatDay(post.publishedOn) : `Edited ${formatDay(toDay(post.updatedAt))}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
