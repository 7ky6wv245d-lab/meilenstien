import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Show } from "@clerk/react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, X } from "lucide-react";
import { apiGet, apiUpload, errorMessage } from "@/lib/api";
import type { Challenge, Post, PostKind } from "@/lib/types";
import { useMe } from "@/lib/hooks";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import PostCard from "@/components/PostCard";
import ActivityTicker from "@/components/ActivityTicker";
import { cn } from "@/lib/utils";
import { title } from "@/lib/format";
import PageHero from "@/components/PageHero";

const KINDS: PostKind[] = ["thought", "progress", "idea", "photo"];

function Composer() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<PostKind>("thought");
  const [file, setFile] = useState<File | null>(null);
  const preview = file ? URL.createObjectURL(file) : null;

  const m = useMutation({
    mutationFn: () => {
      const f = new FormData();
      f.append("text", text);
      f.append("kind", file && kind === "thought" ? "photo" : kind);
      if (file) f.append("file", file);
      return apiUpload<Post>("/posts", f);
    },
    onSuccess: () => {
      setText("");
      setFile(null);
      toast.success(t("community.posted"));
      void qc.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (e) => toast.error(errorMessage(e, t("common.error"))),
  });

  return (
    <form
      className="rounded-xl border border-border bg-surface p-4"
      data-testid="composer"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() || file) m.mutate();
      }}
    >
      <div className="flex gap-3">
        {me && <img src={me.avatar} alt="" className="size-10 rounded-full object-cover ring-1 ring-copper/40" />}
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("community.composer")}
          className="min-h-20 resize-none border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0"
          data-testid="composer-text"
        />
      </div>
      {preview && (
        <div className="relative mt-3 inline-block">
          <img src={preview} alt="" className="max-h-48 rounded-md" />
          <button type="button" onClick={() => setFile(null)} className="absolute right-1 top-1 rounded-full bg-background/80 p-1" data-testid="composer-remove-photo">
            <X className="size-3.5" />
          </button>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        {KINDS.map((k) => (
          <button
            type="button"
            key={k}
            onClick={() => setKind(k)}
            data-testid={`composer-kind-${k}`}
            className={cn("rounded-full border px-3 py-1 text-xs transition-colors duration-200", kind === k ? "border-copper bg-copper/15 text-copper" : "border-border text-muted-foreground hover:text-foreground")}
          >
            {t(`community.kinds.${k}`)}
          </button>
        ))}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          data-testid="composer-file-input"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            if (f && f.size > 8 * 1024 * 1024) toast.error(t("community.tooLarge"));
            else setFile(f);
            e.target.value = "";
          }}
        />
        <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground" data-testid="composer-add-photo">
          <ImagePlus className="size-4" /> {t("community.addPhoto")}
        </button>
        <Button type="submit" size="sm" className="ml-auto rounded-full px-5" disabled={m.isPending || (!text.trim() && !file)} data-testid="composer-submit">
          {t("community.share")}
        </Button>
      </div>
    </form>
  );
}

export default function Community() {
  const { t } = useTranslation();
  const posts = useQuery({ queryKey: ["posts"], queryFn: () => apiGet<Post[]>("/posts?limit=60") });
  const proposals = useQuery({ queryKey: ["proposals"], queryFn: () => apiGet<Challenge[]>("/proposals") });
  const list = posts.isError ? [] : (posts.data ?? []);

  return (
    <>
    <PageHero sun="20%">
      <h1 className="font-serif text-4xl font-semibold md:text-5xl" data-testid="community-title">{t("community.title")}</h1>
      <p className="mt-3 max-w-lg text-muted-foreground">{t("community.subtitle")}</p>
    </PageHero>
    <ActivityTicker />
    <div className="mx-auto max-w-[1280px] px-5 md:px-8">
      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Show when="signed-in">
            <Composer />
          </Show>
          <Show when="signed-out">
            <div className="flex items-center justify-between rounded-xl border border-dashed border-border p-5">
              <p className="text-sm text-muted-foreground">{t("community.signInPrompt")}</p>
              <Link to="/sign-in" className={buttonVariants({ size: "sm" })} data-testid="community-sign-in">{t("nav.signIn")}</Link>
            </div>
          </Show>
          <div className="columns-1 gap-5 space-y-5 md:columns-2" data-testid="post-feed">
            {list.map((p) => <PostCard key={p.id} post={p} />)}
          </div>
          {posts.isPending && <div className="h-64 animate-pulse rounded-lg bg-surface" />}
          {!posts.isPending && list.length === 0 && (
            <p className="py-16 text-center text-muted-foreground">{posts.isError ? t("common.offline") : t("community.empty")}</p>
          )}
        </div>
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-xl border border-border bg-surface p-5" data-testid="community-proposals">
            <h3 className="font-serif text-xl">{t("community.proposalsTeaser")}</h3>
            <ul className="mt-4 space-y-4">
              {(proposals.data ?? []).slice(0, 4).map((p) => (
                <li key={p.id}>
                  <Link to="/challenges" className="block text-sm hover:text-copper">{title(p)}</Link>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full bg-copper" style={{ width: `${Math.min(100, p.participant_count * 10)}%` }} />
                  </div>
                  <span className="tnum text-[11px] text-muted-foreground">{t("challenges.waitlist", { n: p.participant_count })}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
    </>
  );
}
