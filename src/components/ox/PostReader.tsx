import PostBody from "./PostBody";
import { POST_MODES, type Post, type PostMode, postBlocks, readingTime } from "@/lib/posts";

const LABEL: Record<PostMode, string> = { full: "full", short: "short", tldr: "tl;dr" };

/**
 * Article body with a full / short / tldr edition switch. Purely CSS-driven:
 * the switch is a radio group and `.ox-modes:has(:checked)` rules in
 * globals.css show one edition at a time, so this stays a server component
 * and every edition is in the HTML. Posts without `short`/`tldr` render the
 * body alone, no switch.
 */
export default function PostReader({ post }: { post: Post }) {
  const modes = POST_MODES.filter((m) => postBlocks(post, m));
  if (modes.length === 1) return <PostBody blocks={post.body} />;

  const group = `mode-${post.slug}`;
  return (
    <div className="ox-modes">
      <fieldset className="ox-modes-switch">
        <legend className="ox-modes-legend">{"// read as"}</legend>
        {modes.map((mode) => {
          const id = `${group}-${mode}`;
          const blocks = postBlocks(post, mode)!;
          return (
            <span key={mode}>
              <input type="radio" name={group} id={id} value={mode} defaultChecked={mode === "full"} className="ox-modes-input" />
              <label htmlFor={id} className="ox-modes-label">
                {LABEL[mode]}
                <span className="ox-modes-time">{readingTime(post, blocks).replace(" read", "")}</span>
              </label>
            </span>
          );
        })}
      </fieldset>
      {modes.map((mode) => (
        <div key={mode} className="ox-modes-panel" data-mode={mode}>
          <PostBody blocks={postBlocks(post, mode)!} />
        </div>
      ))}
    </div>
  );
}
