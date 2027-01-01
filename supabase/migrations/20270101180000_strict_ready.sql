-- Strict mode is offered on an army list only where strict_ready is set (LB-1)

ALTER TABLE "public"."army_lists" ADD COLUMN IF NOT EXISTS "strict_ready" boolean DEFAULT false NOT NULL;

COMMENT ON COLUMN "public"."army_lists"."strict_ready" IS 'True where a list made from this army list may be a strict list (LB-1). Set by hand after review, list by list; no migration sets it. While it is false a saved list whose mode is strict is treated as a free list and keeps its stored mode, so that it is strict again when this is set again. False on every list until it is set.';
