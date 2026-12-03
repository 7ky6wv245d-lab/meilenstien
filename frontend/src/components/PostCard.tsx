import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Award, Flag, Heart, MessageCircle, Trash2 } from "lucide-react";
import { apiDelete, apiPost } from "@/lib/api";
import type { Post } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import Crest from "@/components/Crest";

export default function PostCard({ post, compact }: { post: Post; compact?: boolean }) {
  const { t } = useTranslation();
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [pulse, setPulse] = useState(0);

  const refresh = () => qc.invalidateQueries({ queryKey: ["posts"] });
  const kudos = useMutation({
    mutationFn: () => apiPost<Post>(`/posts/${post.id}/kudos`),
    onSuccess: () => void refresh(),
  });
  const comment = useMutation({
    mutationFn: () => apiPost<Post>(`/posts/${post.id}/comments`, { text }),
    onSuccess: () => {
      setText("");
      void refresh();
    },
  });
  const flag = useMutation({
    mutationFn: () => apiPost(`/posts/${post.id}/flag`),
    onSuccess: () => toast.success(t("community.flagged")),
  });
  const del = useMutation({
    mutationFn: () => apiDelete(`/posts/${post.id}`),
    onSuccess: () => void refresh(),
  });

  const guard = (fn: () => void) => () => (isSignedIn ? fn() : navigate("/sign-in"));

  return (
    <article
      className="break-inside-avoid overflow-hidden rounded-lg border border-border bg-surface transition-colors duration-300 hover:border-input"
      data-testid={`post-card-${post.id}`}
    >
      {post.image_url && (
        <img src={post.image_url} alt="" loading="lazy" className={cn("w-full object-cover", compact ? "aspect-[4/3]" : "max-h-[520px]")} />
      )}
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-2.5">
          <span className="relative shrink-0">
            <img src={post.avatar} alt="" className="size-9 rounded-full object-cover ring-1 ring-copper/40" />
            {post.champion && <span className="crest-glow absolute -left-1.5 -top-2" data-testid={`post-crest-${post.id}`}><Crest size={16} /></span>}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-sm font-semibold italic" data-testid="post-author">
              {post.game_name}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {t(`community.kinds.${post.kind}`)} · {timeAgo(post.created_at)}
            </p>
          </div>
          {post.kind === "milestone" && <Award className="size-4 text-copper" />}
        </div>
        {post.text && <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">{post.text}</p>}
        {post.challenge_title && post.challenge_id && (
          <Link to={`/challenges/${post.challenge_id}`} className="inline-block rounded-full border border-border px-2.5 py-1 text-[11px] text-moss hover:text-foreground">
            {post.challenge_title}
          </Link>
        )}
        {!compact && (
          <div className="flex items-center gap-1 border-t border-border pt-2">
            <button
              onClick={guard(() => {
                setPulse((p) => p + 1);
                kudos.mutate();
              })}
              data-testid={`post-kudos-${post.id}`}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs transition-colors duration-200",
                post.kudoed ? "text-copper" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <motion.span key={pulse} animate={pulse ? { scale: [1, 1.4, 1] } : undefined} transition={{ duration: 0.4 }}>
                <Heart className={cn("size-4", post.kudoed && "fill-copper")} />
              </motion.span>
              <span className="tnum" data-testid={`post-kudos-count-${post.id}`}>{post.kudos_count}</span>
            </button>
            <button
              onClick={() => setOpen((o) => !o)}
              data-testid={`post-comments-toggle-${post.id}`}
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <MessageCircle className="size-4" /> <span className="tnum">{post.comments.length}</span>
            </button>
            <div className="ml-auto flex items-center">
              {post.mine ? (
                <button onClick={() => del.mutate()} data-testid={`post-delete-${post.id}`} className="rounded-full p-1.5 text-muted-foreground hover:text-destructive" aria-label={t("community.delete")}>
                  <Trash2 className="size-3.5" />
                </button>
              ) : (
                <button onClick={guard(() => flag.mutate())} data-testid={`post-flag-${post.id}`} className="rounded-full p-1.5 text-muted-foreground hover:text-destructive" aria-label={t("community.flag")}>
                  <Flag className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
        {open && !compact && (
          <div className="space-y-2.5">
            {post.comments.map((c) => (
              <div key={c.id} className="flex gap-2 text-sm">
                <img src={c.avatar} alt="" className="size-6 rounded-full object-cover" />
                <div>
                  <span className="font-serif text-xs font-semibold italic">{c.game_name}</span>
                  <p className="text-foreground/85">{c.text}</p>
                </div>
              </div>
            ))}
            {isSignedIn && (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (text.trim()) comment.mutate();
                }}
              >
                <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("community.commentPh")} data-testid={`post-comment-input-${post.id}`} />
                <button type="submit" className="text-xs font-medium text-copper" data-testid={`post-comment-submit-${post.id}`}>
                  {t("common.send")}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
